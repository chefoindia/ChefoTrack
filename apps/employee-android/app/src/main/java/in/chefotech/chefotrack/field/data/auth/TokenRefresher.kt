package `in`.chefotech.chefotrack.field.data.auth

import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/** Where tokens live. Implemented by [TokenStore]; faked in unit tests. */
interface TokenSource {
    fun currentAccessToken(): String?
    suspend fun currentRefreshToken(): String?
    suspend fun saveTokens(accessToken: String, refreshToken: String)
    /** The session is gone (refresh refused). Clear everything and send the user to sign-in. */
    suspend fun endSession(reasonMessage: String)
}

sealed interface RefreshOutcome {
    data class Success(val accessToken: String, val refreshToken: String?) : RefreshOutcome
    /** The server refused the refresh token (revoked / expired / reused / account off). */
    data class SessionEnded(val message: String) : RefreshOutcome
    /** Network or server hiccup — keep the session, fail this request. */
    data object Transient : RefreshOutcome
}

/**
 * Single-flight access-token refresh.
 *
 * Refresh tokens rotate and re-using an old one revokes the whole session family, so two parallel
 * refreshes would sign the user out. Every caller waits on one mutex; whoever arrives after a
 * successful rotation sees that the access token changed and reuses it instead of refreshing again.
 */
class TokenRefresher(
    private val tokens: TokenSource,
    private val refreshCall: suspend (refreshToken: String) -> RefreshOutcome,
) {
    private val mutex = Mutex()

    /**
     * @param failedAccessToken the token the 401'd request carried (null if none).
     * @return a fresh access token to retry with, or null when the request should fail.
     */
    suspend fun refresh(failedAccessToken: String?): String? = mutex.withLock {
        val current = tokens.currentAccessToken()
        if (current != null && current != failedAccessToken) return@withLock current

        val refreshToken = tokens.currentRefreshToken()
        if (refreshToken == null) {
            tokens.endSession("Please sign in.")
            return@withLock null
        }
        when (val out = refreshCall(refreshToken)) {
            is RefreshOutcome.Success -> {
                // Android always gets a rotated refresh token; keep the old one only if the server omitted it.
                tokens.saveTokens(out.accessToken, out.refreshToken ?: refreshToken)
                out.accessToken
            }
            is RefreshOutcome.SessionEnded -> {
                tokens.endSession(out.message)
                null
            }
            RefreshOutcome.Transient -> null
        }
    }
}
