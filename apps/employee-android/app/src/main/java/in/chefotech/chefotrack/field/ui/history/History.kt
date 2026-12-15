package `in`.chefotech.chefotrack.field.ui.history

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.api.AttendanceDto
import `in`.chefotech.chefotrack.field.data.api.CorrectionRequest
import `in`.chefotech.chefotrack.field.data.api.HistoryResponse
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.CenteredMessage
import `in`.chefotech.chefotrack.field.ui.components.KeyValue
import `in`.chefotech.chefotrack.field.ui.components.SectionCard
import `in`.chefotech.chefotrack.field.ui.components.StatusChip
import `in`.chefotech.chefotrack.field.ui.components.attendanceStatusStyle
import `in`.chefotech.chefotrack.field.ui.components.flagLabel
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeParseException
import javax.inject.Inject

data class HistoryUi(
    val loading: Boolean = false,
    val data: HistoryResponse? = null,
    val error: String? = null,
    val timezone: String = "Asia/Kolkata",
    val correctionSending: Boolean = false,
    val correctionError: String? = null,
    val message: String? = null,
)

@HiltViewModel
class HistoryViewModel @Inject constructor(
    private val repo: AttendanceRepository,
    private val settings: SettingsStore,
) : ViewModel() {
    private val _ui = MutableStateFlow(HistoryUi())
    val ui: StateFlow<HistoryUi> = _ui

    init {
        viewModelScope.launch {
            _ui.update { it.copy(data = repo.cachedHistory(), timezone = settings.current().companyTimezone) }
            load()
        }
    }

    fun load() {
        _ui.update { it.copy(loading = true) }
        viewModelScope.launch {
            // The server defaults to the last 30 days ending today in the company's time zone.
            repo.history(null, null)
                .onSuccess { d -> _ui.update { it.copy(loading = false, data = d, error = null) } }
                .onFailure { e -> _ui.update { it.copy(loading = false, error = e.message) } }
        }
    }

    fun clearMessage() = _ui.update { it.copy(message = null, correctionError = null) }

    /** Times are typed as HH:mm in the company's time zone and sent as instants. */
    fun requestCorrection(date: String, checkIn: String, checkOut: String, reason: String, onDone: () -> Unit) {
        val tz = TimeFormat.zone(_ui.value.timezone)
        val day = try { LocalDate.parse(date.trim()) } catch (_: DateTimeParseException) { null }
        if (day == null) return _ui.update { it.copy(correctionError = "Enter the date as YYYY-MM-DD.") }
        fun parse(v: String): Result<String?> = if (v.isBlank()) Result.success(null) else try {
            Result.success(day.atTime(LocalTime.parse(v.trim())).atZone(tz).toInstant().toString())
        } catch (_: DateTimeParseException) {
            Result.failure(IllegalArgumentException("Enter times as HH:mm, for example 09:30 or 18:05."))
        }
        val inT = parse(checkIn)
        val outT = parse(checkOut)
        val err = inT.exceptionOrNull() ?: outT.exceptionOrNull()
        if (err != null) return _ui.update { it.copy(correctionError = err.message) }
        if (inT.getOrNull() == null && outT.getOrNull() == null) return _ui.update { it.copy(correctionError = "Give a corrected check-in or check-out time.") }
        if (reason.trim().length < 3) return _ui.update { it.copy(correctionError = "Explain the reason (at least 3 characters).") }
        _ui.update { it.copy(correctionSending = true, correctionError = null) }
        viewModelScope.launch {
            repo.requestCorrection(CorrectionRequest(day.toString(), inT.getOrNull(), outT.getOrNull(), reason.trim()))
                .onSuccess {
                    _ui.update { it.copy(correctionSending = false, message = "Correction for ${TimeFormat.calendarDay(day.toString())} sent for approval.") }
                    onDone()
                }
                .onFailure { e -> _ui.update { it.copy(correctionSending = false, correctionError = e.message) } }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HistoryScreen(vm: HistoryViewModel) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    var detail by remember { mutableStateOf<AttendanceDto?>(null) }
    var correctionFor by remember { mutableStateOf<String?>(null) }

    PullToRefreshBox(isRefreshing = ui.loading, onRefresh = vm::load, modifier = Modifier.fillMaxSize()) {
        val data = ui.data
        LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxSize()) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Last 30 days", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
                    TextButton(onClick = { correctionFor = data?.to ?: LocalDate.now().toString() }) { Text("Request correction") }
                }
            }
            ui.error?.let { item { Banner(BannerKind.WARNING, "Could not refresh", it) } }
            ui.message?.let { item { Banner(BannerKind.SUCCESS, it, actionLabel = "OK", onAction = vm::clearMessage) } }
            if (data != null) {
                item {
                    SectionCard {
                        KeyValue("Worked in total", TimeFormat.minutes(data.workedMinutes))
                        data.summary.entries.sortedByDescending { it.value }.forEach { (k, v) ->
                            val (label, _) = attendanceStatusStyle(k)
                            KeyValue(label, "$v")
                        }
                    }
                }
                if (data.items.isEmpty()) item { CenteredMessage("No attendance yet", "Days you check in will appear here.") }
                items(data.items, key = { it.id.ifBlank { it.date } }) { a -> DayRow(a, ui.timezone) { detail = a } }
            } else if (!ui.loading) {
                item { CenteredMessage("No history", "Pull down to try again.") }
            }
        }
    }

    detail?.let { a ->
        AlertDialog(
            onDismissRequest = { detail = null },
            title = { Text(TimeFormat.calendarDay(a.date)) },
            text = {
                Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    val (label, color) = attendanceStatusStyle(a.status)
                    StatusChip(label, color)
                    KeyValue("Check in", TimeFormat.time(a.checkIn?.at, ui.timezone))
                    a.checkIn?.zoneName?.let { KeyValue("Zone", it + if (a.checkIn?.insideZone == false) " (outside)" else "") }
                    KeyValue("Check out", TimeFormat.time(a.checkOut?.at, ui.timezone))
                    KeyValue("Worked", TimeFormat.minutes(a.workedMinutes))
                    KeyValue("Breaks", TimeFormat.minutes(a.breakMinutes))
                    if (a.overtimeMinutes > 0) KeyValue("Overtime", TimeFormat.minutes(a.overtimeMinutes))
                    if (a.late) KeyValue("Late by", TimeFormat.minutes(a.lateMinutes), WarningAmber)
                    if (a.earlyDeparture) KeyValue("Left early by", TimeFormat.minutes(a.earlyMinutes), WarningAmber)
                    a.shift?.let { s -> KeyValue("Shift", listOfNotNull(s.name, s.start?.let { st -> "$st – ${s.end}" }).joinToString(" · ")) }
                    if (a.flags.isNotEmpty()) KeyValue("Flags", a.flags.joinToString { flagLabel(it) })
                    if (a.manual) KeyValue("Edited by", "Administrator")
                    if (!a.note.isNullOrBlank()) KeyValue("Note", a.note)
                }
            },
            confirmButton = { Button(onClick = { correctionFor = a.date; detail = null }) { Text("Request correction") } },
            dismissButton = { TextButton(onClick = { detail = null }) { Text("Close") } },
        )
    }

    correctionFor?.let { date ->
        CorrectionDialog(
            initialDate = date,
            sending = ui.correctionSending,
            error = ui.correctionError,
            onSend = { d, i, o, r -> vm.requestCorrection(d, i, o, r) { correctionFor = null } },
            onDismiss = { correctionFor = null; vm.clearMessage() },
        )
    }
}

@Composable
private fun DayRow(a: AttendanceDto, tz: String, onClick: () -> Unit) {
    val (label, color) = attendanceStatusStyle(a.status)
    Card(
        onClick = onClick,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(TimeFormat.calendarDay(a.date), style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                StatusChip(label, color)
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "${TimeFormat.time(a.checkIn?.at, tz)} → ${TimeFormat.time(a.checkOut?.at, tz)}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.weight(1f),
                )
                Text(TimeFormat.minutes(a.workedMinutes), style = MaterialTheme.typography.titleSmall)
            }
            if (a.late || a.earlyDeparture) {
                Row {
                    if (a.late) StatusChip("Late ${TimeFormat.minutes(a.lateMinutes)}", WarningAmber)
                    if (a.late && a.earlyDeparture) Spacer(Modifier.width(6.dp))
                    if (a.earlyDeparture) StatusChip("Left early ${TimeFormat.minutes(a.earlyMinutes)}", WarningAmber)
                }
            }
        }
    }
}

@Composable
private fun CorrectionDialog(
    initialDate: String,
    sending: Boolean,
    error: String?,
    onSend: (String, String, String, String) -> Unit,
    onDismiss: () -> Unit,
) {
    var date by remember { mutableStateOf(initialDate) }
    var checkIn by remember { mutableStateOf("") }
    var checkOut by remember { mutableStateOf("") }
    var reason by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Request a correction") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Your administrator reviews it. Times are in your company's time zone.", style = MaterialTheme.typography.bodySmall)
                OutlinedTextField(date, { date = it }, label = { Text("Date (YYYY-MM-DD)") }, singleLine = true)
                OutlinedTextField(checkIn, { checkIn = it }, label = { Text("Correct check-in (HH:mm)") }, singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                OutlinedTextField(checkOut, { checkOut = it }, label = { Text("Correct check-out (HH:mm)") }, singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                OutlinedTextField(reason, { reason = it }, label = { Text("Reason") }, minLines = 2)
                if (error != null) Text(error, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                HorizontalDivider()
            }
        },
        confirmButton = { Button(onClick = { onSend(date, checkIn, checkOut, reason) }, enabled = !sending) { Text(if (sending) "Sending…" else "Send") } },
        dismissButton = { OutlinedButton(onClick = onDismiss) { Text("Cancel") } },
    )
}
