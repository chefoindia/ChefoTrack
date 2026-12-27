package `in`.chefotech.chefotrack.field.data.repository

import android.os.SystemClock
import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.AttendanceDto
import `in`.chefotech.chefotrack.field.data.api.BreakStartRequest
import `in`.chefotech.chefotrack.field.data.api.ChefoTrackApi
import `in`.chefotech.chefotrack.field.data.api.CheckInResponse
import `in`.chefotech.chefotrack.field.data.api.CheckOutResponse
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.CorrectionRequest
import `in`.chefotech.chefotrack.field.data.api.FixRequest
import `in`.chefotech.chefotrack.field.data.api.HistoryResponse
import `in`.chefotech.chefotrack.field.data.api.TodayResponse
import `in`.chefotech.chefotrack.field.data.api.apiCall
import `in`.chefotech.chefotrack.field.data.db.CacheDao
import `in`.chefotech.chefotrack.field.data.db.CachedResponse
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.domain.ReminderInfo
import `in`.chefotech.chefotrack.field.domain.ReminderSchedule
import `in`.chefotech.chefotrack.field.domain.WorkedTime
import `in`.chefotech.chefotrack.field.tracking.CheckInReminderScheduler
import `in`.chefotech.chefotrack.field.tracking.VoiceAnnouncer
import `in`.chefotech.chefotrack.field.util.ServerTimeAnchor
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.KSerializer
import javax.inject.Inject
import javax.inject.Singleton

/** Today's state as the server last told us, plus a server-time anchor for ticking clocks. */
data class TodayState(
    val today: TodayResponse,
    val anchor: ServerTimeAnchor?,
    val fromCache: Boolean,
    val savedAt: Long,
) {
    val attendance: AttendanceDto? get() = today.attendance
    val isOpen: Boolean get() = attendance?.let { it.state != Contract.AttendanceState.CLOSED && it.checkIn?.at != null } ?: false
    val onBreak: Boolean get() = attendance?.state == Contract.AttendanceState.ON_BREAK
    val isClosed: Boolean get() = attendance?.state == Contract.AttendanceState.CLOSED && attendance?.checkOut?.at != null
}

@Singleton
class AttendanceRepository @Inject constructor(
    private val api: ChefoTrackApi,
    private val cache: CacheDao,
    private val settings: SettingsStore,
    private val reminders: CheckInReminderScheduler,
    private val voice: VoiceAnnouncer,
) {
    private val _today = MutableStateFlow<TodayState?>(null)
    val today: StateFlow<TodayState?> = _today.asStateFlow()

    private suspend fun <T> save(key: String, serializer: KSerializer<T>, value: T) =
        cache.put(CachedResponse(key, ApiErrors.json.encodeToString(serializer, value), System.currentTimeMillis()))

    private suspend fun <T> load(key: String, serializer: KSerializer<T>): Pair<T, Long>? =
        cache.get(key)?.let { c -> runCatching { ApiErrors.json.decodeFromString(serializer, c.json) to c.savedAt }.getOrNull() }

    /** Show the cached dashboard instantly (offline start), then [refreshToday]. */
    suspend fun loadCachedToday() {
        if (_today.value != null) return
        load(KEY_TODAY, TodayResponse.serializer())?.let { (t, at) -> _today.value = TodayState(t, null, true, at) }
    }

    suspend fun refreshToday(): Result<TodayState> = apiCall { api.today() }.map { t ->
        val state = TodayState(t, anchorFor(t.serverTime), false, System.currentTimeMillis())
        _today.value = state
        save(KEY_TODAY, TodayResponse.serializer(), t)
        settings.setTimezone(t.timezone)
        settings.setTrackingConfig(t.tracking)
        settings.setConsent(t.consentAccepted)
        settings.setAttendanceState(state.isOpen, if (state.isOpen) t.attendance?.checkIn?.at else null, state.onBreak)
        // The owner's switches and the reminder facts, for the service and the alarm to read offline.
        settings.setFeatures(t.features)
        settings.setReminderInfo(
            ReminderInfo(
                timezone = t.timezone,
                shiftStart = t.shift?.start,
                workingDays = ReminderSchedule.workingDays(t.workingDays, t.weeklyOffDays),
                date = t.date,
                dayOff = t.dayOff,
                checkedInToday = t.attendance?.checkIn?.at != null,
                enabled = t.features.missedCheckInAlarm,
                minutesAfterStart = t.features.missedCheckInAlarmMinutes,
            ),
        )
        reminders.schedule()
        state
    }

    /** A 403 FEATURE_DISABLED: the owner switched something off since our last refresh. */
    suspend fun onFeatureDisabled() {
        refreshToday()
    }

    private suspend fun announce(text: String) {
        val s = settings.current()
        if (s.features.voiceAnnouncements) voice.speak(text)
    }

    private fun spokenTime(iso: String?, tz: String?): String = TimeFormat.time(iso, tz).let { if (it == "—") "now" else it }

    private fun anchorFor(serverIso: String?): ServerTimeAnchor? =
        TimeFormat.parseInstant(serverIso)?.let { ServerTimeAnchor(it.toEpochMilli(), SystemClock.elapsedRealtime()) }

    /** Check in, or check in again after a check-out today when [FixRequest.resume] is set. */
    suspend fun checkIn(fix: FixRequest): Result<CheckInResponse> = apiCall { api.checkIn(fix) }.onSuccess { r ->
        settings.setAttendanceState(true, r.attendance.checkIn?.at, false)
        applyAttendance(r.attendance, r.serverTime)
        settings.setReminderInfo(settings.current().reminder.copy(checkedInToday = true))
        reminders.schedule()
        val s = settings.current()
        val again = fix.resume != null
        val at = if (again) r.attendance.resumes.lastOrNull()?.at ?: r.serverTime else r.attendance.checkIn?.at
        val company = s.companyName.ifBlank { "your company" }
        announce(
            "${if (again) "Checked in again" else "Checked in"} at ${spokenTime(at, s.companyTimezone)}." +
                if (s.features.tracking) " Your location is now being shared with $company until you check out." else "",
        )
    }

    suspend fun checkOut(fix: FixRequest): Result<CheckOutResponse> = apiCall { api.checkOut(fix) }.onSuccess { r ->
        settings.setAttendanceState(false, null, false)
        applyAttendance(r.attendance, r.serverTime)
        announce("Checked out.${if (settings.current().features.tracking) " Location sharing has stopped." else ""} You worked ${WorkedTime.spoken(r.attendance.workedMinutes)} today.")
    }

    suspend fun startBreak(type: String, lat: Double?, lng: Double?) =
        apiCall { api.startBreak(BreakStartRequest(type, lat, lng)) }.onSuccess { r ->
            r.attendance?.let { applyAttendance(it, null) }
            val name = type.replace('_', ' ').replaceFirstChar { it.uppercase() }
            announce(if (name.contains("break", ignoreCase = true)) "$name started." else "$name break started.")
        }

    suspend fun endBreak(lat: Double?, lng: Double?) =
        apiCall { api.endBreak(FixRequest(lat = lat, lng = lng)) }.onSuccess { r ->
            r.attendance?.let { applyAttendance(it, null) }
            announce("Break ended. Welcome back.")
        }

    /** Reflect a fresh attendance object immediately; the follow-up refreshToday() fills breaks etc. */
    private suspend fun applyAttendance(a: AttendanceDto, serverTime: String?) {
        val cur = _today.value ?: return
        val t = cur.today.copy(attendance = a, serverTime = serverTime ?: cur.today.serverTime)
        _today.value = cur.copy(today = t, anchor = anchorFor(serverTime) ?: cur.anchor)
        val open = a.state != Contract.AttendanceState.CLOSED && a.checkIn?.at != null
        settings.setAttendanceState(open, if (open) a.checkIn?.at else null, a.state == Contract.AttendanceState.ON_BREAK)
    }

    /** Only the default range (last 30 days) is kept offline; other ranges and calendar months are not cached. */
    suspend fun history(from: String?, to: String?, cache: Boolean = from == null && to == null): Result<HistoryResponse> =
        apiCall { api.history(from, to) }.onSuccess { if (cache) save(KEY_HISTORY, HistoryResponse.serializer(), it) }

    suspend fun cachedHistory(): HistoryResponse? = load(KEY_HISTORY, HistoryResponse.serializer())?.first

    suspend fun requestCorrection(body: CorrectionRequest) = apiCall { api.requestCorrection(body) }

    fun clear() {
        _today.value = null
    }

    private companion object {
        const val KEY_TODAY = "today"
        const val KEY_HISTORY = "history"
    }
}
