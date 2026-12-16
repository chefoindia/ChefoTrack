package `in`.chefotech.chefotrack.field.tracking

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.RingtoneManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import `in`.chefotech.chefotrack.field.MainActivity
import `in`.chefotech.chefotrack.field.R
import `in`.chefotech.chefotrack.field.domain.DistanceAccumulator
import `in`.chefotech.chefotrack.field.util.TimeFormat

object Notifications {
    const val ID_TRACKING = 1001
    const val ID_RESUME = 1002
    const val ID_PROBLEM = 1003
    const val ID_REMINDER = 1004
    private const val ID_GENERAL_BASE = 2000

    fun createChannels(context: Context) {
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        runCatching { nm.deleteNotificationChannel("tracking") } // replaced by tracking_live (see below)
        nm.createNotificationChannels(
            listOf(
                NotificationChannel(
                    context.getString(R.string.channel_tracking_id),
                    context.getString(R.string.channel_tracking_name),
                    // DEFAULT, with no sound or vibration: shown in the main list (LOW put it under
                    // "Silent", easy to miss) and in the status bar, never noisy. Importance of an existing
                    // channel cannot be raised, hence the new id; the old "tracking" channel is deleted below.
                    NotificationManager.IMPORTANCE_DEFAULT,
                ).apply {
                    description = context.getString(R.string.channel_tracking_desc)
                    setShowBadge(false)
                    setSound(null, null)
                    enableVibration(false)
                    enableLights(false)
                },
                NotificationChannel(
                    context.getString(R.string.channel_alerts_id),
                    context.getString(R.string.channel_alerts_name),
                    NotificationManager.IMPORTANCE_HIGH,
                ).apply { description = context.getString(R.string.channel_alerts_desc) },
                NotificationChannel(
                    context.getString(R.string.channel_reminder_id),
                    context.getString(R.string.channel_reminder_name),
                    NotificationManager.IMPORTANCE_HIGH,
                ).apply {
                    description = context.getString(R.string.channel_reminder_desc)
                    setSound(
                        RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ALARM)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build(),
                    )
                    enableVibration(true)
                },
                // Tasks: heads-up (pops over the screen), sound and vibration, so a new task is not missed.
                NotificationChannel(
                    context.getString(R.string.channel_tasks_id),
                    context.getString(R.string.channel_tasks_name),
                    NotificationManager.IMPORTANCE_HIGH,
                ).apply {
                    description = context.getString(R.string.channel_tasks_desc)
                    enableVibration(true)
                    vibrationPattern = longArrayOf(0, 250, 150, 250)
                    enableLights(true)
                    lightColor = android.graphics.Color.rgb(31, 95, 175)
                    setShowBadge(true)
                },
                NotificationChannel(
                    context.getString(R.string.channel_general_id),
                    context.getString(R.string.channel_general_name),
                    NotificationManager.IMPORTANCE_DEFAULT,
                ).apply { description = context.getString(R.string.channel_general_desc) },
            ),
        )
    }

    private fun openApp(context: Context, requestCode: Int = 0): PendingIntent = PendingIntent.getActivity(
        context,
        requestCode,
        Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    /** Live facts for the tracking notification; null fields are left out of the text. */
    data class TrackingNotice(
        val companyName: String = "",
        val checkInAtIso: String? = null,
        val timezone: String? = null,
        val distanceMeters: Double? = null,
        val workedMinutes: Int? = null,
        val lastFixAt: Long = 0,
        /** A problem or break line, shown first. */
        val detail: String? = null,
    )

    /**
     * The persistent notification of the location service: who sees the location, since when, how
     * far and how long. Ongoing and silent; on Android 14+ (where a swipe can dismiss it) the
     * deleteIntent makes the service post it again at once while still checked in.
     */
    fun tracking(context: Context, n: TrackingNotice): Notification {
        val title = if (n.companyName.isNotBlank()) "On duty · ${n.companyName}" else "On duty · location shared"
        val parts = buildList {
            n.checkInAtIso?.let { add("Checked in ${TimeFormat.time(it, n.timezone)}") }
            n.distanceMeters?.let { add("${DistanceAccumulator.label(it)} today") }
            n.workedMinutes?.let { add("${TimeFormat.minutes(it)} worked") }
        }
        val main = parts.joinToString(" · ").ifBlank { context.getString(R.string.tracking_notification_text_no_time) }
        val now = System.currentTimeMillis()
        val second = listOfNotNull(
            if (n.lastFixAt > 0) "Last location ${TimeFormat.ago(n.lastFixAt, now)}" else "Waiting for the first location",
            "Check out in the app to stop",
        ).joinToString(" · ")
        val big = listOfNotNull(n.detail?.takeIf { it.isNotBlank() }, main, second).joinToString("\n")
        return NotificationCompat.Builder(context, context.getString(R.string.channel_tracking_id))
            .setSmallIcon(R.drawable.ic_stat_chefotrack)
            .setColor(ContextCompat.getColor(context, R.color.brand_blue))
            // A filled brand-blue card: Android allows this only for foreground-service notifications and
            // keeps it near the top of the shade, so the employee always sees that sharing is on.
            .setColorized(true)
            .setContentTitle(title)
            .setContentText(n.detail?.takeIf { it.isNotBlank() } ?: main)
            .setStyle(NotificationCompat.BigTextStyle().bigText(big))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(openApp(context))
            .setDeleteIntent(
                PendingIntent.getService(
                    context,
                    ID_TRACKING,
                    Intent(context, LocationTrackingService::class.java).setAction(LocationTrackingService.ACTION_REPOST),
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
                ),
            )
            .build()
    }

    /** The missed check-in reminder: alarm sound (channel), and a "Check in" action that opens the app. */
    fun postCheckInReminder(context: Context, shiftStart: String?) {
        if (!canPost(context)) return
        val text = if (shiftStart != null) context.getString(R.string.reminder_text_time, shiftStart) else context.getString(R.string.reminder_text)
        val open = openApp(context, ID_REMINDER)
        val n = NotificationCompat.Builder(context, context.getString(R.string.channel_reminder_id))
            .setSmallIcon(R.drawable.ic_stat_chefotrack)
            .setColor(ContextCompat.getColor(context, R.color.brand_blue))
            .setContentTitle(context.getString(R.string.reminder_title))
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(open)
            .addAction(0, context.getString(R.string.reminder_action), open)
            .build()
        try {
            NotificationManagerCompat.from(context).notify(ID_REMINDER, n)
        } catch (_: SecurityException) {
        }
    }

    private fun canPost(context: Context): Boolean =
        android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    /** Android would not let the service restart from the background (e.g. after a reboot). */
    fun postResumeNeeded(context: Context) = post(
        context, ID_RESUME, R.string.channel_alerts_id,
        context.getString(R.string.resume_tracking_title), context.getString(R.string.resume_tracking_text),
    )

    fun postProblem(context: Context, title: String, text: String) = post(context, ID_PROBLEM, R.string.channel_alerts_id, title, text)

    fun cancelProblem(context: Context) {
        NotificationManagerCompat.from(context).cancel(ID_PROBLEM)
        NotificationManagerCompat.from(context).cancel(ID_RESUME)
    }

    const val EXTRA_TASK_ID = "chefotrack.task_id"
    private const val ID_TASK_BASE = 3000

    /**
     * A task notification: heads-up, with the task's title in bold and a "View task" button.
     * Tapping it opens that task. One notification per task (a newer one replaces it).
     */
    fun postTask(context: Context, type: String, title: String, text: String, taskId: String) {
        if (!canPost(context)) return
        val id = ID_TASK_BASE + (taskId.hashCode() and 0x3FF)
        val open = PendingIntent.getActivity(
            context,
            id,
            Intent(context, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(EXTRA_TASK_ID, taskId),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val urgent = type == "task.assigned" || type == "task.rework" || type == "task.overdue" || type == "task.reminder"
        val color = when (type) {
            "task.approved" -> android.graphics.Color.rgb(30, 142, 78)
            "task.rework", "task.overdue" -> android.graphics.Color.rgb(215, 38, 61)
            else -> ContextCompat.getColor(context, R.color.brand_blue)
        }
        val n = NotificationCompat.Builder(context, context.getString(R.string.channel_tasks_id))
            .setSmallIcon(R.drawable.ic_stat_chefotrack)
            .setColor(color)
            .setColorized(false)
            .setContentTitle(title)
            .setContentText(text)
            .setSubText("Task")
            .setStyle(NotificationCompat.BigTextStyle().setBigContentTitle(title).bigText(text))
            .setCategory(if (urgent) NotificationCompat.CATEGORY_REMINDER else NotificationCompat.CATEGORY_STATUS)
            .setPriority(if (urgent) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_DEFAULT)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setContentIntent(open)
            .addAction(0, "View task", open)
            .build()
        try {
            NotificationManagerCompat.from(context).notify(id, n)
        } catch (_: SecurityException) {
        }
    }

    fun postGeneral(context: Context, title: String, text: String, key: Int) =
        post(context, ID_GENERAL_BASE + (key and 0x3FF), R.string.channel_general_id, title, text)

    private fun post(context: Context, id: Int, channelRes: Int, title: String, text: String) {
        if (!canPost(context)) return
        val n = NotificationCompat.Builder(context, context.getString(channelRes))
            .setSmallIcon(R.drawable.ic_stat_chefotrack)
            .setColor(ContextCompat.getColor(context, R.color.brand_blue))
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setAutoCancel(true)
            .setContentIntent(openApp(context, id))
            .build()
        try {
            NotificationManagerCompat.from(context).notify(id, n)
        } catch (_: SecurityException) {
            // Notification permission was revoked between the check and the call.
        }
    }
}
