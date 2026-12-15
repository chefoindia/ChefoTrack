package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.data.api.TrackingConfig
import `in`.chefotech.chefotrack.field.domain.AdaptiveIntervalPolicy
import `in`.chefotech.chefotrack.field.domain.Fix
import `in`.chefotech.chefotrack.field.domain.MovementMode
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AdaptiveIntervalPolicyTest {
    private val cfg = TrackingConfig(movingIntervalSec = 30, lowMovementIntervalSec = 90, stationaryIntervalSec = 240, distanceFilterMeters = 25)

    /** ~1 m of latitude in degrees. */
    private val m = 1.0 / 111_195.0

    private fun fix(northMeters: Double, tSec: Long, speed: Double? = null, acc: Double = 8.0) =
        Fix(lat = 20.0 + northMeters * m, lng = 85.0, accuracy = acc, speed = speed, timeMillis = tSec * 1000)

    @Test
    fun `fast movement uses the moving interval with high accuracy`() {
        val p = AdaptiveIntervalPolicy(cfg)
        p.onFix(fix(0.0, 0))
        val d = p.onFix(fix(300.0, 30, speed = 10.0))
        assertEquals(MovementMode.MOVING, d.mode)
        val spec = p.spec()
        assertEquals(30_000L, spec.intervalMillis)
        assertTrue(spec.highAccuracy)
    }

    @Test
    fun `pace alone (no speed reported) counts as moving`() {
        val p = AdaptiveIntervalPolicy(cfg)
        p.onFix(fix(0.0, 0))
        assertEquals(MovementMode.MOVING, p.onFix(fix(100.0, 30, speed = null)).mode) // 3.3 m/s
    }

    @Test
    fun `slow displacement above the filter is low movement`() {
        val p = AdaptiveIntervalPolicy(cfg)
        p.onFix(fix(0.0, 0))
        val d = p.onFix(fix(30.0, 90, speed = 0.3)) // 0.33 m/s, 30 m
        assertEquals(MovementMode.LOW_MOVEMENT, d.mode)
        assertTrue(d.modeChanged)
        assertEquals(90_000L, p.spec().intervalMillis)
    }

    @Test
    fun `three still readings switch to stationary with balanced power`() {
        val p = AdaptiveIntervalPolicy(cfg)
        p.onFix(fix(0.0, 0))
        val modes = (1..3).map { p.onFix(fix(2.0 * it, it * 30L, speed = 0.0)).mode }
        assertEquals(listOf(MovementMode.LOW_MOVEMENT, MovementMode.LOW_MOVEMENT, MovementMode.STATIONARY), modes)
        val spec = p.spec()
        assertEquals(240_000L, spec.intervalMillis)
        assertFalse(spec.highAccuracy)
    }

    @Test
    fun `jitter within the fix accuracy is not movement`() {
        val p = AdaptiveIntervalPolicy(cfg)
        p.onFix(fix(0.0, 0, acc = 60.0))
        repeat(3) { p.onFix(fix(if (it % 2 == 0) 40.0 else 0.0, (it + 1) * 30L, speed = 0.0, acc = 60.0)) }
        assertEquals(MovementMode.STATIONARY, p.mode)
    }

    @Test
    fun `moving again after being stationary goes straight back to moving`() {
        val p = AdaptiveIntervalPolicy(cfg)
        p.onFix(fix(0.0, 0))
        repeat(3) { p.onFix(fix(0.0, (it + 1) * 240L, speed = 0.0)) }
        assertEquals(MovementMode.STATIONARY, p.mode)
        val d = p.onFix(fix(500.0, 1000, speed = 8.0))
        assertEquals(MovementMode.MOVING, d.mode)
        assertTrue(d.modeChanged)
    }

    @Test
    fun `distance filter skips small moves but keeps a still-here point per stationary interval`() {
        val p = AdaptiveIntervalPolicy(cfg)
        assertTrue("first fix is always recorded", p.onFix(fix(0.0, 0)).record)
        assertFalse("10 m < 25 m filter", p.onFix(fix(10.0, 30, speed = 0.0)).record)
        assertTrue("moved 40 m from the last recorded fix", p.onFix(fix(40.0, 60, speed = 0.0)).record)
        assertFalse(p.onFix(fix(41.0, 120, speed = 0.0)).record)
        assertTrue("240 s since the last recorded point", p.onFix(fix(41.0, 300, speed = 0.0)).record)
    }

    @Test
    fun `server config changes are picked up`() {
        val p = AdaptiveIntervalPolicy(cfg)
        assertTrue(p.updateConfig(cfg.copy(movingIntervalSec = 15)))
        assertFalse(p.updateConfig(cfg.copy(movingIntervalSec = 15)))
        assertEquals(15_000L, p.spec().intervalMillis)
    }

    @Test
    fun `intervals never go below the floor`() {
        val p = AdaptiveIntervalPolicy(cfg.copy(movingIntervalSec = 0))
        assertEquals(AdaptiveIntervalPolicy.MIN_INTERVAL_SEC * 1000L, p.spec().intervalMillis)
    }

    @Test
    fun `haversine is about right`() {
        val d = AdaptiveIntervalPolicy.distanceMeters(20.2961, 85.8245, 20.3061, 85.8245)
        assertEquals(1112.0, d, 5.0)
    }
}
