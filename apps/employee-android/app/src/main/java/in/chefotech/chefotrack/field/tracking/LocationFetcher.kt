package `in`.chefotech.chefotrack.field.tracking

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.os.Build
import android.os.Looper
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeoutOrNull
import com.google.android.gms.tasks.CancellationTokenSource
import javax.inject.Inject
import javax.inject.Singleton

/** Progress of a one-off fix for check-in / check-out / breaks. */
sealed interface FixProgress {
    data object Searching : FixProgress
    /** A fix arrived but is not yet accurate enough; keep waiting (shown to the user). */
    data class Improving(val accuracyMeters: Float) : FixProgress
    data class Done(val location: Location) : FixProgress
    data class Failed(val message: String) : FixProgress
}

fun Location.isMockCompat(): Boolean =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) isMock else @Suppress("DEPRECATION") isFromMockProvider

@Singleton
class LocationFetcher @Inject constructor(
    @ApplicationContext private val context: Context,
    private val reader: DeviceStatusReader,
) {
    private val client by lazy { LocationServices.getFusedLocationProviderClient(context) }

    /**
     * One quick, battery-friendly position for the Home map when not checked in (nothing is sent
     * anywhere). Null without permission, with Location off, or if nothing arrives in time.
     */
    @SuppressLint("MissingPermission") // checked right below via DeviceStatusReader
    suspend fun quickFix(timeoutMs: Long = 10_000): Location? {
        if (!reader.hasForegroundLocation() || !reader.gpsEnabled()) return null
        return try {
            val cts = CancellationTokenSource()
            withTimeoutOrNull(timeoutMs) {
                client.getCurrentLocation(Priority.PRIORITY_BALANCED_POWER_ACCURACY, cts.token).await()
            } ?: run {
                cts.cancel()
                client.lastLocation.await()
            }
        } catch (e: kotlinx.coroutines.CancellationException) {
            throw e
        } catch (e: Exception) {
            null // SecurityException, Play services unavailable, …
        }
    }

    /**
     * Streams fixes for up to [timeoutMs], finishing early once accuracy ≤ [goodAccuracyM].
     * On timeout the best fix so far is used; with no fix at all it fails with a clear message.
     */
    @SuppressLint("MissingPermission") // checked right below via DeviceStatusReader
    fun bestFix(timeoutMs: Long = 25_000, goodAccuracyM: Float = 30f): Flow<FixProgress> = callbackFlow {
        if (!reader.hasForegroundLocation()) {
            trySend(FixProgress.Failed("Location permission is needed. Allow location for ChefoTrack Field."))
            close()
            return@callbackFlow
        }
        if (!reader.gpsEnabled()) {
            trySend(FixProgress.Failed("Location is turned off. Turn on Location and try again."))
            close()
            return@callbackFlow
        }
        trySend(FixProgress.Searching)
        var best: Location? = null
        val started = System.currentTimeMillis()
        val callback = object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                for (loc in result.locations) {
                    // Ignore cached fixes older than the request.
                    if (loc.time < started - 10_000) continue
                    if (best == null || loc.accuracy < best!!.accuracy) best = loc
                }
                val b = best ?: return
                if (b.hasAccuracy() && b.accuracy <= goodAccuracyM) {
                    trySend(FixProgress.Done(b))
                    close()
                } else {
                    trySend(FixProgress.Improving(b.accuracy))
                }
            }
        }
        val req = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 1_000L)
            .setMinUpdateIntervalMillis(500L)
            .setWaitForAccurateLocation(false)
            .setDurationMillis(timeoutMs)
            .build()
        try {
            client.requestLocationUpdates(req, callback, Looper.getMainLooper())
        } catch (e: SecurityException) {
            trySend(FixProgress.Failed("Location permission is needed."))
            close()
        }
        val timer = launch {
            delay(timeoutMs)
            val b = best
            if (b != null) {
                trySend(FixProgress.Done(b))
            } else {
                trySend(FixProgress.Failed("Could not get your location. Move near a window or outdoors and try again."))
            }
            close()
        }
        awaitClose {
            timer.cancel()
            client.removeLocationUpdates(callback)
        }
    }
}
