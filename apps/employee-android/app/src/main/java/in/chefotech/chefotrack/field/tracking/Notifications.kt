package `in`.chefotech.chefotrack.field.tracking

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import `in`.chefotech.chefotrack.field.MainActivity
import `in`.chefotech.chefotrack.field.R
import `in`.chefotech.chefotrack.field.util.TimeFormat

object Notifications {
    const val ID_TRACKING = 1001
    const val ID_RESUME = 1002
    const val ID_PROBLEM = 1003
    private const val ID_GENERAL_BASE = 2000

    fun createChannels(context: Context) {
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        nm.createNotificationChannels(
            listOf(
                NotificationChannel(
                    context.getString(R.string.channel_tracking_id),
                    context.getString(R.string.channel_tracking_name),
                    // LOW: always visible in the shade and status bar, but silent.
                    NotificationManager.IMPORTANCE_LOW,
                ).apply {
                    description = context.getString(R.string.channel_tracking_desc)
                    setShowBadge(false)
                },
                NotificationChannel(
                    context.getString(R.string.channel_alerts_id),
                    context.getString(R.string.channel_alerts_name),
                    NotificationManager.IMPORTANCE_HIGH,
                ).apply { description = context.getString(R.string.channel_alerts_desc) },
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

    /**
     * The persistent notification of the location service. Honest, ongoing, cannot be swiped away
     * while the service runs, and tapping it opens the app.
     */
    fun tracking(context: Context, checkInAtIso: String?, timezone: String?, detail: String?): Notification {
        val text = if (checkInAtIso != null) {
            context.getString(R.string.tracking_notification_text, TimeFormat.time(checkInAtIso, timezone))
        } else {
            context.getString(R.string.tracking_notification_text_no_time)
        }
        val body = if (detail.isNullOrBlank()) text else "$detail\n$text"
        return NotificationCompat.Builder(context, context.getString(R.string.channel_tracking_id))
            .setSmallIcon(R.drawable.ic_stat_chefotrack)
            .setColor(ContextCompat.getColor(context, R.color.brand_blue))
            .setContentTitle(context.getString(R.string.tracking_notification_title))
            .setContentText(if (detail.isNullOrBlank()) text else detail)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(openApp(context))
            .build()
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
