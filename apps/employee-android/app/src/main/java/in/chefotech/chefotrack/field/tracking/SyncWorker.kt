package `in`.chefotech.chefotrack.field.tracking

import android.content.Context
import androidx.hilt.work.HiltWorker
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.ForegroundInfo
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.OutOfQuotaPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject
import dagger.hilt.android.qualifiers.ApplicationContext
import `in`.chefotech.chefotrack.field.data.api.ApiException
import `in`.chefotech.chefotrack.field.data.auth.TokenStore
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
import `in`.chefotech.chefotrack.field.data.repository.TrackingRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.domain.TrackingPhase
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Durable fallback for everything the service does while alive: upload the queue, confirm with
 * the server whether the employee is still checked in, and send an honest heartbeat (including
 * "the service is not running" when Android killed it). Retries with exponential backoff.
 */
@HiltWorker
class SyncWorker @AssistedInject constructor(
    @Assisted appContext: Context,
    @Assisted params: WorkerParameters,
    private val tokens: TokenStore,
    private val settings: SettingsStore,
    private val tracking: TrackingRepository,
    private val attendance: AttendanceRepository,
    private val statusRepo: TrackingStatusRepository,
    private val controller: TrackingController,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        if (!tokens.hasSession()) return Result.success()

        val upload = tracking.uploadNow()
        var networkTrouble = upload.error is ApiException && (upload.error as ApiException).isNetwork

        // Server is authoritative about the session.
        val today = attendance.refreshToday()
        today.onFailure { if ((it as? ApiException)?.isNetwork == true) networkTrouble = true }
        val serverOpen = today.getOrNull()?.isOpen
        if (serverOpen == false && TrackingServiceState.running.value) controller.stop()

        val s = settings.current()
        // Tracking switched off by the company: make sure nothing keeps sharing, and report nothing.
        if (!s.features.tracking && TrackingServiceState.running.value) controller.stop()
        if (s.checkedIn && s.features.tracking) {
            val status = statusRepo.snapshot()
            if (!status.facts.serviceRunning) {
                // Android stopped the service (or the phone rebooted). Try to resume only where Android allows it.
                val restarted = controller.canStartFromBackground() && status.blocking.none { it.kind != `in`.chefotech.chefotrack.field.domain.ProblemKind.SERVICE_NOT_RUNNING } &&
                    controller.start(fromBackground = true) is StartResult.Started
                if (!restarted) Notifications.postResumeNeeded(applicationContext)
            }
            if (status.phase == TrackingPhase.INTERRUPTED || !status.facts.serviceRunning) {
                status.blocking.firstOrNull()?.let { Notifications.postProblem(applicationContext, it.title, it.howToFix) }
            }
            tracking.report(statusRepo.snapshot()).onFailure { if ((it as? ApiException)?.isNetwork == true) networkTrouble = true }
        }
        return if (networkTrouble && tags.contains(TAG_ONE_TIME) && runAttemptCount < 8) Result.retry() else Result.success()
    }

    override suspend fun getForegroundInfo(): ForegroundInfo {
        // Only used for expedited work on Android 11 and lower.
        val s = settings.current()
        return ForegroundInfo(Notifications.ID_TRACKING + 10, Notifications.tracking(
            applicationContext,
            Notifications.TrackingNotice(companyName = s.companyName, checkInAtIso = s.checkInAt, timezone = s.companyTimezone, lastFixAt = s.lastFixAt, detail = "Uploading saved locations…"),
        ))
    }

    companion object {
        const val TAG_ONE_TIME = "sync_once"
        const val UNIQUE_ONE_TIME = "chefotrack_sync_once"
        const val UNIQUE_PERIODIC = "chefotrack_sync_periodic"
    }
}

@Singleton
class SyncScheduler @Inject constructor(@ApplicationContext private val context: Context) {
    private val wm get() = WorkManager.getInstance(context)
    private val online = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    /** Upload as soon as there is a network (runs on reconnect too). */
    fun syncSoon() {
        val req = OneTimeWorkRequestBuilder<SyncWorker>()
            .setConstraints(online)
            .setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
            .addTag(SyncWorker.TAG_ONE_TIME)
            .build()
        wm.enqueueUniqueWork(SyncWorker.UNIQUE_ONE_TIME, ExistingWorkPolicy.REPLACE, req)
    }

    /** Every 15 min (Android's minimum) while signed in: queue drain + honest heartbeat. */
    fun ensurePeriodic() {
        val req = PeriodicWorkRequestBuilder<SyncWorker>(15, TimeUnit.MINUTES)
            .setConstraints(online)
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 60, TimeUnit.SECONDS)
            .build()
        wm.enqueueUniquePeriodicWork(SyncWorker.UNIQUE_PERIODIC, ExistingPeriodicWorkPolicy.KEEP, req)
    }

    fun cancelAll() {
        wm.cancelUniqueWork(SyncWorker.UNIQUE_ONE_TIME)
        wm.cancelUniqueWork(SyncWorker.UNIQUE_PERIODIC)
    }
}
