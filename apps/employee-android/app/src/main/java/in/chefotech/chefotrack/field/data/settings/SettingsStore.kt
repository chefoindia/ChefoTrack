package `in`.chefotech.chefotrack.field.data.settings

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.FeaturesDto
import `in`.chefotech.chefotrack.field.data.api.TrackingConfig
import `in`.chefotech.chefotrack.field.domain.DistanceState
import `in`.chefotech.chefotrack.field.domain.ReminderInfo
import androidx.datastore.preferences.core.doublePreferencesKey
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import java.util.UUID

/** What the app remembers between launches (non-secret). Tokens live in TokenStore, encrypted. */
data class AppSettings(
    val deviceId: String? = null,
    val lastCompanyCode: String = "",
    val lastIdentifier: String = "",
    val employeeName: String = "",
    val companyName: String = "",
    val companyTimezone: String = "Asia/Kolkata",
    val consentAccepted: Boolean = false,
    val permissionsOnboarded: Boolean = false,
    /** Cached from the server: true between a successful check-in and check-out. */
    val checkedIn: Boolean = false,
    val checkInAt: String? = null,
    val onBreak: Boolean = false,
    val trackingConfig: TrackingConfig = TrackingConfig(),
    val lastFixAt: Long = 0,
    val lastSyncAt: Long = 0,
    val lastSyncResult: String = "",
    val lastHeartbeatAt: Long = 0,
    val lastHeartbeatResult: String = "",
    val serverTrackingState: String? = null,
    /** The last stop reason reported to the server, so the same problem is not reported every minute. */
    val reportedStopReason: String? = null,
    val mockDetectedAt: Long = 0,
    /** What the owner switched on (from /attendance/today), readable offline by the service and alarm. */
    val features: FeaturesDto = FeaturesDto(),
    /** Coordinates of the last fix the service received (the Home map marker). */
    val lastFixLat: Double? = null,
    val lastFixLng: Double? = null,
    val distance: DistanceState = DistanceState(),
    val reminder: ReminderInfo = ReminderInfo(),
    /** Company date the missed check-in reminder last rang (at most once a day). */
    val reminderRangOn: String? = null,
)

class SettingsStore(private val store: DataStore<Preferences>) {

    val settings: Flow<AppSettings> = store.data.map { p ->
        AppSettings(
            deviceId = p[DEVICE_ID],
            lastCompanyCode = p[COMPANY_CODE] ?: "",
            lastIdentifier = p[IDENTIFIER] ?: "",
            employeeName = p[EMPLOYEE_NAME] ?: "",
            companyName = p[COMPANY_NAME] ?: "",
            companyTimezone = p[COMPANY_TZ] ?: "Asia/Kolkata",
            consentAccepted = p[CONSENT] ?: false,
            permissionsOnboarded = p[ONBOARDED] ?: false,
            checkedIn = p[CHECKED_IN] ?: false,
            checkInAt = p[CHECK_IN_AT],
            onBreak = p[ON_BREAK] ?: false,
            trackingConfig = p[TRACKING_CONFIG]?.let {
                runCatching { ApiErrors.json.decodeFromString(TrackingConfig.serializer(), it) }.getOrNull()
            } ?: TrackingConfig(),
            lastFixAt = p[LAST_FIX] ?: 0,
            lastSyncAt = p[LAST_SYNC] ?: 0,
            lastSyncResult = p[LAST_SYNC_RESULT] ?: "",
            lastHeartbeatAt = p[LAST_HEARTBEAT] ?: 0,
            lastHeartbeatResult = p[LAST_HEARTBEAT_RESULT] ?: "",
            serverTrackingState = p[SERVER_TRACKING_STATE],
            reportedStopReason = p[REPORTED_STOP],
            mockDetectedAt = p[MOCK_AT] ?: 0,
            features = p[FEATURES]?.let { decode(FeaturesDto.serializer(), it) } ?: FeaturesDto(),
            lastFixLat = p[LAST_FIX_LAT],
            lastFixLng = p[LAST_FIX_LNG],
            distance = p[DISTANCE]?.let { decode(DistanceState.serializer(), it) } ?: DistanceState(),
            reminder = p[REMINDER]?.let { decode(ReminderInfo.serializer(), it) } ?: ReminderInfo(),
            reminderRangOn = p[REMINDER_RANG],
        )
    }

    suspend fun current(): AppSettings = settings.first()

    private fun <T> decode(s: kotlinx.serialization.KSerializer<T>, json: String): T? =
        runCatching { ApiErrors.json.decodeFromString(s, json) }.getOrNull()

    suspend fun setFeatures(f: FeaturesDto) = store.edit { it[FEATURES] = ApiErrors.json.encodeToString(FeaturesDto.serializer(), f) }

    suspend fun setReminderInfo(r: ReminderInfo) = store.edit { it[REMINDER] = ApiErrors.json.encodeToString(ReminderInfo.serializer(), r) }

    suspend fun setReminderRangOn(date: String) = store.edit { it[REMINDER_RANG] = date }

    suspend fun setDistance(d: DistanceState) = store.edit { it[DISTANCE] = ApiErrors.json.encodeToString(DistanceState.serializer(), d) }

    /** Atomic read-modify-write of the distance counter (the service folds fixes in one by one). */
    suspend fun updateDistance(block: (DistanceState) -> DistanceState) = store.edit { p ->
        val cur = p[DISTANCE]?.let { decode(DistanceState.serializer(), it) } ?: DistanceState()
        val next = block(cur)
        if (next != cur) p[DISTANCE] = ApiErrors.json.encodeToString(DistanceState.serializer(), next)
    }

    suspend fun setLastFixLocation(lat: Double, lng: Double) = store.edit {
        it[LAST_FIX_LAT] = lat
        it[LAST_FIX_LNG] = lng
    }

    /** A random install id (never a hardware id). Generated once, kept across sign-ins. */
    suspend fun deviceId(): String {
        store.data.first()[DEVICE_ID]?.let { return it }
        val id = UUID.randomUUID().toString()
        store.edit { if (it[DEVICE_ID] == null) it[DEVICE_ID] = id }
        return store.data.first()[DEVICE_ID] ?: id
    }

    suspend fun rememberLogin(companyCode: String, identifier: String, employeeName: String, companyName: String, timezone: String?) =
        store.edit {
            it[COMPANY_CODE] = companyCode
            it[IDENTIFIER] = identifier
            it[EMPLOYEE_NAME] = employeeName
            it[COMPANY_NAME] = companyName
            if (!timezone.isNullOrBlank()) it[COMPANY_TZ] = timezone
        }

    suspend fun setConsent(accepted: Boolean) = store.edit { it[CONSENT] = accepted }
    suspend fun setPermissionsOnboarded() = store.edit { it[ONBOARDED] = true }
    suspend fun setTimezone(tz: String) = store.edit { it[COMPANY_TZ] = tz }

    suspend fun setAttendanceState(checkedIn: Boolean, checkInAt: String?, onBreak: Boolean) = store.edit {
        it[CHECKED_IN] = checkedIn
        if (checkInAt != null) it[CHECK_IN_AT] = checkInAt else it.remove(CHECK_IN_AT)
        it[ON_BREAK] = onBreak
        if (!checkedIn) {
            it.remove(REPORTED_STOP)
            it.remove(SERVER_TRACKING_STATE)
        }
    }

    suspend fun setTrackingConfig(config: TrackingConfig) = store.edit {
        it[TRACKING_CONFIG] = ApiErrors.json.encodeToString(TrackingConfig.serializer(), config)
    }

    suspend fun setLastFix(at: Long) = store.edit { it[LAST_FIX] = at }
    suspend fun setMockDetected(at: Long) = store.edit { it[MOCK_AT] = at }

    suspend fun setSyncResult(at: Long, result: String, success: Boolean) = store.edit {
        if (success) it[LAST_SYNC] = at
        it[LAST_SYNC_RESULT] = result
    }

    suspend fun setHeartbeatResult(at: Long, result: String, serverState: String?) = store.edit {
        it[LAST_HEARTBEAT] = at
        it[LAST_HEARTBEAT_RESULT] = result
        if (serverState != null) it[SERVER_TRACKING_STATE] = serverState
    }

    suspend fun setReportedStopReason(reason: String?) = store.edit {
        if (reason == null) it.remove(REPORTED_STOP) else it[REPORTED_STOP] = reason
    }

    /** Sign-out: forget the person, keep the install id and the last company code for convenience. */
    suspend fun clearSession() = store.edit {
        val device = it[DEVICE_ID]
        val company = it[COMPANY_CODE]
        val ident = it[IDENTIFIER]
        val onboarded = it[ONBOARDED]
        it.clear()
        device?.let { d -> it[DEVICE_ID] = d }
        company?.let { c -> it[COMPANY_CODE] = c }
        ident?.let { i -> it[IDENTIFIER] = i }
        onboarded?.let { o -> it[ONBOARDED] = o }
    }

    private companion object {
        val DEVICE_ID = stringPreferencesKey("device_id")
        val COMPANY_CODE = stringPreferencesKey("company_code")
        val IDENTIFIER = stringPreferencesKey("identifier")
        val EMPLOYEE_NAME = stringPreferencesKey("employee_name")
        val COMPANY_NAME = stringPreferencesKey("company_name")
        val COMPANY_TZ = stringPreferencesKey("company_tz")
        val CONSENT = booleanPreferencesKey("consent")
        val ONBOARDED = booleanPreferencesKey("permissions_onboarded")
        val CHECKED_IN = booleanPreferencesKey("checked_in")
        val CHECK_IN_AT = stringPreferencesKey("check_in_at")
        val ON_BREAK = booleanPreferencesKey("on_break")
        val TRACKING_CONFIG = stringPreferencesKey("tracking_config")
        val LAST_FIX = longPreferencesKey("last_fix")
        val LAST_SYNC = longPreferencesKey("last_sync")
        val LAST_SYNC_RESULT = stringPreferencesKey("last_sync_result")
        val LAST_HEARTBEAT = longPreferencesKey("last_heartbeat")
        val LAST_HEARTBEAT_RESULT = stringPreferencesKey("last_heartbeat_result")
        val SERVER_TRACKING_STATE = stringPreferencesKey("server_tracking_state")
        val REPORTED_STOP = stringPreferencesKey("reported_stop")
        val MOCK_AT = longPreferencesKey("mock_at")
        val FEATURES = stringPreferencesKey("features")
        val LAST_FIX_LAT = doublePreferencesKey("last_fix_lat")
        val LAST_FIX_LNG = doublePreferencesKey("last_fix_lng")
        val DISTANCE = stringPreferencesKey("distance_today")
        val REMINDER = stringPreferencesKey("reminder_info")
        val REMINDER_RANG = stringPreferencesKey("reminder_rang_on")
    }
}
