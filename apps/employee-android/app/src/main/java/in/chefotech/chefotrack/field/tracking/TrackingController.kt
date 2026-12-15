package `in`.chefotech.chefotrack.field.tracking

import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.content.ContextCompat
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

sealed interface StartResult {
    data object Started : StartResult
    data class NotAllowed(val reason: String) : StartResult
}

/** Starts / stops the visible location service. Never tries to get around Android's rules. */
@Singleton
class TrackingController @Inject constructor(
    @ApplicationContext private val context: Context,
    private val reader: DeviceStatusReader,
) {
    /**
     * @param fromBackground true for boot / worker starts. Android 10+ only grants location to a
     * service started from the background when "Allow all the time" is granted, and Android 12+
     * restricts background service starts in general — so we check first and never force it.
     */
    fun start(fromBackground: Boolean): StartResult {
        if (!reader.hasForegroundLocation()) return StartResult.NotAllowed("Location permission is not granted.")
        if (fromBackground && !canStartFromBackground()) {
            return StartResult.NotAllowed("Android does not allow starting location sharing in the background without \"Allow all the time\".")
        }
        return try {
            ContextCompat.startForegroundService(context, LocationTrackingService.startIntent(context))
            StartResult.Started
        } catch (e: IllegalStateException) {
            // ForegroundServiceStartNotAllowedException (Android 12+) extends IllegalStateException.
            StartResult.NotAllowed("Android did not allow location sharing to start now. Open the app to resume it.")
        } catch (e: SecurityException) {
            StartResult.NotAllowed("Location permission is not granted.")
        }
    }

    fun canStartFromBackground(): Boolean =
        reader.hasForegroundLocation() && (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || reader.backgroundGranted())

    /** Ask the running service to re-read config / break state. No-op if it is not running. */
    fun nudge() {
        if (!TrackingServiceState.running.value) return
        runCatching { context.startService(Intent(context, LocationTrackingService::class.java).setAction(LocationTrackingService.ACTION_REFRESH)) }
    }

    fun stop() {
        if (!TrackingServiceState.running.value) {
            // Make sure a half-started service is gone too.
            runCatching { context.stopService(Intent(context, LocationTrackingService::class.java)) }
            return
        }
        runCatching { context.startService(LocationTrackingService.stopIntent(context)) }
            .onFailure { runCatching { context.stopService(Intent(context, LocationTrackingService::class.java)) } }
    }
}
