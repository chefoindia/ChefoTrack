package `in`.chefotech.chefotrack.field.ui.consent

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.BrandMark
import `in`.chefotech.chefotrack.field.ui.components.LoadingButton
import `in`.chefotech.chefotrack.field.ui.components.SectionCard
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class ConsentUi(val loading: Boolean = false, val error: String? = null)

@HiltViewModel
class ConsentViewModel @Inject constructor(
    private val account: AccountRepository,
    settings: SettingsStore,
) : ViewModel() {
    private val _ui = MutableStateFlow(ConsentUi())
    val ui: StateFlow<ConsentUi> = _ui
    val companyName = settings.settings.map { it.companyName }

    fun accept(onDone: () -> Unit) {
        _ui.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            account.acceptConsent(BuildConfig.TRACKING_NOTICE_VERSION)
                .onSuccess { _ui.update { it.copy(loading = false) }; onDone() }
                .onFailure { e -> _ui.update { it.copy(loading = false, error = e.message) } }
        }
    }
}

/** Plain-language tracking notice. Shown before the first check-in and whenever not accepted. */
@Composable
fun ConsentScreen(vm: ConsentViewModel, onAccepted: () -> Unit, onSignOut: () -> Unit) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val company by vm.companyName.collectAsStateWithLifecycle("")
    var understood by remember { mutableStateOf(false) }
    val employer = company.ifBlank { "your employer" }

    // The points sit in one short card and the answer buttons are pinned to the bottom, so Accept is
    // always on screen without scrolling (the list still scrolls on very small phones).
    Column(Modifier.fillMaxSize().systemBarsPadding()) {
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(start = 20.dp, end = 20.dp, top = 20.dp),
            verticalArrangement = Arrangement.spacedBy(24.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                BrandMark(54.dp)
                Spacer(Modifier.width(12.dp))
                Column {
                    Text("Location tracking notice", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.SemiBold)
                    Text("Please read before your first check-in", style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            SectionCard {
                NoticePoint("What", "Your location, battery and network, and whether GPS and tracking are on.")
                NoticePoint("When", "Only from check-in to check-out. A notification shows while it is shared.")
                NoticePoint("Who sees it", "$employer and the people they allow. Never sold or used for ads.")
                NoticePoint("Why", "Attendance, work-site visits and your route. Fake locations are reported.")
                NoticePoint("To stop", "Check out. If you turn off location, $employer is told it was interrupted.")
                NoticePoint("Kept for", "As long as $employer sets; older location points are deleted automatically.")
            }
            ui.error?.let { Banner(BannerKind.ERROR, "Could not save your answer", it) }
        }
        Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                Checkbox(checked = understood, onCheckedChange = { understood = it })
                Text("I have read and understood this notice.", style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
            }
            LoadingButton("Accept and continue", ui.loading, enabled = understood, onClick = { vm.accept(onAccepted) })
            TextButton(onClick = onSignOut, modifier = Modifier.fillMaxWidth()) { Text("Not now — sign out") }
        }
    }
}

@Composable
private fun NoticePoint(label: String, body: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 14.dp)) {
        Text(label, style = MaterialTheme.typography.titleMedium, fontSize = 18.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.width(120.dp))
        Text(body, style = MaterialTheme.typography.bodyLarge, fontSize = 18.sp, lineHeight = 27.sp)
    }
}

@Composable
private fun NoticeSection(title: String, body: String) {
    SectionCard(title = title) {
        Text(body, style = MaterialTheme.typography.bodyMedium)
    }
}
