package `in`.chefotech.chefotrack.field.ui.tasks

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.api.TaskListItemDto
import `in`.chefotech.chefotrack.field.data.repository.TaskRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.ui.components.*
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.BrandRed
import `in`.chefotech.chefotrack.field.ui.theme.BrandYellow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class TasksUi(val loading: Boolean = false, val error: String? = null, val filter: String = "todo")

@HiltViewModel
class TasksViewModel @Inject constructor(
    private val repo: TaskRepository,
    settings: SettingsStore,
) : ViewModel() {
    private val _ui = MutableStateFlow(TasksUi())
    val ui: StateFlow<TasksUi> = _ui
    val items = repo.items
    val summary = repo.summary
    val timezone: StateFlow<String> = settings.settings.map { it.companyTimezone }.stateIn(viewModelScope, SharingStarted.Eagerly, "Asia/Kolkata")

    fun load() {
        if (_ui.value.loading) return
        _ui.update { it.copy(loading = true) }
        viewModelScope.launch {
            repo.refresh()
                .onSuccess { _ui.update { it.copy(loading = false, error = null) } }
                .onFailure { e -> _ui.update { it.copy(loading = false, error = e.message) } }
        }
    }

    fun setFilter(f: String) = _ui.update { it.copy(filter = f) }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TasksScreen(vm: TasksViewModel, onOpen: (String) -> Unit) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val items by vm.items.collectAsStateWithLifecycle()
    val tz by vm.timezone.collectAsStateWithLifecycle()
    RefreshOnResume(vm::load)
    val list = items
    val todo = list?.filter { it.status == "open" || it.status == "rework" }.orEmpty()
    val waiting = list?.filter { it.status == "submitted" }.orEmpty()
    val done = list?.filter { it.status == "approved" }.orEmpty()
    val shown = when (ui.filter) { "waiting" -> waiting; "done" -> done; else -> todo }

    PullToRefreshBox(isRefreshing = ui.loading && list != null, onRefresh = vm::load, modifier = Modifier.fillMaxSize()) {
        LazyColumn(contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 20.dp, bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxSize()) {
            item {
                Column {
                    Text("Tasks", style = MaterialTheme.typography.headlineSmall)
                    Text("Work given to you by your company", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            item {
                Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(Triple("todo", "To do", todo.size), Triple("waiting", "Submitted", waiting.size), Triple("done", "Done", done.size)).forEach { (k, l, n) ->
                        FilterChip(selected = ui.filter == k, onClick = { vm.setFilter(k) }, label = { Text(if (list != null) "$l · $n" else l) })
                    }
                }
            }
            ui.error?.let { item { Banner(BannerKind.WARNING, "Could not refresh", it) } }
            when {
                list == null && ui.loading -> items(3) { SkeletonCard(lines = 3) }
                list == null -> item { CenteredMessage("Could not load your tasks", "Pull down to try again.") }
                shown.isEmpty() -> item {
                    CenteredMessage(
                        when (ui.filter) { "waiting" -> "Nothing waiting for review"; "done" -> "No finished tasks yet"; else -> "You are all done" },
                        when (ui.filter) { "waiting" -> "Tasks you submit wait here until they are checked."; "done" -> "Approved tasks appear here."; else -> "New tasks from your company appear here, with a notification." },
                    )
                }
                else -> items(shown, key = { it.id }) { t -> TaskCard(t, tz, onClick = { onOpen(t.id) }) }
            }
        }
    }
}

/** One task in a list: new ones and urgent ones stand out. */
@Composable
fun TaskCard(t: TaskListItemDto, tz: String, onClick: () -> Unit) {
    val (label, color) = taskStatusStyle(t.status, t.overdue)
    val active = t.status == "open" || t.status == "rework"
    val isNew = active && !t.seen
    val prio = priorityStyle(t.priority)
    Card(
        onClick = onClick,
        colors = CardDefaults.cardColors(containerColor = if (isNew) BrandBlue.copy(alpha = 0.06f) else MaterialTheme.colorScheme.surface),
        border = when {
            isNew -> BorderStroke(1.5.dp, BrandBlue)
            t.overdue -> BorderStroke(1.dp, BrandRed.copy(alpha = 0.6f))
            t.status == "rework" -> BorderStroke(1.dp, BrandYellow)
            else -> null
        },
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (isNew) {
                        Surface(color = BrandBlue, shape = RoundedCornerShape(6.dp)) {
                            Text("NEW", color = MaterialTheme.colorScheme.onPrimary, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
                        }
                    }
                    Text(t.ref, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.weight(1f))
                    StatusChip(label, color)
                }
                Text(t.title, style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                dueText(t.deadline, tz, !active)?.let {
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = if (t.overdue) BrandRed else MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = if (t.overdue) FontWeight.SemiBold else FontWeight.Normal)
                }
                if (prio != null || t.attachmentCount > 0) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        prio?.let { (l, c) -> StatusChip(l, c) }
                        if (t.attachmentCount > 0) StatusChip("${t.attachmentCount} file${if (t.attachmentCount == 1) "" else "s"}", MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                if (t.status == "rework" && !t.reviewNote.isNullOrBlank()) {
                    Text("“${t.reviewNote}”", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2, overflow = TextOverflow.Ellipsis)
                }
            }
            Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

/** Home's task card: the to-do tasks (up to three) with View, and a link to all of them. */
@Composable
fun HomeTasksCard(vm: TasksViewModel, onOpen: (String) -> Unit, onOpenAll: () -> Unit) {
    val items by vm.items.collectAsStateWithLifecycle()
    val tz by vm.timezone.collectAsStateWithLifecycle()
    LaunchedEffect(Unit) { vm.load() }
    val todo = items?.filter { it.status == "open" || it.status == "rework" }.orEmpty()
    if (todo.isEmpty()) return
    val fresh = todo.count { !it.seen }
    SectionCard(
        title = if (fresh > 0) "Tasks · $fresh new" else "Your tasks",
        action = { TextButton(onClick = onOpenAll) { Text("All tasks") } },
    ) {
        todo.take(3).forEachIndexed { i, t ->
            if (i > 0) HorizontalDivider()
            HomeTaskRow(t, tz, onOpen = { onOpen(t.id) })
        }
        if (todo.size > 3) Text("+${todo.size - 3} more", style = MaterialTheme.typography.labelLarge, color = BrandBlue)
    }
}

@Composable
private fun HomeTaskRow(t: TaskListItemDto, tz: String, onOpen: () -> Unit) {
    val (label, color) = taskStatusStyle(t.status, t.overdue)
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
        if (!t.seen) {
            Dot(BrandBlue, 10.dp)
            Spacer(Modifier.width(8.dp))
        }
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                if (t.priority == "urgent") Icon(Icons.Filled.Warning, contentDescription = "Urgent", tint = BrandRed, modifier = Modifier.size(16.dp))
                Text(t.title, style = MaterialTheme.typography.titleSmall, fontWeight = if (!t.seen) FontWeight.Bold else FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            Text(
                dueText(t.deadline, tz, false) ?: label,
                style = MaterialTheme.typography.bodySmall,
                color = if (t.overdue) BrandRed else MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        Spacer(Modifier.width(8.dp))
        if (t.status == "rework") StatusChip(label, color)
        FilledTonalButton(onClick = onOpen, contentPadding = PaddingValues(horizontal = 16.dp)) { Text("View") }
    }
}
