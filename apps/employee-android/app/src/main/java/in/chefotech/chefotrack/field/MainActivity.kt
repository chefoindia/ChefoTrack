package `in`.chefotech.chefotrack.field

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import `in`.chefotech.chefotrack.field.ui.components.LogoIntro
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dagger.hilt.android.AndroidEntryPoint
import `in`.chefotech.chefotrack.field.ui.navigation.AppNav
import `in`.chefotech.chefotrack.field.ui.root.RootViewModel
import `in`.chefotech.chefotrack.field.ui.theme.ChefoTrackTheme

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    private val root: RootViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        super.onCreate(savedInstanceState)
        // The system splash is NOT held for the session check any more: holding it left the user
        // looking at a lone dot for about a second. The intro starts at once and, if the check is
        // slower than the animation, keeps the finished logo on screen until it is done.
        splash.setKeepOnScreenCondition { false }
        enableEdgeToEdge()
        root.requestOpenTask(intent?.getStringExtra(`in`.chefotech.chefotrack.field.tracking.Notifications.EXTRA_TASK_ID))
        // Only a fresh launch: after rotation the link was already handled.
        if (savedInstanceState == null) root.requestInvite(intent?.dataString)
        setContent {
            ChefoTrackTheme {
                val start by root.start.collectAsStateWithLifecycle()
                // Only on a fresh open, not when the screen rotates or the app comes back from the background.
                var intro by rememberSaveable { mutableStateOf(savedInstanceState == null) }
                Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
                    // The first screen (Home builds a Google map) is composed only after the intro: built
                    // underneath it, it took the main thread and the animation stuttered (a third of the
                    // frames were late on a moto g85).
                    if (!intro) start?.let { AppNav(root, it) }
                    if (intro) LogoIntro(ready = start != null, onFinished = { intro = false })
                    else if (start == null) Box(Modifier.fillMaxSize()) // no intro (e.g. rotation) and still checking
                }
            }
        }
    }

    /** A task notification, or an employer's invitation link, tapped while the app is already open. */
    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        root.requestOpenTask(intent.getStringExtra(`in`.chefotech.chefotrack.field.tracking.Notifications.EXTRA_TASK_ID))
        root.requestInvite(intent.dataString)
    }
}
