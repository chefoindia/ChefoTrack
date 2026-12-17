package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.MyRouteResponse
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** The home map's route, exactly as GET /me/route sends it. */
class MyRouteDecodingTest {
    @Test
    fun decodesSegmentsAndIgnoresExtraFields() {
        val body = """
            {"date":"2026-12-16","snapped":true,"distanceMeters":7790.4,
             "segments":[[[20.3545,85.8195],[20.35,85.82]],[[20.31,85.82],[20.3035,85.8204],[20.303,85.821]]],
             "start":{"lat":20.3545,"lng":85.8195,"t":"2026-12-16T04:30:00.000Z"},
             "stops":[{"lat":20.31,"lng":85.82,"from":"x","to":"y","minutes":22,"address":"Lagoon Rd, Bhubaneswar"}]}
        """.trimIndent()
        val r = ApiErrors.json.decodeFromString(MyRouteResponse.serializer(), body)
        assertTrue(r.snapped)
        assertEquals(2, r.segments.size)
        assertEquals(3, r.segments[1].size)
        assertEquals(85.8204, r.segments[1][1][1], 1e-9)
    }

    @Test
    fun emptyDay() {
        val r = ApiErrors.json.decodeFromString(MyRouteResponse.serializer(), """{"date":"2026-12-17","snapped":false,"distanceMeters":0,"segments":[],"start":null,"stops":[]}""")
        assertTrue(r.segments.isEmpty())
    }
}
