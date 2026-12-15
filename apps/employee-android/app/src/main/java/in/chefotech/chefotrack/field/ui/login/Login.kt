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
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.platform.LocalContext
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
import `in`.chefotech.chefotrack.field.ui.components.SystemIntents
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.BrandInk
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class LoginUi(
    val companyCode: String = "",
    val identifier: String = "",
    val password: String = "",
    val loading: Boolean = false,
    val error: String? = null,
    val errorHint: String? = null,
    val companyCodeError: String? = null,
    val identifierError: String? = null,
    val passwordError: String? = null,
    val signedOutMessage: String? = null,
)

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
            _ui.update { it.copy(companyCode = s.lastCompanyCode, identifier = s.lastIdentifier) }
        }
    }

    fun setSignedOutMessage(msg: String?) = _ui.update { it.copy(signedOutMessage = msg) }
    fun onCompany(v: String) = _ui.update { it.copy(companyCode = v.uppercase().filter { c -> !c.isWhitespace() }, companyCodeError = null, error = null) }
    fun onIdentifier(v: String) = _ui.update { it.copy(identifier = v, identifierError = null, error = null) }
    fun onPassword(v: String) = _ui.update { it.copy(password = v, passwordError = null, error = null) }

    /** An employee ID (not e-mail, not a phone number) needs the company code. */
    private fun needsCompanyCode(identifier: String): Boolean {
        val id = identifier.trim()
        val isEmail = "@" in id
        val isPhone = id.replace(Regex("[\\s-]"), "").matches(Regex("^\\+?\\d{10,15}$"))
        return !isEmail && !isPhone
    }

    fun submit(onSuccess: () -> Unit) {
        val u = _ui.value
        var bad = false
        if (u.identifier.isBlank()) { _ui.update { it.copy(identifierError = "Enter your employee ID, e-mail or mobile number") }; bad = true }
        if (u.password.isBlank()) { _ui.update { it.copy(passwordError = "Enter your password") }; bad = true }
        if (u.identifier.isNotBlank() && needsCompanyCode(u.identifier) && u.companyCode.isBlank()) {
            _ui.update { it.copy(companyCodeError = "Company code is needed when you sign in with an employee ID") }
            bad = true
        }
        if (bad) return
        _ui.update { it.copy(loading = true, error = null, errorHint = null, signedOutMessage = null) }
        viewModelScope.launch {
            account.login(u.companyCode, u.identifier, u.password)
                .onSuccess {
                    _ui.update { it.copy(loading = false, password = "") }
                    onSuccess()
                }
                .onFailure { t ->
                    val e = t as? ApiException
                    val hint = when (e?.code) {
                        Contract.ErrorCode.USE_OWNER_PORTAL -> "Owners, admins and supervisors use the ChefoTrack Owner portal in a browser."
                        Contract.ErrorCode.ACCOUNT_LOCKED -> "This protects your account. Wait, then try again, or use \"Forgot password\"."
                        Contract.ErrorCode.NOT_ACTIVATED -> "Open the invitation link your employer sent you to set a password first."
                        Contract.ErrorCode.COMPANY_SUSPENDED -> "Your employer's ChefoTrack account is suspended."
                        Contract.ErrorCode.NETWORK -> "Server: ${BuildConfig.API_BASE_URL}"
                        else -> null
                    }
                    _ui.update { it.copy(loading = false, error = t.message ?: "Sign-in failed.", errorHint = hint) }
                }
        }
    }
}

@Composable
fun LoginScreen(vm: LoginViewModel, signedOutMessage: String?, onLoggedIn: () -> Unit) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val focus = LocalFocusManager.current
    var showPassword by remember { mutableStateOf(false) }
    LaunchedEffect(signedOutMessage) { vm.setSignedOutMessage(signedOutMessage) }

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
            ui.error?.let { Banner(BannerKind.ERROR, it, ui.errorHint) }

            OutlinedTextField(
                value = ui.companyCode,
                onValueChange = vm::onCompany,
                label = { Text("Company code") },
                supportingText = { Text(ui.companyCodeError ?: "Needed with an employee ID. Not needed for e-mail or mobile.") },
                isError = ui.companyCodeError != null,
                singleLine = true,
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters, imeAction = ImeAction.Next),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = ui.identifier,
                onValueChange = vm::onIdentifier,
                label = { Text("Employee ID, e-mail or mobile") },
                leadingIcon = { Icon(Icons.Filled.Person, null) },
                supportingText = ui.identifierError?.let { { Text(it) } },
                isError = ui.identifierError != null,
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            )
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
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { focus.clearFocus(); vm.submit(onLoggedIn) }),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            LoadingButton("Sign in", ui.loading, onClick = { focus.clearFocus(); vm.submit(onLoggedIn) })
            TextButton(onClick = { SystemIntents.openUrl(context, BuildConfig.PORTAL_URL + "forgot-password") }) {
                Text("Forgot password?", fontWeight = FontWeight.SemiBold)
            }
            Spacer(Modifier.height(8.dp))
            Text("A ChefoTech product", style = MaterialTheme.typography.labelSmall, color = BrandInk.copy(alpha = 0.5f))
        }
    }
}
