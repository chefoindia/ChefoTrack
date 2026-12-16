package `in`.chefotech.chefotrack.field

import androidx.lifecycle.SavedStateHandle
import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.ApiException
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.OtpRequestResponse
import `in`.chefotech.chefotrack.field.data.api.OtpVerifyResponse
import `in`.chefotech.chefotrack.field.data.api.ResetPasswordResponse
import `in`.chefotech.chefotrack.field.data.repository.PasswordResetGateway
import `in`.chefotech.chefotrack.field.ui.password.ForgotPasswordViewModel
import `in`.chefotech.chefotrack.field.ui.password.ResetStep
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

private class FakeGateway : PasswordResetGateway {
    val requests = mutableListOf<String>()
    val verifies = mutableListOf<Pair<String, String>>()
    val resets = mutableListOf<Pair<String, String>>()
    var requestResult: Result<OtpRequestResponse> = Result.success(OtpRequestResponse(ok = true, resendAfterSeconds = 60, devCode = "4821"))
    var verifyResults = ArrayDeque<Result<OtpVerifyResponse>>()
    var resetResult: Result<ResetPasswordResponse> = Result.success(ResetPasswordResponse(ok = true, role = "employee"))

    override suspend fun requestCode(email: String): Result<OtpRequestResponse> {
        requests += email
        return requestResult
    }

    override suspend fun verifyCode(email: String, code: String): Result<OtpVerifyResponse> {
        verifies += email to code
        return verifyResults.removeFirstOrNull() ?: Result.success(OtpVerifyResponse("reset-token-1"))
    }

    override suspend fun resetPassword(resetToken: String, password: String): Result<ResetPasswordResponse> {
        resets += resetToken to password
        return resetResult
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
class ForgotPasswordViewModelTest {
    private val dispatcher = StandardTestDispatcher()

    @Before
    fun setUp() = Dispatchers.setMain(dispatcher)

    @After
    fun tearDown() = Dispatchers.resetMain()

    private fun vm(gw: FakeGateway, mode: String? = null, email: String? = null) = ForgotPasswordViewModel(
        gw,
        SavedStateHandle(buildMap { mode?.let { put(ForgotPasswordViewModel.ARG_MODE, it) }; email?.let { put(ForgotPasswordViewModel.ARG_EMAIL, it) } }),
    )

    private fun otpError(code: String, details: String = "") =
        Result.failure<OtpVerifyResponse>(ApiErrors.parse(400, """{"error":{"code":"$code","message":"m"$details}}"""))

    /** Advance far enough for requests, but not through the 60 s resend countdown. */
    private fun TestScope.settle() = runCurrent()

    @Test
    fun `arguments pick the mode and prefill the e-mail`() {
        val a = vm(FakeGateway(), ForgotPasswordViewModel.MODE_ACTIVATE, "ravi@example.com")
        assertTrue(a.ui.value.activation)
        assertEquals("ravi@example.com", a.ui.value.email)
        val b = vm(FakeGateway(), ForgotPasswordViewModel.MODE_RESET, "EMP001")
        assertFalse(b.ui.value.activation)
        assertEquals("", b.ui.value.email)
    }

    @Test
    fun `a bad e-mail is refused locally`() = runTest(dispatcher) {
        val gw = FakeGateway()
        val m = vm(gw)
        m.onEmail("not-an-email")
        m.requestCode()
        settle()
        assertNotNull(m.ui.value.emailError)
        assertTrue(gw.requests.isEmpty())
        assertEquals(ResetStep.EMAIL, m.ui.value.step)
    }

    @Test
    fun `happy path from e-mail to done`() = runTest(dispatcher) {
        val gw = FakeGateway()
        val m = vm(gw)
        m.onEmail("Ravi@Example.com")
        m.requestCode()
        settle()
        assertEquals(ResetStep.CODE, m.ui.value.step)
        assertEquals("4821", m.ui.value.devCode)
        assertEquals(60, m.ui.value.resendIn)

        // Pasting the code verifies automatically.
        m.onCode("4821")
        settle()
        assertEquals(listOf("Ravi@Example.com" to "4821"), gw.verifies)
        assertEquals(ResetStep.PASSWORD, m.ui.value.step)

        m.onPassword("short")
        m.onConfirm("short")
        m.submitPassword()
        settle()
        assertNotNull(m.ui.value.passwordError)
        assertTrue(gw.resets.isEmpty())

        m.onPassword("newpass123")
        m.onConfirm("newpass124")
        m.submitPassword()
        settle()
        assertNotNull(m.ui.value.confirmError)

        m.onConfirm("newpass123")
        m.submitPassword()
        settle()
        assertEquals(listOf("reset-token-1" to "newpass123"), gw.resets)
        assertEquals(ResetStep.DONE, m.ui.value.step)
        assertEquals("", m.ui.value.password)
    }

    @Test
    fun `wrong code shows attempts left and clears the boxes`() = runTest(dispatcher) {
        val gw = FakeGateway()
        gw.verifyResults.addLast(otpError(Contract.ErrorCode.OTP_INVALID, ""","details":{"attemptsLeft":3}"""))
        val m = vm(gw)
        m.onEmail("ravi@example.com")
        m.requestCode()
        settle()
        m.onCode("1111")
        settle()
        val u = m.ui.value
        assertEquals(ResetStep.CODE, u.step)
        assertEquals(3, u.attemptsLeft)
        assertEquals("", u.code)
        assertTrue(u.codeError!!.contains("3 tries left"))
        assertFalse(u.codeExpired)
    }

    @Test
    fun `no tries left or expired code asks for a new one`() = runTest(dispatcher) {
        val gw = FakeGateway()
        gw.verifyResults.addLast(otpError(Contract.ErrorCode.OTP_INVALID, ""","details":{"attemptsLeft":0}"""))
        val m = vm(gw)
        m.onEmail("ravi@example.com")
        m.requestCode()
        settle()
        m.onCode("1111")
        settle()
        assertTrue(m.ui.value.codeExpired)
        // Further typing is ignored until a new code is requested.
        m.onCode("2")
        assertEquals("", m.ui.value.code)

        val m2 = vm(FakeGateway().apply { verifyResults.addLast(otpError(Contract.ErrorCode.OTP_EXPIRED)) })
        m2.onEmail("ravi@example.com")
        m2.requestCode()
        settle()
        m2.onCode("1111")
        settle()
        assertTrue(m2.ui.value.codeExpired)
        assertNotNull(m2.ui.value.codeError)
    }

    @Test
    fun `resend waits for the countdown and then requests a fresh code`() = runTest(dispatcher) {
        val gw = FakeGateway()
        gw.verifyResults.addLast(otpError(Contract.ErrorCode.OTP_EXPIRED))
        val m = vm(gw)
        m.onEmail("ravi@example.com")
        m.requestCode()
        settle()
        m.onCode("1111")
        settle()
        assertTrue(m.ui.value.codeExpired)

        m.resend()
        settle()
        assertEquals(1, gw.requests.size)

        advanceTimeBy(30_000)
        runCurrent()
        assertEquals(30, m.ui.value.resendIn)
        advanceTimeBy(31_000)
        runCurrent()
        assertEquals(0, m.ui.value.resendIn)

        m.resend()
        settle()
        assertEquals(2, gw.requests.size)
        assertFalse(m.ui.value.codeExpired)
        assertNull(m.ui.value.codeError)
        assertEquals(60, m.ui.value.resendIn)
    }

    @Test
    fun `network failure on request stays on the e-mail step`() = runTest(dispatcher) {
        val gw = FakeGateway()
        gw.requestResult = Result.failure(ApiException(Contract.ErrorCode.NETWORK, "Cannot reach the ChefoTrack server."))
        val m = vm(gw)
        m.onEmail("ravi@example.com")
        m.requestCode()
        settle()
        assertEquals(ResetStep.EMAIL, m.ui.value.step)
        assertEquals("Cannot reach the ChefoTrack server.", m.ui.value.error)
        assertFalse(m.ui.value.loading)
    }

    @Test
    fun `a refused reset token offers to start again`() = runTest(dispatcher) {
        val gw = FakeGateway()
        gw.resetResult = Result.failure(ApiErrors.parse(400, """{"error":{"code":"TOKEN_INVALID","message":"This link has expired."}}"""))
        val m = vm(gw)
        m.onEmail("ravi@example.com")
        m.requestCode()
        settle()
        m.onCode("4821")
        settle()
        m.onPassword("newpass123")
        m.onConfirm("newpass123")
        m.submitPassword()
        settle()
        assertTrue(m.ui.value.mustRestart)
        assertEquals(ResetStep.PASSWORD, m.ui.value.step)
        m.restart()
        assertEquals(ResetStep.EMAIL, m.ui.value.step)
        assertEquals("ravi@example.com", m.ui.value.email)
    }

    @Test
    fun `back from the code step returns to the e-mail step`() = runTest(dispatcher) {
        val m = vm(FakeGateway())
        assertFalse(m.back())
        m.onEmail("ravi@example.com")
        m.requestCode()
        settle()
        assertTrue(m.back())
        assertEquals(ResetStep.EMAIL, m.ui.value.step)
    }
}
