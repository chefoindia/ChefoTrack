package `in`.chefotech.chefotrack.field.data.repository

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import dagger.hilt.android.qualifiers.ApplicationContext
import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.ChefoTrackApi
import `in`.chefotech.chefotrack.field.data.api.TaskDetailResponse
import `in`.chefotech.chefotrack.field.data.api.TaskListItemDto
import `in`.chefotech.chefotrack.field.data.api.TaskPhotoMeta
import `in`.chefotech.chefotrack.field.data.api.TaskSubmitMeta
import `in`.chefotech.chefotrack.field.data.api.TaskSubmitResponse
import `in`.chefotech.chefotrack.field.data.api.TaskSummaryDto
import `in`.chefotech.chefotrack.field.data.api.apiCall
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonElement
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.ByteArrayOutputStream
import java.io.File
import javax.inject.Inject
import javax.inject.Singleton

/** A proof photo just taken with the camera, kept in the app's private cache until it is sent. */
data class ProofPhoto(
    val file: File,
    val capturedAtIso: String,
    val lat: Double? = null,
    val lng: Double? = null,
    val accuracy: Double? = null,
)

/** The signed-in employee's tasks (`/me/tasks`). */
@Singleton
class TaskRepository @Inject constructor(
    private val api: ChefoTrackApi,
    @ApplicationContext private val context: Context,
) {
    private val _summary = MutableStateFlow<TaskSummaryDto?>(null)

    /** Counts for the Tasks tab, its badge and the Home card. Null until loaded once. */
    val summary: StateFlow<TaskSummaryDto?> = _summary

    private val _items = MutableStateFlow<List<TaskListItemDto>?>(null)
    val items: StateFlow<List<TaskListItemDto>?> = _items

    suspend fun refreshSummary(): Result<TaskSummaryDto> = apiCall { api.myTaskSummary() }.onSuccess { _summary.value = it }

    suspend fun refresh(): Result<List<TaskListItemDto>> = apiCall { api.myTasks() }
        .map { it.items }
        .onSuccess { list ->
            _items.value = list
            _summary.value = TaskSummaryDto(
                open = list.count { it.status == "open" },
                rework = list.count { it.status == "rework" },
                submitted = list.count { it.status == "submitted" },
                approved = list.count { it.status == "approved" },
                total = list.size,
                unseen = list.count { !it.seen && (it.status == "open" || it.status == "rework") },
                overdue = list.count { it.overdue },
            )
        }

    suspend fun detail(id: String): Result<TaskDetailResponse> = apiCall { api.myTask(id) }

    /** Shrinks each photo (longest side 1600 px, JPEG 82) and sends the submission. */
    suspend fun submit(id: String, photos: List<ProofPhoto>, note: String, answers: Map<String, JsonElement>): Result<TaskSubmitResponse> {
        val parts = withContext(Dispatchers.Default) {
            photos.mapIndexed { i, p ->
                val bytes = shrink(p.file)
                MultipartBody.Part.createFormData("photos", "proof-${i + 1}.jpg", bytes.toRequestBody("image/jpeg".toMediaType()))
            }
        }
        val meta = TaskSubmitMeta(
            note = note.trim(),
            answers = answers,
            photos = photos.map { TaskPhotoMeta(it.capturedAtIso, it.lat, it.lng, it.accuracy, "camera") },
        )
        val metaBody = ApiErrors.json.encodeToString(TaskSubmitMeta.serializer(), meta).toRequestBody("text/plain".toMediaType())
        return apiCall { api.submitTask(id, metaBody, parts) }.onSuccess {
            photos.forEach { runCatching { it.file.delete() } }
            refresh()
        }
    }

    /** A new, empty file for the camera to write into (cache/proof, shared through the FileProvider). */
    fun newPhotoFile(): File {
        val dir = File(context.cacheDir, "proof").apply { mkdirs() }
        return File(dir, "proof-${System.currentTimeMillis()}.jpg")
    }

    fun clear() {
        _summary.value = null
        _items.value = null
        runCatching { File(context.cacheDir, "proof").deleteRecursively() }
    }

    private fun shrink(file: File): ByteArray {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path, bounds)
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= MAX_SIDE) sample *= 2
        val raw = BitmapFactory.decodeFile(file.path, BitmapFactory.Options().apply { inSampleSize = sample }) ?: return file.readBytes()
        val scale = MAX_SIDE.toFloat() / maxOf(raw.width, raw.height)
        val rotation = runCatching {
            when (ExifInterface(file.path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
                ExifInterface.ORIENTATION_ROTATE_90 -> 90f
                ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                ExifInterface.ORIENTATION_ROTATE_270 -> 270f
                else -> 0f
            }
        }.getOrDefault(0f)
        val m = Matrix().apply {
            if (scale < 1f) postScale(scale, scale)
            if (rotation != 0f) postRotate(rotation)
        }
        val out = if (m.isIdentity) raw else Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, m, true)
        return ByteArrayOutputStream().use { s ->
            out.compress(Bitmap.CompressFormat.JPEG, 82, s)
            if (out !== raw) out.recycle()
            raw.recycle()
            s.toByteArray()
        }
    }

    private companion object {
        const val MAX_SIDE = 1600
    }
}
