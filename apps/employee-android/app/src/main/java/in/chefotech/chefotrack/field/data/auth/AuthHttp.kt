package `in`.chefotech.chefotrack.field.data.auth

import kotlinx.coroutines.runBlocking
import okhttp3.Authenticator
import okhttp3.Interceptor
import okhttp3.Request
import okhttp3.Response
import okhttp3.Route

private const val AUTH_HEADER = "Authorization"
private const val BEARER = "Bearer "

/** Adds `Authorization: Bearer <access token>` to every authenticated request. */
class AuthInterceptor(private val tokens: TokenSource) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val req = chain.request()
        if (req.header(AUTH_HEADER) != null) return chain.proceed(req)
        val token = tokens.currentAccessToken() ?: return chain.proceed(req)
        return chain.proceed(req.newBuilder().header(AUTH_HEADER, BEARER + token).build())
    }
}

/**
 * On 401, refresh once (single-flight via [TokenRefresher]) and retry with the new token.
 * Gives up after one retry so a server that keeps answering 401 cannot loop.
 */
class TokenAuthenticator(private val refresher: TokenRefresher) : Authenticator {
    override fun authenticate(route: Route?, response: Response): Request? {
        if (priorResponses(response) >= 1) return null
        val failed = response.request.header(AUTH_HEADER)?.removePrefix(BEARER)
        val fresh = runBlocking { refresher.refresh(failed) } ?: return null
        return response.request.newBuilder().header(AUTH_HEADER, BEARER + fresh).build()
    }

    private fun priorResponses(response: Response): Int {
        var n = 0
        var r = response.priorResponse
        while (r != null) {
            n++
            r = r.priorResponse
        }
        return n
    }
}
