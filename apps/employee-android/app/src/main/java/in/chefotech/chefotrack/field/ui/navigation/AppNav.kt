package `in`.chefotech.chefotrack.field.ui.navigation

import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import `in`.chefotech.chefotrack.field.ui.consent.ConsentScreen
import `in`.chefotech.chefotrack.field.ui.diagnostics.DiagnosticsScreen
import `in`.chefotech.chefotrack.field.ui.history.HistoryScreen
import `in`.chefotech.chefotrack.field.ui.home.HomeScreen
import `in`.chefotech.chefotrack.field.ui.leaves.LeavesScreen
import `in`.chefotech.chefotrack.field.ui.login.LoginScreen
import `in`.chefotech.chefotrack.field.ui.notifications.NotificationsScreen
import `in`.chefotech.chefotrack.field.ui.permissions.PermissionsScreen
import `in`.chefotech.chefotrack.field.ui.profile.ProfileScreen
import `in`.chefotech.chefotrack.field.ui.root.RootViewModel
import kotlinx.coroutines.launch

object Routes {
    const val LOGIN = "login"
    const val CONSENT = "consent"
    const val PERMISSIONS = "permissions?onboarding={onboarding}"
    const val HOME = "home"
    const val HISTORY = "history"
    const val LEAVES = "leaves"
    const val NOTIFICATIONS = "notifications"
    const val PROFILE = "profile"
    const val DIAGNOSTICS = "diagnostics"

    fun permissions(onboarding: Boolean) = "permissions?onboarding=$onboarding"
}

private data class Tab(val route: String, val label: String, val icon: ImageVector)

@Suppress("DEPRECATION") // Icons.Filled.List: the AutoMirrored variant lives in material-icons-extended.
private val tabs = listOf(
    Tab(Routes.HOME, "Today", Icons.Filled.Home),
    Tab(Routes.HISTORY, "History", Icons.Filled.List),
    Tab(Routes.LEAVES, "Leaves", Icons.Filled.DateRange),
    Tab(Routes.NOTIFICATIONS, "Alerts", Icons.Filled.Notifications),
    Tab(Routes.PROFILE, "Profile", Icons.Filled.Person),
)

private fun NavHostController.resetTo(route: String) = navigate(route) {
    popUpTo(graph.id) { inclusive = true }
    launchSingleTop = true
}

@Composable
fun AppNav(root: RootViewModel, start: String) {
    val nav = rememberNavController()
    val scope = rememberCoroutineScope()
    var signedOutMessage by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        root.signedOut.collect { msg ->
            signedOutMessage = msg
            nav.resetTo(Routes.LOGIN)
        }
    }

    val backStack by nav.currentBackStackEntryAsState()
    val current = backStack?.destination?.route
    val showBar = tabs.any { it.route == current }

    Scaffold(
        bottomBar = {
            if (showBar) {
                NavigationBar {
                    tabs.forEach { tab ->
                        NavigationBarItem(
                            selected = current == tab.route,
                            onClick = {
                                nav.navigate(tab.route) {
                                    popUpTo(Routes.HOME) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = { Text(tab.label) },
                        )
                    }
                }
            }
        },
    ) { pad ->
        NavHost(nav, startDestination = start, modifier = Modifier.padding(pad).consumeWindowInsets(pad)) {
            composable(Routes.LOGIN) {
                LoginScreen(hiltViewModel(), signedOutMessage) {
                    signedOutMessage = null
                    scope.launch { nav.resetTo(root.nextAfterLogin()) }
                }
            }
            composable(Routes.CONSENT) {
                val profileVm: `in`.chefotech.chefotrack.field.ui.profile.ProfileViewModel = hiltViewModel()
                ConsentScreen(
                    hiltViewModel(),
                    onAccepted = { scope.launch { nav.resetTo(root.nextAfterLogin()) } },
                    onSignOut = { profileVm.signOut { nav.resetTo(Routes.LOGIN) } },
                )
            }
            composable(
                Routes.PERMISSIONS,
                arguments = listOf(navArgument("onboarding") { type = NavType.BoolType; defaultValue = false }),
            ) { entry ->
                val onboarding = entry.arguments?.getBoolean("onboarding") ?: false
                PermissionsScreen(
                    hiltViewModel(),
                    onboarding = onboarding,
                    onDone = { nav.resetTo(Routes.HOME) },
                    onBack = { nav.popBackStack() },
                )
            }
            composable(Routes.HOME) {
                HomeScreen(
                    hiltViewModel(),
                    onOpenPermissions = { nav.navigate(Routes.permissions(false)) },
                    onOpenDiagnostics = { nav.navigate(Routes.DIAGNOSTICS) },
                    onNeedConsent = { nav.resetTo(Routes.CONSENT) },
                )
            }
            composable(Routes.HISTORY) { HistoryScreen(hiltViewModel()) }
            composable(Routes.LEAVES) { LeavesScreen(hiltViewModel()) }
            composable(Routes.NOTIFICATIONS) { NotificationsScreen(hiltViewModel()) }
            composable(Routes.PROFILE) {
                ProfileScreen(
                    hiltViewModel(),
                    onOpenDiagnostics = { nav.navigate(Routes.DIAGNOSTICS) },
                    onOpenPermissions = { nav.navigate(Routes.permissions(false)) },
                    onSignedOut = { nav.resetTo(Routes.LOGIN) },
                )
            }
            composable(Routes.DIAGNOSTICS) {
                DiagnosticsScreen(hiltViewModel(), onBack = { nav.popBackStack() }, onOpenPermissions = { nav.navigate(Routes.permissions(false)) })
            }
        }
    }
}
