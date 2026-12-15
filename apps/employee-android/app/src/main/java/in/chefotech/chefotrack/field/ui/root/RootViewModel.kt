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
import kotlinx.coroutines.launch
import javax.inject.Inject

/** Decides the first screen (session check) and reacts when the server ends the session. */
@HiltViewModel
class RootViewModel @Inject constructor(
    private val account: AccountRepository,
    private val settings: SettingsStore,
) : ViewModel() {

    /** Null while checking (the splash screen stays up). */
    private val _start = MutableStateFlow<String?>(null)
    val start: StateFlow<String?> = _start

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
