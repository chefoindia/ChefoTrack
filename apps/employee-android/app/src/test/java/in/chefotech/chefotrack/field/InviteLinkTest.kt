package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.domain.InviteLink
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class InviteLinkTest {
    private val host = "track.chefo.in"

    @Test
    fun `reads the token of an activation link on the portal`() {
        assertEquals("abcDEF123456_-", InviteLink.token("https://track.chefo.in/activate?token=abcDEF123456_-", host))
        assertEquals("abcdef123456", InviteLink.token("https://TRACK.chefo.in/activate/?utm=wa&token=abcdef123456", host))
        assertEquals("abc def 12345", InviteLink.token("https://track.chefo.in/activate?token=abc%20def%2012345", host))
    }

    @Test
    fun `ignores other hosts, paths, short or missing tokens`() {
        assertNull(InviteLink.token("https://evil.example/activate?token=abcdef123456", host))
        assertNull(InviteLink.token("https://track.chefo.in/reset-password?token=abcdef123456", host))
        assertNull(InviteLink.token("https://track.chefo.in/activate?token=short", host))
        assertNull(InviteLink.token("https://track.chefo.in/activate", host))
        assertNull(InviteLink.token("chefotrack://activate?token=abcdef123456", host))
        assertNull(InviteLink.token(null, host))
        assertNull(InviteLink.token("not a url at all", host))
    }

    @Test
    fun `signs in with company code and employee ID first, then e-mail, then mobile`() {
        assertEquals("ACME" to "EMP001", InviteLink.signIn("ACME", "EMP001", "r@x.in", "9000000000"))
        assertEquals("" to "r@x.in", InviteLink.signIn(null, "EMP001", "r@x.in", "9000000000"))
        assertEquals("" to "9000000000", InviteLink.signIn("ACME", null, null, "9000000000"))
        assertNull(InviteLink.signIn(null, null, null, null))
    }
}
