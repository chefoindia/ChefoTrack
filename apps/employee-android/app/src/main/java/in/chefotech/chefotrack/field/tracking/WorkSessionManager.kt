package `in`.chefotech.chefotrack.field.tracking

import android.content.Context
import android.location.Location
import dagger.hilt.android.qualifiers.ApplicationContext
import `in`.chefotech.chefotrack.field.data.api.CheckInResponse
import `in`.chefotech.chefotrack.field.data.api.CheckOutResponse
import `in`.chefotech.chefotrack.field.data.api.FixRequest
import `in`.chefotech.chefotrack.field.data.api.ResumeRequest
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
import `in`.chefotech.chefotrack.field.data.repository.SopRepository
import `in`.chefotech.chefotrack.field.data.repository.TaskRepository
import `in`.chefotech.chefotrack.field.data.repository.TodayState
import `in`.chefotech.chefotrack.field.data.repository.TrackingRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.domain.PointFactory
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Ties attendance to tracking so the rule "location only while checked in" holds everywhere:
 * check-in → start service; check-out → final upload, stop service; server says closed → stop.
 */
@Singleton
class WorkSessionManager @Inject constructor(
    @ApplicationContext private val context: Context,
    private val attendance: AttendanceRepository,
    private val tracking: TrackingRepository,
    private val account: AccountRepository,
    private val settings: SettingsStore,
    private val controller: TrackingController,
    private val scheduler: SyncScheduler,
    private val sops: SopRepository,
    private val tasks: TaskRepository,
    private val reminders: CheckInReminderScheduler,
) {
    private suspend fun fixRequest(loc: Location?, resume: ResumeRequest? = null): FixRequest = FixRequest(
        resume = resume,
        lat = loc?.latitude,
        lng = loc?.longitude,
        accuracy = loc?.takeIf { it.hasAccuracy() }?.accuracy?.toDouble(),
        isMock = loc?.isMockCompat(),
        deviceTime = PointFactory.isoWithOffset(loc?.time ?: System.currentTimeMillis()),
        deviceId = settings.deviceId(),
    )

    /** @return the server's answer, and whether the service could start (it should: we are in the foreground). */
    /** [resume] is set for "check in again" after a check-out earlier the same day. */
    suspend fun checkIn(loc: Location?, resume: ResumeRequest? = null): Result<Pair<CheckInResponse, StartResult>> =
        attendance.checkIn(fixRequest(loc, resume)).map { r ->
            loc?.takeIf { it.isMockCompat() }?.let { settings.setMockDetected(System.currentTimeMillis()) }
            // The company does not use live tracking: check-in sent its one location, nothing more runs.
            val started = if (settings.current().features.tracking) controller.start(fromBackground = false) else StartResult.Started
            scheduler.ensurePeriodic()
            attendance.refreshToday()
            r to started
        }

    suspend fun checkOut(loc: Location?): Result<CheckOutResponse> {
        // Upload what we have while the session is still open (best effort; the queue keeps the rest).
        tracking.uploadNow()
        return attendance.checkOut(fixRequest(loc)).onSuccess {
            controller.stop()
            tracking.uploadNow()
            attendance.refreshToday()
        }
    }

    /** Called with every fresh /attendance/today: keep the service in line with the server. */
    fun reconcile(state: TodayState, inForeground: Boolean): StartResult? {
        val running = TrackingServiceState.running.value
        if (!state.today.features.tracking) {
            if (running) controller.stop()
            return null
        }
        return when {
            state.isOpen && !running && inForeground -> controller.start(fromBackground = false)
            state.isOpen && running -> {
                controller.nudge()
                null
            }
            !state.isOpen && running -> {
                controller.stop()
                null
            }
            else -> null
        }
    }

    suspend fun resumeTracking(): StartResult =
        if (settings.current().features.tracking) controller.start(fromBackground = false) else StartResult.Started

    /** Sign out in one go (no questions): stop, upload what we can, then forget everything. */
    suspend fun signOut() {
        prepareSignOut()
        finishSignOut()
    }

    /**
     * Sign-out step 1: stop the service (reported as stopped by the user if still checked in) and
     * upload the queue while the session is still valid. Nothing is deleted yet.
     * @return location points still waiting to be uploaded.
     */
    suspend fun prepareSignOut(): Int {
        if (settings.current().checkedIn) {
            tracking.reportStoppedByUser()
        }
        controller.stop()
        tracking.uploadNow()
        return tracking.pending()
    }

    /** Retry the upload (sign-out with points still queued). @return points still waiting. */
    suspend fun retryUpload(): Int {
        tracking.uploadNow()
        return tracking.pending()
    }

    /**
     * Sign-out step 2: revoke the refresh token (`POST /auth/logout`), then wipe the encrypted
     * tokens, the Room queue and cache. Call only after the queue is empty or the user accepted
     * losing what is left.
     */
    suspend fun finishSignOut() {
        scheduler.cancelAll()
        reminders.cancel()
        account.logout()
        tracking.clearQueue()
        attendance.clear()
        sops.clear()
        tasks.clear()
        Notifications.cancelProblem(context)
    }

    /** The server refused the session: stop everything locally. */
    suspend fun onSessionEnded() {
        controller.stop()
        scheduler.cancelAll()
        reminders.cancel()
        account.clearLocal()
        tracking.clearQueue()
        attendance.clear()
        sops.clear()
        tasks.clear()
        Notifications.cancelProblem(context)
    }
}
