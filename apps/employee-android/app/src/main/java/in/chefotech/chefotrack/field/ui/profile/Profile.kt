package `in`.chefotech.chefotrack.field.ui.profile

import androidx.compose.foundation.layout.Box
import android.os.Build
import android.location.Location
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.text.input.ImeAction
import `in`.chefotech.chefotrack.field.data.api.ApiException
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
import `in`.chefotech.chefotrack.field.domain.PasswordRule
import `in`.chefotech.chefotrack.field.tracking.DeviceStatusReader
import `in`.chefotech.chefotrack.field.tracking.FixProgress
import `in`.chefotech.chefotrack.field.tracking.LocationFetcher
import `in`.chefotech.chefotrack.field.ui.password.PasswordField
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.automirrored.filled.ExitToApp
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Warning
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import `in`.chefotech.chefotrack.field.ui.components.AppSheet
import `in`.chefotech.chefotrack.field.ui.components.ConfirmSheet
import `in`.chefotech.chefotrack.field.ui.components.SheetError
import `in`.chefotech.chefotrack.field.ui.components.SheetLabel
import `in`.chefotech.chefotrack.field.ui.components.SheetMessage
import `in`.chefotech.chefotrack.field.ui.components.SheetPrimaryButton
import `in`.chefotech.chefotrack.field.ui.components.SheetSecondaryButton
import `in`.chefotech.chefotrack.field.ui.components.SoftTextField
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.data.api.EmployeeDto
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.data.settings.AppSettings
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.tracking.WorkSessionManager
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.KeyValue
import `in`.chefotech.chefotrack.field.ui.components.SectionCard
import `in`.chefotech.chefotrack.field.ui.theme.BrandRed
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import androidx.compose.material3.Checkbox
import androidx.compose.material3.OutlinedTextField
import javax.inject.Inject

enum class SignOutStep { NONE, CONFIRM, CONFIRM_CHECKED_IN, CHECKING_OUT, UPLOADING, PENDING_POINTS }

data class ChangePasswordUi(
    val open: Boolean = false,
    val current: String = "",
    val next: String = "",
    val confirm: String = "",
    val currentError: String? = null,
    val nextError: String? = null,
    val confirmError: String? = null,
    val error: String? = null,
    val saving: Boolean = false,
)

data class SupportUi(
    val open: Boolean = false,
    val deletion: Boolean = false,
    val subject: String = "",
    val message: String = "",
    val error: String? = null,
    val sending: Boolean = false,
)

data class ProfileUi(
    val employee: EmployeeDto? = null,
    val error: String? = null,
    val signOutStep: SignOutStep = SignOutStep.NONE,
    /** Location points still queued on the phone when sign-out was asked. */
    val pendingPoints: Int = 0,
    val signOutError: String? = null,
    val signedOut: Boolean = false,
    val checkOutProgress: String? = null,
    val changePassword: ChangePasswordUi = ChangePasswordUi(),
    val support: SupportUi = SupportUi(),
    val info: String? = null,
    /** Attendance calendar: the month shown (yyyy-MM) and its records by date. */
    val calMonth: String? = null,
    val calDays: Map<String, `in`.chefotech.chefotrack.field.data.api.AttendanceDto> = emptyMap(),
    val calLoading: Boolean = false,
) {
    val signingOut: Boolean get() = signOutStep == SignOutStep.CHECKING_OUT || signOutStep == SignOutStep.UPLOADING
}

@HiltViewModel
class ProfileViewModel @Inject constructor(
    private val account: AccountRepository,
    private val session: WorkSessionManager,
    private val attendance: AttendanceRepository,
    private val fetcher: LocationFetcher,
    private val reader: DeviceStatusReader,
    private val settingsStore: SettingsStore,
) : ViewModel() {
    private val _ui = MutableStateFlow(ProfileUi())
    val ui: StateFlow<ProfileUi> = _ui
    val settings: StateFlow<AppSettings> = settingsStore.settings.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), AppSettings())

    init {
        viewModelScope.launch {
            _ui.update { it.copy(employee = account.cachedProfile()) }
            account.profile()
                .onSuccess { e -> _ui.update { it.copy(employee = e, error = null) } }
                .onFailure { e -> _ui.update { it.copy(error = e.message) } }
        }
    }

    fun loadMonth(month: java.time.YearMonth) {
        val key = month.toString()
        _ui.update { it.copy(calMonth = key, calLoading = true, calDays = if (it.calMonth == key) it.calDays else emptyMap()) }
        viewModelScope.launch {
            attendance.history(month.atDay(1).toString(), month.atEndOfMonth().toString(), cache = false)
                .onSuccess { r -> _ui.update { u -> if (u.calMonth != key) u else u.copy(calLoading = false, calDays = r.items.associateBy { it.date }) } }
                .onFailure { _ui.update { u -> if (u.calMonth != key) u else u.copy(calLoading = false) } }
        }
    }

    /** Immediate sign-out (used from the consent screen, before any tracking can have happened). */
    fun signOut(onDone: () -> Unit) {
        _ui.update { it.copy(signOutStep = SignOutStep.UPLOADING) }
        viewModelScope.launch {
            session.signOut()
            onDone()
        }
    }

    /** "Sign out" tapped: ask first; checked-in employees are offered to check out first. */
    fun requestSignOut() {
        if (_ui.value.signingOut) return
        viewModelScope.launch {
            val checkedIn = settingsStore.current().checkedIn
            _ui.update { it.copy(signOutError = null, signOutStep = if (checkedIn) SignOutStep.CONFIRM_CHECKED_IN else SignOutStep.CONFIRM) }
        }
    }

    fun cancelSignOut() {
        if (_ui.value.signingOut) return
        _ui.update { it.copy(signOutStep = SignOutStep.NONE, signOutError = null, checkOutProgress = null) }
    }

    /** Checked in: check out (with a location fix when possible), then sign out. */
    fun checkOutAndSignOut() {
        if (_ui.value.signingOut) return
        _ui.update { it.copy(signOutStep = SignOutStep.CHECKING_OUT, signOutError = null, checkOutProgress = "Getting your location…") }
        viewModelScope.launch {
            var loc: Location? = null
            if (reader.hasForegroundLocation() && reader.gpsEnabled()) {
                fetcher.bestFix(20_000, 30f).collect { p ->
                    when (p) {
                        is FixProgress.Done -> loc = p.location
                        is FixProgress.Improving -> _ui.update { it.copy(checkOutProgress = "Getting your location… ±${p.accuracyMeters.toInt()} m") }
                        else -> Unit
                    }
                }
            }
            val requireLocation = attendance.today.value?.today?.requireLocation ?: true
            if (loc == null && requireLocation) {
                _ui.update {
                    it.copy(
                        signOutStep = SignOutStep.CONFIRM_CHECKED_IN,
                        checkOutProgress = null,
                        signOutError = "Could not get your location, which check-out needs. Turn on Location (GPS) and try again.",
                    )
                }
                return@launch
            }
            _ui.update { it.copy(checkOutProgress = "Checking out…") }
            session.checkOut(loc)
                .onSuccess { proceedSignOut() }
                .onFailure { e ->
                    if ((e as? ApiException)?.code == Contract.ErrorCode.NOT_CHECKED_IN) {
                        attendance.refreshToday()
                        proceedSignOut()
                    } else {
                        _ui.update { it.copy(signOutStep = SignOutStep.CONFIRM_CHECKED_IN, checkOutProgress = null, signOutError = e.message ?: "Could not check out.") }
                    }
                }
        }
    }

    /** Not checked in (or just checked out): upload the queue, then sign out unless points are left. */
    fun proceedSignOut() {
        _ui.update { it.copy(signOutStep = SignOutStep.UPLOADING, checkOutProgress = "Uploading location points…", signOutError = null) }
        viewModelScope.launch {
            val left = session.prepareSignOut()
            if (left > 0) {
                _ui.update { it.copy(signOutStep = SignOutStep.PENDING_POINTS, pendingPoints = left, checkOutProgress = null) }
            } else {
                finish()
            }
        }
    }

    fun retryUpload() {
        _ui.update { it.copy(signOutStep = SignOutStep.UPLOADING, checkOutProgress = "Uploading location points…") }
        viewModelScope.launch {
            val left = session.retryUpload()
            if (left > 0) _ui.update { it.copy(signOutStep = SignOutStep.PENDING_POINTS, pendingPoints = left, checkOutProgress = null) }
            else finish()
        }
    }

    /** The user accepted losing the points that could not be uploaded. */
    fun signOutDiscardingPoints() {
        _ui.update { it.copy(signOutStep = SignOutStep.UPLOADING, checkOutProgress = "Signing out…") }
        viewModelScope.launch { finish() }
    }

    private suspend fun finish() {
        session.finishSignOut()
        _ui.update { it.copy(signOutStep = SignOutStep.NONE, checkOutProgress = null, signedOut = true) }
    }

    /* ---- help & support ---- */
    fun openSupport() = _ui.update { it.copy(support = SupportUi(open = true), info = null) }
    fun closeSupport() = _ui.update { if (it.support.sending) it else it.copy(support = SupportUi()) }
    fun onSupportDeletion(v: Boolean) = _ui.update {
        it.copy(support = it.support.copy(deletion = v, subject = if (v) "Please delete my ChefoTrack account" else "", error = null))
    }
    fun onSupportSubject(v: String) = _ui.update { it.copy(support = it.support.copy(subject = v, error = null)) }
    fun onSupportMessage(v: String) = _ui.update { it.copy(support = it.support.copy(message = v, error = null)) }

    fun sendSupport() {
        val s = _ui.value.support
        if (s.sending) return
        val problem = when {
            s.subject.trim().length < 3 -> "Write a short subject (at least 3 characters)."
            s.message.trim().length < 5 -> "Write a message (at least 5 characters)."
            else -> null
        }
        if (problem != null) { _ui.update { it.copy(support = s.copy(error = problem)) }; return }
        _ui.update { it.copy(support = s.copy(sending = true, error = null)) }
        viewModelScope.launch {
            account.sendSupport(s.subject.trim(), s.message.trim(), s.deletion)
                .onSuccess {
                    _ui.update {
                        it.copy(
                            support = SupportUi(),
                            info = if (s.deletion) "Deletion request sent to your employer and ChefoTech. They will contact you." else "Message sent. Your administrator will reply.",
                        )
                    }
                }
                .onFailure { t -> _ui.update { it.copy(support = s.copy(sending = false, error = t.message ?: "Could not send. Try again.")) } }
        }
    }

    /* ---- change password ---- */
    fun openChangePassword() = _ui.update { it.copy(changePassword = ChangePasswordUi(open = true), info = null) }
    fun closeChangePassword() = _ui.update { if (it.changePassword.saving) it else it.copy(changePassword = ChangePasswordUi()) }
    fun onCurrentPassword(v: String) = _ui.update { it.copy(changePassword = it.changePassword.copy(current = v, currentError = null, error = null)) }
    fun onNewPassword(v: String) = _ui.update { it.copy(changePassword = it.changePassword.copy(next = v, nextError = null, error = null)) }
    fun onConfirmPassword(v: String) = _ui.update { it.copy(changePassword = it.changePassword.copy(confirm = v, confirmError = null, error = null)) }

    fun saveNewPassword() {
        val c = _ui.value.changePassword
        if (c.saving) return
        val currentError = if (c.current.isBlank()) "Enter your current password" else null
        val nextError = PasswordRule.problem(c.next) ?: if (c.next == c.current && c.next.isNotEmpty()) "Choose a password different from the current one." else null
        val confirmError = if (c.confirm != c.next) "The passwords do not match." else null
        if (currentError != null || nextError != null || confirmError != null) {
            _ui.update { it.copy(changePassword = c.copy(currentError = currentError, nextError = nextError, confirmError = confirmError)) }
            return
        }
        _ui.update { it.copy(changePassword = c.copy(saving = true, error = null)) }
        viewModelScope.launch {
            account.changePassword(c.current, c.next)
                .onSuccess { _ui.update { it.copy(changePassword = ChangePasswordUi(), info = "Password changed. Use the new password next time you sign in.") } }
                .onFailure { t ->
                    val e = t as? ApiException
                    val field = e?.fieldErrors?.firstOrNull { (path, _) -> path == "newPassword" }
                    _ui.update {
                        it.copy(
                            changePassword = when {
                                e?.code == Contract.ErrorCode.BAD_PASSWORD || e?.code == Contract.ErrorCode.BAD_CREDENTIALS ->
                                    c.copy(saving = false, currentError = e.message)
                                field != null -> c.copy(saving = false, nextError = field.second)
                                else -> c.copy(saving = false, error = t.message ?: "Could not change the password.")
                            },
                        )
                    }
                }
        }
    }

    fun dismissInfo() = _ui.update { it.copy(info = null) }
}

@Composable
fun ProfileScreen(
    vm: ProfileViewModel,
    onOpenDiagnostics: () -> Unit,
    onOpenPermissions: () -> Unit,
    onOpenSops: () -> Unit,
    onSignedOut: () -> Unit,
) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val s by vm.settings.collectAsStateWithLifecycle()
    val e = ui.employee
    LaunchedEffect(ui.signedOut) { if (ui.signedOut) onSignedOut() }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            val initials = (e?.name ?: s.employeeName).split(" ").filter { it.isNotBlank() }.take(2).joinToString("") { it.first().uppercase() }.ifBlank { "?" }
            Box(
                Modifier.size(48.dp).clip(androidx.compose.foundation.shape.CircleShape).background(MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)),
                contentAlignment = Alignment.Center,
            ) { Text(initials, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold) }
            Spacer(Modifier.width(12.dp))
            Column {
                Text(e?.name ?: s.employeeName.ifBlank { "Profile" }, style = MaterialTheme.typography.headlineSmall)
                Text(s.companyName, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        ui.error?.let { if (e == null) Banner(BannerKind.WARNING, "Could not load your profile", it) }
        ui.info?.let { Banner(BannerKind.SUCCESS, it, actionLabel = "OK", onAction = vm::dismissInfo) }

        SectionCard(title = "Employee") {
            KeyValue("Employee ID", e?.code ?: "—")
            KeyValue("E-mail", e?.email ?: "—")
            KeyValue("Mobile", e?.phone ?: "—")
            KeyValue("Department", e?.departmentId?.name ?: "—")
            KeyValue("Designation", e?.designationId?.name ?: "—")
            KeyValue("Supervisor", e?.supervisorUserId?.name ?: "—")
            e?.shiftId?.let { sh -> KeyValue("Shift", listOfNotNull(sh.name, sh.start?.let { "$it – ${sh.end}" }).joinToString(" · ")) }
            if (s.features.zones && !e?.zoneIds.isNullOrEmpty()) KeyValue("Work zones", e!!.zoneIds.mapNotNull { it.name }.joinToString())
        }
        val tz = `in`.chefotech.chefotrack.field.util.TimeFormat.zone(s.companyTimezone)
        val today = java.time.LocalDate.now(tz)
        val month = ui.calMonth?.let { java.time.YearMonth.parse(it) } ?: java.time.YearMonth.from(today)
        LaunchedEffect(Unit) { if (ui.calMonth == null) vm.loadMonth(month) }
        var dayOpen by remember { mutableStateOf<`in`.chefotech.chefotrack.field.data.api.AttendanceDto?>(null) }
        AttendanceCalendar(month, today, ui.calDays, ui.calLoading, onMonth = vm::loadMonth, onDay = { dayOpen = it })
        dayOpen?.let { a ->
            `in`.chefotech.chefotrack.field.ui.history.AttendanceDaySheet(a, s.companyTimezone, s.features.zones, onDismiss = { dayOpen = null })
        }
        SectionCard(title = "Company") {
            KeyValue("Name", s.companyName.ifBlank { "—" })
            KeyValue("Company code", s.lastCompanyCode.ifBlank { "—" })
            KeyValue("Time zone", s.companyTimezone)
        }
        SectionCard(title = "This phone") {
            KeyValue("Device", "${Build.MANUFACTURER} ${Build.MODEL}")
            KeyValue("Android", "${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})")
            KeyValue("App version", "${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})")
            KeyValue("Install ID", s.deviceId?.take(8)?.let { "$it…" } ?: "—")
        }
        if (s.features.sops) OutlinedButton(onClick = onOpenSops, modifier = Modifier.fillMaxWidth()) { Text("Company SOPs") }
        OutlinedButton(onClick = vm::openChangePassword, modifier = Modifier.fillMaxWidth()) { Text("Change password") }
        OutlinedButton(onClick = vm::openSupport, modifier = Modifier.fillMaxWidth()) { Text("Help & support") }
        OutlinedButton(onClick = onOpenDiagnostics, modifier = Modifier.fillMaxWidth()) { Text("Diagnostics") }
        OutlinedButton(onClick = onOpenPermissions, modifier = Modifier.fillMaxWidth()) { Text("Permissions") }
        Button(
            onClick = vm::requestSignOut,
            enabled = !ui.signingOut,
            colors = ButtonDefaults.buttonColors(containerColor = BrandRed),
            modifier = Modifier.fillMaxWidth(),
        ) { Text(if (ui.signingOut) "Signing out…" else "Sign out") }
        Spacer(Modifier.height(8.dp))
    }

    SignOutDialogs(ui, vm)
    if (ui.changePassword.open) ChangePasswordDialog(ui.changePassword, vm)
    if (ui.support.open) SupportDialog(ui.support, vm)
}

@Composable
private fun SignOutDialogs(ui: ProfileUi, vm: ProfileViewModel) {
    when (ui.signOutStep) {
        SignOutStep.NONE -> Unit
        SignOutStep.CONFIRM -> ConfirmSheet(
            title = "Sign out?",
            subtitle = "You will need your password to sign in again",
            message = "Signing out removes your session from this phone. Your attendance stays saved on the server.",
            icon = Icons.AutoMirrored.Filled.ExitToApp,
            confirmText = "Sign out",
            destructive = true,
            onConfirm = vm::proceedSignOut,
            onDismiss = vm::cancelSignOut,
        )
        SignOutStep.CONFIRM_CHECKED_IN -> ConfirmSheet(
            title = "You are checked in",
            subtitle = "Signing out stops location sharing",
            message = "Check out first? \"Check out & sign out\" ends your working day now, then signs you out.",
            icon = Icons.Filled.Warning,
            confirmText = "Check out & sign out",
            destructive = true,
            error = ui.signOutError,
            onConfirm = vm::checkOutAndSignOut,
            onDismiss = vm::cancelSignOut,
        )
        SignOutStep.CHECKING_OUT, SignOutStep.UPLOADING -> AppSheet(
            onDismiss = {},
            title = "Signing out",
            subtitle = "Please keep the app open",
            icon = Icons.AutoMirrored.Filled.ExitToApp,
            iconTint = BrandRed,
            dismissible = false,
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(vertical = 8.dp)) {
                CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
                Spacer(Modifier.width(12.dp))
                Text(ui.checkOutProgress ?: "Please wait…", style = MaterialTheme.typography.bodyLarge)
            }
        }
        SignOutStep.PENDING_POINTS -> AppSheet(
            onDismiss = vm::cancelSignOut,
            title = "Location points not uploaded",
            subtitle = "${ui.pendingPoints} still on this phone",
            icon = Icons.Filled.Warning,
            iconTint = WarningAmber,
            footer = {
                SheetPrimaryButton("Try upload again", vm::retryUpload)
                SheetSecondaryButton("Sign out anyway", vm::signOutDiscardingPoints, color = BrandRed)
            },
        ) {
            SheetMessage(
                "${ui.pendingPoints} location point${if (ui.pendingPoints == 1) "" else "s"} from your working time could not be uploaded " +
                    "(no connection to the server?). Signing out now deletes ${if (ui.pendingPoints == 1) "it" else "them"} from this phone, " +
                    "and your employer will see a gap in your route.",
            )
        }
    }
}

@Composable
private fun ChangePasswordDialog(c: ChangePasswordUi, vm: ProfileViewModel) {
    var show by remember { mutableStateOf(false) }
    val valid = c.current.isNotEmpty() && c.next.isNotEmpty() && c.confirm.isNotEmpty()
    AppSheet(
        onDismiss = vm::closeChangePassword,
        title = "Change password",
        subtitle = "Use it next time you sign in",
        icon = Icons.Filled.Lock,
        dismissible = !c.saving,
        footer = { SheetPrimaryButton("Save new password", vm::saveNewPassword, enabled = valid, loading = c.saving) },
    ) {
        SheetError(c.error)
        SheetLabel("Current password")
        SoftPasswordField(c.current, vm::onCurrentPassword, "Your current password", show, { show = !show }, c.currentError, enabled = !c.saving)
        SheetLabel("New password")
        SoftPasswordField(c.next, vm::onNewPassword, "New password", show, { show = !show }, c.nextError, PasswordRule.HINT, enabled = !c.saving)
        SheetLabel("Confirm new password")
        SoftPasswordField(c.confirm, vm::onConfirmPassword, "Type it again", show, { show = !show }, c.confirmError, imeAction = ImeAction.Done, onDone = vm::saveNewPassword, enabled = !c.saving)
    }
}

@Composable
private fun SoftPasswordField(
    value: String,
    onChange: (String) -> Unit,
    placeholder: String,
    show: Boolean,
    onToggle: () -> Unit,
    error: String?,
    help: String? = null,
    imeAction: ImeAction = ImeAction.Next,
    onDone: (() -> Unit)? = null,
    enabled: Boolean = true,
) {
    SoftTextField(
        value = value,
        onValueChange = onChange,
        placeholder = placeholder,
        error = error,
        help = help,
        enabled = enabled,
        keyboardType = KeyboardType.Password,
        imeAction = imeAction,
        onDone = onDone,
        visualTransformation = if (show) VisualTransformation.None else PasswordVisualTransformation(),
        trailing = { TextButton(onClick = onToggle) { Text(if (show) "Hide" else "Show") } },
    )
}

@Composable
private fun SupportDialog(s: SupportUi, vm: ProfileViewModel) {
    val valid = s.subject.trim().length >= 3 && s.message.trim().length >= 5
    AppSheet(
        onDismiss = vm::closeSupport,
        title = "Help & support",
        subtitle = "Goes to your company's admins and ChefoTech",
        icon = Icons.Filled.Email,
        dismissible = !s.sending,
        footer = {
            SheetPrimaryButton(
                if (s.deletion) "Send deletion request" else "Send message",
                vm::sendSupport,
                enabled = valid,
                loading = s.sending,
                color = if (s.deletion) BrandRed else BrandBlue,
            )
        },
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp))
                .background(if (s.deletion) BrandRed.copy(alpha = 0.08f) else MaterialTheme.colorScheme.surfaceVariant)
                .clickable(enabled = !s.sending) { vm.onSupportDeletion(!s.deletion) }
                .padding(end = 12.dp),
        ) {
            Checkbox(checked = s.deletion, onCheckedChange = vm::onSupportDeletion, enabled = !s.sending)
            Column(Modifier.weight(1f).padding(vertical = 10.dp)) {
                Text("Request deletion of my account and data", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                Text("Your employer and ChefoTech will contact you", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        SheetLabel("Subject")
        SoftTextField(s.subject, vm::onSupportSubject, "What is it about?", enabled = !s.sending)
        SheetLabel("Message")
        SoftTextField(s.message, vm::onSupportMessage, "Describe the problem or question", singleLine = false, minLines = 4, enabled = !s.sending)
        SheetError(s.error)
    }
}
