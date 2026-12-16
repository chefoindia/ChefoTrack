package `in`.chefotech.chefotrack.field.ui.login

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.data.api.ApiException
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.BrandMark
import `in`.chefotech.chefotrack.field.ui.components.LoadingButton
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.BrandInk
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

/** What a sign-in error banner offers to do next. */
enum class LoginFix { SET_PASSWORD, RESET_PASSWORD, USE_EMPLOYEE_ID }

data class LoginError(val title: String, val hint: String? = null, val fix: LoginFix? = null)

data class LoginUi(
    /** false: e-mail or mobile + password (the primary way). true: company code + employee ID + password. */
    val useEmployeeId: Boolean = false,
    val identifier: String = "",
    val companyCode: String = "",
    val employeeId: String = "",
    val password: String = "",
    val loading: Boolean = false,
    val error: LoginError? = null,
    val companyCodeError: String? = null,
    val identifierError: String? = null,
    val employeeIdError: String? = null,
    val passwordError: String? = null,
    val signedOutMessage: String? = null,
    val successMessage: String? = null,
)

internal object Identifier {
    fun isEmail(s: String) = "@" in s.trim()
    fun isPhone(s: String) = s.trim().replace(Regex("[\\s-]"), "").matches(Regex("^\\+?\\d{10,15}$"))
}

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val account: AccountRepository,
    private val settings: SettingsStore,
) : ViewModel() {
    private val _ui = MutableStateFlow(LoginUi())
    val ui: StateFlow<LoginUi> = _ui

    init {
        viewModelScope.launch {
            val s = settings.current()
            val last = s.lastIdentifier
            val lastWasEmployeeId = last.isNotBlank() && !Identifier.isEmail(last) && !Identifier.isPhone(last)
            _ui.update {
                // Don't overwrite a prefill that arrived first (back from "Set your password").
                if (it.identifier.isNotBlank() || it.successMessage != null) it.copy(companyCode = s.lastCompanyCode)
                else if (lastWasEmployeeId) it.copy(useEmployeeId = true, employeeId = last, companyCode = s.lastCompanyCode)
                else it.copy(identifier = last, companyCode = s.lastCompanyCode)
            }
        }
    }

    fun setSignedOutMessage(msg: String?) = _ui.update { it.copy(signedOutMessage = msg) }

    /** Back from the reset / activation flow: e-mail sign-in, e-mail filled in. */
    fun prefillAfterReset(email: String) = _ui.update {
        it.copy(
            useEmployeeId = false, identifier = email, password = "", error = null, signedOutMessage = null,
            successMessage = "Password saved. Sign in with your new password.",
        )
    }

    fun toggleEmployeeId() = _ui.update {
        it.copy(useEmployeeId = !it.useEmployeeId, error = null, identifierError = null, employeeIdError = null, companyCodeError = null)
    }
    fun onCompany(v: String) = _ui.update { it.copy(companyCode = v.uppercase().filter { c -> !c.isWhitespace() }, companyCodeError = null, error = null) }
    fun onIdentifier(v: String) = _ui.update { it.copy(identifier = v, identifierError = null, error = null) }
    fun onEmployeeId(v: String) = _ui.update { it.copy(employeeId = v.uppercase().trim(), employeeIdError = null, error = null) }
    fun onPassword(v: String) = _ui.update { it.copy(password = v, passwordError = null, error = null) }

    fun submit(onSuccess: () -> Unit) {
        val u = _ui.value
        if (u.loading) return
        var bad = false
        if (u.useEmployeeId) {
            if (u.companyCode.isBlank()) { _ui.update { it.copy(companyCodeError = "Enter your company code") }; bad = true }
            if (u.employeeId.isBlank()) { _ui.update { it.copy(employeeIdError = "Enter your employee ID") }; bad = true }
        } else {
            val id = u.identifier.trim()
            when {
                id.isBlank() -> { _ui.update { it.copy(identifierError = "Enter your e-mail or mobile number") }; bad = true }
                !Identifier.isEmail(id) && !Identifier.isPhone(id) -> {
                    _ui.update { it.copy(identifierError = "That is not an e-mail or a 10–15 digit mobile number. For an employee ID, tap \"Sign in with employee ID\".") }
                    bad = true
                }
            }
        }
        if (u.password.isBlank()) { _ui.update { it.copy(passwordError = "Enter your password") }; bad = true }
        if (bad) return
        _ui.update { it.copy(loading = true, error = null, signedOutMessage = null, successMessage = null) }
        val (company, ident) = if (u.useEmployeeId) u.companyCode to u.employeeId else "" to u.identifier.trim()
        viewModelScope.launch {
            account.login(company, ident, u.password)
                .onSuccess {
                    _ui.update { it.copy(loading = false, password = "") }
                    onSuccess()
                }
                .onFailure { t -> _ui.update { it.copy(loading = false, error = describe(t, it.useEmployeeId)) } }
        }
    }

    private fun describe(t: Throwable, employeeIdMode: Boolean): LoginError {
        val e = t as? ApiException
        val msg = t.message ?: "Sign-in failed."
        return when (e?.code) {
            Contract.ErrorCode.BAD_CREDENTIALS -> LoginError(
                msg,
                if (employeeIdMode) "Check the company code, employee ID and password." else "Check the e-mail or mobile number and the password. First time here? Set your password first.",
                LoginFix.SET_PASSWORD,
            )
            Contract.ErrorCode.ACCOUNT_LOCKED -> LoginError(msg, "This protects your account. Wait, then try again, or reset your password.", LoginFix.RESET_PASSWORD)
            Contract.ErrorCode.NOT_ACTIVATED -> LoginError(
                "Your account is not activated yet",
                "First time? Set your password: we e-mail you a 4-digit code.",
                LoginFix.SET_PASSWORD,
            )
            Contract.ErrorCode.USE_OWNER_PORTAL -> LoginError(msg, "Owners, admins and supervisors use the ChefoTrack Owner portal in a browser: ${BuildConfig.PORTAL_URL}")
            Contract.ErrorCode.EMPLOYEE_INACTIVE -> LoginError(msg, "Your employee profile is not active. Contact your employer.")
            Contract.ErrorCode.COMPANY_SUSPENDED -> LoginError(msg, "Your employer's ChefoTrack account is suspended. Contact your employer.")
            Contract.ErrorCode.ACCOUNT_SUSPENDED, Contract.ErrorCode.ACCOUNT_INACTIVE -> LoginError(msg, "Contact your employer.")
            Contract.ErrorCode.COMPANY_CODE_REQUIRED -> LoginError(msg, "Use \"Sign in with employee ID\" and enter your company code.", LoginFix.USE_EMPLOYEE_ID)
            Contract.ErrorCode.NETWORK -> LoginError(
                "Cannot reach the ChefoTrack server",
                "Check your internet connection and try again. Server: ${BuildConfig.API_BASE_URL}",
            )
            else -> LoginError(msg)
        }
    }
}

@Composable
fun LoginScreen(
    vm: LoginViewModel,
    signedOutMessage: String?,
    prefillEmail: String?,
    onPrefillConsumed: () -> Unit,
    onForgotPassword: (email: String) -> Unit,
    onSetPassword: (email: String) -> Unit,
    onLoggedIn: () -> Unit,
) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val focus = LocalFocusManager.current
    var showPassword by remember { mutableStateOf(false) }
    LaunchedEffect(signedOutMessage) { vm.setSignedOutMessage(signedOutMessage) }
    LaunchedEffect(prefillEmail) {
        if (!prefillEmail.isNullOrBlank()) {
            vm.prefillAfterReset(prefillEmail)
            onPrefillConsumed()
        }
    }
    val emailForFlow = if (!ui.useEmployeeId && Identifier.isEmail(ui.identifier)) ui.identifier.trim() else ""
    val submit: () -> Unit = { focus.clearFocus(); vm.submit(onLoggedIn) }

    Box(
        Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(BrandBlue.copy(alpha = 0.10f), MaterialTheme.colorScheme.background))),
    ) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Spacer(Modifier.height(12.dp))
            BrandMark(84.dp)
            Text("ChefoTrack Field", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.onBackground)
            Text(
                "Sign in to mark attendance. Location is shared with your employer only while you are checked in.",
                style = MaterialTheme.typography.bodyMedium,
                textAlign = TextAlign.Center,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(4.dp))

            ui.signedOutMessage?.let { Banner(BannerKind.INFO, "You were signed out", it) }
            ui.successMessage?.let { Banner(BannerKind.SUCCESS, it) }
            ui.error?.let { err ->
                val fix: Pair<String, () -> Unit>? = when (err.fix) {
                    LoginFix.SET_PASSWORD -> "Set your password" to { onSetPassword(emailForFlow) }
                    LoginFix.RESET_PASSWORD -> "Reset password" to { onForgotPassword(emailForFlow) }
                    LoginFix.USE_EMPLOYEE_ID -> "Sign in with employee ID" to { vm.toggleEmployeeId() }
                    null -> null
                }
                Banner(BannerKind.ERROR, err.title, err.hint, actionLabel = fix?.first, onAction = fix?.second)
            }

            if (ui.useEmployeeId) {
                OutlinedTextField(
                    value = ui.companyCode,
                    onValueChange = vm::onCompany,
                    label = { Text("Company code") },
                    supportingText = ui.companyCodeError?.let { { Text(it) } },
                    isError = ui.companyCodeError != null,
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters, imeAction = ImeAction.Next, autoCorrectEnabled = false),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = ui.employeeId,
                    onValueChange = vm::onEmployeeId,
                    label = { Text("Employee ID") },
                    leadingIcon = { Icon(Icons.Filled.Person, null) },
                    supportingText = ui.employeeIdError?.let { { Text(it) } },
                    isError = ui.employeeIdError != null,
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters, imeAction = ImeAction.Next, autoCorrectEnabled = false),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
            } else {
                OutlinedTextField(
                    value = ui.identifier,
                    onValueChange = vm::onIdentifier,
                    label = { Text("E-mail or mobile") },
                    leadingIcon = { Icon(Icons.Filled.Person, null) },
                    supportingText = ui.identifierError?.let { { Text(it) } },
                    isError = ui.identifierError != null,
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next, autoCorrectEnabled = false),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            OutlinedTextField(
                value = ui.password,
                onValueChange = vm::onPassword,
                label = { Text("Password") },
                leadingIcon = { Icon(Icons.Filled.Lock, null) },
                trailingIcon = {
                    TextButton(onClick = { showPassword = !showPassword }) { Text(if (showPassword) "Hide" else "Show") }
                },
                visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                supportingText = ui.passwordError?.let { { Text(it) } },
                isError = ui.passwordError != null,
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done, autoCorrectEnabled = false),
                keyboardActions = KeyboardActions(onDone = { submit() }),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            LoadingButton("Sign in", ui.loading, onClick = submit)
            TextButton(onClick = { onForgotPassword(emailForFlow) }) {
                Text("Forgot password?", fontWeight = FontWeight.SemiBold)
            }
            OutlinedButton(onClick = { onSetPassword(emailForFlow) }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(14.dp)) {
                Text("First time? Set your password")
            }
            HorizontalDivider(Modifier.padding(vertical = 4.dp))
            TextButton(onClick = vm::toggleEmployeeId) {
                Text(if (ui.useEmployeeId) "Sign in with e-mail or mobile" else "Sign in with employee ID")
            }
            Spacer(Modifier.height(8.dp))
            Text("A ChefoTech product", style = MaterialTheme.typography.labelSmall, color = BrandInk.copy(alpha = 0.5f))
        }
    }
}
