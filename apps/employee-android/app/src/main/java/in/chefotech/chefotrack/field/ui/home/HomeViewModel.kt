package `in`.chefotech.chefotrack.field.ui.home

import android.location.Location
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.api.ApiException
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.FEATURE_OFF_MESSAGE
import `in`.chefotech.chefotrack.field.data.api.ResumeRequest
import `in`.chefotech.chefotrack.field.data.api.SopSummaryDto
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
import `in`.chefotech.chefotrack.field.data.repository.SopRepository
import `in`.chefotech.chefotrack.field.data.repository.TodayState
import `in`.chefotech.chefotrack.field.data.repository.TrackingRepository
import `in`.chefotech.chefotrack.field.data.settings.AppSettings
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
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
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

/** Where the Home map points: the tracking service's last fix, or a one-off position when not checked in. */
data class MapPoint(val lat: Double, val lng: Double, val at: Long, val live: Boolean)

data class RecheckInUi(val open: Boolean = false, val error: String? = null)

data class HomeUi(
    val refreshing: Boolean = false,
    val loadError: String? = null,
    val action: HomeAction = HomeAction.Idle,
    val actionError: ActionError? = null,
    val info: String? = null,
    val askBackgroundBeforeCheckIn: Boolean = false,
    val employeeName: String = "",
    val companyName: String = "",
    val recheckIn: RecheckInUi = RecheckInUi(),
    /** One-off position for the map when not checked in. */
    val herePoint: MapPoint? = null,
    val locatingHere: Boolean = false,
    /** Today's route from check-in, one list per continuous stretch (empty until loaded). */
    val route: List<List<MapPoint>> = emptyList(),
    val routeMeters: Double = 0.0,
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
    private val sopRepo: SopRepository,
) : ViewModel() {

    /** For the "Company SOPs — N to read" card (null until loaded). */
    val sops: StateFlow<List<SopSummaryDto>?> = sopRepo.items

    val today: StateFlow<TodayState?> = attendance.today
    val status: StateFlow<TrackingStatus?> = statusRepo.status
    val appSettings: StateFlow<AppSettings> = settings.settings.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), AppSettings())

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
                    // Best effort: the card keeps the last known list when offline. Skipped when switched off.
                    if (st.today.features.sops) {
                        sopRepo.loadCached()
                        sopRepo.refresh()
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
                    if (cached?.today?.features?.sops != false) sopRepo.loadCached()
                }
            if (tracking.pending() > 0) scheduler.syncSoon()
            refreshHere()
            loadRoute()
        }
    }

    private var routeJob: kotlinx.coroutines.Job? = null

    /**
     * The line of where they went today. Reloaded every 2 minutes while checked in and the screen is
     * open, so it grows as they move; the newest few metres are joined on from the live position.
     */
    private fun loadRoute() {
        if (attendance.today.value?.isOpen != true) {
            routeJob?.cancel()
            routeJob = null
            return
        }
        if (routeJob?.isActive == true) return
        routeJob = viewModelScope.launch {
            while (true) {
                if (attendance.today.value?.isOpen != true) break
                if (tracking.pending() > 0) runCatching { tracking.uploadNow() }
                tracking.myRoute().onSuccess { r ->
                    val segs = r.segments.mapNotNull { seg ->
                        seg.filter { it.size >= 2 }.map { MapPoint(it[0], it[1], 0L, live = false) }.takeIf { it.size >= 2 }
                    }
                    _ui.update { it.copy(route = segs, routeMeters = r.distanceMeters) }
                }
                kotlinx.coroutines.delay(120_000)
            }
        }
    }

    /** Not checked in: one quick position for the map (never sent anywhere). */
    private fun refreshHere() {
        if (attendance.today.value?.isOpen == true || _ui.value.locatingHere) return
        if (reader.locationAccess() == LocationAccess.DENIED) return
        _ui.update { it.copy(locatingHere = true) }
        viewModelScope.launch {
            val loc = fetcher.quickFix()
            _ui.update {
                it.copy(
                    locatingHere = false,
                    herePoint = loc?.let { l -> MapPoint(l.latitude, l.longitude, l.time, live = false) } ?: it.herePoint,
                )
            }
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
        // "Allow all the time" only matters when the company tracks location during duty.
        val trackingOn = today.value?.today?.features?.tracking ?: true
        if (!skipBackgroundCheck && trackingOn && !reader.backgroundGranted()) {
            _ui.update { it.copy(askBackgroundBeforeCheckIn = true) }
            return
        }
        withFix("Check in", timeoutMs = 25_000) { loc ->
            session.checkIn(loc)
                .onSuccess { (r, started) -> onCheckedIn(r.attendance.checkIn?.at, r.attendance.checkIn?.zoneName, started, again = false) }
                .onFailure { e ->
                    if ((e as? ApiException)?.code == Contract.ErrorCode.RECHECKIN_REASON_REQUIRED) {
                        // Checked out earlier today: the server wants a reason to reopen the day.
                        _ui.update { it.copy(recheckIn = RecheckInUi(open = true)) }
                        attendance.refreshToday()
                    } else {
                        showError("Could not check in", e)
                    }
                }
        }
    }

    private fun onCheckedIn(atIso: String?, zoneName: String?, started: StartResult, again: Boolean) {
        val zone = zoneName?.takeIf { attendance.today.value?.today?.features?.zones == true }?.let { " at $it" } ?: ""
        val msg = "${if (again) "Checked in again" else "Checked in"}$zone at ${TimeFormat.time(atIso, attendance.today.value?.today?.timezone)}." +
            if (started is StartResult.NotAllowed) " ${started.reason}" else " Location sharing is on until you check out."
        _ui.update { it.copy(info = msg, herePoint = null) }
    }

    /* ---- check in again (after a check-out today) ---- */
    fun openRecheckIn() = _ui.update { it.copy(recheckIn = RecheckInUi(open = true), actionError = null, info = null) }

    fun closeRecheckIn() {
        if (_ui.value.action != HomeAction.Idle) return
        _ui.update { it.copy(recheckIn = RecheckInUi()) }
    }

    fun checkInAgain(reason: String, note: String) {
        if (_ui.value.action != HomeAction.Idle) return
        if (note.trim().length < 3) return _ui.update { it.copy(recheckIn = it.recheckIn.copy(error = "Add a short note (at least 3 characters).")) }
        _ui.update { it.copy(recheckIn = it.recheckIn.copy(error = null), actionError = null, info = null) }
        if (reader.locationAccess() == LocationAccess.DENIED || !reader.gpsEnabled()) {
            val msg = if (!reader.gpsEnabled()) "Turn on Location (GPS) and try again." else "Allow location so your check-in location can be recorded."
            return _ui.update { it.copy(recheckIn = it.recheckIn.copy(error = msg)) }
        }
        withFix("Check in again", timeoutMs = 25_000, onNoFix = { m -> _ui.update { it.copy(recheckIn = it.recheckIn.copy(error = m)) } }) { loc ->
            session.checkIn(loc, ResumeRequest(reason, note.trim()))
                .onSuccess { (r, started) ->
                    _ui.update { it.copy(recheckIn = RecheckInUi()) }
                    onCheckedIn(r.attendance.resumes.lastOrNull()?.at ?: r.serverTime, r.attendance.checkIn?.zoneName, started, again = true)
                }
                .onFailure { e ->
                    val api = e as? ApiException
                    if (api?.code == Contract.ErrorCode.ALREADY_CHECKED_OUT) {
                        // The owner switched "check in again" off: close the sheet and show the day as done.
                        _ui.update { it.copy(recheckIn = RecheckInUi()) }
                        showError("Could not check in again", e)
                    } else {
                        _ui.update { it.copy(recheckIn = it.recheckIn.copy(error = errorText(e))) }
                        if (api?.code == Contract.ErrorCode.ALREADY_CHECKED_IN) attendance.refreshToday()
                    }
                }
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
                    refreshHere()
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
        onNoFix: ((String) -> Unit)? = null,
        submit: suspend (Location?) -> Unit,
    ) {
        // Claimed synchronously so a second tap can never start a second request.
        _ui.update { it.copy(action = HomeAction.Locating(purpose, null)) }
        viewModelScope.launch {
            var loc: Location? = null
            var failure: String? = null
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
                val m = failure ?: "Could not get your location."
                _ui.update { it.copy(action = HomeAction.Idle) }
                if (onNoFix != null) onNoFix(m) else _ui.update { it.copy(actionError = ActionError("Location not found", m)) }
                return@launch
            }
            _ui.update { it.copy(action = HomeAction.Submitting(purpose)) }
            submit(loc)
            _ui.update { it.copy(action = HomeAction.Idle) }
            statusRepo.refresh()
        }
    }

    private fun errorText(t: Throwable): String {
        val e = t as? ApiException
        return when (e?.code) {
            Contract.ErrorCode.OUTSIDE_ZONE -> {
                val d = e.distanceMeters?.let { m -> if (m >= 1000) String.format(java.util.Locale.ENGLISH, "%.1f km", m / 1000) else "${m.toInt()} m" }
                if (d != null && e.zoneName != null) "You are about $d from ${e.zoneName}. Move inside the work zone and try again." else e.message
            }
            Contract.ErrorCode.FEATURE_DISABLED -> FEATURE_OFF_MESSAGE
            else -> t.message ?: "Something went wrong."
        }
    }

    private fun showError(title: String, t: Throwable) {
        val e = t as? ApiException
        _ui.update { it.copy(actionError = ActionError(title, errorText(t), e?.code)) }
        when (e?.code) {
            Contract.ErrorCode.CONSENT_REQUIRED -> _events.tryEmit(HomeEvent.NeedConsent)
            Contract.ErrorCode.ALREADY_CHECKED_IN, Contract.ErrorCode.NOT_CHECKED_IN, Contract.ErrorCode.ALREADY_CHECKED_OUT,
            Contract.ErrorCode.FEATURE_DISABLED -> {
                // The server knows better than our cached state (or the owner changed a switch): reload.
                viewModelScope.launch { attendance.refreshToday().onSuccess { session.reconcile(it, inForeground = true) } }
            }
        }
    }
}
