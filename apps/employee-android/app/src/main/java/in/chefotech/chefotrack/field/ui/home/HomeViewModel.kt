package `in`.chefotech.chefotrack.field.ui.home

import android.location.Location
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.api.ApiException
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
import `in`.chefotech.chefotrack.field.data.repository.TodayState
import `in`.chefotech.chefotrack.field.data.repository.TrackingRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.domain.LocationAccess
import `in`.chefotech.chefotrack.field.domain.TrackingStatus
import `in`.chefotech.chefotrack.field.push.PushRegistrar
import `in`.chefotech.chefotrack.field.tracking.DeviceStatusReader
import `in`.chefotech.chefotrack.field.tracking.FixProgress
import `in`.chefotech.chefotrack.field.tracking.LocationFetcher
import `in`.chefotech.chefotrack.field.tracking.StartResult
import `in`.chefotech.chefotrack.field.tracking.SyncScheduler
import `in`.chefotech.chefotrack.field.tracking.TrackingStatusRepository
import `in`.chefotech.chefotrack.field.tracking.WorkSessionManager
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

sealed interface HomeAction {
    data object Idle : HomeAction
    /** Getting a location fix; [accuracy] is the best so far (metres), null while searching. */
    data class Locating(val purpose: String, val accuracy: Float?) : HomeAction
    data class Submitting(val purpose: String) : HomeAction
}

data class ActionError(val title: String, val message: String, val code: String? = null)

data class HomeUi(
    val refreshing: Boolean = false,
    val loadError: String? = null,
    val action: HomeAction = HomeAction.Idle,
    val actionError: ActionError? = null,
    val info: String? = null,
    val askBackgroundBeforeCheckIn: Boolean = false,
    val employeeName: String = "",
    val companyName: String = "",
)

sealed interface HomeEvent {
    data object NeedConsent : HomeEvent
    data object NeedPermissions : HomeEvent
}

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val attendance: AttendanceRepository,
    private val session: WorkSessionManager,
    private val fetcher: LocationFetcher,
    private val reader: DeviceStatusReader,
    private val statusRepo: TrackingStatusRepository,
    private val tracking: TrackingRepository,
    private val settings: SettingsStore,
    private val scheduler: SyncScheduler,
    private val push: PushRegistrar,
) : ViewModel() {

    val today: StateFlow<TodayState?> = attendance.today
    val status: StateFlow<TrackingStatus?> = statusRepo.status

    private val _ui = MutableStateFlow(HomeUi())
    val ui: StateFlow<HomeUi> = _ui

    private val _events = MutableSharedFlow<HomeEvent>(extraBufferCapacity = 2)
    val events: SharedFlow<HomeEvent> = _events

    private var pushRegistered = false

    init {
        viewModelScope.launch {
            attendance.loadCachedToday()
            val s = settings.current()
            _ui.update { it.copy(employeeName = s.employeeName, companyName = s.companyName) }
        }
        refresh()
    }

    fun refresh() {
        if (_ui.value.refreshing) return
        _ui.update { it.copy(refreshing = true) }
        statusRepo.refresh()
        viewModelScope.launch {
            attendance.refreshToday()
                .onSuccess { st ->
                    _ui.update { it.copy(refreshing = false, loadError = null) }
                    if (!st.today.consentAccepted) _events.tryEmit(HomeEvent.NeedConsent)
                    val r = session.reconcile(st, inForeground = true)
                    if (r is StartResult.NotAllowed) _ui.update { it.copy(info = r.reason) }
                    if (!pushRegistered) {
                        pushRegistered = true
                        push.register()
                    }
                }
                .onFailure { e ->
                    val cached = attendance.today.value
                    val msg = if (cached != null && (e as? ApiException)?.isNetwork == true) {
                        "Offline. Showing what the server said at ${TimeFormat.time(cached.savedAt, cached.today.timezone)}. Times update when you are back online."
                    } else {
                        e.message
                    }
                    _ui.update { it.copy(refreshing = false, loadError = msg) }
                }
            if (tracking.pending() > 0) scheduler.syncSoon()
        }
    }

    fun dismissError() = _ui.update { it.copy(actionError = null, info = null) }

    /** Location must be allowed (and GPS on) to fetch the check-in fix. */
    private fun locationReady(): Boolean {
        if (reader.locationAccess() == LocationAccess.DENIED) {
            _events.tryEmit(HomeEvent.NeedPermissions)
            _ui.update { it.copy(actionError = ActionError("Location permission needed", "Allow location so your check-in location can be recorded.")) }
            return false
        }
        if (!reader.gpsEnabled()) {
            _ui.update { it.copy(actionError = ActionError("Location is off", "Turn on Location (GPS) and try again.", "GPS_OFF")) }
            return false
        }
        return true
    }

    fun checkIn(skipBackgroundCheck: Boolean = false) {
        if (_ui.value.action != HomeAction.Idle) return
        _ui.update { it.copy(actionError = null, info = null, askBackgroundBeforeCheckIn = false) }
        if (!locationReady()) return
        if (!skipBackgroundCheck && !reader.backgroundGranted()) {
            _ui.update { it.copy(askBackgroundBeforeCheckIn = true) }
            return
        }
        withFix("Check in", timeoutMs = 25_000) { loc ->
            session.checkIn(loc)
                .onSuccess { (r, started) ->
                    val zone = r.attendance.checkIn?.zoneName?.let { " at $it" } ?: ""
                    val msg = "Checked in$zone at ${TimeFormat.time(r.attendance.checkIn?.at, attendance.today.value?.today?.timezone)}." +
                        if (started is StartResult.NotAllowed) " ${started.reason}" else " Location sharing is on until you check out."
                    _ui.update { it.copy(info = msg) }
                }
                .onFailure { showError("Could not check in", it) }
        }
    }

    fun dismissBackgroundPrompt() = _ui.update { it.copy(askBackgroundBeforeCheckIn = false) }

    fun checkOut() {
        if (_ui.value.action != HomeAction.Idle) return
        _ui.update { it.copy(actionError = null, info = null) }
        val requireLocation = attendance.today.value?.today?.requireLocation ?: true
        if (requireLocation && !locationReady()) return
        withFix("Check out", timeoutMs = 20_000, optional = !requireLocation) { loc ->
            session.checkOut(loc)
                .onSuccess { r ->
                    val tz = attendance.today.value?.today?.timezone
                    _ui.update {
                        it.copy(info = "Checked out at ${TimeFormat.time(r.attendance.checkOut?.at, tz)}. Worked ${TimeFormat.minutes(r.attendance.workedMinutes)}. Location sharing has stopped.")
                    }
                }
                .onFailure { showError("Could not check out", it) }
        }
    }

    fun startBreak(type: String) {
        if (_ui.value.action != HomeAction.Idle) return
        _ui.update { it.copy(actionError = null, info = null) }
        withFix("Start break", timeoutMs = 8_000, goodAccuracy = 50f, optional = true) { loc ->
            attendance.startBreak(type, loc?.latitude, loc?.longitude)
                .onSuccess {
                    settingsNudge()
                    attendance.refreshToday()
                }
                .onFailure { showError("Could not start the break", it) }
        }
    }

    fun endBreak() {
        if (_ui.value.action != HomeAction.Idle) return
        _ui.update { it.copy(actionError = null, info = null) }
        withFix("End break", timeoutMs = 8_000, goodAccuracy = 50f, optional = true) { loc ->
            attendance.endBreak(loc?.latitude, loc?.longitude)
                .onSuccess { r ->
                    if (r.overAllowance == true) _ui.update { it.copy(info = "Your breaks today are over the allowed time.") }
                    settingsNudge()
                    attendance.refreshToday()
                }
                .onFailure { showError("Could not end the break", it) }
        }
    }

    fun resumeTracking() {
        viewModelScope.launch {
            when (val r = session.resumeTracking()) {
                StartResult.Started -> _ui.update { it.copy(info = "Location sharing resumed.") }
                is StartResult.NotAllowed -> _ui.update { it.copy(actionError = ActionError("Could not resume", r.reason)) }
            }
            statusRepo.refresh()
        }
    }

    private fun settingsNudge() = statusRepo.refresh()

    private fun withFix(
        purpose: String,
        timeoutMs: Long,
        goodAccuracy: Float = 30f,
        optional: Boolean = false,
        submit: suspend (Location?) -> Unit,
    ) {
        viewModelScope.launch {
            var loc: Location? = null
            var failure: String? = null
            _ui.update { it.copy(action = HomeAction.Locating(purpose, null)) }
            if (reader.hasForegroundLocation() && reader.gpsEnabled()) {
                fetcher.bestFix(timeoutMs, goodAccuracy).collect { p ->
                    when (p) {
                        FixProgress.Searching -> Unit
                        is FixProgress.Improving -> _ui.update { it.copy(action = HomeAction.Locating(purpose, p.accuracyMeters)) }
                        is FixProgress.Done -> loc = p.location
                        is FixProgress.Failed -> failure = p.message
                    }
                }
            } else {
                failure = "Location is not available."
            }
            if (loc == null && !optional) {
                _ui.update { it.copy(action = HomeAction.Idle, actionError = ActionError("Location not found", failure ?: "Could not get your location.")) }
                return@launch
            }
            _ui.update { it.copy(action = HomeAction.Submitting(purpose)) }
            submit(loc)
            _ui.update { it.copy(action = HomeAction.Idle) }
            statusRepo.refresh()
        }
    }

    private fun showError(title: String, t: Throwable) {
        val e = t as? ApiException
        val msg = when (e?.code) {
            Contract.ErrorCode.OUTSIDE_ZONE -> {
                val d = e.distanceMeters?.let { m -> if (m >= 1000) String.format(java.util.Locale.ENGLISH, "%.1f km", m / 1000) else "${m.toInt()} m" }
                if (d != null && e.zoneName != null) "You are about $d from ${e.zoneName}. Move inside the work zone and try again." else e.message
            }
            else -> t.message ?: "Something went wrong."
        }
        _ui.update { it.copy(actionError = ActionError(title, msg, e?.code)) }
        when (e?.code) {
            Contract.ErrorCode.CONSENT_REQUIRED -> _events.tryEmit(HomeEvent.NeedConsent)
            Contract.ErrorCode.ALREADY_CHECKED_IN, Contract.ErrorCode.NOT_CHECKED_IN, Contract.ErrorCode.ALREADY_CHECKED_OUT -> {
                // The server knows better than our cached state: reload.
                viewModelScope.launch { attendance.refreshToday().onSuccess { session.reconcile(it, inForeground = true) } }
            }
        }
    }
}
