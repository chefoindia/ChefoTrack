package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.ConsentRequest
import `in`.chefotech.chefotrack.field.data.api.DeviceInfo
import `in`.chefotech.chefotrack.field.data.api.LoginRequest
import `in`.chefotech.chefotrack.field.data.api.SupportRequestBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/**
 * Request bodies must carry their default-valued fields. Without them the server falls back to its
 * own defaults: a login without platform counts as "web" and is refused for employees, and a consent
 * without accepted=true fails validation. Found on a real phone, 15 Dec 2026.
 */
class RequestEncodingTest {
    private fun encode(s: String) = ApiErrors.json.parseToJsonElement(s).jsonObject

    @Test fun loginSendsPlatformAndroid() {
        val body = encode(ApiErrors.json.encodeToString(LoginRequest.serializer(), LoginRequest("a@b.test", "x", deviceId = "d", device = DeviceInfo())))
        assertEquals("android", body["platform"]!!.jsonPrimitive.content)
        assertFalse("nulls stay omitted", body.containsKey("companyCode"))
    }

    @Test fun consentSendsAcceptedTrue() {
        val body = encode(ApiErrors.json.encodeToString(ConsentRequest.serializer(), ConsentRequest(noticeVersion = "1")))
        assertEquals("true", body["accepted"]!!.jsonPrimitive.content)
    }

    @Test fun supportSendsKind() {
        val body = encode(ApiErrors.json.encodeToString(SupportRequestBody.serializer(), SupportRequestBody("Help", "Message")))
        assertEquals("general", body["kind"]!!.jsonPrimitive.content)
    }
}
