package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.TodayResponse
import `in`.chefotech.chefotrack.field.domain.PointFactory
import `in`.chefotech.chefotrack.field.util.ServerTimeAnchor
import `in`.chefotech.chefotrack.field.util.TimeFormat
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import retrofit2.HttpException
import retrofit2.Response
import java.io.IOException
import java.time.ZoneId

class ApiErrorAndPointTest {

    @Test
    fun `error envelope is parsed into code, message and details`() {
        val e = ApiErrors.parse(
            400,
            """{"error":{"code":"OUTSIDE_ZONE","message":"You are about 412 m from Head Office. Check in from inside the work zone.","details":{"distance":412,"zone":"Head Office"}}}""",
        )
        assertEquals(Contract.ErrorCode.OUTSIDE_ZONE, e.code)
        assertEquals(400, e.httpStatus)
        assertTrue(e.message.startsWith("You are about 412 m"))
        assertEquals(412.0, e.distanceMeters!!, 0.0)
        assertEquals("Head Office", e.zoneName)
    }

    @Test
    fun `validation details become field errors`() {
        val e = ApiErrors.parse(400, """{"error":{"code":"VALIDATION","message":"reason: too short","details":[{"path":"reason","message":"too short"}]}}""")
        assertEquals(listOf("reason" to "too short"), e.fieldErrors)
    }

    @Test
    fun `unknown keys and missing details are fine`() {
        val e = ApiErrors.parse(409, """{"error":{"code":"ALREADY_CHECKED_IN","message":"You are already checked in.","extra":1},"x":2}""")
        assertEquals(Contract.ErrorCode.ALREADY_CHECKED_IN, e.code)
        assertNull(e.details)
    }

    @Test
    fun `non-json bodies get an honest generic message`() {
        val e = ApiErrors.parse(502, "<html>Bad gateway</html>")
        assertEquals(Contract.ErrorCode.UNKNOWN, e.code)
        assertTrue(e.message.contains("502"))
        assertEquals("Too many attempts. Please wait a moment and try again.", ApiErrors.parse(429, null).message)
    }

    @Test
    fun `retrofit and io exceptions are mapped`() {
        val http = HttpException(Response.error<Any>(429, """{"error":{"code":"ACCOUNT_LOCKED","message":"Too many attempts. Try again after 15 minutes."}}""".toResponseBody("application/json".toMediaType())))
        val e = ApiErrors.from(http)
        assertEquals(Contract.ErrorCode.ACCOUNT_LOCKED, e.code)
        assertEquals("Too many attempts. Try again after 15 minutes.", e.message)
        val n = ApiErrors.from(IOException("timeout"))
        assertTrue(n.isNetwork)
    }

    @Test
    fun `today response parses with defaults and ignores unknown fields`() {
        val t = ApiErrors.json.decodeFromString(
            TodayResponse.serializer(),
            """{"serverTime":"2026-12-15T04:30:00.000Z","timezone":"Asia/Kolkata","date":"2026-12-15","shift":null,"attendance":null,
               "breaks":[],"trackingSession":null,"tracking":{"movingIntervalSec":20,"heartbeatIntervalSec":60,"newKnob":true},
               "breakTypes":["lunch","tea"],"breakAllowanceMinutes":60,"requireLocation":true,"requireGeofence":true,"consentAccepted":false,"future":"x"}""",
        )
        assertEquals(20, t.tracking.movingIntervalSec)
        assertEquals(240, t.tracking.stationaryIntervalSec) // default kept
        assertEquals(listOf("lunch", "tea"), t.breakTypes)
    }

    @Test
    fun `points are sanitised to what the server schema accepts`() {
        val p = PointFactory.create(
            lat = 20.0, lng = 85.0, accuracy = 1e9, speed = -1.0, bearing = 365.0, altitude = 99_999.0, battery = 150,
            network = "x".repeat(40), provider = "fused", isMock = true, trackingState = "moving", fixTimeMillis = 1_765_771_200_000,
            zone = ZoneId.of("Asia/Kolkata"),
        )!!
        assertNull(p.accuracy)
        assertNull(p.speed)
        assertEquals(5.0, p.bearing!!, 1e-9)
        assertNull(p.altitude)
        assertNull(p.battery)
        assertEquals(20, p.network!!.length)
        assertTrue(p.isMock)
        assertTrue(p.clientId.length >= 8)
        assertEquals("2025-12-15T09:30:00.000+05:30", p.deviceTime)
        assertNull(PointFactory.create(95.0, 85.0, null, null, null, null, null, null, null, false, null, 0))
    }

    @Test
    fun `server clock keeps ticking from the anchor, independent of the phone clock`() {
        val a = ServerTimeAnchor(serverMillis = 1_000_000, elapsedAtSync = 50_000)
        assertEquals(1_010_000, a.nowMillis(60_000))
        assertEquals(1_000_000, a.nowMillis(40_000)) // never goes backwards before the anchor
        assertNotNull(TimeFormat.parseInstant("2026-12-15T04:30:00.000Z"))
        assertNotNull(TimeFormat.parseInstant("2026-12-15T10:00:00+05:30"))
        assertEquals("7h 32m", TimeFormat.minutes(452))
        assertEquals("02:05:09", TimeFormat.hms(7509))
    }
}
