package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.data.auth.AuthInterceptor
import `in`.chefotech.chefotrack.field.data.auth.RefreshOutcome
import `in`.chefotech.chefotrack.field.data.auth.TokenAuthenticator
import `in`.chefotech.chefotrack.field.data.auth.TokenRefresher
import `in`.chefotech.chefotrack.field.data.auth.TokenSource
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.delay
import kotlinx.coroutines.test.runTest
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

class FakeTokens(var access: String?, var refresh: String?) : TokenSource {
    var ended: String? = null
    override fun currentAccessToken() = access
    override suspend fun currentRefreshToken() = refresh
    override suspend fun saveTokens(accessToken: String, refreshToken: String) {
        access = accessToken
        refresh = refreshToken
    }
    override suspend fun endSession(reasonMessage: String) {
        access = null
        refresh = null
        ended = reasonMessage
    }
}

class TokenRefresherTest {

    @Test
    fun `concurrent 401s trigger exactly one refresh and all get the new token`() = runTest {
        val tokens = FakeTokens("a1", "r1")
        var calls = 0
        val refresher = TokenRefresher(tokens) { rt ->
            calls++
            delay(50)
            assertEquals("r1", rt)
            RefreshOutcome.Success("a2", "r2")
        }
        val results = (1..8).map { async { refresher.refresh("a1") } }.awaitAll()
        assertEquals(1, calls)
        assertTrue(results.all { it == "a2" })
        assertEquals("r2", tokens.refresh) // rotated token stored
    }

    @Test
    fun `a request that failed with an already replaced token reuses the new one`() = runTest {
        val tokens = FakeTokens("a2", "r2")
        var calls = 0
        val refresher = TokenRefresher(tokens) { calls++; RefreshOutcome.Success("x", "y") }
        assertEquals("a2", refresher.refresh("a1"))
        assertEquals(0, calls)
    }

    @Test
    fun `revoked refresh token ends the session and clears tokens`() = runTest {
        val tokens = FakeTokens("a1", "r1")
        val refresher = TokenRefresher(tokens) { RefreshOutcome.SessionEnded("Session expired. Sign in again.") }
        assertNull(refresher.refresh("a1"))
        assertNull(tokens.refresh)
        assertEquals("Session expired. Sign in again.", tokens.ended)
    }

    @Test
    fun `a network failure during refresh keeps the session`() = runTest {
        val tokens = FakeTokens("a1", "r1")
        val refresher = TokenRefresher(tokens) { RefreshOutcome.Transient }
        assertNull(refresher.refresh("a1"))
        assertEquals("r1", tokens.refresh)
        assertNull(tokens.ended)
    }

    @Test
    fun `no refresh token means sign in`() = runTest {
        val tokens = FakeTokens(null, null)
        val refresher = TokenRefresher(tokens) { error("must not be called") }
        assertNull(refresher.refresh(null))
        assertTrue(tokens.ended != null)
    }

    /** End to end through OkHttp: parallel requests with an expired token → one refresh, all retried. */
    @Test
    fun `okhttp authenticator refreshes once for parallel 401s`() {
        val server = MockWebServer()
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse =
                if (request.getHeader("Authorization") == "Bearer fresh") MockResponse().setBody("""{"ok":true}""")
                else MockResponse().setResponseCode(401).setBody("""{"error":{"code":"TOKEN_INVALID","message":"Session expired."}}""")
        }
        server.start()
        try {
            val tokens = FakeTokens("stale", "r1")
            val refreshCalls = AtomicInteger()
            val refresher = TokenRefresher(tokens) {
                refreshCalls.incrementAndGet()
                Thread.sleep(100)
                RefreshOutcome.Success("fresh", "r2")
            }
            val client = OkHttpClient.Builder()
                .addInterceptor(AuthInterceptor(tokens))
                .authenticator(TokenAuthenticator(refresher))
                .build()
            val pool = Executors.newFixedThreadPool(6)
            val futures = (1..6).map {
                pool.submit<Int> { client.newCall(Request.Builder().url(server.url("/x")).build()).execute().use { it.code } }
            }
            val codes = futures.map { it.get(10, TimeUnit.SECONDS) }
            pool.shutdown()
            assertEquals(List(6) { 200 }, codes)
            assertEquals(1, refreshCalls.get())
            assertEquals("r2", tokens.refresh)
        } finally {
            server.shutdown()
        }
    }
}
