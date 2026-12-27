package `in`.chefotech.chefotrack.field.tracking

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import dagger.hilt.android.AndroidEntryPoint
import `in`.chefotech.chefotrack.field.data.auth.TokenStore
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * After a reboot or an app update: if the employee is still checked in (cached state; the sync
 * worker then confirms with the server), restart the visible tracking service — only where Android
 * allows a background start. Otherwise ask the user, with a notification, to open the app.
 */
@AndroidEntryPoint
class BootReceiver : BroadcastReceiver() {
    @Inject lateinit var settings: SettingsStore
    @Inject lateinit var tokens: TokenStore
    @Inject lateinit var controller: TrackingController
    @Inject lateinit var scheduler: SyncScheduler
    @Inject lateinit var reminders: CheckInReminderScheduler

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED && intent.action != Intent.ACTION_MY_PACKAGE_REPLACED) return
        val pending = goAsync()
        CoroutineScope(SupervisorJob() + Dispatchers.Default).launch {
            try {
                if (!tokens.hasSession()) return@launch
                scheduler.ensurePeriodic()
                // Alarms do not survive a reboot or an update: arm the missed check-in reminder again.
                reminders.schedule()
                val s = settings.current()
                if (s.checkedIn && s.features.tracking) {
                    when (controller.start(fromBackground = true)) {
                        StartResult.Started -> Unit
                        is StartResult.NotAllowed -> Notifications.postResumeNeeded(context)
                    }
                }
                // Confirms with the server (stops the service if the day was closed meanwhile).
                scheduler.syncSoon()
            } finally {
                pending.finish()
            }
        }
    }
}
