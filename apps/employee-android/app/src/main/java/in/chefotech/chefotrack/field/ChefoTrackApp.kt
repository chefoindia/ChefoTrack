package `in`.chefotech.chefotrack.field

import android.app.Application
import androidx.hilt.work.HiltWorkerFactory
import androidx.work.Configuration
import dagger.hilt.android.HiltAndroidApp
import `in`.chefotech.chefotrack.field.data.auth.TokenStore
import `in`.chefotech.chefotrack.field.di.AppScope
import `in`.chefotech.chefotrack.field.tracking.Notifications
import `in`.chefotech.chefotrack.field.tracking.SyncScheduler
import `in`.chefotech.chefotrack.field.tracking.WorkSessionManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltAndroidApp
class ChefoTrackApp : Application(), Configuration.Provider {

    @Inject lateinit var workerFactory: HiltWorkerFactory
    @Inject lateinit var tokens: TokenStore
    @Inject lateinit var session: WorkSessionManager
    @Inject lateinit var scheduler: SyncScheduler
    @Inject lateinit var reminders: `in`.chefotech.chefotrack.field.tracking.CheckInReminderScheduler
    @Inject @AppScope lateinit var scope: CoroutineScope

    override val workManagerConfiguration: Configuration
        get() = Configuration.Builder().setWorkerFactory(workerFactory).build()

    override fun onCreate() {
        super.onCreate()
        Notifications.createChannels(this)
        // When the server refuses the refresh token, stop tracking and wipe local session data.
        scope.launch { tokens.sessionEnded.collect { session.onSessionEnded() } }
        scope.launch {
            if (tokens.hasSession()) {
                scheduler.ensurePeriodic()
                reminders.schedule()
                `in`.chefotech.chefotrack.field.push.TaskAlertWorker.schedule(this@ChefoTrackApp)
            }
        }
    }
}
