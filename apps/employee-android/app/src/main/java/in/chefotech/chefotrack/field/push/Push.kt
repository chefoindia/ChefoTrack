package `in`.chefotech.chefotrack.field.push

import android.content.Context
import android.util.Log
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import dagger.hilt.android.AndroidEntryPoint
import dagger.hilt.android.qualifiers.ApplicationContext
import `in`.chefotech.chefotrack.field.data.auth.TokenStore
import `in`.chefotech.chefotrack.field.data.repository.AccountRepository
import `in`.chefotech.chefotrack.field.di.AppScope
import `in`.chefotech.chefotrack.field.tracking.Notifications
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Firebase Cloud Messaging is optional. Without app/google-services.json the plugin is not applied,
 * FirebaseApp never initialises, and every call here is a quiet no-op (the app keeps working).
 */
@Singleton
class PushRegistrar @Inject constructor(
    @ApplicationContext private val context: Context,
    private val account: AccountRepository,
    private val tokens: TokenStore,
) {
    fun available(): Boolean = runCatching { FirebaseApp.getApps(context).isNotEmpty() }.getOrDefault(false)

    /** Register the phone (and its FCM token when Firebase is configured) with PUT /me/device. */
    suspend fun register() {
        if (!tokens.hasSession()) return
        val token = if (available()) {
            runCatching { FirebaseMessaging.getInstance().token.await() }
                .onFailure { Log.w(TAG, "FCM token unavailable: ${it.message}") }
                .getOrNull()
        } else {
            null
        }
        account.registerDevice(token)
    }

    suspend fun onNewToken(token: String) {
        if (tokens.hasSession()) account.registerDevice(token)
    }

    private companion object {
        const val TAG = "PushRegistrar"
    }
}

@AndroidEntryPoint
class ChefoMessagingService : FirebaseMessagingService() {
    @Inject lateinit var registrar: PushRegistrar
    @Inject @AppScope lateinit var scope: CoroutineScope

    override fun onNewToken(token: String) {
        scope.launch { registrar.onNewToken(token) }
    }

    /** Data/notification messages from the backend (check-in reminders, leave decisions, …). */
    override fun onMessageReceived(message: RemoteMessage) {
        val title = message.notification?.title ?: message.data["title"] ?: return
        val body = message.notification?.body ?: message.data["body"] ?: ""
        // Tasks get the heads-up "Tasks" channel and open the task; everything else the general one.
        NotificationAlerts.show(this, message.data["type"] ?: "", title, body, message.data["taskId"], message.messageId ?: title)
    }
}
