package `in`.chefotech.chefotrack.field.ui.sops

import `in`.chefotech.chefotrack.field.ui.components.BrandMark
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.ui.components.RefreshOnResume
import `in`.chefotech.chefotrack.field.data.api.SopDetailResponse
import `in`.chefotech.chefotrack.field.data.api.SopSummaryDto
import `in`.chefotech.chefotrack.field.data.repository.SopRepository
import `in`.chefotech.chefotrack.field.data.repository.toRead
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.CenteredMessage
import `in`.chefotech.chefotrack.field.ui.components.LoadingButton
import `in`.chefotech.chefotrack.field.ui.components.StatusChip
import `in`.chefotech.chefotrack.field.ui.components.SystemIntents
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.SuccessGreen
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject
import `in`.chefotech.chefotrack.field.data.api.friendlyMessage
import `in`.chefotech.chefotrack.field.data.api.isFeatureDisabled

/* ---------------- list ---------------- */

data class SopListUi(val loading: Boolean = false, val error: String? = null, val loaded: Boolean = false, val timezone: String = "Asia/Kolkata")

@HiltViewModel
class SopsViewModel @Inject constructor(
    private val repo: SopRepository,
    private val settings: SettingsStore,
    private val attendance: `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository,
) : ViewModel() {
    val items: StateFlow<List<SopSummaryDto>?> = repo.items
    private val _ui = MutableStateFlow(SopListUi())
    val ui: StateFlow<SopListUi> = _ui

    init {
        viewModelScope.launch {
            repo.loadCached()
            _ui.update { it.copy(timezone = settings.current().companyTimezone) }
        }
        load()
    }

    fun load() {
        if (_ui.value.loading) return
        _ui.update { it.copy(loading = true) }
        viewModelScope.launch {
            repo.refresh()
                .onSuccess { _ui.update { it.copy(loading = false, error = null, loaded = true) } }
                .onFailure { e ->
                    _ui.update { it.copy(loading = false, error = e.friendlyMessage, loaded = true) }
                    if (e.isFeatureDisabled) attendance.onFeatureDisabled()
                }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SopsScreen(vm: SopsViewModel, onBack: () -> Unit, onOpen: (String) -> Unit) {
    RefreshOnResume(vm::load)
    val ui by vm.ui.collectAsStateWithLifecycle()
    val items by vm.items.collectAsStateWithLifecycle()
    val list = items.orEmpty()
    Scaffold(topBar = { TopAppBar(title = { Text("Company SOPs") }, navigationIcon = { TextButton(onClick = onBack) { Text("Back") } }, actions = { BrandMark(28.dp); Spacer(Modifier.width(14.dp)) }) }) { pad ->
        PullToRefreshBox(isRefreshing = ui.loading, onRefresh = vm::load, modifier = Modifier.fillMaxSize().padding(pad)) {
            LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxSize()) {
                val toRead = list.toRead()
                if (list.isNotEmpty()) {
                    item {
                        Text(
                            if (toRead > 0) "$toRead to read and acknowledge" else "You are up to date with every SOP that needs your acknowledgement.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
                ui.error?.let { item { Banner(BannerKind.WARNING, "Could not load SOPs", it) } }
                if (ui.loaded && list.isEmpty() && ui.error == null) {
                    item { CenteredMessage("No SOPs yet", "Procedures and policies your employer publishes for you appear here.") }
                }
                items(list, key = { it.id }) { s -> SopRow(s, ui.timezone) { onOpen(s.id) } }
            }
        }
    }
}

@Composable
private fun SopRow(s: SopSummaryDto, tz: String, onClick: () -> Unit) {
    val pending = s.requireAck && !s.acknowledged
    Card(
        onClick = onClick,
        colors = CardDefaults.cardColors(
            containerColor = if (pending) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f) else MaterialTheme.colorScheme.surface,
        ),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                StatusChip(s.category.ifBlank { "General" }, BrandBlue)
                if (pending) StatusChip(if (s.version > 1) "Updated" else "New", WarningAmber)
                Spacer(Modifier.weight(1f))
                if (s.acknowledged) {
                    Icon(Icons.Filled.CheckCircle, contentDescription = null, tint = SuccessGreen, modifier = Modifier.size(18.dp))
                    Text("Read", color = SuccessGreen, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                }
            }
            Text(s.title, style = MaterialTheme.typography.titleSmall, fontWeight = if (pending) FontWeight.Bold else FontWeight.Medium)
            Text(
                listOfNotNull(
                    "Version ${s.version}",
                    s.publishedAt?.let { "published ${TimeFormat.dateTime(it, tz)}" },
                ).joinToString(" · "),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

/* ---------------- detail ---------------- */

data class SopDetailUi(
    val loading: Boolean = true,
    val detail: SopDetailResponse? = null,
    val error: String? = null,
    val acking: Boolean = false,
    val ackError: String? = null,
    val timezone: String = "Asia/Kolkata",
)

@HiltViewModel
class SopDetailViewModel @Inject constructor(
    private val repo: SopRepository,
    private val settings: SettingsStore,
    savedState: SavedStateHandle,
) : ViewModel() {
    private val id: String = savedState.get<String>(ARG_ID).orEmpty()
    private val _ui = MutableStateFlow(SopDetailUi())
    val ui: StateFlow<SopDetailUi> = _ui

    init {
        load()
    }

    fun load() {
        _ui.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            val tz = settings.current().companyTimezone
            repo.detail(id)
                .onSuccess { d -> _ui.update { it.copy(loading = false, detail = d, timezone = tz) } }
                .onFailure { e -> _ui.update { it.copy(loading = false, error = e.message, timezone = tz) } }
        }
    }

    fun acknowledge() {
        val d = _ui.value.detail ?: return
        if (_ui.value.acking || d.acknowledged) return
        _ui.update { it.copy(acking = true, ackError = null) }
        viewModelScope.launch {
            repo.acknowledge(id)
                .onSuccess { r -> _ui.update { it.copy(acking = false, detail = d.copy(acknowledged = true, acknowledgedAt = r.acknowledgedAt)) } }
                .onFailure { e -> _ui.update { it.copy(acking = false, ackError = e.message) } }
        }
    }

    companion object {
        const val ARG_ID = "id"
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SopDetailScreen(vm: SopDetailViewModel, onBack: () -> Unit) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val d = ui.detail
    val needsAck = d != null && d.sop.requireAck && !d.acknowledged
    Scaffold(
        topBar = { TopAppBar(title = { Text("SOP") }, navigationIcon = { TextButton(onClick = onBack) { Text("Back") } }, actions = { BrandMark(28.dp); Spacer(Modifier.width(14.dp)) }) },
        bottomBar = {
            // Sticky: stays visible however long the body is.
            if (needsAck) {
                Surface(tonalElevation = 3.dp, shadowElevation = 6.dp) {
                    Column(Modifier.fillMaxWidth().navigationBarsPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        ui.ackError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                        LoadingButton("I have read and understood this", ui.acking, onClick = vm::acknowledge)
                    }
                }
            }
        },
    ) { pad ->
        when {
            d == null && ui.loading -> CenteredMessage("Loading…", modifier = Modifier.padding(pad))
            d == null -> CenteredMessage("Could not open this SOP", ui.error, modifier = Modifier.padding(pad)) {
                OutlinedButton(onClick = vm::load) { Text("Try again") }
            }
            else -> Column(
                Modifier.fillMaxSize().padding(pad).verticalScroll(rememberScrollState()).padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                val sop = d.sop
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    StatusChip(sop.category.ifBlank { "General" }, BrandBlue)
                    StatusChip("Version ${sop.version}", MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Text(sop.title, style = MaterialTheme.typography.headlineSmall)
                sop.publishedAt?.let {
                    Text("Published ${TimeFormat.dateTime(it, ui.timezone)}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                if (d.acknowledged) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.CheckCircle, contentDescription = null, tint = SuccessGreen, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(
                            "You acknowledged this" + (d.acknowledgedAt?.let { " on ${TimeFormat.dateTime(it, ui.timezone)}" } ?: ""),
                            color = SuccessGreen,
                            style = MaterialTheme.typography.labelLarge,
                        )
                    }
                }
                HorizontalDivider()
                SelectionContainer {
                    // Plain text: line breaks are kept as written.
                    Text(sop.body, style = MaterialTheme.typography.bodyLarge)
                }
                if (sop.attachments.isNotEmpty()) {
                    HorizontalDivider()
                    Text("Attachments", style = MaterialTheme.typography.titleMedium)
                    sop.attachments.forEach { a ->
                        OutlinedButton(
                            onClick = { SystemIntents.openUrl(context, a.url) },
                            enabled = a.url.startsWith("https://") || a.url.startsWith("http://"),
                            modifier = Modifier.fillMaxWidth(),
                        ) { Text(a.name.ifBlank { "Attachment" }) }
                    }
                }
                Spacer(Modifier.size(8.dp))
            }
        }
    }
}
