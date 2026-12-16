package `in`.chefotech.chefotrack.field.ui.tasks

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.LruCache
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.material3.MaterialTheme
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.BrandRed
import `in`.chefotech.chefotrack.field.ui.theme.SuccessGreen
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.net.URL
import java.time.Duration
import java.time.Instant

/* Small shared pieces of the task screens. */

@Composable
fun taskStatusStyle(status: String, overdue: Boolean = false): Pair<String, Color> = when {
    overdue && (status == "open" || status == "rework") -> "Overdue" to BrandRed
    status == "open" -> "To do" to BrandBlue
    status == "rework" -> "Redo" to WarningAmber
    status == "submitted" -> "Submitted" to MaterialTheme.colorScheme.tertiary
    status == "approved" -> "Done" to SuccessGreen
    else -> status.replaceFirstChar { it.uppercase() } to MaterialTheme.colorScheme.onSurfaceVariant
}

fun priorityStyle(p: String): Pair<String, Color>? = when (p) {
    "urgent" -> "Urgent" to BrandRed
    "high" -> "High priority" to WarningAmber
    "low" -> "Low priority" to Color(0xFF6B7280)
    else -> null
}

/** "Due today, 6:00 PM · in 3 h" / "Was due 15 Dec, 6:00 PM · 2 h late". */
fun dueText(deadline: String?, tz: String, done: Boolean): String? {
    val at = runCatching { Instant.parse(deadline) }.getOrNull() ?: return null
    val zone = TimeFormat.zone(tz)
    val day = at.atZone(zone).toLocalDate()
    val today = java.time.LocalDate.now(zone)
    val dayText = when (day) {
        today -> "today"
        today.plusDays(1) -> "tomorrow"
        today.minusDays(1) -> "yesterday"
        else -> TimeFormat.calendarDay(day.toString())
    }
    val time = TimeFormat.time(deadline, tz)
    if (done) return "Deadline $dayText, $time"
    val mins = Duration.between(Instant.now(), at).toMinutes()
    val span = fun(m: Long): String = when {
        m < 60 -> "${m.coerceAtLeast(1)} min"
        m < 48 * 60 -> "${(m + 30) / 60} h"
        else -> "${(m + 720) / 1440} days"
    }
    return if (mins >= 0) "Due $dayText, $time · in ${span(mins)}" else "Was due $dayText, $time · ${span(-mins)} late"
}

private val imageCache = object : LruCache<String, Bitmap>(24 * 1024 * 1024) {
    override fun sizeOf(key: String, value: Bitmap) = value.byteCount
}

private suspend fun loadBitmap(source: String, maxSide: Int): Bitmap? = withContext(Dispatchers.IO) {
    val key = "$source@$maxSide"
    imageCache.get(key)?.let { return@withContext it }
    runCatching {
        val bytes = if (source.startsWith("http")) URL(source).openStream().use { it.readBytes() } else File(source).readBytes()
        val b = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, b)
        var sample = 1
        while (maxOf(b.outWidth, b.outHeight) / (sample * 2) >= maxSide) sample *= 2
        val bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample })
        // Camera photos are stored sideways with a rotation tag: turn them upright for display.
        val turn = runCatching {
            when (android.media.ExifInterface(bytes.inputStream()).getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1)) {
                android.media.ExifInterface.ORIENTATION_ROTATE_90 -> 90f
                android.media.ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                android.media.ExifInterface.ORIENTATION_ROTATE_270 -> 270f
                else -> 0f
            }
        }.getOrDefault(0f)
        if (turn == 0f || bmp == null) bmp
        else Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, android.graphics.Matrix().apply { postRotate(turn) }, true)
    }.getOrNull()?.also { imageCache.put(key, it) }
}

/** A photo from a URL or a local file path, decoded small; a grey box while loading or on failure. */
@Composable
fun NetImage(source: String, modifier: Modifier = Modifier, maxSide: Int = 600, contentScale: ContentScale = ContentScale.Crop) {
    val bmp by produceState<Bitmap?>(null, source, maxSide) { value = loadBitmap(source, maxSide) }
    val b = bmp
    if (b != null) Image(b.asImageBitmap(), contentDescription = null, modifier = modifier, contentScale = contentScale)
    else Box(modifier.background(MaterialTheme.colorScheme.surfaceVariant))
}
