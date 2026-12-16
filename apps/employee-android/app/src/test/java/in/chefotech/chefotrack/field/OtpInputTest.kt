package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.domain.EmailShape
import `in`.chefotech.chefotrack.field.domain.OtpInput
import `in`.chefotech.chefotrack.field.domain.PasswordRule
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class OtpInputTest {

    @Test
    fun `typing one digit at a time advances`() {
        var code = ""
        for (c in "4821") code = OtpInput.next(code, code + c)
        assertEquals("4821", code)
        assertTrue(OtpInput.isComplete(code))
    }

    @Test
    fun `non-digits are dropped`() {
        assertEquals("1", OtpInput.next("", "a1"))
        assertEquals("12", OtpInput.next("1", "1 2"))
        assertEquals("", OtpInput.next("", "-"))
    }

    @Test
    fun `backspace removes the last digit`() {
        assertEquals("12", OtpInput.next("123", "12"))
        assertEquals("", OtpInput.next("1", ""))
    }

    @Test
    fun `a fifth digit is ignored`() {
        assertEquals("1234", OtpInput.next("1234", "12345"))
    }

    @Test
    fun `pasting a whole code fills every box`() {
        assertEquals("1234", OtpInput.next("", "1234"))
        assertEquals("1234", OtpInput.next("", " 12-34 "))
        assertEquals("1234", OtpInput.next("", "Your ChefoTrack code is 1234."))
    }

    @Test
    fun `pasting a code into a part-filled field replaces it`() {
        assertEquals("5678", OtpInput.next("12", "125678"))
        assertEquals("5678", OtpInput.next("12", "567812"))
        assertEquals("5678", OtpInput.next("123", "1256783"))
    }

    @Test
    fun `pasting text with more digits keeps the first four of the pasted part`() {
        assertEquals("1234", OtpInput.next("", "Code 1234, valid 10 minutes"))
    }

    @Test
    fun `a short paste is appended`() {
        assertEquals("1256", OtpInput.next("12", "1256"))
        assertEquals("125", OtpInput.next("12", "125"))
    }

    @Test
    fun `completeness and focus`() {
        assertFalse(OtpInput.isComplete("123"))
        assertFalse(OtpInput.isComplete("12a4"))
        assertEquals(0, OtpInput.focusIndex(""))
        assertEquals(2, OtpInput.focusIndex("12"))
        assertEquals(3, OtpInput.focusIndex("1234"))
    }

    @Test
    fun `password rule matches the server`() {
        assertNotNull(PasswordRule.problem("abc1"))
        assertNotNull(PasswordRule.problem("abcdefgh"))
        assertNotNull(PasswordRule.problem("12345678"))
        assertNull(PasswordRule.problem("abcdefg1"))
    }

    @Test
    fun `e-mail shape`() {
        assertTrue(EmailShape.looksValid(" ravi@example.com "))
        assertFalse(EmailShape.looksValid("ravi@example"))
        assertFalse(EmailShape.looksValid("EMP001"))
    }
}
