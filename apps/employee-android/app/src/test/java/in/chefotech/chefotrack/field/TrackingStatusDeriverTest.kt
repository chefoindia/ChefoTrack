package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.domain.DeviceFacts
import `in`.chefotech.chefotrack.field.domain.LocalFacts
import `in`.chefotech.chefotrack.field.domain.LocationAccess
import `in`.chefotech.chefotrack.field.domain.ProblemKind
import `in`.chefotech.chefotrack.field.domain.TrackingPhase
import `in`.chefotech.chefotrack.field.domain.TrackingStatusDeriver
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class TrackingStatusDeriverTest {
    private val now = 1_800_000_000_000L
    private val goodDevice = DeviceFacts(
        locationAccess = LocationAccess.PRECISE, backgroundGranted = true, gpsEnabled = true, batteryOptimized = false,
        notificationsGranted = true, serviceRunning = true, batteryPercent = 77, network = "wifi", online = true,
    )
    private val checkedIn = LocalFacts(
        signedIn = true, checkedIn = true, onBreak = false, trackDuringBreaks = true, lastFixAt = now - 30_000,
        lastSyncAt = now - 60_000, pendingUploads = 0, mockDetectedAt = 0, staleAfterMillis = 600_000, now = now,
    )

    @Test
    fun `everything fine while checked in is live`() {
        val s = TrackingStatusDeriver.derive(goodDevice, checkedIn)
        assertEquals(TrackingPhase.LIVE, s.phase)
        assertTrue(s.problems.isEmpty())
        assertNull(s.stopReason)
    }

    @Test
    fun `not checked in is off and never reports a stop`() {
        val s = TrackingStatusDeriver.derive(goodDevice.copy(serviceRunning = false, gpsEnabled = false), checkedIn.copy(checkedIn = false))
        assertEquals(TrackingPhase.OFF, s.phase)
        assertNull(s.stopReason)
        assertTrue(s.problems.any { it.kind == ProblemKind.GPS_OFF }) // still shown so it can be fixed before check-in
    }

    @Test
    fun `revoked permission interrupts tracking with the matching reason`() {
        val s = TrackingStatusDeriver.derive(goodDevice.copy(locationAccess = LocationAccess.DENIED, backgroundGranted = false), checkedIn)
        assertEquals(TrackingPhase.INTERRUPTED, s.phase)
        assertEquals(Contract.StopReason.LOCATION_PERMISSION_REVOKED, s.stopReason)
        assertEquals(ProblemKind.LOCATION_DENIED, s.blocking.first().kind)
        assertEquals("denied", s.diagnostics("1.0.0").locationPermission)
    }

    @Test
    fun `gps off is reported as gps_disabled`() {
        val s = TrackingStatusDeriver.derive(goodDevice.copy(gpsEnabled = false), checkedIn)
        assertEquals(TrackingPhase.INTERRUPTED, s.phase)
        assertEquals(Contract.StopReason.GPS_DISABLED, s.stopReason)
        assertEquals(false, s.diagnostics("1").gpsEnabled)
    }

    @Test
    fun `service killed while checked in is service_stopped`() {
        val s = TrackingStatusDeriver.derive(goodDevice.copy(serviceRunning = false), checkedIn)
        assertEquals(TrackingPhase.INTERRUPTED, s.phase)
        assertEquals(Contract.StopReason.SERVICE_STOPPED, s.stopReason)
        assertTrue(s.blocking.any { it.kind == ProblemKind.SERVICE_NOT_RUNNING })
    }

    @Test
    fun `missing background permission blocks but is not a stop reason (heartbeat carries it)`() {
        val s = TrackingStatusDeriver.derive(goodDevice.copy(backgroundGranted = false), checkedIn)
        assertEquals(TrackingPhase.INTERRUPTED, s.phase)
        assertNull(s.stopReason)
        assertEquals(false, s.diagnostics("1").backgroundPermission)
    }

    @Test
    fun `approximate location, battery optimisation and notifications are warnings only`() {
        val s = TrackingStatusDeriver.derive(
            goodDevice.copy(locationAccess = LocationAccess.APPROXIMATE, batteryOptimized = true, notificationsGranted = false),
            checkedIn,
        )
        assertEquals(TrackingPhase.LIVE, s.phase)
        assertEquals(3, s.warnings.size)
        assertTrue(s.blocking.isEmpty())
        val d = s.diagnostics("1")
        assertEquals("approximate", d.locationPermission)
        assertEquals(true, d.batteryOptimized)
        assertEquals(false, d.notificationPermission)
    }

    @Test
    fun `break without break tracking is paused, not interrupted`() {
        val s = TrackingStatusDeriver.derive(goodDevice, checkedIn.copy(onBreak = true, trackDuringBreaks = false, lastFixAt = now - 3_600_000))
        assertEquals(TrackingPhase.PAUSED_FOR_BREAK, s.phase)
        assertFalse(s.problems.any { it.kind == ProblemKind.NO_RECENT_FIX })
    }

    @Test
    fun `stale fixes, offline backlog and mock locations warn`() {
        val s = TrackingStatusDeriver.derive(
            goodDevice.copy(online = false),
            checkedIn.copy(lastFixAt = now - 3_600_000, pendingUploads = 42, mockDetectedAt = now - 60_000),
        )
        val kinds = s.warnings.map { it.kind }.toSet()
        assertTrue(ProblemKind.NO_RECENT_FIX in kinds)
        assertTrue(ProblemKind.OFFLINE_BACKLOG in kinds)
        assertTrue(ProblemKind.MOCK_LOCATION in kinds)
        assertEquals(42, s.diagnostics("1").pendingUploads)
    }

    @Test
    fun `diagnostics carry real values within server limits`() {
        val d = TrackingStatusDeriver.derive(goodDevice.copy(network = "a-very-long-network-name-here"), checkedIn).diagnostics("1.0.0-really-long-version-string-x")
        assertEquals(20, d.network!!.length)
        assertTrue(d.appVersion!!.length <= 30)
        assertEquals(77, d.battery)
        assertEquals(true, d.serviceRunning)
    }

    @Test
    fun `tracking switched off by the company is never interrupted`() {
        val off = checkedIn.copy(trackingEnabled = false)
        val s = TrackingStatusDeriver.derive(goodDevice.copy(serviceRunning = false, backgroundGranted = false, batteryOptimized = true), off)
        assertEquals(TrackingPhase.OFF, s.phase)
        assertEquals(null, s.stopReason)
        assertTrue(s.blocking.isEmpty())
        assertTrue(ProblemKind.BACKGROUND_DENIED !in s.problems.map { it.kind })
    }
}
