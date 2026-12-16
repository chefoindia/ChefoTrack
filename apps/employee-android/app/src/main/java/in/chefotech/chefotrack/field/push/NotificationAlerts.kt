package `in`.chefotech.chefotrack.field.push

import android.content.Context
import dagger.hilt.android.qualifiers.ApplicationContext
import `in`.chefotech.chefotrack.field.data.api.NotificationDto
import `in`.chefotech.chefotrack.field.tracking.Notifications
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import java.time.Instant
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Turns new items of the in-app alert list into phone notifications.
 *
 * With Firebase configured, the server pushes them and this stays quiet (no doubles). Without it,
 * the app finds new items itself: every minute while open, and about every 15 minutes in the
 * background (TaskAlertWorker). Each item is shown once; the newest time seen is remembered.
 */
@Singleton
class NotificationAlerts @Inject constructor(
    @ApplicationContext private val context: Context,
    private val push: PushRegistrar,
) {
    private val prefs by lazy { context.getSharedPreferences("alerts", Context.MODE_PRIVATE) }

    @Synchronized
    fun showNew(items: List<NotificationDto>) {
        if (push.available()) return
        val newest = items.mapNotNull { at(it) }.maxOrNull() ?: return
        val mark = prefs.getLong(KEY_SEEN, 0L)
        if (mark == 0L) {
            // First run on this phone: do not replay the whole history.
            prefs.edit().putLong(KEY_SEEN, newest).apply()
            return
        }
        items.filter { it.readAt == null && (at(it) ?: 0) > mark }
            .sortedBy { at(it) }
            .takeLast(5)
            .forEach { show(context, it.type, it.title, it.body, it.data?.get("taskId")?.let { v -> (v as? JsonPrimitive)?.contentOrNull }, it.id) }
        if (newest > mark) prefs.edit().putLong(KEY_SEEN, newest).apply()
    }

    fun reset() = prefs.edit().clear().apply()

    /** Make sure the background check is scheduled (cheap: an existing schedule is kept). */
    fun ensureBackground() {
        if (!push.available()) TaskAlertWorker.schedule(context)
    }

    private fun at(n: NotificationDto): Long? = runCatching { Instant.parse(n.createdAt).toEpochMilli() }.getOrNull()

    companion object {
        private const val KEY_SEEN = "lastShownAt"

        /** One place decides how an alert looks on the phone, for both push and the fallback. */
        fun show(context: Context, type: String, title: String, body: String, taskId: String?, key: String) {
            if (type.startsWith("task.") && !taskId.isNullOrBlank()) Notifications.postTask(context, type, title, body, taskId)
            else Notifications.postGeneral(context, title, body, key.hashCode())
        }
    }
}
