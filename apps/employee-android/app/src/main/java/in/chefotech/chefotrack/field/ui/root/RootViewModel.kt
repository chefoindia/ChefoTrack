package `in`.chefotech.chefotrack.field.ui.root

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.ui.navigation.Routes
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import `in`.chefotech.chefotrack.field.data.api.FeaturesDto
import kotlinx.coroutines.launch
import javax.inject.Inject

/** Decides the first screen (session check) and reacts when the server ends the session. */
@HiltViewModel
class RootViewModel @Inject constructor(
    private val account: AccountRepository,
    private val settings: SettingsStore,
    private val tasks: `in`.chefotech.chefotrack.field.data.repository.TaskRepository,
    private val alerts: `in`.chefotech.chefotrack.field.push.NotificationAlerts,
) : ViewModel() {

    /** Null while checking (the splash screen stays up). */
    private val _start = MutableStateFlow<String?>(null)
    val start: StateFlow<String?> = _start

    /** The owner's switches (cached from /attendance/today): hide what is turned off. */
    val features: StateFlow<FeaturesDto> = settings.settings.map { it.features }
        .stateIn(viewModelScope, SharingStarted.Eagerly, FeaturesDto())

    /** Unread notifications, for the bell in the top bar. */
    private val _unread = MutableStateFlow(0)
    val unread: StateFlow<Int> = _unread

    /** Task counts: the Tasks tab shows once the employee has ever had a task. */
    val taskSummary = tasks.summary

    /** A task to open, from a tapped notification. */
    private val _openTask = MutableStateFlow<String?>(null)
    val openTask: StateFlow<String?> = _openTask
    fun requestOpenTask(id: String?) { if (!id.isNullOrBlank()) _openTask.value = id }
    fun openTaskHandled() { _openTask.value = null }

    /** The token of an employer's invitation / reset link the app was opened with (App Links). */
    private val _invite = MutableStateFlow<String?>(null)
    val invite: StateFlow<String?> = _invite
    fun requestInvite(link: String?) {
        val host = runCatching { java.net.URI(`in`.chefotech.chefotrack.field.BuildConfig.PORTAL_URL).host }.getOrNull()
        `in`.chefotech.chefotrack.field.domain.InviteLink.token(link, host)?.let { _invite.value = it }
    }
    fun inviteHandled() { _invite.value = null }

    fun refreshUnread() {
        viewModelScope.launch {
            if (!account.isSignedIn()) return@launch
            alerts.ensureBackground()
            account.notifications().onSuccess { r ->
                _unread.value = r.unread
                // Without Firebase push, new items become phone notifications here (and in the background worker).
                alerts.showNew(r.items)
            }
            if (features.value.tasks) tasks.refreshSummary()
        }
    }

    private val _signedOut = MutableSharedFlow<String>(extraBufferCapacity = 1)
    val signedOut: SharedFlow<String> = _signedOut

    init {
        viewModelScope.launch {
            _start.value = if (!account.isSignedIn()) Routes.LOGIN else nextAfterLogin()
        }
        viewModelScope.launch { account.sessionEnded.collect { _signedOut.tryEmit(it) } }
    }

    /** Consent first, then the permission walkthrough once, then the dashboard. */
    suspend fun nextAfterLogin(): String {
        val s = settings.current()
        return when {
            !s.consentAccepted -> Routes.CONSENT
            !s.permissionsOnboarded -> Routes.permissions(onboarding = true)
            else -> Routes.HOME
        }
    }
}
