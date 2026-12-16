package `in`.chefotech.chefotrack.field.ui.leaves

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SelectableDates
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.LeaveApplyRequest
import `in`.chefotech.chefotrack.field.data.api.LeaveBalance
import `in`.chefotech.chefotrack.field.data.api.LeaveDto
import `in`.chefotech.chefotrack.field.data.api.LeavesResponse
import `in`.chefotech.chefotrack.field.data.api.friendlyMessage
import `in`.chefotech.chefotrack.field.data.api.isFeatureDisabled
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.ui.components.AppSheet
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.ConfirmSheet
import `in`.chefotech.chefotrack.field.ui.components.EmptyNote
import `in`.chefotech.chefotrack.field.ui.components.RefreshOnResume
import `in`.chefotech.chefotrack.field.ui.components.SelectableRow
import `in`.chefotech.chefotrack.field.ui.components.SheetError
import `in`.chefotech.chefotrack.field.ui.components.SheetLabel
import `in`.chefotech.chefotrack.field.ui.components.SheetPrimaryButton
import `in`.chefotech.chefotrack.field.ui.components.SkeletonBlock
import `in`.chefotech.chefotrack.field.ui.components.SkeletonCard
import `in`.chefotech.chefotrack.field.ui.components.SoftPickerField
import `in`.chefotech.chefotrack.field.ui.components.SoftTextField
import `in`.chefotech.chefotrack.field.ui.components.StatusChip
import `in`.chefotech.chefotrack.field.ui.components.leaveStatusStyle
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.util.Locale
import javax.inject.Inject

data class LeavesUi(
    val loading: Boolean = false,
    val data: LeavesResponse? = null,
    val error: String? = null,
    val message: String? = null,
    val sending: Boolean = false,
    val formError: String? = null,
    val cancelling: Boolean = false,
    val cancelError: String? = null,
    /** The company's "today": the server refuses leave that starts before it. */
    val today: LocalDate = LocalDate.now(),
)

@HiltViewModel
class LeavesViewModel @Inject constructor(
    private val repo: AccountRepository,
    private val attendance: AttendanceRepository,
    private val settings: SettingsStore,
) : ViewModel() {
    private val _ui = MutableStateFlow(LeavesUi())
    val ui: StateFlow<LeavesUi> = _ui

    init {
        viewModelScope.launch {
            val tz = TimeFormat.zone(settings.current().companyTimezone)
            _ui.update { it.copy(data = repo.cachedLeaves(), today = LocalDate.now(tz)) }
            load()
        }
    }

    fun load() {
        if (_ui.value.loading) return // the screen also refreshes on every resume; one request at a time
        _ui.update { it.copy(loading = true) }
        viewModelScope.launch {
            val tz = TimeFormat.zone(settings.current().companyTimezone)
            repo.leaves()
                .onSuccess { d -> _ui.update { it.copy(loading = false, data = d, error = null, today = LocalDate.now(tz)) } }
                .onFailure { e -> _ui.update { it.copy(loading = false, error = e.friendlyMessage) } }
        }
    }

    fun clear() = _ui.update { it.copy(message = null, formError = null, cancelError = null) }

    fun apply(type: String, from: LocalDate?, to: LocalDate?, halfDay: Boolean, reason: String, onDone: () -> Unit) {
        if (_ui.value.sending) return
        val end = if (halfDay) from else to
        when {
            from == null || end == null -> return _ui.update { it.copy(formError = "Choose the dates.") }
            from.isBefore(_ui.value.today) -> return _ui.update { it.copy(formError = "Leave cannot start in the past.") }
            end.isBefore(from) -> return _ui.update { it.copy(formError = "The end date must be on or after the start date.") }
            reason.trim().length < 3 -> return _ui.update { it.copy(formError = "Give a short reason (at least 3 characters).") }
        }
        _ui.update { it.copy(sending = true, formError = null) }
        viewModelScope.launch {
            repo.applyLeave(LeaveApplyRequest(type, from.toString(), end.toString(), halfDay, reason.trim()))
                .onSuccess {
                    _ui.update { it.copy(sending = false, message = "Leave request sent for approval.") }
                    onDone()
                    load()
                }
                .onFailure { e ->
                    _ui.update { it.copy(sending = false, formError = e.friendlyMessage) }
                    if (e.isFeatureDisabled) attendance.onFeatureDisabled()
                }
        }
    }

    fun cancel(id: String, onDone: () -> Unit) {
        if (_ui.value.cancelling) return
        _ui.update { it.copy(cancelling = true, cancelError = null) }
        viewModelScope.launch {
            repo.cancelLeave(id)
                .onSuccess { _ui.update { it.copy(cancelling = false, message = "Leave cancelled.") }; onDone(); load() }
                .onFailure { e -> _ui.update { it.copy(cancelling = false, cancelError = e.friendlyMessage) } }
        }
    }
}

private fun typeLabel(t: String) = t.replace('_', ' ').replaceFirstChar { it.uppercase() }
private fun days(d: Double) = if (d % 1.0 == 0.0) d.toInt().toString() else String.format(Locale.ENGLISH, "%.1f", d)
private val PICKED = DateTimeFormatter.ofPattern("EEE, d MMM yyyy", Locale.ENGLISH)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LeavesScreen(vm: LeavesViewModel) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    RefreshOnResume(vm::load)
    var applying by remember { mutableStateOf(false) }
    var cancelling by remember { mutableStateOf<LeaveDto?>(null) }

    PullToRefreshBox(isRefreshing = ui.loading && ui.data != null, onRefresh = vm::load, modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 20.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier.fillMaxSize(),
        ) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(bottom = 4.dp)) {
                    Column(Modifier.weight(1f)) {
                        Text("Leaves", style = MaterialTheme.typography.headlineSmall)
                        Text("Request time off and follow its approval", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Button(
                        onClick = { vm.clear(); applying = true },
                        shape = RoundedCornerShape(14.dp),
                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
                    ) {
                        Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Apply")
                    }
                }
            }
            ui.error?.let { item { Banner(BannerKind.WARNING, "Could not refresh", it) } }
            ui.message?.let { item { Banner(BannerKind.SUCCESS, it, actionLabel = "OK", onAction = vm::clear) } }
            val data = ui.data
            if (data == null) {
                if (ui.loading) {
                    item { Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) { repeat(3) { SkeletonBlock(Modifier.width(140.dp), height = 104.dp, corner = 18.dp) } } }
                    items(3) { SkeletonCard(lines = 2) }
                }
            } else {
                if (data.balances.isNotEmpty()) {
                    item { SectionTitle("Balance") }
                    item {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp), contentPadding = PaddingValues(end = 4.dp)) {
                            items(data.balances) { BalanceCard(it) }
                        }
                    }
                }
                item { SectionTitle("Requests") }
                if (data.items.isEmpty()) item { EmptyNote("No leave requests yet. Tap Apply to request leave.") }
                items(data.items, key = { it.id }) { l -> LeaveRow(l) { vm.clear(); cancelling = l } }
            }
        }
    }

    if (applying) {
        ApplySheet(
            balances = ui.data?.balances.orEmpty(),
            today = ui.today,
            sending = ui.sending,
            error = ui.formError,
            onSend = { ty, f, t, h, r -> vm.apply(ty, f, t, h, r) { applying = false } },
            onDismiss = { applying = false },
        )
    }
    cancelling?.let { l ->
        ConfirmSheet(
            title = "Cancel this leave?",
            subtitle = "${typeLabel(l.type)} leave · ${days(l.days)} day(s)",
            message = if (l.from == l.to) TimeFormat.calendarDay(l.from) else "${TimeFormat.calendarDay(l.from)} – ${TimeFormat.calendarDay(l.to)}",
            icon = Icons.Filled.Delete,
            confirmText = "Cancel leave",
            dismissText = "Keep it",
            destructive = true,
            loading = ui.cancelling,
            error = ui.cancelError,
            onConfirm = { vm.cancel(l.id) { cancelling = null } },
            onDismiss = { cancelling = null },
        )
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(text, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(top = 4.dp))
}

@Composable
private fun BalanceCard(b: LeaveBalance) {
    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        modifier = Modifier.width(140.dp),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(typeLabel(b.type), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(b.available?.let { days(it) } ?: "∞", style = MaterialTheme.typography.headlineMedium, color = BrandBlue)
            Text(
                if (b.available == null) "No limit" else "left of ${days(b.quota)}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            if (b.pending > 0) Text("${days(b.pending)} pending", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun LeaveRow(l: LeaveDto, onCancel: () -> Unit) {
    val (label, color) = leaveStatusStyle(l.status)
    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "${typeLabel(l.type)} leave",
                    style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.weight(1f),
                )
                StatusChip(label, color)
            }
            Text(
                (if (l.from == l.to) TimeFormat.calendarDay(l.from) else "${TimeFormat.calendarDay(l.from)} – ${TimeFormat.calendarDay(l.to)}") +
                    " · ${days(l.days)} day${if (l.days == 1.0) "" else "s"}${if (l.halfDay) " (half)" else ""}",
                style = MaterialTheme.typography.bodyMedium,
            )
            if (!l.reason.isNullOrBlank()) Text(l.reason, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (!l.reviewNote.isNullOrBlank()) Text("Note: ${l.reviewNote}", style = MaterialTheme.typography.bodySmall)
            if (l.status == Contract.LeaveStatus.PENDING || l.status == Contract.LeaveStatus.APPROVED) {
                TextButton(onClick = onCancel, contentPadding = PaddingValues(0.dp)) { Text("Cancel request", color = MaterialTheme.colorScheme.error) }
            }
        }
    }
}

private fun LocalDate.utcMillis(): Long = atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
private fun Long.utcDate(): LocalDate = Instant.ofEpochMilli(this).atZone(ZoneOffset.UTC).toLocalDate()

@Composable
private fun ApplySheet(
    balances: List<LeaveBalance>,
    today: LocalDate,
    sending: Boolean,
    error: String?,
    onSend: (String, LocalDate?, LocalDate?, Boolean, String) -> Unit,
    onDismiss: () -> Unit,
) {
    val types = balances.map { it.type }.ifEmpty { Contract.LeaveType.ALL }
    var type by remember { mutableStateOf(types.first()) }
    var from by remember { mutableStateOf<LocalDate?>(null) }
    var to by remember { mutableStateOf<LocalDate?>(null) }
    var half by remember { mutableStateOf(false) }
    var reason by remember { mutableStateOf("") }
    var picking by remember { mutableStateOf<String?>(null) } // "from" | "to"
    val valid = from != null && (half || to != null) && reason.trim().length >= 3

    AppSheet(
        onDismiss = onDismiss,
        title = "Apply for leave",
        subtitle = "Your administrator approves it",
        icon = Icons.Filled.DateRange,
        dismissible = !sending,
        footer = { SheetPrimaryButton("Submit application", { onSend(type, from, to, half, reason) }, enabled = valid, loading = sending) },
    ) {
        SheetLabel("Leave type")
        types.forEach { t ->
            val b = balances.firstOrNull { it.type == t }
            val left = when {
                b == null -> null
                b.available == null || t == Contract.LeaveType.UNPAID -> "No limit"
                else -> "${days(b.available)} left"
            }
            SelectableRow(typeLabel(t), selected = t == type, onClick = { type = t }, trailing = left, enabled = !sending)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SheetLabel("From date")
                SoftPickerField(from?.let { PICKED.format(it) }, "Choose", { picking = "from" }, enabled = !sending)
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SheetLabel("To date")
                SoftPickerField(
                    (if (half) from else to)?.let { PICKED.format(it) },
                    "Choose",
                    { picking = "to" },
                    enabled = !sending && !half,
                )
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(checked = half, onCheckedChange = { half = it; if (it) to = from }, enabled = !sending)
            Column {
                Text("Half day", style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
                Text("A single date; To is the same as From", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        SheetLabel("Reason")
        SoftTextField(reason, { reason = it }, "Why do you need this leave?", singleLine = false, minLines = 3, enabled = !sending)
        SheetError(error)
    }

    picking?.let { which ->
        val min = if (which == "to") from ?: today else today
        DateSheetPicker(
            initial = if (which == "from") from else to ?: from,
            min = min,
            onPick = { d ->
                if (which == "from") {
                    from = d
                    if (half || to == null || to!!.isBefore(d)) to = d
                } else {
                    to = d
                }
                picking = null
            },
            onDismiss = { picking = null },
        )
    }
}

/** Material3 date picker; dates before [min] (the company's today) are disabled, as the server would refuse them. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DateSheetPicker(initial: LocalDate?, min: LocalDate, onPick: (LocalDate) -> Unit, onDismiss: () -> Unit) {
    val minMillis = min.utcMillis()
    val state = rememberDatePickerState(
        initialSelectedDateMillis = (initial ?: min).utcMillis(),
        yearRange = min.year..(min.year + 1),
        selectableDates = object : SelectableDates {
            override fun isSelectableDate(utcTimeMillis: Long) = utcTimeMillis >= minMillis
            override fun isSelectableYear(year: Int) = year >= min.year
        },
    )
    DatePickerDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            TextButton(onClick = { state.selectedDateMillis?.let { onPick(it.utcDate()) } }, enabled = state.selectedDateMillis != null) {
                Text("OK", fontWeight = FontWeight.SemiBold)
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        colors = androidx.compose.material3.DatePickerDefaults.colors(containerColor = MaterialTheme.colorScheme.surface),
    ) {
        DatePicker(state = state, showModeToggle = false, colors = androidx.compose.material3.DatePickerDefaults.colors(containerColor = MaterialTheme.colorScheme.surface, selectedDayContainerColor = BrandBlue, todayDateBorderColor = BrandBlue, todayContentColor = BrandBlue))
    }
}
