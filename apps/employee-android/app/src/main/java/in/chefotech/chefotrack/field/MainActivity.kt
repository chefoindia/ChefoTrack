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
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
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
        // Splash stays until the session check decides the first screen.
        splash.setKeepOnScreenCondition { root.start.value == null }
        enableEdgeToEdge()
        setContent {
            ChefoTrackTheme {
                val start by root.start.collectAsStateWithLifecycle()
                Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
                    start?.let { AppNav(root, it) }
                }
            }
        }
    }
}
