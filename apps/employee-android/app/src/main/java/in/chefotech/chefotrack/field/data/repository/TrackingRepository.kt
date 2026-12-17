package `in`.chefotech.chefotrack.field.data.repository

import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.data.api.ApiException
import `in`.chefotech.chefotrack.field.data.api.ChefoTrackApi
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.HeartbeatResponse
import `in`.chefotech.chefotrack.field.data.api.LocationBatchRequest
import `in`.chefotech.chefotrack.field.data.api.MyRouteResponse
import `in`.chefotech.chefotrack.field.data.api.StopRequest
import `in`.chefotech.chefotrack.field.data.api.apiCall
import `in`.chefotech.chefotrack.field.data.db.LocationQueueDao
import `in`.chefotech.chefotrack.field.data.db.QueuedPoint
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.domain.BatchUploader
import `in`.chefotech.chefotrack.field.domain.RoomPointQueue
import `in`.chefotech.chefotrack.field.domain.TrackingStatus
import `in`.chefotech.chefotrack.field.domain.UploadResult
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import javax.inject.Inject
import javax.inject.Singleton

/** Location queue + uploads + the tracking session conversation with the server. */
@Singleton
class TrackingRepository @Inject constructor(
    private val api: ChefoTrackApi,
    private val dao: LocationQueueDao,
    private val settings: SettingsStore,
) {
    private val uploadMutex = Mutex()
    private val uploader = BatchUploader(RoomPointQueue(dao), { api.uploadLocations(LocationBatchRequest(it)) })

    val pendingCount: Flow<Int> = dao.countFlow()

    suspend fun pending(): Int = dao.count()

    /** Today's route so far (from check-in), as the server has it: on the roads when it could match them. */
    suspend fun myRoute(): Result<MyRouteResponse> = apiCall { api.myRoute() }

    suspend fun enqueue(point: QueuedPoint) = dao.insert(point)

    /** Upload everything queued (one uploader at a time). */
    suspend fun uploadNow(): UploadResult = uploadMutex.withLock {
        val r = uploader.drain()
        val now = System.currentTimeMillis()
        if (r.sent > 0 || r.error != null) settings.setSyncResult(now, r.summary(), success = r.ok)
        else settings.setSyncResult(now, "Nothing to upload.", success = true)
        r
    }

    /** POST /tracking/start once the foreground service is really running. */
    suspend fun confirmStarted(status: TrackingStatus): Result<HeartbeatResponse> = apiCall {
        api.trackingStart(status.diagnostics(BuildConfig.VERSION_NAME))
    }.onSuccess { r ->
        r.config?.let { settings.setTrackingConfig(it) }
        settings.setHeartbeatResult(System.currentTimeMillis(), "Tracking start confirmed.", r.session?.state)
    }

    /**
     * Heartbeat with the real diagnostics, then (once per new reason) POST /tracking/stop when the
     * phone cannot track. The server derives and shows the state to the employer either way.
     */
    suspend fun report(status: TrackingStatus): Result<HeartbeatResponse> {
        val res = apiCall { api.heartbeat(status.diagnostics(BuildConfig.VERSION_NAME)) }
        val now = System.currentTimeMillis()
        res.onSuccess { r ->
            r.config?.let { settings.setTrackingConfig(it) }
            val text = if (r.session == null) "No open tracking session on the server." else "Server state: ${r.session.state}"
            settings.setHeartbeatResult(now, text, r.session?.state)
        }.onFailure { e ->
            settings.setHeartbeatResult(now, "Failed: ${e.message}", null)
        }
        val reason = status.stopReason
        val already = settings.current().reportedStopReason
        if (reason != null && reason != already) {
            apiCall { api.trackingStop(StopRequest(reason)) }.onSuccess { settings.setReportedStopReason(reason) }
        } else if (reason == null && already != null) {
            settings.setReportedStopReason(null)
        }
        return res
    }

    /** The employee chose to stop sharing without checking out (only from sign-out). */
    suspend fun reportStoppedByUser() = apiCall { api.trackingStop(StopRequest(Contract.StopReason.STOPPED_BY_USER)) }

    suspend fun clearQueue() = dao.clear()

    companion object {
        /** Upload as soon as this many fixes are waiting (otherwise every ~60 s). */
        const val UPLOAD_THRESHOLD = 10
        fun isNoSession(t: Throwable) = (t as? ApiException)?.code == Contract.ErrorCode.NOT_CHECKED_IN
    }
}
