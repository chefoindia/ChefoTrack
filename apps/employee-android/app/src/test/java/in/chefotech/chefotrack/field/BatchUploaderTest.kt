package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.data.api.LocationBatchResponse
import `in`.chefotech.chefotrack.field.data.api.LocationPointDto
import `in`.chefotech.chefotrack.field.data.api.RejectedPoint
import `in`.chefotech.chefotrack.field.data.db.QueuedPoint
import `in`.chefotech.chefotrack.field.domain.BatchUploader
import `in`.chefotech.chefotrack.field.domain.PointQueue
import kotlinx.coroutines.test.runTest
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import retrofit2.HttpException
import retrofit2.Response
import java.io.IOException

class FakeQueue(n: Int) : PointQueue {
    val rows = (0 until n).map { point("id-%04d".format(it), it.toLong()) }.toMutableList()
    override suspend fun oldest(limit: Int) = rows.sortedBy { it.createdAt }.take(limit)
    override suspend fun delete(ids: List<String>): Int {
        val before = rows.size
        rows.removeAll { it.clientId in ids }
        return before - rows.size
    }
    override suspend fun count() = rows.size
}

fun point(id: String, at: Long) = QueuedPoint(
    clientId = id, lat = 20.0, lng = 85.0, accuracy = 5.0, speed = null, bearing = null, altitude = null, battery = 80,
    network = "wifi", provider = "fused", isMock = false, trackingState = "moving", deviceTime = "2026-12-15T10:00:00.000+05:30", createdAt = at,
)

class BatchUploaderTest {

    @Test
    fun `only acked ids are deleted, the rest stay for the next run`() = runTest {
        val q = FakeQueue(5)
        val up = BatchUploader(q, { pts ->
            // Server stored 3, refused 1 as outside the session (still acked), and did not answer for 1.
            LocationBatchResponse(
                accepted = 3,
                rejected = listOf(RejectedPoint(pts[3].clientId, "outside_work_session")),
                acked = pts.take(4).map { it.clientId },
            )
        })
        val r = up.drain()
        assertEquals(4, r.acked)
        assertEquals(1, r.remaining)
        assertEquals(listOf("id-0004"), q.rows.map { it.clientId })
        assertEquals(1, r.rejected["outside_work_session"])
    }

    @Test
    fun `batches are at most 500 and the queue drains completely`() = runTest {
        val q = FakeQueue(1203)
        val sizes = mutableListOf<Int>()
        val up = BatchUploader(q, { pts -> sizes += pts.size; LocationBatchResponse(accepted = pts.size, acked = pts.map { it.clientId }) })
        val r = up.drain()
        assertEquals(listOf(500, 500, 203), sizes)
        assertEquals(0, r.remaining)
        assertEquals(1203, r.acked)
    }

    @Test
    fun `network failure keeps every point`() = runTest {
        val q = FakeQueue(10)
        val up = BatchUploader(q, { throw IOException("offline") })
        val r = up.drain()
        assertFalse(r.ok)
        assertEquals(10, r.remaining)
        assertEquals(10, q.rows.size)
    }

    @Test
    fun `the server cannot make us delete ids we did not send`() = runTest {
        val q = FakeQueue(3)
        val up = BatchUploader(q, { LocationBatchResponse(acked = listOf("id-0000", "someone-else")) }, batchSize = 2)
        up.drain()
        // id-0000 deleted; id-0001 not acked → stop (no spinning); id-0002 never sent.
        assertEquals(listOf("id-0001", "id-0002"), q.rows.map { it.clientId })
    }

    @Test
    fun `an empty ack stops the run instead of spinning on the same batch`() = runTest {
        val q = FakeQueue(3)
        var calls = 0
        val up = BatchUploader(q, { calls++; LocationBatchResponse() })
        up.drain()
        assertEquals(1, calls)
        assertEquals(3, q.rows.size)
    }

    @Test
    fun `a point the server schema rejects is dropped so it cannot block the queue`() = runTest {
        val q = FakeQueue(3)
        var calls = 0
        val up = BatchUploader(q, { pts: List<LocationPointDto> ->
            calls++
            if (pts.any { it.clientId == "id-0001" }) {
                val body = """{"error":{"code":"VALIDATION","message":"points.1.bearing: too big","details":[{"path":"points.1.bearing","message":"too big"}]}}"""
                throw HttpException(Response.error<Any>(400, body.toResponseBody("application/json".toMediaType())))
            }
            LocationBatchResponse(accepted = pts.size, acked = pts.map { it.clientId })
        })
        val r = up.drain()
        assertTrue(r.ok)
        assertEquals(0, r.remaining)
        assertEquals(1, r.rejected["invalid"])
        assertEquals(2, calls)
    }

    @Test
    fun `server errors other than validation keep the queue`() = runTest {
        val q = FakeQueue(2)
        val up = BatchUploader(q, {
            throw HttpException(Response.error<Any>(500, "{}".toResponseBody("application/json".toMediaType())))
        })
        val r = up.drain()
        assertFalse(r.ok)
        assertEquals(2, r.remaining)
    }
}
