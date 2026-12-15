package `in`.chefotech.chefotrack.field.tracking

import android.content.Context
import android.location.Location
import dagger.hilt.android.qualifiers.ApplicationContext
import `in`.chefotech.chefotrack.field.data.api.CheckInResponse
import `in`.chefotech.chefotrack.field.data.api.CheckOutResponse
import `in`.chefotech.chefotrack.field.data.api.FixRequest
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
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
) {
    private suspend fun fixRequest(loc: Location?): FixRequest = FixRequest(
        lat = loc?.latitude,
        lng = loc?.longitude,
        accuracy = loc?.takeIf { it.hasAccuracy() }?.accuracy?.toDouble(),
        isMock = loc?.isMockCompat(),
        deviceTime = PointFactory.isoWithOffset(loc?.time ?: System.currentTimeMillis()),
        deviceId = settings.deviceId(),
    )

    /** @return the server's answer, and whether the service could start (it should: we are in the foreground). */
    suspend fun checkIn(loc: Location?): Result<Pair<CheckInResponse, StartResult>> =
        attendance.checkIn(fixRequest(loc)).map { r ->
            loc?.takeIf { it.isMockCompat() }?.let { settings.setMockDetected(System.currentTimeMillis()) }
            val started = controller.start(fromBackground = false)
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

    suspend fun resumeTracking(): StartResult = controller.start(fromBackground = false)

    /** Sign out. If checked in, tracking is stopped (and reported as stopped by the user) first. */
    suspend fun signOut() {
        if (settings.current().checkedIn) {
            tracking.reportStoppedByUser()
        }
        controller.stop()
        tracking.uploadNow()
        scheduler.cancelAll()
        account.logout()
        tracking.clearQueue()
        attendance.clear()
        Notifications.cancelProblem(context)
    }

    /** The server refused the session: stop everything locally. */
    suspend fun onSessionEnded() {
        controller.stop()
        scheduler.cancelAll()
        account.clearLocal()
        tracking.clearQueue()
        attendance.clear()
        Notifications.cancelProblem(context)
    }
}
