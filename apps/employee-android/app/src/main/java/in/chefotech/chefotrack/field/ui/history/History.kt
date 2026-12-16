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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.SelectableDates
import androidx.compose.material3.rememberDatePickerState
import `in`.chefotech.chefotrack.field.data.api.friendlyMessage
import `in`.chefotech.chefotrack.field.data.api.isFeatureDisabled
import `in`.chefotech.chefotrack.field.ui.components.AppSheet
import `in`.chefotech.chefotrack.field.ui.components.SheetError
import `in`.chefotech.chefotrack.field.ui.components.SheetLabel
import `in`.chefotech.chefotrack.field.ui.components.SheetPrimaryButton
import `in`.chefotech.chefotrack.field.ui.components.SkeletonCard
import `in`.chefotech.chefotrack.field.ui.components.SoftPickerField
import `in`.chefotech.chefotrack.field.ui.components.SoftTextField
import java.time.Instant
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.util.Locale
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
import androidx.compose.foundation.horizontalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.DateRangePicker
import androidx.compose.material3.rememberDateRangePickerState
import androidx.compose.material3.Icon
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.ColumnScope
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
import `in`.chefotech.chefotrack.field.ui.components.RefreshOnResume
import `in`.chefotech.chefotrack.field.data.api.Contract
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
    /** The owner can switch correction requests off. */
    val correctionsEnabled: Boolean = true,
    val zonesEnabled: Boolean = false,
    /** The date filter: "30d", "month", "lastMonth", or "custom" with [from]..[to]. */
    val range: String = "30d",
    val from: String? = null,
    val to: String? = null,
) {
    val rangeLabel: String
        get() = when (range) {
            "month" -> "This month"
            "lastMonth" -> "Last month"
            "custom" -> if (from != null && to != null) "${TimeFormat.calendarDay(from)} – ${TimeFormat.calendarDay(to)}" else "Custom"
            else -> "Last 30 days"
        }
}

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
        viewModelScope.launch {
            settings.settings.collect { s -> _ui.update { it.copy(correctionsEnabled = s.features.corrections, zonesEnabled = s.features.zones) } }
        }
    }

    fun load() {
        if (_ui.value.loading) return // the screen also refreshes on every resume; one request at a time
        _ui.update { it.copy(loading = true) }
        viewModelScope.launch {
            // No range: the server's default, the last 30 days ending today in the company's time zone.
            val u = _ui.value
            repo.history(u.from, u.to)
                .onSuccess { d -> _ui.update { it.copy(loading = false, data = d, error = null) } }
                .onFailure { e -> _ui.update { it.copy(loading = false, error = e.message) } }
        }
    }

    fun clearMessage() = _ui.update { it.copy(message = null, correctionError = null) }

    /** Pick a date range; [from]/[to] only for "custom". Days are in the company's time zone. */
    fun setRange(range: String, from: LocalDate? = null, to: LocalDate? = null) {
        val today = LocalDate.now(TimeFormat.zone(_ui.value.timezone))
        val (f, t) = when (range) {
            "month" -> today.withDayOfMonth(1) to today
            "lastMonth" -> today.minusMonths(1).withDayOfMonth(1).let { it to it.withDayOfMonth(it.lengthOfMonth()) }
            "custom" -> (from ?: today) to (to ?: from ?: today)
            else -> null to null
        }
        _ui.update { it.copy(range = range, from = f?.toString(), to = t?.toString(), data = null, loading = false) }
        load()
    }

    /** Times are typed as HH:mm in the company's time zone and sent as instants. */
    fun requestCorrection(date: String, checkIn: String, checkOut: String, reason: String, onDone: () -> Unit) {
        if (_ui.value.correctionSending) return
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
                .onFailure { e ->
                    _ui.update { it.copy(correctionSending = false, correctionError = e.friendlyMessage) }
                    if (e.isFeatureDisabled) repo.onFeatureDisabled()
                }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HistoryScreen(vm: HistoryViewModel) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    RefreshOnResume(vm::load)
    var detail by remember { mutableStateOf<AttendanceDto?>(null) }
    var correctionFor by remember { mutableStateOf<String?>(null) }
    var pickRange by remember { mutableStateOf(false) }

    PullToRefreshBox(isRefreshing = ui.loading && ui.data != null, onRefresh = vm::load, modifier = Modifier.fillMaxSize()) {
        val data = ui.data
        LazyColumn(contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 20.dp, bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxSize()) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("History", style = MaterialTheme.typography.headlineSmall)
                        Text(ui.rangeLabel, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    if (ui.correctionsEnabled) {
                        TextButton(onClick = { vm.clearMessage(); correctionFor = data?.to ?: LocalDate.now().toString() }) { Text("Request correction") }
                    }
                }
            }
            item {
                Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("30d" to "Last 30 days", "month" to "This month", "lastMonth" to "Last month").forEach { (k, l) ->
                        FilterChip(selected = ui.range == k, onClick = { vm.setRange(k) }, label = { Text(l) })
                    }
                    FilterChip(
                        selected = ui.range == "custom",
                        onClick = { pickRange = true },
                        label = { Text(if (ui.range == "custom") ui.rangeLabel else "Pick dates") },
                        leadingIcon = { Icon(Icons.Filled.DateRange, contentDescription = null, modifier = Modifier.size(18.dp)) },
                    )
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
                if (data.items.isEmpty()) item { CenteredMessage("No attendance in this period", "Days you check in will appear here.") }
                items(data.items, key = { it.id.ifBlank { it.date } }) { a -> DayRow(a, ui.timezone) { detail = a } }
            } else if (ui.loading) {
                items(4) { SkeletonCard(lines = 2) }
            } else {
                item { CenteredMessage("No history", "Pull down to try again.") }
            }
        }
    }

    detail?.let { a ->
        AttendanceDaySheet(
            a, ui.timezone, ui.zonesEnabled,
            onDismiss = { detail = null },
            footer = if (ui.correctionsEnabled) {
                { SheetPrimaryButton("Request correction", { vm.clearMessage(); correctionFor = a.date; detail = null }) }
            } else null,
        )
    }

    if (pickRange) {
        val state = rememberDateRangePickerState(
            initialSelectedStartDateMillis = ui.from?.let { LocalDate.parse(it).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli() },
            initialSelectedEndDateMillis = ui.to?.let { LocalDate.parse(it).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli() },
        )
        DatePickerDialog(
            onDismissRequest = { pickRange = false },
            confirmButton = {
                TextButton(
                    enabled = state.selectedStartDateMillis != null,
                    onClick = {
                        val f = state.selectedStartDateMillis?.let { Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate() }
                        val t = state.selectedEndDateMillis?.let { Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate() }
                        pickRange = false
                        vm.setRange("custom", f, t)
                    },
                ) { Text("Show") }
            },
            dismissButton = { TextButton(onClick = { pickRange = false }) { Text("Cancel") } },
        ) { DateRangePicker(state = state, title = { Text("Choose dates", modifier = Modifier.padding(start = 24.dp, top = 16.dp)) }, showModeToggle = false, modifier = Modifier.weight(1f)) }
    }

    if (ui.correctionsEnabled) correctionFor?.let { date ->
        CorrectionSheet(
            initialDate = date,
            sending = ui.correctionSending,
            error = ui.correctionError,
            onSend = { d, i, o, r -> vm.requestCorrection(d, i, o, r) { correctionFor = null } },
            onDismiss = { correctionFor = null; vm.clearMessage() },
        )
    }
}

/** One day's attendance in a bottom sheet (History list and the Profile calendar). */
@Composable
fun AttendanceDaySheet(a: AttendanceDto, timezone: String, zonesEnabled: Boolean, onDismiss: () -> Unit, footer: (@Composable ColumnScope.() -> Unit)? = null) {
        val (label, color) = attendanceStatusStyle(a.status)
        AppSheet(
            onDismiss = onDismiss,
            title = TimeFormat.calendarDay(a.date),
            subtitle = "Worked ${TimeFormat.minutes(a.workedMinutes)}",
            icon = Icons.Filled.DateRange,
            iconTint = color,
            footer = footer,
        ) {
            StatusChip(label, color)
            SheetLabel("Times")
            KeyValue("Check in", TimeFormat.time(a.checkIn?.at, timezone))
            a.checkIn?.address?.let { KeyValue("Location", it) }
            if (zonesEnabled) a.checkIn?.zoneName?.let { KeyValue("Zone", it + if (a.checkIn?.insideZone == false) " (outside)" else "") }
            a.resumes.forEach { r ->
                KeyValue("Checked out", TimeFormat.time(r.checkedOutAt, timezone))
                KeyValue("Checked in again", TimeFormat.time(r.at, timezone))
            }
            KeyValue("Check out", TimeFormat.time(a.checkOut?.at, timezone))
            a.checkOut?.address?.let { KeyValue("Location", it) }
            SheetLabel("Summary")
            KeyValue("Worked", TimeFormat.minutes(a.workedMinutes))
            KeyValue("Breaks", TimeFormat.minutes(a.breakMinutes))
            if (a.offDutyMinutes > 0) KeyValue("Off duty", TimeFormat.minutes(a.offDutyMinutes))
            if (a.overtimeMinutes > 0) KeyValue("Overtime", TimeFormat.minutes(a.overtimeMinutes))
            if (a.late) KeyValue("Late by", TimeFormat.minutes(a.lateMinutes), WarningAmber)
            if (a.earlyDeparture) KeyValue("Left early by", TimeFormat.minutes(a.earlyMinutes), WarningAmber)
            a.shift?.let { s -> KeyValue("Shift", listOfNotNull(s.name, s.start?.let { st -> "$st – ${s.end}" }).joinToString(" · ")) }
            a.flags.filter { zonesEnabled || it != Contract.AttendanceFlag.OUTSIDE_ZONE }.takeIf { it.isNotEmpty() }?.let { f -> KeyValue("Flags", f.joinToString { flagLabel(it) }) }
            if (a.manual) KeyValue("Edited by", "Administrator")
            if (!a.note.isNullOrBlank()) KeyValue("Note", a.note)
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
                // A late day says how late, in the same place as every other day's status.
                if (a.late && a.status == Contract.AttendanceStatus.LATE) StatusChip("Late ${TimeFormat.minutes(a.lateMinutes)}", WarningAmber)
                else StatusChip(label, color)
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
            val lateBelow = a.late && a.status != Contract.AttendanceStatus.LATE
            if (lateBelow || a.earlyDeparture) {
                Row {
                    if (lateBelow) StatusChip("Late ${TimeFormat.minutes(a.lateMinutes)}", WarningAmber)
                    if (lateBelow && a.earlyDeparture) Spacer(Modifier.width(6.dp))
                    if (a.earlyDeparture) StatusChip("Left early ${TimeFormat.minutes(a.earlyMinutes)}", WarningAmber)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CorrectionSheet(
    initialDate: String,
    sending: Boolean,
    error: String?,
    onSend: (String, String, String, String) -> Unit,
    onDismiss: () -> Unit,
) {
    var date by remember { mutableStateOf(runCatching { LocalDate.parse(initialDate) }.getOrNull()) }
    var checkIn by remember { mutableStateOf("") }
    var checkOut by remember { mutableStateOf("") }
    var reason by remember { mutableStateOf("") }
    var picking by remember { mutableStateOf(false) }
    val valid = date != null && (checkIn.isNotBlank() || checkOut.isNotBlank()) && reason.trim().length >= 3
    AppSheet(
        onDismiss = onDismiss,
        title = "Request a correction",
        subtitle = "Your administrator reviews it",
        icon = Icons.Filled.Edit,
        dismissible = !sending,
        footer = { SheetPrimaryButton("Send request", { onSend(date?.toString() ?: "", checkIn, checkOut, reason) }, enabled = valid, loading = sending) },
    ) {
        SheetLabel("Date")
        SoftPickerField(date?.let { PICKED.format(it) }, "Choose the day", { picking = true }, enabled = !sending)
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SheetLabel("Check-in")
                SoftTextField(checkIn, { checkIn = it.take(5) }, "09:30", keyboardType = KeyboardType.Number, enabled = !sending)
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SheetLabel("Check-out")
                SoftTextField(checkOut, { checkOut = it.take(5) }, "18:05", keyboardType = KeyboardType.Number, enabled = !sending)
            }
        }
        Text("24-hour HH:mm in your company's time zone. Leave one empty to keep it.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        SheetLabel("Reason")
        SoftTextField(reason, { reason = it }, "What should be corrected and why?", singleLine = false, minLines = 3, enabled = !sending)
        SheetError(error)
    }
    if (picking) {
        val today = LocalDate.now()
        val maxMillis = today.atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
        val state = rememberDatePickerState(
            initialSelectedDateMillis = (date ?: today).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli(),
            yearRange = (today.year - 1)..today.year,
            selectableDates = object : SelectableDates {
                override fun isSelectableDate(utcTimeMillis: Long) = utcTimeMillis <= maxMillis
            },
        )
        DatePickerDialog(
            onDismissRequest = { picking = false },
            confirmButton = {
                TextButton(onClick = {
                    state.selectedDateMillis?.let { date = Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate() }
                    picking = false
                }) { Text("OK") }
            },
            dismissButton = { TextButton(onClick = { picking = false }) { Text("Cancel") } },
        ) { DatePicker(state = state, showModeToggle = false) }
    }
}

private val PICKED = DateTimeFormatter.ofPattern("EEE, d MMM yyyy", Locale.ENGLISH)
