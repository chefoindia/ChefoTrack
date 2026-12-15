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

    Column(
        Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            BrandMark(44.dp)
            Spacer(Modifier.width(12.dp))
            Column {
                Text("Location tracking notice", style = MaterialTheme.typography.headlineSmall)
                Text("Please read before your first check-in", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }

        NoticeSection(
            "What is collected",
            "Your phone's location (latitude, longitude, accuracy, speed and direction), battery level, network type, " +
                "and whether location permission, GPS and this app's tracking service are working. " +
                "Check-in and check-out also record your location at that moment.",
        )
        NoticeSection(
            "When",
            "Only between check-in and check-out. Nothing is collected before you check in or after you check out. " +
                "While location is being shared you will always see a notification that says so.",
        )
        NoticeSection(
            "Who sees it",
            "$employer — the owner, and the admins or supervisors they allow. ChefoTech (the maker of ChefoTrack) processes " +
                "it for $employer and does not sell it or use it for advertising.",
        )
        NoticeSection(
            "Why",
            "To record attendance, confirm work-site visits, and show your route during working hours. " +
                "Fake (mock) locations are detected and reported.",
        )
        NoticeSection(
            "How to stop",
            "Check out in the app. That ends location sharing immediately. You can also turn off location permission at any " +
                "time; the app will tell you and $employer that tracking was interrupted.",
        )
        NoticeSection(
            "How long it is kept",
            "$employer sets how long location history is kept; older points are deleted automatically. " +
                "Attendance records are kept as employment records.",
        )

        ui.error?.let { Banner(BannerKind.ERROR, "Could not save your answer", it) }

        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
            Checkbox(checked = understood, onCheckedChange = { understood = it })
            Text("I have read and understood this notice.", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
        }
        LoadingButton("Accept and continue", ui.loading, enabled = understood, onClick = { vm.accept(onAccepted) })
        TextButton(onClick = onSignOut, modifier = Modifier.fillMaxWidth()) { Text("Not now — sign out") }
        Spacer(Modifier.height(8.dp))
    }
}

@Composable
private fun NoticeSection(title: String, body: String) {
    SectionCard(title = title) {
        Text(body, style = MaterialTheme.typography.bodyMedium)
    }
}
