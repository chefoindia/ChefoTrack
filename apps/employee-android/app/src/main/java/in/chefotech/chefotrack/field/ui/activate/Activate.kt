package `in`.chefotech.chefotrack.field.ui.activate

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.data.api.ActivateInfoResponse
import `in`.chefotech.chefotrack.field.data.api.ActivateRequest
import `in`.chefotech.chefotrack.field.data.api.ApiException
import `in`.chefotech.chefotrack.field.data.api.AuthApi
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.apiCall
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.domain.InviteLink
import `in`.chefotech.chefotrack.field.domain.PasswordRule
import `in`.chefotech.chefotrack.field.tracking.WorkSessionManager
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.BrandMark
import `in`.chefotech.chefotrack.field.ui.components.LoadingButton
import `in`.chefotech.chefotrack.field.ui.password.PasswordField
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

enum class ActivateStep { LOADING, FORM, INVALID, NOT_FOR_APP, SIGN_IN_YOURSELF }

data class ActivateUi(
    val step: ActivateStep = ActivateStep.LOADING,
    val info: ActivateInfoResponse? = null,
    val password: String = "",
    val confirm: String = "",
    val passwordError: String? = null,
    val confirmError: String? = null,
    val loading: Boolean = false,
    val error: String? = null,
    /** Why the link cannot be used (expired, used, network). */
    val problem: String? = null,
    /** After activation, when the automatic sign-in did not work: what to type on the sign-in screen. */
    val signInHint: String? = null,
)

/**
 * Joining from the employer's link (a new invitation or a password reset by the employer):
 * greet → choose a password → signed in. No e-mail or code needed, so it also works for staff
 * without an e-mail address.
 */
@HiltViewModel
class ActivateViewModel @Inject constructor(
    private val authApi: AuthApi,
    private val account: AccountRepository,
    private val session: WorkSessionManager,
    savedState: SavedStateHandle,
) : ViewModel() {
    private val token: String = savedState.get<String>(ARG_TOKEN).orEmpty()
    private val _ui = MutableStateFlow(ActivateUi())
    val ui: StateFlow<ActivateUi> = _ui

    init { load() }

    fun load() {
        if (token.length < 10) {
            _ui.update { it.copy(step = ActivateStep.INVALID, problem = "This link is incomplete. Open the link from your employer again.") }
            return
        }
        _ui.update { it.copy(step = ActivateStep.LOADING, problem = null) }
        viewModelScope.launch {
            apiCall { authApi.activateInfo(token) }
                .onSuccess { info ->
                    val step = if (info.role != null && info.role != "employee") ActivateStep.NOT_FOR_APP else ActivateStep.FORM
                    _ui.update { it.copy(step = step, info = info) }
                }
                .onFailure { t ->
                    val e = t as? ApiException
                    val msg = when {
                        e?.code == Contract.ErrorCode.NETWORK -> "Cannot reach the ChefoTrack server. Check your internet connection and try again."
                        else -> "This link has expired or was already used. Ask your employer to send you a new one."
                    }
                    _ui.update { it.copy(step = ActivateStep.INVALID, problem = msg) }
                }
        }
    }

    fun onPassword(v: String) = _ui.update { it.copy(password = v, passwordError = null, error = null) }
    fun onConfirm(v: String) = _ui.update { it.copy(confirm = v, confirmError = null, error = null) }

    fun submit(onSignedIn: () -> Unit) {
        val u = _ui.value
        if (u.loading) return
        val problem = PasswordRule.problem(u.password)
        val mismatch = if (u.confirm != u.password) "The passwords do not match." else null
        if (problem != null || mismatch != null) {
            _ui.update { it.copy(passwordError = problem, confirmError = mismatch) }
            return
        }
        _ui.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            val activated = apiCall { authApi.activate(ActivateRequest(token, u.password, u.password)) }
            activated.onFailure { t ->
                val e = t as? ApiException
                val field = e?.fieldErrors?.firstOrNull { (path, _) -> path == "password" || path == "confirmPassword" }
                when {
                    e?.code == Contract.ErrorCode.VALIDATION && field != null -> _ui.update { it.copy(loading = false, passwordError = field.second) }
                    e != null && !e.isNetwork && (e.httpStatus ?: 0) in 400..499 ->
                        _ui.update { it.copy(loading = false, step = ActivateStep.INVALID, problem = "This link has expired or was already used. Ask your employer to send you a new one.") }
                    else -> _ui.update { it.copy(loading = false, error = t.message ?: "Could not set the password. Try again.") }
                }
                return@launch
            }
            val hints = activated.getOrNull()?.login
            val info = _ui.value.info
            val signIn = InviteLink.signIn(
                hints?.companyCode ?: info?.companyCode,
                hints?.employeeCode ?: info?.employeeCode,
                hints?.email ?: info?.email,
                hints?.phone ?: info?.phone,
            )
            val hintText = describeSignIn(hints?.companyCode ?: info?.companyCode, hints?.employeeCode ?: info?.employeeCode, hints?.email ?: info?.email)
            if (signIn == null) {
                _ui.update { it.copy(loading = false, step = ActivateStep.SIGN_IN_YOURSELF, signInHint = hintText) }
                return@launch
            }
            // Someone else (or this person's old session) was signed in on this phone: sign that out first.
            if (account.isSignedIn()) session.signOut()
            account.login(signIn.first, signIn.second, u.password)
                .onSuccess {
                    _ui.update { it.copy(loading = false, password = "", confirm = "") }
                    onSignedIn()
                }
                .onFailure { _ui.update { it.copy(loading = false, step = ActivateStep.SIGN_IN_YOURSELF, signInHint = hintText, password = "", confirm = "") } }
        }
    }

    private fun describeSignIn(companyCode: String?, employeeCode: String?, email: String?): String = buildString {
        append("Your password is saved. Sign in with ")
        if (!companyCode.isNullOrBlank() && !employeeCode.isNullOrBlank()) {
            append("company code $companyCode and employee ID $employeeCode")
            if (!email.isNullOrBlank()) append(", or with $email")
        } else if (!email.isNullOrBlank()) append(email)
        else append("the details your employer gave you")
        append(", and your new password.")
    }

    companion object {
        const val ARG_TOKEN = "token"
    }
}

/** Opens [url] in a web browser, never back in this app (the portal is for owners and admins). */
private fun openInBrowser(context: Context, url: String) {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
        selector = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_BROWSER)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    try {
        context.startActivity(intent)
    } catch (_: ActivityNotFoundException) {
        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(BuildConfig.PORTAL_URL)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }
}

@Composable
fun ActivateScreen(
    vm: ActivateViewModel,
    link: String,
    onSignedIn: () -> Unit,
    onGoToSignIn: () -> Unit,
) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val focus = LocalFocusManager.current
    val context = LocalContext.current
    var show by remember { mutableStateOf(false) }
    val submit: () -> Unit = { focus.clearFocus(); vm.submit(onSignedIn) }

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
        BrandMark(72.dp)
        when (ui.step) {
            ActivateStep.LOADING -> {
                Spacer(Modifier.height(24.dp))
                CircularProgressIndicator()
                Text("Opening your invitation…", style = MaterialTheme.typography.bodyMedium)
            }
            ActivateStep.INVALID -> {
                Text("This link cannot be used", style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
                Banner(BannerKind.ERROR, ui.problem ?: "This link has expired or was already used.")
                LoadingButton("Try again", loading = false, onClick = vm::load)
                TextButton(onClick = onGoToSignIn) { Text("Go to sign in") }
            }
            ActivateStep.NOT_FOR_APP -> {
                Text("Open this in a browser", style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
                Text(
                    "This invitation is for the ChefoTrack Owner portal (owners, admins and supervisors). Set your password on the website.",
                    style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                LoadingButton("Open in browser", loading = false, onClick = { openInBrowser(context, link) })
                TextButton(onClick = onGoToSignIn) { Text("Go to sign in") }
            }
            ActivateStep.SIGN_IN_YOURSELF -> {
                Text("You're all set", style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
                Banner(BannerKind.SUCCESS, "Password saved", ui.signInHint)
                LoadingButton("Go to sign in", loading = false, onClick = onGoToSignIn)
            }
            ActivateStep.FORM -> {
                val info = ui.info
                val first = info?.name?.trim()?.substringBefore(' ').orEmpty()
                Text(
                    if (first.isNotBlank()) "Welcome, $first" else "Welcome",
                    style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center,
                )
                Text(
                    "${info?.companyName ?: "Your employer"} uses ChefoTrack for attendance. Choose a password and you're signed in.",
                    style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                if (!info?.companyCode.isNullOrBlank() && !info?.employeeCode.isNullOrBlank()) {
                    Banner(BannerKind.INFO, "Your sign-in details", "Company code ${info!!.companyCode} · Employee ID ${info.employeeCode}")
                }
                ui.error?.let { Banner(BannerKind.ERROR, it) }
                PasswordField(
                    value = ui.password, onChange = vm::onPassword, label = "Choose a password",
                    show = show, onToggle = { show = !show }, error = ui.passwordError, help = PasswordRule.HINT, imeAction = ImeAction.Next,
                )
                PasswordField(
                    value = ui.confirm, onChange = vm::onConfirm, label = "Type it again",
                    show = show, onToggle = { show = !show }, error = ui.confirmError, imeAction = ImeAction.Done, onDone = submit,
                )
                LoadingButton("Set password and sign in", ui.loading, onClick = submit)
                TextButton(onClick = onGoToSignIn) { Text("I already have a password") }
            }
        }
    }
}
