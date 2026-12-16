package `in`.chefotech.chefotrack.field.tracking

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import dagger.hilt.android.AndroidEntryPoint
import dagger.hilt.android.qualifiers.ApplicationContext
import `in`.chefotech.chefotrack.field.data.auth.TokenStore
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.domain.ReminderSchedule
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import java.time.Instant
import java.time.ZoneId
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Arms the missed check-in alarm with [AlarmManager.setAndAllowWhileIdle] (inexact by a few
 * minutes in Doze, but needs no exact-alarm permission). Re-armed after every /attendance/today,
 * check-in / check-out, boot and app update.
 */
@Singleton
class CheckInReminderScheduler @Inject constructor(
    @ApplicationContext private val context: Context,
    private val settings: SettingsStore,
) {
    private fun pending(flags: Int): PendingIntent? = PendingIntent.getBroadcast(
        context,
        REQUEST_CODE,
        Intent(context, CheckInReminderReceiver::class.java).setAction(ACTION_FIRE),
        flags or PendingIntent.FLAG_IMMUTABLE,
    )

    /** @return when it will ring, or null if nothing is scheduled. */
    suspend fun schedule(): Instant? {
        val s = settings.current()
        val am = context.getSystemService(AlarmManager::class.java) ?: return null
        val info = s.reminder.copy(enabled = s.reminder.enabled && s.features.missedCheckInAlarm)
        val at = ReminderSchedule.nextAlarm(info, Instant.now(), s.reminderRangOn)
        if (at == null) {
            cancel()
            return null
        }
        val pi = pending(PendingIntent.FLAG_UPDATE_CURRENT) ?: return null
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.toEpochMilli(), pi)
        Log.i(TAG, "Missed check-in reminder armed for ${at.atZone(ZoneId.of(info.timezone))}")
        return at
    }

    fun cancel() {
        val am = context.getSystemService(AlarmManager::class.java) ?: return
        pending(PendingIntent.FLAG_NO_CREATE)?.let { am.cancel(it); it.cancel() }
    }

    companion object {
        const val ACTION_FIRE = "in.chefotech.chefotrack.field.action.MISSED_CHECK_IN"
        private const val REQUEST_CODE = 4101
        private const val TAG = "CheckInReminder"
    }
}

/** What happens when the alarm goes off (also used by Diagnostics → "Test reminder"). */
@Singleton
class CheckInReminder @Inject constructor(
    @ApplicationContext private val context: Context,
    private val settings: SettingsStore,
    private val tokens: TokenStore,
    private val attendance: AttendanceRepository,
    private val reader: DeviceStatusReader,
    private val scheduler: CheckInReminderScheduler,
    private val voice: VoiceAnnouncer,
) {
    /** Alarm fired: stay silent unless the employee really should have checked in by now. */
    suspend fun onAlarm() {
        if (!tokens.hasSession()) return
        // The server knows about leave, holidays and a check-in from another path.
        if (reader.online()) withTimeoutOrNull(15_000) { attendance.refreshToday() }
        val s = settings.current()
        val zone = runCatching { ZoneId.of(s.reminder.timezone) }.getOrDefault(ZoneId.of("Asia/Kolkata"))
        val today = Instant.now().atZone(zone).toLocalDate()
        val info = s.reminder.copy(enabled = s.reminder.enabled && s.features.missedCheckInAlarm)
        // With a cache from another day (offline), shouldRemindOn falls back to the weekday rule only.
        val due = !s.checkedIn && ReminderSchedule.shouldRemindOn(info, today, s.reminderRangOn)
        if (due) {
            settings.setReminderRangOn(today.toString())
            ring(s.reminder.shiftStart)
        } else {
            Log.i(TAG, "Reminder not needed now")
        }
        scheduler.schedule()
    }

    /** Post the alarm-sound notification and speak the reminder. */
    fun ring(shiftStart: String?) {
        Notifications.postCheckInReminder(context, ReminderSchedule.spokenTime(shiftStart))
        val start = ReminderSchedule.spokenTime(shiftStart)
        voice.speak(
            (if (start != null) "Your office time started at $start, but you have not checked in yet. " else "You have not checked in yet. ") +
                "Please open ChefoTrack and check in.",
            alarm = true,
        )
    }

    private companion object {
        const val TAG = "CheckInReminder"
    }
}

@AndroidEntryPoint
class CheckInReminderReceiver : BroadcastReceiver() {
    @Inject lateinit var reminder: CheckInReminder

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != CheckInReminderScheduler.ACTION_FIRE) return
        val pending = goAsync()
        CoroutineScope(SupervisorJob() + Dispatchers.Default).launch {
            try {
                reminder.onAlarm()
            } finally {
                pending.finish()
            }
        }
    }
}
