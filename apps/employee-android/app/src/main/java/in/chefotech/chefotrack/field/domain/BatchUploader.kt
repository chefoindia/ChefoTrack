package `in`.chefotech.chefotrack.field.domain

import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.LocationBatchResponse
import `in`.chefotech.chefotrack.field.data.api.LocationPointDto
import `in`.chefotech.chefotrack.field.data.db.LocationQueueDao
import `in`.chefotech.chefotrack.field.data.db.QueuedPoint

/** The local queue, as the uploader needs it (Room in the app, a list in tests). */
interface PointQueue {
    suspend fun oldest(limit: Int): List<QueuedPoint>
    suspend fun delete(ids: List<String>): Int
    suspend fun count(): Int
}

class RoomPointQueue(private val dao: LocationQueueDao) : PointQueue {
    override suspend fun oldest(limit: Int) = dao.oldest(limit)
    override suspend fun delete(ids: List<String>) = if (ids.isEmpty()) 0 else dao.deleteIds(ids)
    override suspend fun count() = dao.count()
}

data class UploadResult(
    val sent: Int,
    val acked: Int,
    val accepted: Int,
    val duplicates: Int,
    val rejected: Map<String, Int>,
    val remaining: Int,
    val error: Throwable? = null,
) {
    val ok: Boolean get() = error == null

    fun summary(): String = buildString {
        if (error != null) append("Failed: ${error.message}. ")
        append("Sent $sent, stored $accepted")
        if (duplicates > 0) append(", $duplicates already on server")
        if (rejected.isNotEmpty()) append(", refused ").append(rejected.entries.joinToString { "${it.value} ${it.key}" })
        append(". $remaining waiting.")
    }
}

/**
 * Drains the queue in batches of ≤ [Contract.MAX_BATCH]. A point is deleted ONLY when the server
 * lists its clientId in `acked` (stored, duplicate, or permanently refused). Anything not acked
 * stays and is retried next time. Stops at the first failed request (offline → try later).
 */
class BatchUploader(
    private val queue: PointQueue,
    private val send: suspend (List<LocationPointDto>) -> LocationBatchResponse,
    private val batchSize: Int = Contract.MAX_BATCH,
    private val maxBatchesPerRun: Int = 20,
) {
    suspend fun drain(): UploadResult {
        var sent = 0
        var acked = 0
        var accepted = 0
        var dups = 0
        val rejected = mutableMapOf<String, Int>()
        var error: Throwable? = null
        repeat(maxBatchesPerRun) {
            val batch = queue.oldest(batchSize.coerceIn(1, Contract.MAX_BATCH))
            if (batch.isEmpty()) return@repeat
            val resp = try {
                send(batch.map { it.toDto() })
            } catch (t: Throwable) {
                if (t is kotlinx.coroutines.CancellationException) throw t
                // A point the server's schema can never accept would block the queue forever:
                // drop exactly those (the 400 names them as points.<index>.<field>) and carry on.
                val bad = invalidPointIndices(t).mapNotNull { batch.getOrNull(it)?.clientId }.distinct()
                if (bad.isNotEmpty()) {
                    sent += batch.size
                    rejected[INVALID] = (rejected[INVALID] ?: 0) + bad.size
                    acked += queue.delete(bad)
                    return@repeat
                }
                error = t
                null
            } ?: return finish(sent, acked, accepted, dups, rejected, error)
            sent += batch.size
            accepted += resp.accepted
            dups += resp.duplicates
            resp.rejected.forEach { rejected[it.reason] = (rejected[it.reason] ?: 0) + 1 }
            // Only ids we actually sent; the server cannot make us delete anything else.
            val sentIds = batch.mapTo(HashSet()) { it.clientId }
            val toDelete = resp.acked.filter { it in sentIds }.distinct()
            acked += queue.delete(toDelete)
            // Nothing acknowledged → the server kept refusing; don't spin on the same batch.
            if (toDelete.isEmpty()) return finish(sent, acked, accepted, dups, rejected, error)
            if (batch.size < batchSize) return finish(sent, acked, accepted, dups, rejected, error)
        }
        return finish(sent, acked, accepted, dups, rejected, error)
    }

    private suspend fun finish(sent: Int, acked: Int, accepted: Int, dups: Int, rejected: Map<String, Int>, error: Throwable?) =
        UploadResult(sent, acked, accepted, dups, rejected, queue.count(), error)
}

private const val INVALID = "invalid"
private val POINT_PATH = Regex("""^points\.(\d+)(\.|$)""")

/** Indices of points a 400 VALIDATION answer blames, e.g. `points.3.bearing` → 3. */
internal fun invalidPointIndices(t: Throwable): Set<Int> {
    val e = ApiErrors.from(t)
    if (e.httpStatus != 400 || e.code != Contract.ErrorCode.VALIDATION) return emptySet()
    return e.fieldErrors.mapNotNullTo(HashSet()) { (path, _) -> POINT_PATH.find(path)?.groupValues?.get(1)?.toIntOrNull() }
}

fun QueuedPoint.toDto() = LocationPointDto(
    clientId = clientId,
    lat = lat,
    lng = lng,
    accuracy = accuracy,
    speed = speed,
    bearing = bearing,
    altitude = altitude,
    battery = battery,
    network = network,
    provider = provider,
    isMock = isMock,
    trackingState = trackingState,
    deviceTime = deviceTime,
)
