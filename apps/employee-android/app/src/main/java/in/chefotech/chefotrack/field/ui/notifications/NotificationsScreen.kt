package `in`.chefotech.chefotrack.field.ui.notifications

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
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.api.NotificationDto
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.CenteredMessage
import `in`.chefotech.chefotrack.field.ui.components.Dot
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class NotificationsUi(
    val loading: Boolean = false,
    val items: List<NotificationDto> = emptyList(),
    val unread: Int = 0,
    val error: String? = null,
    val timezone: String = "Asia/Kolkata",
    val loaded: Boolean = false,
)

@HiltViewModel
class NotificationsViewModel @Inject constructor(
    private val repo: AccountRepository,
    private val settings: SettingsStore,
) : ViewModel() {
    private val _ui = MutableStateFlow(NotificationsUi())
    val ui: StateFlow<NotificationsUi> = _ui

    init {
        load()
    }

    fun load() {
        _ui.update { it.copy(loading = true) }
        viewModelScope.launch {
            val tz = settings.current().companyTimezone
            repo.notifications()
                .onSuccess { r -> _ui.update { it.copy(loading = false, items = r.items, unread = r.unread, error = null, timezone = tz, loaded = true) } }
                .onFailure { e -> _ui.update { it.copy(loading = false, error = e.message, timezone = tz, loaded = true) } }
        }
    }

    fun markRead(n: NotificationDto) {
        if (n.readAt != null) return
        viewModelScope.launch {
            repo.markRead(n.id).onSuccess {
                _ui.update { u ->
                    u.copy(items = u.items.map { if (it.id == n.id) it.copy(readAt = "read") else it }, unread = (u.unread - 1).coerceAtLeast(0))
                }
            }
        }
    }

    fun markAll() {
        viewModelScope.launch { repo.markAllRead().onSuccess { load() } }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationsScreen(vm: NotificationsViewModel) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    PullToRefreshBox(isRefreshing = ui.loading, onRefresh = vm::load, modifier = Modifier.fillMaxSize()) {
        LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxSize()) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Notifications", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
                    if (ui.unread > 0) TextButton(onClick = vm::markAll) { Text("Mark all read") }
                }
            }
            ui.error?.let { item { Banner(BannerKind.WARNING, "Could not load notifications", it) } }
            if (ui.loaded && ui.items.isEmpty() && ui.error == null) item { CenteredMessage("All caught up", "Updates about your attendance and leave appear here.") }
            items(ui.items, key = { it.id }) { n ->
                Card(
                    onClick = { vm.markRead(n) },
                    colors = CardDefaults.cardColors(
                        containerColor = if (n.readAt == null) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f) else MaterialTheme.colorScheme.surface,
                    ),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(Modifier.padding(14.dp), verticalAlignment = Alignment.Top) {
                        if (n.readAt == null) {
                            Column(Modifier.padding(top = 6.dp)) { Dot(BrandBlue, 8.dp) }
                            Spacer(Modifier.width(10.dp))
                        }
                        Column(Modifier.weight(1f)) {
                            Text(n.title, style = MaterialTheme.typography.titleSmall, fontWeight = if (n.readAt == null) FontWeight.Bold else FontWeight.Medium)
                            if (n.body.isNotBlank()) Text(n.body, style = MaterialTheme.typography.bodyMedium)
                            Text(TimeFormat.dateTime(n.createdAt, ui.timezone), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    }
}
