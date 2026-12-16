package `in`.chefotech.chefotrack.field.ui.password

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.api.ApiException
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.repository.PasswordResetGateway
import `in`.chefotech.chefotrack.field.domain.EmailShape
import `in`.chefotech.chefotrack.field.domain.OtpInput
import `in`.chefotech.chefotrack.field.domain.PasswordRule
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

enum class ResetStep { EMAIL, CODE, PASSWORD, DONE }

data class ResetUi(
    /** true: "First time? Set your password" (invited account). Same API, different words. */
    val activation: Boolean = false,
    val step: ResetStep = ResetStep.EMAIL,
    val loading: Boolean = false,
    val email: String = "",
    val emailError: String? = null,
    val code: String = "",
    val codeError: String? = null,
    val attemptsLeft: Int? = null,
    /** The code is dead (expired, used or too many tries): only "Send a new code" helps. */
    val codeExpired: Boolean = false,
    /** Seconds until "Resend" is allowed. */
    val resendIn: Int = 0,
    /** Development servers return the code; shown only in debug builds. */
    val devCode: String? = null,
    val password: String = "",
    val confirm: String = "",
    val passwordError: String? = null,
    val confirmError: String? = null,
    /** General problem (network, server), shown as a banner. */
    val error: String? = null,
    /** The reset token was refused: the user has to start again from the e-mail step. */
    val mustRestart: Boolean = false,
    val info: String? = null,
)

/**
 * Forgot password / first-time activation (documentation/AUTH_OTP_AND_SOPS.md §1):
 * EMAIL --request--> CODE --verify--> PASSWORD --reset--> DONE.
 */
@HiltViewModel
class ForgotPasswordViewModel @Inject constructor(
    private val gateway: PasswordResetGateway,
    savedState: SavedStateHandle,
) : ViewModel() {
    private val _ui = MutableStateFlow(
        ResetUi(
            activation = savedState.get<String>(ARG_MODE) == MODE_ACTIVATE,
            email = savedState.get<String>(ARG_EMAIL)?.trim()?.takeIf { "@" in it } ?: "",
        ),
    )
    val ui: StateFlow<ResetUi> = _ui

    private var resetToken: String? = null
    private var countdown: Job? = null

    fun onEmail(v: String) = _ui.update { it.copy(email = v.trim(), emailError = null, error = null) }

    /** Step 1. Always answered 200 by the server (no account enumeration). */
    fun requestCode() {
        val u = _ui.value
        if (u.loading) return
        if (!EmailShape.looksValid(u.email)) {
            _ui.update { it.copy(emailError = "Enter the e-mail address your employer has for you.") }
            return
        }
        _ui.update { it.copy(loading = true, error = null, emailError = null) }
        viewModelScope.launch {
            gateway.requestCode(u.email)
                .onSuccess { r ->
                    _ui.update {
                        it.copy(
                            loading = false,
                            step = ResetStep.CODE,
                            code = "",
                            codeError = null,
                            attemptsLeft = null,
                            codeExpired = false,
                            devCode = r.devCode,
                            info = "If ${u.email} belongs to a ChefoTrack account, a 4-digit code is on its way. It is valid for ${minutes(r.expiresInSeconds)}.",
                        )
                    }
                    startCountdown(r.resendAfterSeconds)
                }
                .onFailure { t -> _ui.update { it.copy(loading = false, error = t.message ?: "Could not send the code.") } }
        }
    }

    /** Text field change: digits only, max 4; verifies automatically once all four are in. */
    fun onCode(raw: String) {
        val u = _ui.value
        if (u.loading || u.codeExpired) return
        val code = OtpInput.next(u.code, raw)
        _ui.update { it.copy(code = code, codeError = null, error = null) }
        if (OtpInput.isComplete(code) && code != u.code) verify()
    }

    /** Step 2. */
    fun verify() {
        val u = _ui.value
        if (u.loading || u.codeExpired) return
        if (!OtpInput.isComplete(u.code)) {
            _ui.update { it.copy(codeError = "Enter all ${OtpInput.LENGTH} digits.") }
            return
        }
        _ui.update { it.copy(loading = true, codeError = null, error = null) }
        viewModelScope.launch {
            gateway.verifyCode(u.email, u.code)
                .onSuccess { r ->
                    resetToken = r.resetToken
                    _ui.update { it.copy(loading = false, step = ResetStep.PASSWORD, info = null, devCode = null) }
                }
                .onFailure { t ->
                    val e = t as? ApiException
                    when (e?.code) {
                        Contract.ErrorCode.OTP_INVALID -> {
                            val left = e.attemptsLeft
                            _ui.update {
                                it.copy(
                                    loading = false,
                                    code = "",
                                    attemptsLeft = left,
                                    codeExpired = left == 0,
                                    codeError = when (left) {
                                        null -> "That code is not right. Check the e-mail and try again."
                                        0 -> "That code is not right, and no tries are left. Send a new code."
                                        1 -> "That code is not right. 1 try left."
                                        else -> "That code is not right. $left tries left."
                                    },
                                )
                            }
                        }
                        Contract.ErrorCode.OTP_EXPIRED -> _ui.update {
                            it.copy(
                                loading = false,
                                code = "",
                                codeExpired = true,
                                codeError = "This code has expired or was used too many times. Send a new code.",
                            )
                        }
                        else -> _ui.update { it.copy(loading = false, error = t.message ?: "Could not check the code.") }
                    }
                }
        }
    }

    /** "Send a new code" (also after OTP_EXPIRED). Kills the previous code on the server. */
    fun resend() {
        val u = _ui.value
        if (u.loading || u.resendIn > 0) return
        requestCode()
    }

    fun onPassword(v: String) = _ui.update { it.copy(password = v, passwordError = null, error = null) }
    fun onConfirm(v: String) = _ui.update { it.copy(confirm = v, confirmError = null, error = null) }

    /** Step 3. */
    fun submitPassword() {
        val u = _ui.value
        if (u.loading) return
        val token = resetToken
        if (token == null) {
            _ui.update { it.copy(step = ResetStep.EMAIL, error = "Start again: enter your e-mail to get a new code.") }
            return
        }
        val problem = PasswordRule.problem(u.password)
        val mismatch = if (u.confirm != u.password) "The passwords do not match." else null
        if (problem != null || mismatch != null) {
            _ui.update { it.copy(passwordError = problem, confirmError = mismatch) }
            return
        }
        _ui.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            gateway.resetPassword(token, u.password)
                .onSuccess {
                    resetToken = null
                    countdown?.cancel()
                    _ui.update { it.copy(loading = false, step = ResetStep.DONE, password = "", confirm = "", info = null) }
                }
                .onFailure { t ->
                    val e = t as? ApiException
                    val field = e?.fieldErrors?.firstOrNull { (path, _) -> path == "password" || path == "confirmPassword" }
                    if (e?.code == Contract.ErrorCode.VALIDATION && field != null) {
                        _ui.update { it.copy(loading = false, passwordError = field.second) }
                    } else {
                        // Any other 4xx: the reset token is expired, used or invalid.
                        val restart = e != null && !e.isNetwork && (e.httpStatus ?: 0) in 400..499
                        _ui.update { it.copy(loading = false, error = t.message ?: "Could not set the password.", mustRestart = restart) }
                    }
                }
        }
    }

    /** Back one step (from the code to the e-mail, from the password to the e-mail). */
    fun back(): Boolean {
        val u = _ui.value
        if (u.loading) return true
        return when (u.step) {
            ResetStep.EMAIL, ResetStep.DONE -> false
            ResetStep.CODE, ResetStep.PASSWORD -> {
                restart()
                true
            }
        }
    }

    /** Start over from the e-mail step (keeps the e-mail and the resend countdown). */
    fun restart() {
        resetToken = null
        _ui.update {
            it.copy(
                step = ResetStep.EMAIL, code = "", codeError = null, attemptsLeft = null, codeExpired = false,
                password = "", confirm = "", passwordError = null, confirmError = null, error = null, mustRestart = false,
                info = null, devCode = null,
            )
        }
    }

    private fun startCountdown(seconds: Int) {
        countdown?.cancel()
        _ui.update { it.copy(resendIn = seconds.coerceAtLeast(0)) }
        countdown = viewModelScope.launch {
            while (_ui.value.resendIn > 0) {
                delay(1_000)
                _ui.update { it.copy(resendIn = (it.resendIn - 1).coerceAtLeast(0)) }
            }
        }
    }

    private fun minutes(seconds: Int): String {
        val m = (seconds + 59) / 60
        return if (m == 1) "1 minute" else "$m minutes"
    }

    companion object {
        const val ARG_MODE = "mode"
        const val ARG_EMAIL = "email"
        const val MODE_ACTIVATE = "activate"
        const val MODE_RESET = "reset"
    }
}
