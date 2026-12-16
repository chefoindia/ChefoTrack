package `in`.chefotech.chefotrack.field.ui.diagnostics

import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.Spacer
import `in`.chefotech.chefotrack.field.ui.components.BrandMark
import android.os.Build
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.data.repository.TrackingRepository
import `in`.chefotech.chefotrack.field.data.settings.AppSettings
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.domain.LocationAccess
import `in`.chefotech.chefotrack.field.domain.TrackingStatus
import `in`.chefotech.chefotrack.field.tracking.TrackingStatusRepository
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.KeyValue
import `in`.chefotech.chefotrack.field.ui.components.SectionCard
import `in`.chefotech.chefotrack.field.ui.theme.BrandRed
import `in`.chefotech.chefotrack.field.ui.theme.SuccessGreen
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class DiagnosticsUi(val busy: String? = null, val result: String? = null, val resultOk: Boolean = true, val reachability: String? = null)

@HiltViewModel
class DiagnosticsViewModel @Inject constructor(
    private val statusRepo: TrackingStatusRepository,
    private val tracking: TrackingRepository,
    private val account: AccountRepository,
    private val reminder: `in`.chefotech.chefotrack.field.tracking.CheckInReminder,
    private val reminderScheduler: `in`.chefotech.chefotrack.field.tracking.CheckInReminderScheduler,
    private val settingsStore: SettingsStore,
) : ViewModel() {
    val status: StateFlow<TrackingStatus?> = statusRepo.status
    val settings: StateFlow<AppSettings> = settingsStore.settings.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), AppSettings())
    private val _ui = MutableStateFlow(DiagnosticsUi())
    val ui: StateFlow<DiagnosticsUi> = _ui

    init {
        checkServer()
    }

    fun refresh() = statusRepo.refresh()

    fun sendDiagnostics() = run("Sending diagnostics…") {
        tracking.report(statusRepo.snapshot()).fold(
            { r -> (if (r.session == null) "Sent. The server has no open tracking session (you are not checked in)." else "Sent. Server tracking state: ${r.session.state}.") to true },
            { e -> "Could not send: ${e.message}" to false },
        )
    }

    /** Rings the missed check-in reminder now (notification + voice), without the usual checks. */
    fun testReminder() = run("Ringing the reminder…") {
        reminder.ring(settingsStore.current().reminder.shiftStart)
        val next = reminderScheduler.schedule()
        val tz = settingsStore.current().reminder.timezone
        ("Test reminder posted. " + (next?.let { "Next real reminder: ${TimeFormat.dateTime(it.toString(), tz)}." } ?: "No real reminder is scheduled.")) to true
    }

    fun syncNow() = run("Uploading…") {
        val r = tracking.uploadNow()
        r.summary() to r.ok
    }

    fun checkServer() = viewModelScope.launch {
        _ui.update { it.copy(reachability = "Checking…") }
        val t0 = System.currentTimeMillis()
        val res = account.ping()
        val ms = System.currentTimeMillis() - t0
        _ui.update {
            it.copy(
                reachability = res.fold(
                    { code -> "Reachable (HTTP $code, ${ms} ms)" },
                    { e -> "Not reachable: ${e.message}" },
                ),
            )
        }
    }

    private fun run(label: String, block: suspend () -> Pair<String, Boolean>) {
        if (_ui.value.busy != null) return
        _ui.update { it.copy(busy = label) }
        viewModelScope.launch {
            val (msg, ok) = block()
            _ui.update { it.copy(busy = null, result = msg, resultOk = ok) }
            statusRepo.refresh()
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DiagnosticsScreen(vm: DiagnosticsViewModel, onBack: () -> Unit, onOpenPermissions: () -> Unit) {
    val status by vm.status.collectAsStateWithLifecycle()
    val s by vm.settings.collectAsStateWithLifecycle()
    val ui by vm.ui.collectAsStateWithLifecycle()
    LifecycleResumeEffect(Unit) {
        vm.refresh()
        onPauseOrDispose { }
    }
    val now = System.currentTimeMillis()

    Scaffold(topBar = { TopAppBar(title = { Text("Diagnostics") }, navigationIcon = { TextButton(onClick = onBack) { Text("Back") } }, actions = { BrandMark(28.dp); Spacer(Modifier.width(14.dp)) }) }) { pad ->
        Column(
            Modifier.fillMaxSize().padding(pad).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            ui.result?.let { Banner(if (ui.resultOk) BannerKind.SUCCESS else BannerKind.ERROR, it) }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                Button(onClick = vm::sendDiagnostics, enabled = ui.busy == null, modifier = Modifier.weight(1f)) { Text("Send diagnostics now") }
                OutlinedButton(onClick = vm::syncNow, enabled = ui.busy == null, modifier = Modifier.weight(1f)) { Text("Sync now") }
            }
            ui.busy?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
            SectionCard(title = "Missed check-in reminder") {
                val r = s.reminder
                KeyValue("Turned on by company", yesNo(s.features.missedCheckInAlarm), color(s.features.missedCheckInAlarm))
                KeyValue("Rings", r.shiftStart?.let { "${s.features.missedCheckInAlarmMinutes} min after $it" } ?: "no shift start")
                KeyValue("Last rang", s.reminderRangOn ?: "never")
                TextButton(onClick = vm::testReminder, enabled = ui.busy == null) { Text("Test reminder") }
            }

            val st = status
            if (st != null) {
                val f = st.facts
                SectionCard(title = "Tracking") {
                    KeyValue("State", st.phase.name.lowercase().replace('_', ' '), if (st.blocking.isEmpty()) SuccessGreen else BrandRed)
                    KeyValue("Checked in (cached)", yesNo(s.checkedIn))
                    KeyValue("On break", yesNo(s.onBreak))
                    KeyValue("Service running", yesNo(f.serviceRunning), color(f.serviceRunning || !s.checkedIn))
                    KeyValue("Server tracking state", s.serverTrackingState ?: "—")
                    KeyValue("Last location fix", TimeFormat.ago(s.lastFixAt, now))
                    KeyValue("Mock location seen", if (s.mockDetectedAt > 0) TimeFormat.ago(s.mockDetectedAt, now) else "no")
                    if (st.stopReason != null) KeyValue("Reported stop reason", st.stopReason, BrandRed)
                }
                SectionCard(title = "Permissions & device") {
                    KeyValue("Location permission", f.locationAccess.wire, color(f.locationAccess == LocationAccess.PRECISE))
                    KeyValue("Allow all the time", yesNo(f.backgroundGranted), color(f.backgroundGranted))
                    KeyValue("Location (GPS) on", yesNo(f.gpsEnabled), color(f.gpsEnabled))
                    KeyValue("Notifications", yesNo(f.notificationsGranted), color(f.notificationsGranted))
                    KeyValue("Battery optimisation", if (f.batteryOptimized) "on (may pause)" else "off (unrestricted)", color(!f.batteryOptimized))
                    KeyValue("Battery", f.batteryPercent?.let { "$it%" } ?: "—")
                    KeyValue("Network", f.network + if (f.online) "" else " (offline)")
                    TextButton(onClick = onOpenPermissions) { Text("Open permissions walkthrough") }
                }
                SectionCard(title = "Uploads") {
                    KeyValue("Waiting in queue", "${st.local.pendingUploads}")
                    KeyValue("Last successful upload", TimeFormat.ago(s.lastSyncAt, now))
                    KeyValue("Last upload result", s.lastSyncResult.ifBlank { "—" })
                    KeyValue("Last heartbeat", TimeFormat.ago(s.lastHeartbeatAt, now))
                    KeyValue("Heartbeat result", s.lastHeartbeatResult.ifBlank { "—" })
                }
                SectionCard(title = "Server settings") {
                    val c = s.trackingConfig
                    KeyValue("Moving interval", "${c.movingIntervalSec}s")
                    KeyValue("Low-movement interval", "${c.lowMovementIntervalSec}s")
                    KeyValue("Stationary interval", "${c.stationaryIntervalSec}s")
                    KeyValue("Distance filter", "${c.distanceFilterMeters} m")
                    KeyValue("Heartbeat every", "${c.heartbeatIntervalSec}s")
                    KeyValue("Track during breaks", yesNo(c.trackDuringBreaks))
                }
                if (st.problems.isNotEmpty()) {
                    SectionCard(title = "Problems") {
                        st.problems.forEach { p ->
                            Text(p.title, style = MaterialTheme.typography.titleSmall, color = if (p.severity.name == "BLOCKING") BrandRed else WarningAmber)
                            Text(p.howToFix, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
            SectionCard(title = "App & server") {
                KeyValue("App", "${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})${if (BuildConfig.DEBUG) " debug" else ""}")
                KeyValue("Android", "${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})")
                KeyValue("Device", "${Build.MANUFACTURER} ${Build.MODEL}")
                KeyValue("Server", BuildConfig.API_BASE_URL)
                KeyValue("Reachability", ui.reachability ?: "—")
                TextButton(onClick = { vm.checkServer() }) { Text("Check server again") }
            }
        }
    }
}

private fun yesNo(b: Boolean) = if (b) "yes" else "no"

@Composable
private fun color(ok: Boolean) = if (ok) SuccessGreen else WarningAmber
