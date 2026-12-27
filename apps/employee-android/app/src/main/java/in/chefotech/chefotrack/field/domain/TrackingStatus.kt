package `in`.chefotech.chefotrack.field.domain

import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.Diagnostics

enum class LocationAccess { PRECISE, APPROXIMATE, DENIED;
    val wire: String get() = when (this) {
        PRECISE -> Contract.LocationPermission.PRECISE
        APPROXIMATE -> Contract.LocationPermission.APPROXIMATE
        DENIED -> Contract.LocationPermission.DENIED
    }
}

/** Raw facts read from the phone and local state. No interpretation here. */
data class DeviceFacts(
    val locationAccess: LocationAccess,
    /** ACCESS_BACKGROUND_LOCATION ("Allow all the time"); always true below Android 10. */
    val backgroundGranted: Boolean,
    val gpsEnabled: Boolean,
    /** True when Android battery optimisation still applies to the app (not exempted). */
    val batteryOptimized: Boolean,
    val notificationsGranted: Boolean,
    val serviceRunning: Boolean,
    val batteryPercent: Int?,
    val network: String,
    val online: Boolean,
)

data class LocalFacts(
    val signedIn: Boolean,
    val checkedIn: Boolean,
    val onBreak: Boolean,
    val trackDuringBreaks: Boolean,
    val lastFixAt: Long,
    val lastSyncAt: Long,
    val pendingUploads: Int,
    val mockDetectedAt: Long,
    val staleAfterMillis: Long,
    val now: Long,
    /** The company uses live location tracking. Off: nothing runs after check-in, so nothing can be "interrupted". */
    val trackingEnabled: Boolean = true,
)

enum class Severity { BLOCKING, WARNING }

enum class ProblemKind {
    LOCATION_DENIED, LOCATION_APPROXIMATE, BACKGROUND_DENIED, GPS_OFF, SERVICE_NOT_RUNNING,
    NOTIFICATIONS_OFF, BATTERY_OPTIMIZED, NO_RECENT_FIX, OFFLINE_BACKLOG, MOCK_LOCATION,
}

data class Problem(val kind: ProblemKind, val severity: Severity, val title: String, val howToFix: String)

enum class TrackingPhase {
    /** Not checked in: nothing is collected. */
    OFF,
    /** Checked in and every requirement is met. */
    LIVE,
    /** On a break and the company does not track breaks. */
    PAUSED_FOR_BREAK,
    /** Checked in but something stops location from being shared. */
    INTERRUPTED,
}

data class TrackingStatus(
    val phase: TrackingPhase,
    val problems: List<Problem>,
    /** Reason to send to POST /tracking/stop when tracking cannot run, else null. */
    val stopReason: String?,
    val facts: DeviceFacts,
    val local: LocalFacts,
) {
    val blocking: List<Problem> get() = problems.filter { it.severity == Severity.BLOCKING }
    val warnings: List<Problem> get() = problems.filter { it.severity == Severity.WARNING }

    /** Exactly what the server's heartbeat expects; values are the real readings, never assumed. */
    fun diagnostics(appVersion: String) = Diagnostics(
        locationPermission = facts.locationAccess.wire,
        backgroundPermission = facts.backgroundGranted,
        gpsEnabled = facts.gpsEnabled,
        batteryOptimized = facts.batteryOptimized,
        serviceRunning = facts.serviceRunning,
        notificationPermission = facts.notificationsGranted,
        battery = facts.batteryPercent,
        network = facts.network.take(20),
        appVersion = appVersion.take(30),
        pendingUploads = local.pendingUploads,
    )
}

/** Pure derivation of the honest tracking state, used by the heartbeat AND shown on screen. */
object TrackingStatusDeriver {
    fun derive(d: DeviceFacts, l0: LocalFacts): TrackingStatus {
        // Tracking switched off by the company: judge the phone as if not checked in (only check-in needs location).
        val l = if (l0.trackingEnabled) l0 else l0.copy(checkedIn = false, pendingUploads = 0)
        val p = mutableListOf<Problem>()
        if (d.locationAccess == LocationAccess.DENIED) {
            p += Problem(ProblemKind.LOCATION_DENIED, Severity.BLOCKING, "Location permission is off",
                "Open Settings → Permissions → Location and choose \"Allow all the time\" with Precise location on.")
        } else if (d.locationAccess == LocationAccess.APPROXIMATE) {
            p += Problem(ProblemKind.LOCATION_APPROXIMATE, Severity.WARNING, "Only approximate location is allowed",
                "Turn on \"Use precise location\" in Settings → Permissions → Location so check-in zones work.")
        }
        if (l.trackingEnabled && d.locationAccess != LocationAccess.DENIED && !d.backgroundGranted) {
            p += Problem(ProblemKind.BACKGROUND_DENIED, Severity.BLOCKING, "Location is not allowed all the time",
                "Choose \"Allow all the time\" in Settings → Permissions → Location so sharing continues when the screen is off.")
        }
        if (!d.gpsEnabled) {
            p += Problem(ProblemKind.GPS_OFF, Severity.BLOCKING, "Location (GPS) is turned off",
                "Turn on Location from the quick settings panel.")
        }
        if (!d.notificationsGranted) {
            p += Problem(ProblemKind.NOTIFICATIONS_OFF, Severity.WARNING, "Notifications are off",
                "Allow notifications so you can always see when your location is being shared.")
        }
        if (l.trackingEnabled && d.batteryOptimized) {
            p += Problem(ProblemKind.BATTERY_OPTIMIZED, Severity.WARNING, "Battery optimisation may pause sharing",
                "Set ChefoTrack Field to \"Unrestricted\" battery use so Android does not stop it while you work.")
        }
        val tracking = l.checkedIn && !(l.onBreak && !l.trackDuringBreaks)
        if (l.checkedIn && !d.serviceRunning) {
            p += Problem(ProblemKind.SERVICE_NOT_RUNNING, Severity.BLOCKING, "Location sharing is not running",
                "Open the app and tap \"Resume location sharing\".")
        }
        if (tracking && d.serviceRunning && l.lastFixAt > 0 && l.now - l.lastFixAt > l.staleAfterMillis) {
            p += Problem(ProblemKind.NO_RECENT_FIX, Severity.WARNING, "No location received recently",
                "Move near a window or outdoors, and check that Location is on.")
        }
        if (l.pendingUploads > 0 && !d.online) {
            p += Problem(ProblemKind.OFFLINE_BACKLOG, Severity.WARNING, "Offline — ${l.pendingUploads} locations waiting",
                "They are stored safely on the phone and upload automatically when you are back online.")
        }
        if (l.checkedIn && l.mockDetectedAt > 0 && l.now - l.mockDetectedAt < MOCK_WARNING_MS) {
            p += Problem(ProblemKind.MOCK_LOCATION, Severity.WARNING, "A mock (fake) location app was detected",
                "Turn off mock location apps in Developer options. Mock locations are reported to your employer.")
        }

        val stopReason = when {
            !l.checkedIn -> null
            d.locationAccess == LocationAccess.DENIED -> Contract.StopReason.LOCATION_PERMISSION_REVOKED
            !d.gpsEnabled -> Contract.StopReason.GPS_DISABLED
            !d.serviceRunning -> Contract.StopReason.SERVICE_STOPPED
            else -> null
        }
        val phase = when {
            !l.checkedIn -> TrackingPhase.OFF
            p.any { it.severity == Severity.BLOCKING } -> TrackingPhase.INTERRUPTED
            l.onBreak && !l.trackDuringBreaks -> TrackingPhase.PAUSED_FOR_BREAK
            else -> TrackingPhase.LIVE
        }
        // When not checked in, only show what needs fixing before the next check-in.
        val shown = if (l.checkedIn) p else p.filter { it.kind != ProblemKind.NO_RECENT_FIX && it.kind != ProblemKind.MOCK_LOCATION }
        return TrackingStatus(phase, shown, stopReason, d, l0)
    }

    private const val MOCK_WARNING_MS = 30 * 60_000L
}
