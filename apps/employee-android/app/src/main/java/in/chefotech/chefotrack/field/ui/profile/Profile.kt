package `in`.chefotech.chefotrack.field.ui.profile

import android.os.Build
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
import androidx.compose.material3.AlertDialog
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
import `in`.chefotech.chefotrack.field.ui.components.BrandMark
import `in`.chefotech.chefotrack.field.ui.components.KeyValue
import `in`.chefotech.chefotrack.field.ui.components.SectionCard
import `in`.chefotech.chefotrack.field.ui.theme.BrandRed
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class ProfileUi(val employee: EmployeeDto? = null, val error: String? = null, val signingOut: Boolean = false)

@HiltViewModel
class ProfileViewModel @Inject constructor(
    private val account: AccountRepository,
    private val session: WorkSessionManager,
    settingsStore: SettingsStore,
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

    fun signOut(onDone: () -> Unit) {
        _ui.update { it.copy(signingOut = true) }
        viewModelScope.launch {
            session.signOut()
            onDone()
        }
    }
}

@Composable
fun ProfileScreen(vm: ProfileViewModel, onOpenDiagnostics: () -> Unit, onOpenPermissions: () -> Unit, onSignedOut: () -> Unit) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val s by vm.settings.collectAsStateWithLifecycle()
    var confirm by remember { mutableStateOf(false) }
    val e = ui.employee

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            BrandMark(48.dp)
            Spacer(Modifier.width(12.dp))
            Column {
                Text(e?.name ?: s.employeeName.ifBlank { "Profile" }, style = MaterialTheme.typography.headlineSmall)
                Text(s.companyName, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        ui.error?.let { if (e == null) Banner(BannerKind.WARNING, "Could not load your profile", it) }

        SectionCard(title = "Employee") {
            KeyValue("Employee ID", e?.code ?: "—")
            KeyValue("E-mail", e?.email ?: "—")
            KeyValue("Mobile", e?.phone ?: "—")
            KeyValue("Department", e?.departmentId?.name ?: "—")
            KeyValue("Designation", e?.designationId?.name ?: "—")
            KeyValue("Supervisor", e?.supervisorUserId?.name ?: "—")
            e?.shiftId?.let { sh -> KeyValue("Shift", listOfNotNull(sh.name, sh.start?.let { "$it – ${sh.end}" }).joinToString(" · ")) }
            if (!e?.zoneIds.isNullOrEmpty()) KeyValue("Work zones", e!!.zoneIds.mapNotNull { it.name }.joinToString())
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
        OutlinedButton(onClick = onOpenDiagnostics, modifier = Modifier.fillMaxWidth()) { Text("Diagnostics") }
        OutlinedButton(onClick = onOpenPermissions, modifier = Modifier.fillMaxWidth()) { Text("Permissions") }
        Button(
            onClick = { confirm = true },
            enabled = !ui.signingOut,
            colors = ButtonDefaults.buttonColors(containerColor = BrandRed),
            modifier = Modifier.fillMaxWidth(),
        ) { Text(if (ui.signingOut) "Signing out…" else "Sign out") }
        Spacer(Modifier.height(8.dp))
    }

    if (confirm) {
        AlertDialog(
            onDismissRequest = { confirm = false },
            title = { Text(if (s.checkedIn) "You are still checked in" else "Sign out?") },
            text = {
                Text(
                    if (s.checkedIn) {
                        "Signing out stops location sharing now, and your employer will see that tracking was stopped on the phone. " +
                            "It does NOT check you out — your day stays open until you check out (or an administrator closes it). " +
                            "To end your day properly, cancel and tap Check out first."
                    } else {
                        "You will need your password to sign in again."
                    },
                )
            },
            confirmButton = {
                Button(onClick = { confirm = false; vm.signOut(onSignedOut) }, colors = ButtonDefaults.buttonColors(containerColor = BrandRed)) {
                    Text(if (s.checkedIn) "Stop sharing and sign out" else "Sign out")
                }
            },
            dismissButton = { TextButton(onClick = { confirm = false }) { Text("Cancel") } },
        )
    }
}
