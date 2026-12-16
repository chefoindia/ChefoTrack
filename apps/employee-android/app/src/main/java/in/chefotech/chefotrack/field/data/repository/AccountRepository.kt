package `in`.chefotech.chefotrack.field.data.repository

import android.os.Build
import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.AuthApi
import `in`.chefotech.chefotrack.field.data.api.ChangePasswordRequest
import `in`.chefotech.chefotrack.field.data.api.SupportRequestBody
import `in`.chefotech.chefotrack.field.data.api.ChefoTrackApi
import `in`.chefotech.chefotrack.field.data.api.ConsentRequest
import `in`.chefotech.chefotrack.field.data.api.DeviceInfo
import `in`.chefotech.chefotrack.field.data.api.DeviceRegistration
import `in`.chefotech.chefotrack.field.data.api.EmployeeDto
import `in`.chefotech.chefotrack.field.data.api.LeaveApplyRequest
import `in`.chefotech.chefotrack.field.data.api.LeavesResponse
import `in`.chefotech.chefotrack.field.data.api.LoginRequest
import `in`.chefotech.chefotrack.field.data.api.LoginResponse
import `in`.chefotech.chefotrack.field.data.api.NotificationsResponse
import `in`.chefotech.chefotrack.field.data.api.ProfileResponse
import `in`.chefotech.chefotrack.field.data.api.RefreshRequest
import `in`.chefotech.chefotrack.field.data.api.apiCall
import `in`.chefotech.chefotrack.field.data.auth.TokenStore
import `in`.chefotech.chefotrack.field.data.db.CacheDao
import `in`.chefotech.chefotrack.field.data.db.CachedResponse
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.serialization.KSerializer
import javax.inject.Inject
import javax.inject.Singleton

object DeviceDescription {
    fun info() = DeviceInfo(
        manufacturer = Build.MANUFACTURER?.take(60),
        model = Build.MODEL?.take(60),
        osVersion = "Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})".take(30),
        appVersion = BuildConfig.VERSION_NAME.take(30),
    )
}

/** Sign-in, profile, consent, device registration, leaves and notifications. */
@Singleton
class AccountRepository @Inject constructor(
    private val authApi: AuthApi,
    private val api: ChefoTrackApi,
    private val tokens: TokenStore,
    private val settings: SettingsStore,
    private val cache: CacheDao,
) {
    val sessionEnded: SharedFlow<String> = tokens.sessionEnded

    suspend fun isSignedIn(): Boolean = tokens.hasSession()

    suspend fun login(companyCode: String, identifier: String, password: String): Result<LoginResponse> {
        val ident = identifier.trim()
        val code = companyCode.trim().uppercase().ifBlank { null }
        val deviceId = settings.deviceId()
        return apiCall {
            authApi.login(LoginRequest(identifier = ident, password = password, companyCode = code, deviceId = deviceId, device = DeviceDescription.info()))
        }.mapCatching { r ->
            val refresh = r.refreshToken ?: throw IllegalStateException("The server did not return a refresh token for this app.")
            tokens.saveTokens(r.accessToken, refresh)
            settings.rememberLogin(r.company?.code ?: code ?: "", ident, r.employee?.name ?: r.user?.name ?: "", r.company?.name ?: "", r.company?.timezone)
            settings.setConsent(r.employee?.trackingConsentAt != null)
            r.employee?.let { save(KEY_PROFILE, EmployeeDto.serializer(), it) }
            r
        }
    }

    /** Revoke the refresh token on the server (best effort) and forget everything locally. */
    suspend fun logout() {
        tokens.currentRefreshToken()?.let { rt -> apiCall { authApi.logout(RefreshRequest(rt)) } }
        clearLocal()
    }

    suspend fun clearLocal() {
        tokens.clear()
        settings.clearSession()
        cache.clear()
    }

    suspend fun acceptConsent(noticeVersion: String) = apiCall { api.consent(ConsentRequest(true, noticeVersion)) }
        .onSuccess { settings.setConsent(true) }

    suspend fun registerDevice(fcmToken: String?) = apiCall {
        val d = DeviceDescription.info()
        api.registerDevice(DeviceRegistration(settings.deviceId(), fcmToken, d.manufacturer, d.model, d.osVersion, d.appVersion))
    }

    suspend fun profile(): Result<EmployeeDto> = apiCall { api.profile() }.map(ProfileResponse::employee)
        .onSuccess { save(KEY_PROFILE, EmployeeDto.serializer(), it) }

    suspend fun cachedProfile(): EmployeeDto? = load(KEY_PROFILE, EmployeeDto.serializer())

    suspend fun leaves(): Result<LeavesResponse> = apiCall { api.myLeaves() }.onSuccess { save(KEY_LEAVES, LeavesResponse.serializer(), it) }
    suspend fun cachedLeaves(): LeavesResponse? = load(KEY_LEAVES, LeavesResponse.serializer())
    suspend fun applyLeave(body: LeaveApplyRequest) = apiCall { api.applyLeave(body) }
    suspend fun cancelLeave(id: String) = apiCall { api.cancelLeave(id) }

    suspend fun notifications(): Result<NotificationsResponse> = apiCall { api.notifications() }
    suspend fun markRead(id: String) = apiCall { api.markRead(id) }
    suspend fun markAllRead() = apiCall { api.markAllRead() }

    /** Signed in: `POST /auth/change-password`. Wrong current password → 400 `BAD_PASSWORD`. */
    suspend fun changePassword(current: String, next: String) = apiCall { api.changePassword(ChangePasswordRequest(current, next)) }

    /** `POST /me/support`: a question, or a request to delete the account. */
    suspend fun sendSupport(subject: String, message: String, deletion: Boolean) =
        apiCall { api.sendSupport(SupportRequestBody(subject, message, if (deletion) "account_deletion" else "general")) }

    /** Diagnostics: any HTTP answer from /health means the server is reachable. */
    suspend fun ping(): Result<Int> = apiCall { authApi.ping().code() }

    private suspend fun <T> save(key: String, s: KSerializer<T>, v: T) =
        cache.put(CachedResponse(key, ApiErrors.json.encodeToString(s, v), System.currentTimeMillis()))

    private suspend fun <T> load(key: String, s: KSerializer<T>): T? =
        cache.get(key)?.let { runCatching { ApiErrors.json.decodeFromString(s, it.json) }.getOrNull() }

    private companion object {
        const val KEY_PROFILE = "profile"
        const val KEY_LEAVES = "leaves"
    }
}
