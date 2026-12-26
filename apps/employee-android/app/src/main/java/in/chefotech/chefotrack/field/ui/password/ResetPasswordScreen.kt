package `in`.chefotech.chefotrack.field.ui.password

import androidx.compose.foundation.layout.width
import `in`.chefotech.chefotrack.field.ui.components.BrandMark
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.domain.OtpInput
import `in`.chefotech.chefotrack.field.domain.PasswordRule
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.LoadingButton

/** Forgot password / first-time activation. [onDone] gets the e-mail to prefill on the sign-in screen. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ResetPasswordScreen(vm: ForgotPasswordViewModel, onBack: () -> Unit, onDone: (email: String) -> Unit) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val focus = LocalFocusManager.current
    BackHandler { if (!vm.back()) onBack() }

    val title = if (ui.activation) "Set your password" else "Reset your password"
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(title) },
                navigationIcon = { TextButton(onClick = { if (!vm.back()) onBack() }) { Text("Back") } },
                actions = { BrandMark(28.dp); Spacer(Modifier.width(14.dp)) },
            )
        },
    ) { pad ->
        Column(
            Modifier
                .fillMaxSize()
                .padding(pad)
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            ui.error?.let {
                Banner(
                    BannerKind.ERROR,
                    it,
                    if (ui.mustRestart) "Request a new code and try again." else null,
                    actionLabel = if (ui.mustRestart) "Start again" else null,
                    onAction = if (ui.mustRestart) vm::restart else null,
                )
            }
            when (ui.step) {
                ResetStep.EMAIL -> EmailStep(ui, vm) { focus.clearFocus(); vm.requestCode() }
                ResetStep.CODE -> CodeStep(ui, vm)
                ResetStep.PASSWORD -> PasswordStep(ui, vm) { focus.clearFocus(); vm.submitPassword() }
                ResetStep.DONE -> {
                    Banner(
                        BannerKind.SUCCESS,
                        if (ui.activation) "Your password is set" else "Your password has been changed",
                        "Sign in with ${ui.email} and your new password." +
                            if (ui.activation) "" else " Any other phone or browser signed in to this account has been signed out.",
                    )
                    LoadingButton("Go to sign in", loading = false, onClick = { onDone(ui.email) })
                }
            }
        }
    }
}

@Composable
private fun EmailStep(ui: ResetUi, vm: ForgotPasswordViewModel, submit: () -> Unit) {
    Text(
        if (ui.activation) {
            "Enter the e-mail address your employer invited. We will e-mail you a 4-digit code, then you choose your password."
        } else {
            "Enter your e-mail address. We will e-mail you a 4-digit code to set a new password."
        },
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    OutlinedTextField(
        value = ui.email,
        onValueChange = vm::onEmail,
        label = { Text("E-mail") },
        leadingIcon = { Icon(Icons.Filled.Email, null) },
        isError = ui.emailError != null,
        supportingText = ui.emailError?.let { { Text(it) } },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Send, autoCorrectEnabled = false),
        keyboardActions = KeyboardActions(onSend = { submit() }),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth(),
    )
    LoadingButton("Send code", ui.loading, onClick = submit)
    Text(
        "No e-mail on your account? Ask your employer to reset your password in ChefoTrack. " +
            "They will send you a link (WhatsApp or SMS): tap it to choose a new password.",
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

@Composable
private fun ColumnScope.CodeStep(ui: ResetUi, vm: ForgotPasswordViewModel) {
    val requester = remember { FocusRequester() }
    val keyboard = LocalSoftwareKeyboardController.current
    LaunchedEffect(ui.codeExpired) {
        if (!ui.codeExpired) {
            runCatching { requester.requestFocus() }
            keyboard?.show()
        }
    }
    ui.info?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
    Text("Enter the 4-digit code", style = MaterialTheme.typography.titleMedium)
    OtpBoxes(
        code = ui.code,
        onChange = vm::onCode,
        enabled = !ui.loading && !ui.codeExpired,
        isError = ui.codeError != null,
        focusRequester = requester,
        onDone = vm::verify,
        modifier = Modifier.align(Alignment.CenterHorizontally),
    )
    ui.codeError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium) }
    if (BuildConfig.DEBUG) {
        ui.devCode?.let { Text("Development code: $it", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
    }
    if (!ui.codeExpired) {
        LoadingButton("Verify code", ui.loading, onClick = vm::verify, enabled = OtpInput.isComplete(ui.code))
    }
    if (ui.codeExpired) {
        LoadingButton(
            if (ui.resendIn > 0) "Send a new code in ${ui.resendIn} s" else "Send a new code",
            ui.loading,
            onClick = vm::resend,
            enabled = ui.resendIn == 0,
        )
    } else {
        TextButton(onClick = vm::resend, enabled = ui.resendIn == 0 && !ui.loading, modifier = Modifier.align(Alignment.CenterHorizontally)) {
            Text(if (ui.resendIn > 0) "Resend code in ${ui.resendIn} s" else "Didn't get it? Resend code")
        }
    }
    Text(
        "Check your spam folder too. Wrong e-mail? Tap Back.",
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

@Composable
private fun PasswordStep(ui: ResetUi, vm: ForgotPasswordViewModel, submit: () -> Unit) {
    var show by remember { mutableStateOf(false) }
    Text("Choose a new password for ${ui.email}.", style = MaterialTheme.typography.bodyMedium)
    PasswordField(
        value = ui.password,
        onChange = vm::onPassword,
        label = "New password",
        show = show,
        onToggle = { show = !show },
        error = ui.passwordError,
        help = PasswordRule.HINT,
        imeAction = ImeAction.Next,
    )
    PasswordField(
        value = ui.confirm,
        onChange = vm::onConfirm,
        label = "Confirm new password",
        show = show,
        onToggle = { show = !show },
        error = ui.confirmError,
        imeAction = ImeAction.Done,
        onDone = submit,
    )
    LoadingButton(if (ui.activation) "Set password" else "Change password", ui.loading, onClick = submit)
    Spacer(Modifier.height(4.dp))
}

/** A password field with Show/Hide. Shared by the reset flow and Profile → Change password. */
@Composable
fun PasswordField(
    value: String,
    onChange: (String) -> Unit,
    label: String,
    show: Boolean,
    onToggle: () -> Unit,
    error: String? = null,
    help: String? = null,
    imeAction: ImeAction = ImeAction.Next,
    onDone: (() -> Unit)? = null,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label) },
        leadingIcon = { Icon(Icons.Filled.Lock, null) },
        trailingIcon = { TextButton(onClick = onToggle) { Text(if (show) "Hide" else "Show") } },
        visualTransformation = if (show) VisualTransformation.None else PasswordVisualTransformation(),
        isError = error != null,
        supportingText = (error ?: help)?.let { { Text(it) } },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = imeAction, autoCorrectEnabled = false),
        keyboardActions = KeyboardActions(onDone = { onDone?.invoke() }),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth(),
    )
}
