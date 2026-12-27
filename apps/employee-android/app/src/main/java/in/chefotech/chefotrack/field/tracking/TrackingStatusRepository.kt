package `in`.chefotech.chefotrack.field.tracking

import `in`.chefotech.chefotrack.field.data.auth.TokenStore
import `in`.chefotech.chefotrack.field.data.repository.TrackingRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.di.AppScope
import `in`.chefotech.chefotrack.field.domain.LocalFacts
import `in`.chefotech.chefotrack.field.domain.TrackingStatus
import `in`.chefotech.chefotrack.field.domain.TrackingStatusDeriver
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.math.max

/** Whether the location service is alive in THIS process (a dead process means it is not). */
object TrackingServiceState {
    private val _running = MutableStateFlow(false)
    val running: StateFlow<Boolean> = _running.asStateFlow()
    internal fun set(v: Boolean) {
        _running.value = v
    }
}

/**
 * The single source of truth for "is tracking really working?". Combines live device readings
 * (permissions, GPS, battery optimisation, notifications), the service state, the local queue and
 * the cached attendance state. The same object feeds the heartbeat and the on-screen status.
 */
@Singleton
class TrackingStatusRepository @Inject constructor(
    private val reader: DeviceStatusReader,
    private val settings: SettingsStore,
    private val tracking: TrackingRepository,
    private val tokens: TokenStore,
    @AppScope scope: CoroutineScope,
) {
    private val refreshTick = MutableStateFlow(0)

    /** Re-read device facts every few seconds while someone is watching (screens). */
    private val ticker = flow {
        while (true) {
            emit(Unit)
            delay(5_000)
        }
    }

    val status: StateFlow<TrackingStatus?> = combine(
        settings.settings,
        tracking.pendingCount,
        TrackingServiceState.running,
        refreshTick,
        ticker,
    ) { s, pending, running, _, _ ->
        build(running, pending, s)
    }.stateIn(scope, SharingStarted.WhileSubscribed(5_000), null)

    /** Call after returning from Settings, a permission dialog, etc. */
    fun refresh() {
        refreshTick.value++
    }

    suspend fun snapshot(): TrackingStatus =
        build(TrackingServiceState.running.value, tracking.pending(), settings.current())

    private suspend fun build(running: Boolean, pending: Int, s: `in`.chefotech.chefotrack.field.data.settings.AppSettings): TrackingStatus {
        val cfg = s.trackingConfig
        // A fix is "late" after two stationary intervals or the server's stale window, whichever is longer.
        val stale = max(cfg.stationaryIntervalSec * 2_000L, cfg.staleAfterMinutes * 60_000L)
        val local = LocalFacts(
            signedIn = tokens.currentAccessToken() != null,
            checkedIn = s.checkedIn,
            onBreak = s.onBreak,
            trackDuringBreaks = cfg.trackDuringBreaks,
            lastFixAt = s.lastFixAt,
            lastSyncAt = s.lastSyncAt,
            pendingUploads = pending,
            mockDetectedAt = s.mockDetectedAt,
            staleAfterMillis = stale,
            now = System.currentTimeMillis(),
            trackingEnabled = s.features.tracking,
        )
        return TrackingStatusDeriver.derive(reader.read(running), local)
    }

    val serviceRunning: StateFlow<Boolean> = TrackingServiceState.running
}
