package `in`.chefotech.chefotrack.field.domain

import `in`.chefotech.chefotrack.field.data.api.TrackingConfig
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

enum class MovementMode { MOVING, LOW_MOVEMENT, STATIONARY }

/** What to ask FusedLocationProvider for. */
data class RequestSpec(
    val mode: MovementMode,
    val intervalMillis: Long,
    val highAccuracy: Boolean,
)

data class Fix(
    val lat: Double,
    val lng: Double,
    val accuracy: Double?,
    val speed: Double?,
    val timeMillis: Long,
)

data class FixDecision(
    /** Store this fix in the upload queue. */
    val record: Boolean,
    val mode: MovementMode,
    /** The request interval / priority must change (re-subscribe to location updates). */
    val modeChanged: Boolean,
)

/**
 * Adaptive sampling, driven by the server's tracking config:
 *  - moving (speed > [movingSpeedMps], or covering ground at that pace) → movingIntervalSec, high accuracy
 *  - low movement (displacement above the distance filter / slow speed) → lowMovementIntervalSec, high accuracy
 *  - stationary (no movement for [stillReadingsForStationary] readings) → stationaryIntervalSec, balanced power
 *
 * distanceFilterMeters is applied here rather than in the provider request: a provider-side
 * distance filter would stop delivering fixes while still, and then stillness could never be
 * detected. A fix is recorded when it moved at least the filter (beyond its own accuracy) from the
 * last recorded fix, or when a stationary interval has passed (so the employer sees a fresh
 * "still here" point instead of a stale one).
 */
class AdaptiveIntervalPolicy(
    config: TrackingConfig = TrackingConfig(),
    private val movingSpeedMps: Double = 1.5,
    private val slowSpeedMps: Double = 0.5,
    private val stillReadingsForStationary: Int = 3,
) {
    var config: TrackingConfig = config
        private set

    var mode: MovementMode = MovementMode.MOVING
        private set

    private var previous: Fix? = null
    private var lastRecorded: Fix? = null
    private var stillCount = 0

    fun updateConfig(newConfig: TrackingConfig): Boolean {
        val changed = newConfig != config
        config = newConfig
        return changed
    }

    fun spec(): RequestSpec = specFor(mode)

    fun specFor(m: MovementMode): RequestSpec {
        val sec = when (m) {
            MovementMode.MOVING -> config.movingIntervalSec
            MovementMode.LOW_MOVEMENT -> config.lowMovementIntervalSec
            MovementMode.STATIONARY -> config.stationaryIntervalSec
        }.coerceAtLeast(MIN_INTERVAL_SEC)
        return RequestSpec(m, sec * 1000L, highAccuracy = m != MovementMode.STATIONARY)
    }

    fun onFix(fix: Fix): FixDecision {
        val prev = previous
        val before = mode
        val filter = config.distanceFilterMeters.coerceAtLeast(1).toDouble()

        if (prev == null) {
            mode = MovementMode.MOVING
        } else {
            val dist = distanceMeters(prev.lat, prev.lng, fix.lat, fix.lng)
            val elapsedSec = ((fix.timeMillis - prev.timeMillis) / 1000.0).coerceAtLeast(1.0)
            // Movement smaller than the fixes' own uncertainty is GPS jitter, not movement.
            val noise = max(filter, max(fix.accuracy ?: 0.0, prev.accuracy ?: 0.0))
            val moved = dist >= noise
            val pace = if (moved) dist / elapsedSec else 0.0
            val speed = fix.speed ?: 0.0
            when {
                speed > movingSpeedMps || pace > movingSpeedMps -> {
                    mode = MovementMode.MOVING
                    stillCount = 0
                }
                moved || speed > slowSpeedMps -> {
                    mode = MovementMode.LOW_MOVEMENT
                    stillCount = 0
                }
                else -> {
                    stillCount++
                    mode = when {
                        stillCount >= stillReadingsForStationary -> MovementMode.STATIONARY
                        mode == MovementMode.MOVING -> MovementMode.LOW_MOVEMENT
                        else -> mode
                    }
                }
            }
        }
        previous = fix

        val last = lastRecorded
        val record = when {
            last == null -> true
            distanceMeters(last.lat, last.lng, fix.lat, fix.lng) >= max(filter, fix.accuracy ?: 0.0) -> true
            // A "still here" point at least once per stationary interval (5 s tolerance for scheduling jitter).
            fix.timeMillis - last.timeMillis >= config.stationaryIntervalSec * 1000L - 5_000L -> true
            else -> false
        }
        if (record) lastRecorded = fix
        return FixDecision(record, mode, modeChanged = mode != before)
    }

    fun reset() {
        previous = null
        lastRecorded = null
        stillCount = 0
        mode = MovementMode.MOVING
    }

    companion object {
        const val MIN_INTERVAL_SEC = 5

        /** Great-circle distance (haversine), metres. */
        fun distanceMeters(lat1: Double, lng1: Double, lat2: Double, lng2: Double): Double {
            val r = 6_371_000.0
            val dLat = Math.toRadians(lat2 - lat1)
            val dLng = Math.toRadians(lng2 - lng1)
            val a = sin(dLat / 2).pow(2) + cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * sin(dLng / 2).pow(2)
            return 2 * r * asin(sqrt(a.coerceIn(0.0, 1.0)))
        }
    }
}
