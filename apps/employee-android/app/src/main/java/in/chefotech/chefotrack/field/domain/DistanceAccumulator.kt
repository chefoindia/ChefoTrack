package `in`.chefotech.chefotrack.field.domain

import kotlinx.serialization.Serializable
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * "Travelled today", counted on the phone from accepted fixes. Persisted (SettingsStore) so it
 * survives restarts; [dayKey] is the attendance's first check-in instant, so it continues after a
 * check-in again the same day and starts from zero on a new day.
 */
@Serializable
data class DistanceState(
    val dayKey: String = "",
    val meters: Double = 0.0,
    /** The anchor: the last point a step was measured from. Null after a (re)start of tracking. */
    val lastLat: Double? = null,
    val lastLng: Double? = null,
    val lastAt: Long = 0,
    /** Consecutive fixes refused for an impossible speed; after a few the anchor itself is suspect. */
    val speedRejects: Int = 0,
) {
    val km: Double get() = meters / 1000.0
}

object DistanceAccumulator {
    const val MAX_ACCURACY_M = 50.0
    const val MIN_STEP_M = 15.0
    const val MAX_SPEED_KMH = 200.0
    private const val MAX_SPEED_REJECTS = 3
    private const val EARTH_RADIUS_M = 6_371_008.8

    fun haversineMeters(lat1: Double, lng1: Double, lat2: Double, lng2: Double): Double {
        val dLat = Math.toRadians(lat2 - lat1)
        val dLng = Math.toRadians(lng2 - lng1)
        val a = sin(dLat / 2).pow(2) + cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * sin(dLng / 2).pow(2)
        return 2 * EARTH_RADIUS_M * asin(sqrt(a.coerceIn(0.0, 1.0)))
    }

    /**
     * Fold one fix into [state]. Only fixes with accuracy ≤ 50 m count; steps shorter than 15 m
     * (GPS jitter) leave the anchor where it is so slow walking still adds up; a step implying more
     * than 200 km/h is a jump and is ignored.
     */
    fun accept(state: DistanceState, dayKey: String, lat: Double, lng: Double, accuracy: Double?, at: Long): DistanceState {
        val base = if (state.dayKey == dayKey) state else DistanceState(dayKey = dayKey)
        if (accuracy == null || accuracy > MAX_ACCURACY_M) return base
        val aLat = base.lastLat
        val aLng = base.lastLng
        if (aLat == null || aLng == null) return base.copy(lastLat = lat, lastLng = lng, lastAt = at, speedRejects = 0)
        val step = haversineMeters(aLat, aLng, lat, lng)
        if (step < MIN_STEP_M) return base
        val seconds = (at - base.lastAt) / 1000.0
        val kmh = if (seconds > 0) step / seconds * 3.6 else Double.POSITIVE_INFINITY
        if (kmh > MAX_SPEED_KMH) {
            val rejects = base.speedRejects + 1
            // The anchor was probably the bad point: start again from here without counting the jump.
            return if (rejects >= MAX_SPEED_REJECTS) base.copy(lastLat = lat, lastLng = lng, lastAt = at, speedRejects = 0)
            else base.copy(speedRejects = rejects)
        }
        return base.copy(meters = base.meters + step, lastLat = lat, lastLng = lng, lastAt = at, speedRejects = 0)
    }

    /** Tracking (re)started: keep the total, forget the anchor so off-duty travel is never counted. */
    fun restart(state: DistanceState, dayKey: String): DistanceState =
        if (state.dayKey == dayKey) state.copy(lastLat = null, lastLng = null, lastAt = 0, speedRejects = 0) else DistanceState(dayKey = dayKey)

    fun label(meters: Double): String = when {
        meters < 1000 -> "${meters.toInt()} m"
        else -> String.format(java.util.Locale.ENGLISH, "%.1f km", meters / 1000.0)
    }
}
