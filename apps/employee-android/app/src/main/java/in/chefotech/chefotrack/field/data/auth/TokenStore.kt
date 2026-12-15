package `in`.chefotech.chefotrack.field.data.auth

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking

/**
 * Session tokens, encrypted with [TokenCipher] (Keystore AES-GCM) before they are written to DataStore.
 * The access token is also cached in memory because the OkHttp interceptor reads it on every request.
 */
class TokenStore(
    private val store: DataStore<Preferences>,
    private val cipher: TokenCipher,
) : TokenSource {

    @Volatile private var accessCache: String? = null
    @Volatile private var loaded = false

    private val _sessionEnded = MutableSharedFlow<String>(extraBufferCapacity = 4)
    /** Emits a user-facing message whenever the server ends the session (refresh refused). */
    val sessionEnded: SharedFlow<String> = _sessionEnded

    private fun ensureLoaded() {
        if (loaded) return
        synchronized(this) {
            if (loaded) return
            // One-time disk read on first use (interceptor threads may call this off the main thread).
            accessCache = runBlocking { store.data.first()[ACCESS]?.let(cipher::decrypt) }
            loaded = true
        }
    }

    override fun currentAccessToken(): String? {
        ensureLoaded()
        return accessCache
    }

    override suspend fun currentRefreshToken(): String? = store.data.first()[REFRESH]?.let(cipher::decrypt)

    suspend fun hasSession(): Boolean = currentRefreshToken() != null

    override suspend fun saveTokens(accessToken: String, refreshToken: String) {
        val a = cipher.encrypt(accessToken)
        val r = cipher.encrypt(refreshToken)
        store.edit {
            it[ACCESS] = a
            it[REFRESH] = r
        }
        accessCache = accessToken
        loaded = true
    }

    /** Local sign-out (logout, or the server refused the refresh token). */
    suspend fun clear() {
        store.edit { it.clear() }
        accessCache = null
        loaded = true
    }

    override suspend fun endSession(reasonMessage: String) {
        clear()
        _sessionEnded.tryEmit(reasonMessage)
    }

    private companion object {
        val ACCESS = stringPreferencesKey("access_enc")
        val REFRESH = stringPreferencesKey("refresh_enc")
    }
}
