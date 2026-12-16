package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.domain.DistanceAccumulator
import `in`.chefotech.chefotrack.field.domain.DistanceState
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DistanceAccumulatorTest {
    private val key = "2026-12-15T04:00:00Z"
    // ~111.2 m per 0.001 degree of latitude.
    private val lat0 = 20.0
    private val lng0 = 85.0

    private fun step(s: DistanceState, dLat: Double, accuracy: Double? = 10.0, at: Long, k: String = key) =
        DistanceAccumulator.accept(s, k, lat0 + dLat, lng0, accuracy, at)

    @Test
    fun haversineMatchesKnownDistance() {
        // One degree of latitude is ~111.2 km.
        assertEquals(111_195.0, DistanceAccumulator.haversineMeters(0.0, 0.0, 1.0, 0.0), 50.0)
    }

    @Test
    fun firstFixOnlySetsTheAnchor() {
        val s = step(DistanceState(), 0.0, at = 0)
        assertEquals(0.0, s.meters, 0.0)
        assertEquals(lat0, s.lastLat!!, 0.0)
    }

    @Test
    fun countsWalkingAndIgnoresJitter() {
        var s = step(DistanceState(), 0.0, at = 0)
        // 5 m jitter: ignored, anchor stays.
        s = step(s, 0.000045, at = 10_000)
        assertEquals(0.0, s.meters, 0.0)
        assertEquals(lat0, s.lastLat!!, 0.0)
        // 111 m in a minute: counted.
        s = step(s, 0.001, at = 60_000)
        assertEquals(111.2, s.meters, 1.0)
        // Slow drift adds up once 15 m from the anchor.
        s = step(s, 0.00110, at = 90_000) // 11 m
        assertEquals(111.2, s.meters, 1.0)
        s = step(s, 0.00125, at = 120_000) // 27.8 m from anchor
        assertEquals(139.0, s.meters, 1.0)
    }

    @Test
    fun poorAccuracyIsIgnored() {
        var s = step(DistanceState(), 0.0, at = 0)
        s = step(s, 0.01, accuracy = 80.0, at = 60_000)
        assertEquals(0.0, s.meters, 0.0)
        s = step(s, 0.01, accuracy = null, at = 60_000)
        assertEquals(0.0, s.meters, 0.0)
        s = step(s, 0.001, accuracy = 50.0, at = 120_000) // exactly 50 m accuracy counts
        assertEquals(111.2, s.meters, 1.0)
    }

    @Test
    fun impossibleJumpIsIgnoredThenReanchored() {
        var s = step(DistanceState(), 0.0, at = 0)
        // 11 km in 10 s = ~4000 km/h.
        s = step(s, 0.1, at = 10_000)
        assertEquals(0.0, s.meters, 0.0)
        assertEquals(lat0, s.lastLat!!, 0.0)
        s = step(s, 0.1, at = 20_000)
        s = step(s, 0.1, at = 30_000)
        // After three refusals the anchor moves without counting the jump.
        assertEquals(0.0, s.meters, 0.0)
        assertEquals(lat0 + 0.1, s.lastLat!!, 1e-9)
        // A car at 100 km/h counts: 1.1 km in 40 s ≈ 100 km/h.
        s = step(s, 0.11, at = 70_000)
        assertEquals(1112.0, s.meters, 5.0)
    }

    @Test
    fun newDayStartsFromZeroAndRestartForgetsTheAnchor() {
        var s = step(DistanceState(), 0.0, at = 0)
        s = step(s, 0.001, at = 60_000)
        assertEquals(111.2, s.meters, 1.0)
        val restarted = DistanceAccumulator.restart(s, key)
        assertEquals(111.2, restarted.meters, 1.0)
        assertNull(restarted.lastLat)
        // Off-duty travel between check-out and check-in again is not counted.
        val back = step(restarted, 0.05, at = 3_600_000)
        assertEquals(111.2, back.meters, 1.0)
        val tomorrow = step(back, 0.051, at = 90_000_000, k = "2026-12-16T04:00:00Z")
        assertEquals(0.0, tomorrow.meters, 0.0)
        assertEquals("2026-12-16T04:00:00Z", tomorrow.dayKey)
    }

    @Test
    fun labels() {
        assertEquals("850 m", DistanceAccumulator.label(850.4))
        assertEquals("3.4 km", DistanceAccumulator.label(3_420.0))
    }
}
