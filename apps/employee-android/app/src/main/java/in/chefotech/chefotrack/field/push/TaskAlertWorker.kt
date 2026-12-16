package `in`.chefotech.chefotrack.field.push

import android.content.Context
import androidx.hilt.work.HiltWorker
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject
import `in`.chefotech.chefotrack.field.data.auth.TokenStore
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import java.util.concurrent.TimeUnit

/** Background check for new alerts (new tasks, reminders, decisions) when Firebase push is not set up. */
@HiltWorker
class TaskAlertWorker @AssistedInject constructor(
    @Assisted appContext: Context,
    @Assisted params: WorkerParameters,
    private val tokens: TokenStore,
    private val account: AccountRepository,
    private val alerts: NotificationAlerts,
    private val push: PushRegistrar,
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        if (!tokens.hasSession() || push.available()) return Result.success()
        account.notifications().onSuccess { alerts.showNew(it.items) }
        return Result.success()
    }

    companion object {
        private const val NAME = "alerts-poll"

        /** Every 15 minutes (Android's shortest period for background work), only with a network. */
        fun schedule(context: Context) {
            val req = PeriodicWorkRequestBuilder<TaskAlertWorker>(15, TimeUnit.MINUTES)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(NAME, ExistingPeriodicWorkPolicy.KEEP, req)
        }
    }
}
