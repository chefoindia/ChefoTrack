package `in`.chefotech.chefotrack.field.ui.leaves

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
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
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.LeaveApplyRequest
import `in`.chefotech.chefotrack.field.data.api.LeaveBalance
import `in`.chefotech.chefotrack.field.data.api.LeaveDto
import `in`.chefotech.chefotrack.field.data.api.LeavesResponse
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.CenteredMessage
import `in`.chefotech.chefotrack.field.ui.components.StatusChip
import `in`.chefotech.chefotrack.field.ui.components.leaveStatusStyle
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.util.Locale
import javax.inject.Inject

data class LeavesUi(
    val loading: Boolean = false,
    val data: LeavesResponse? = null,
    val error: String? = null,
    val message: String? = null,
    val sending: Boolean = false,
    val formError: String? = null,
)

@HiltViewModel
class LeavesViewModel @Inject constructor(private val repo: AccountRepository) : ViewModel() {
    private val _ui = MutableStateFlow(LeavesUi())
    val ui: StateFlow<LeavesUi> = _ui

    init {
        viewModelScope.launch {
            _ui.update { it.copy(data = repo.cachedLeaves()) }
            load()
        }
    }

    fun load() {
        _ui.update { it.copy(loading = true) }
        viewModelScope.launch {
            repo.leaves()
                .onSuccess { d -> _ui.update { it.copy(loading = false, data = d, error = null) } }
                .onFailure { e -> _ui.update { it.copy(loading = false, error = e.message) } }
        }
    }

    fun clear() = _ui.update { it.copy(message = null, formError = null) }

    fun apply(type: String, from: String, to: String, halfDay: Boolean, reason: String, onDone: () -> Unit) {
        val f = runCatching { LocalDate.parse(from.trim()) }.getOrNull()
        val t = if (halfDay) f else runCatching { LocalDate.parse(to.trim()) }.getOrNull()
        when {
            f == null || t == null -> return _ui.update { it.copy(formError = "Enter dates as YYYY-MM-DD.") }
            t.isBefore(f) -> return _ui.update { it.copy(formError = "End date must be on or after the start date.") }
            reason.trim().length < 3 -> return _ui.update { it.copy(formError = "Give a short reason (at least 3 characters).") }
        }
        _ui.update { it.copy(sending = true, formError = null) }
        viewModelScope.launch {
            repo.applyLeave(LeaveApplyRequest(type, f.toString(), t.toString(), halfDay, reason.trim()))
                .onSuccess {
                    _ui.update { it.copy(sending = false, message = "Leave request sent for approval.") }
                    onDone()
                    load()
                }
                .onFailure { e -> _ui.update { it.copy(sending = false, formError = e.message) } }
        }
    }

    fun cancel(id: String) {
        viewModelScope.launch {
            repo.cancelLeave(id)
                .onSuccess { _ui.update { it.copy(message = "Leave cancelled.") }; load() }
                .onFailure { e -> _ui.update { it.copy(error = e.message) } }
        }
    }
}

private fun typeLabel(t: String) = t.replaceFirstChar { it.uppercase() }
private fun days(d: Double) = if (d % 1.0 == 0.0) d.toInt().toString() else String.format(Locale.ENGLISH, "%.1f", d)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LeavesScreen(vm: LeavesViewModel) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    var applying by remember { mutableStateOf(false) }
    var cancelling by remember { mutableStateOf<LeaveDto?>(null) }

    PullToRefreshBox(isRefreshing = ui.loading, onRefresh = vm::load, modifier = Modifier.fillMaxSize()) {
        LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxSize()) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Leaves", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
                    Button(onClick = { vm.clear(); applying = true }) { Text("Apply") }
                }
            }
            ui.error?.let { item { Banner(BannerKind.WARNING, "Could not refresh", it) } }
            ui.message?.let { item { Banner(BannerKind.SUCCESS, it, actionLabel = "OK", onAction = vm::clear) } }
            val data = ui.data
            if (data != null) {
                if (data.balances.isNotEmpty()) {
                    item {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) { items(data.balances) { BalanceCard(it) } }
                    }
                }
                if (data.items.isEmpty()) item { CenteredMessage("No leave requests yet", "Tap Apply to request leave.") }
                items(data.items, key = { it.id }) { l -> LeaveRow(l) { cancelling = l } }
            }
        }
    }

    if (applying) {
        ApplyDialog(
            types = ui.data?.balances?.map { it.type }?.ifEmpty { null } ?: Contract.LeaveType.ALL,
            sending = ui.sending,
            error = ui.formError,
            onSend = { ty, f, t, h, r -> vm.apply(ty, f, t, h, r) { applying = false } },
            onDismiss = { applying = false },
        )
    }
    cancelling?.let { l ->
        AlertDialog(
            onDismissRequest = { cancelling = null },
            title = { Text("Cancel this leave?") },
            text = { Text("${typeLabel(l.type)} leave, ${TimeFormat.calendarDay(l.from)} – ${TimeFormat.calendarDay(l.to)}") },
            confirmButton = { Button(onClick = { vm.cancel(l.id); cancelling = null }) { Text("Cancel leave") } },
            dismissButton = { TextButton(onClick = { cancelling = null }) { Text("Keep") } },
        )
    }
}

@Composable
private fun BalanceCard(b: LeaveBalance) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
        Column(Modifier.padding(14.dp)) {
            Text(typeLabel(b.type), style = MaterialTheme.typography.titleSmall)
            Text(b.available?.let { days(it) } ?: "—", style = MaterialTheme.typography.headlineMedium)
            Text(
                if (b.available == null) "unpaid · no limit" else "available of ${days(b.quota)}",
                style = MaterialTheme.typography.labelSmall,
            )
            if (b.pending > 0) Text("${days(b.pending)} pending", style = MaterialTheme.typography.labelSmall)
        }
    }
}

@Composable
private fun LeaveRow(l: LeaveDto, onCancel: () -> Unit) {
    val (label, color) = leaveStatusStyle(l.status)
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface), modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${typeLabel(l.type)} · ${days(l.days)} day(s)${if (l.halfDay) " (half)" else ""}", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                StatusChip(label, color)
            }
            Text(
                if (l.from == l.to) TimeFormat.calendarDay(l.from) else "${TimeFormat.calendarDay(l.from)} – ${TimeFormat.calendarDay(l.to)}",
                style = MaterialTheme.typography.bodyMedium,
            )
            if (!l.reason.isNullOrBlank()) Text(l.reason, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (!l.reviewNote.isNullOrBlank()) Text("Note: ${l.reviewNote}", style = MaterialTheme.typography.bodySmall)
            if (l.status == Contract.LeaveStatus.PENDING || l.status == Contract.LeaveStatus.APPROVED) {
                TextButton(onClick = onCancel) { Text("Cancel") }
            }
        }
    }
}

@Composable
private fun ApplyDialog(
    types: List<String>,
    sending: Boolean,
    error: String?,
    onSend: (String, String, String, Boolean, String) -> Unit,
    onDismiss: () -> Unit,
) {
    var type by remember { mutableStateOf(types.first()) }
    var from by remember { mutableStateOf(LocalDate.now().plusDays(1).toString()) }
    var to by remember { mutableStateOf(LocalDate.now().plusDays(1).toString()) }
    var half by remember { mutableStateOf(false) }
    var reason by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Apply for leave") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(types) { t -> FilterChip(selected = t == type, onClick = { type = t }, label = { Text(typeLabel(t)) }) }
                }
                OutlinedTextField(from, { from = it; if (half) to = it }, label = { Text("From (YYYY-MM-DD)") }, singleLine = true)
                if (!half) OutlinedTextField(to, { to = it }, label = { Text("To (YYYY-MM-DD)") }, singleLine = true)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = half, onCheckedChange = { half = it; if (it) to = from })
                    Text("Half day (single date)")
                }
                OutlinedTextField(reason, { reason = it }, label = { Text("Reason") }, minLines = 2)
                if (error != null) Text(error, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
            }
        },
        confirmButton = { Button(onClick = { onSend(type, from, to, half, reason) }, enabled = !sending) { Text(if (sending) "Sending…" else "Send request") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
    )
}
