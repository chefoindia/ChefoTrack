package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.LoginResponse
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/**
 * The sign-in reply once sent `employee.supervisorUserId` as a bare id string while the app expected
 * `{_id, name}`, and every sign-in for an employee with a supervisor failed with a JSON error.
 * Found on a real phone, 16 Dec 2026. References must decode in either shape.
 */
class LoginResponseDecodingTest {
    private fun decode(employee: String) = ApiErrors.json.decodeFromString(
        LoginResponse.serializer(),
        """{"accessToken":"a","refreshToken":"r","employee":$employee}""",
    ).employee!!

    @Test fun bareIdReferencesDecode() {
        val e = decode("""{"_id":"e1","code":"E1","name":"R","departmentId":null,"supervisorUserId":"6b22911d54769f3872350f11","shiftId":"s1","zoneIds":["z1","z2"]}""")
        assertEquals("6b22911d54769f3872350f11", e.supervisorUserId!!.id)
        assertNull(e.supervisorUserId!!.name)
        assertEquals("s1", e.shiftId!!.id)
        assertEquals(listOf("z1", "z2"), e.zoneIds.map { it.id })
    }

    @Test fun populatedReferencesStillDecode() {
        val e = decode("""{"_id":"e1","code":"E1","name":"R","supervisorUserId":{"_id":"u1","name":"Boss","email":"b@x.test","role":"supervisor"},"shiftId":{"_id":"s1","name":"Day","start":"09:00","end":"18:00"},"zoneIds":[{"_id":"z1","name":"Office","type":"circle"}]}""")
        assertEquals("Boss", e.supervisorUserId!!.name)
        assertEquals("09:00", e.shiftId!!.start)
        assertEquals("Office", e.zoneIds.single().name)
    }
}
