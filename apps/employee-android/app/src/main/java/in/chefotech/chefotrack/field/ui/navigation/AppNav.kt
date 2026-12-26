package `in`.chefotech.chefotrack.field.ui.navigation

import android.net.Uri
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.IconButton
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Badge
import androidx.compose.material3.Scaffold
import `in`.chefotech.chefotrack.field.ui.components.BrandTopBar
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
import `in`.chefotech.chefotrack.field.ui.activate.ActivateScreen
import `in`.chefotech.chefotrack.field.ui.consent.ConsentScreen
import `in`.chefotech.chefotrack.field.ui.diagnostics.DiagnosticsScreen
import `in`.chefotech.chefotrack.field.ui.history.HistoryScreen
import `in`.chefotech.chefotrack.field.ui.home.HomeScreen
import `in`.chefotech.chefotrack.field.ui.leaves.LeavesScreen
import `in`.chefotech.chefotrack.field.ui.login.LoginScreen
import `in`.chefotech.chefotrack.field.ui.notifications.NotificationsScreen
import `in`.chefotech.chefotrack.field.ui.password.ForgotPasswordViewModel
import `in`.chefotech.chefotrack.field.ui.password.ResetPasswordScreen
import `in`.chefotech.chefotrack.field.ui.sops.SopDetailScreen
import `in`.chefotech.chefotrack.field.ui.sops.SopsScreen
import androidx.lifecycle.compose.collectAsStateWithLifecycle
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
    const val RESET_PASSWORD = "reset-password?mode={mode}&email={email}"
    const val SOPS = "sops"
    const val SOP = "sops/{id}"
    const val TASKS = "tasks"
    const val TASK = "tasks/{id}"
    const val ACTIVATE = "activate?token={token}"

    fun activate(token: String) = "activate?token=${Uri.encode(token)}"

    fun task(id: String) = "tasks/${Uri.encode(id)}"

    fun permissions(onboarding: Boolean) = "permissions?onboarding=$onboarding"

    /** Forgot password ([activate] false) or first-time "Set your password" ([activate] true). */
    fun resetPassword(activate: Boolean, email: String) =
        "reset-password?mode=${if (activate) ForgotPasswordViewModel.MODE_ACTIVATE else ForgotPasswordViewModel.MODE_RESET}&email=${Uri.encode(email)}"

    fun sop(id: String) = "sops/${Uri.encode(id)}"

    /** Login's SavedStateHandle key: the e-mail to prefill after a password was set. */
    const val PREFILL_EMAIL = "prefillEmail"
}

private data class Tab(val route: String, val label: String, val icon: ImageVector)

@Suppress("DEPRECATION") // Icons.Filled.List: the AutoMirrored variant lives in material-icons-extended.
private val tabs = listOf(
    Tab(Routes.HOME, "Today", Icons.Filled.Home),
    Tab(Routes.HISTORY, "History", Icons.Filled.List),
    Tab(Routes.TASKS, "Tasks", Icons.Filled.CheckCircle),
    Tab(Routes.LEAVES, "Leaves", Icons.Filled.DateRange),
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
    val features by root.features.collectAsStateWithLifecycle()
    val unread by root.unread.collectAsStateWithLifecycle()
    // Re-count unread whenever the screen changes (e.g. coming back from Notifications), and every minute.
    LaunchedEffect(current) { if (current != null && current != Routes.LOGIN) root.refreshUnread() }
    LaunchedEffect(Unit) {
        while (true) {
            kotlinx.coroutines.delay(60_000)
            root.refreshUnread()
        }
    }
    val taskSummary by root.taskSummary.collectAsStateWithLifecycle()
    // The Tasks tab appears once the employee has been given a task (and stays, with the done ones).
    val showTasks = features.tasks && (taskSummary?.total ?: 0) > 0
    val visibleTabs = tabs.filter { (it.route != Routes.LEAVES || features.leaves) && (it.route != Routes.TASKS || showTasks) }
    // A tapped task notification: open that task once the app is past sign-in.
    val openTask by root.openTask.collectAsStateWithLifecycle()
    LaunchedEffect(openTask, current) {
        val id = openTask ?: return@LaunchedEffect
        if (current == null || current == Routes.LOGIN || current == Routes.CONSENT || current?.startsWith("permissions") == true) return@LaunchedEffect
        root.openTaskHandled()
        nav.navigate(Routes.task(id)) { launchSingleTop = true }
    }
    // Opened from the employer's invitation / reset link: choose a password, then straight in.
    val invite by root.invite.collectAsStateWithLifecycle()
    LaunchedEffect(invite, current) {
        val token = invite ?: return@LaunchedEffect
        if (current == null) return@LaunchedEffect
        root.inviteHandled()
        nav.navigate(Routes.activate(token)) { launchSingleTop = true }
    }
    // Leaves switched off while it is open: go back to Today.
    LaunchedEffect(features.leaves, current) {
        if (!features.leaves && current == Routes.LEAVES) nav.navigate(Routes.HOME) { popUpTo(Routes.HOME) { inclusive = false }; launchSingleTop = true }
    }

    Scaffold(
        topBar = {
            if (showBar) {
                BrandTopBar(actions = {
                    IconButton(onClick = { nav.navigate(Routes.NOTIFICATIONS) { launchSingleTop = true } }) {
                        BadgedBox(badge = {
                            if (unread > 0) Badge { Text(if (unread > 99) "99+" else unread.toString()) }
                        }) {
                            Icon(
                                Icons.Filled.Notifications,
                                contentDescription = if (unread > 0) "Notifications, $unread unread" else "Notifications",
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                })
            }
        },
        bottomBar = {
            if (showBar) {
                NavigationBar {
                    visibleTabs.forEach { tab ->
                        NavigationBarItem(
                            selected = current == tab.route,
                            onClick = {
                                nav.navigate(tab.route) {
                                    popUpTo(Routes.HOME) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = {
                                val todo = if (tab.route == Routes.TASKS) taskSummary?.toDo ?: 0 else 0
                                if (todo > 0) BadgedBox(badge = { Badge { Text(todo.toString()) } }) { Icon(tab.icon, contentDescription = "${tab.label}, $todo to do") }
                                else Icon(tab.icon, contentDescription = tab.label)
                            },
                            label = { Text(tab.label) },
                        )
                    }
                }
            }
        },
    ) { pad ->
        NavHost(nav, startDestination = start, modifier = Modifier.padding(pad).consumeWindowInsets(pad)) {
            composable(Routes.LOGIN) { entry ->
                val prefill by entry.savedStateHandle.getStateFlow<String?>(Routes.PREFILL_EMAIL, null).collectAsStateWithLifecycle()
                LoginScreen(
                    hiltViewModel(),
                    signedOutMessage = signedOutMessage,
                    prefillEmail = prefill,
                    onPrefillConsumed = { entry.savedStateHandle[Routes.PREFILL_EMAIL] = null },
                    onForgotPassword = { email -> nav.navigate(Routes.resetPassword(activate = false, email = email)) },
                    onSetPassword = { email -> nav.navigate(Routes.resetPassword(activate = true, email = email)) },
                ) {
                    signedOutMessage = null
                    scope.launch { nav.resetTo(root.nextAfterLogin()) }
                }
            }
            composable(
                Routes.RESET_PASSWORD,
                arguments = listOf(
                    navArgument("mode") { type = NavType.StringType; defaultValue = ForgotPasswordViewModel.MODE_RESET },
                    navArgument("email") { type = NavType.StringType; defaultValue = "" },
                ),
            ) {
                ResetPasswordScreen(
                    hiltViewModel(),
                    onBack = { nav.popBackStack() },
                    onDone = { email ->
                        nav.previousBackStackEntry?.savedStateHandle?.set(Routes.PREFILL_EMAIL, email)
                        nav.popBackStack()
                    },
                )
            }
            composable(Routes.ACTIVATE, arguments = listOf(navArgument("token") { type = NavType.StringType; defaultValue = "" })) { entry ->
                val token = entry.arguments?.getString("token").orEmpty()
                ActivateScreen(
                    hiltViewModel(),
                    link = "${`in`.chefotech.chefotrack.field.BuildConfig.PORTAL_URL}activate?token=${Uri.encode(token)}",
                    onSignedIn = {
                        signedOutMessage = null
                        scope.launch { nav.resetTo(root.nextAfterLogin()) }
                    },
                    onGoToSignIn = { nav.resetTo(Routes.LOGIN) },
                )
            }
            composable(Routes.SOPS) {
                SopsScreen(hiltViewModel(), onBack = { nav.popBackStack() }, onOpen = { id -> nav.navigate(Routes.sop(id)) })
            }
            composable(Routes.SOP, arguments = listOf(navArgument("id") { type = NavType.StringType })) {
                SopDetailScreen(hiltViewModel(), onBack = { nav.popBackStack() })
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
                    onOpenSops = { nav.navigate(Routes.SOPS) },
                    tasksCard = {
                        if (features.tasks) {
                            `in`.chefotech.chefotrack.field.ui.tasks.HomeTasksCard(
                                hiltViewModel(),
                                onOpen = { id -> nav.navigate(Routes.task(id)) },
                                onOpenAll = {
                                    nav.navigate(Routes.TASKS) {
                                        popUpTo(Routes.HOME) { saveState = true }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                },
                            )
                        }
                    },
                )
            }
            composable(Routes.TASKS) { `in`.chefotech.chefotrack.field.ui.tasks.TasksScreen(hiltViewModel(), onOpen = { id -> nav.navigate(Routes.task(id)) }) }
            composable(Routes.TASK, arguments = listOf(navArgument("id") { type = NavType.StringType })) {
                `in`.chefotech.chefotrack.field.ui.tasks.TaskDetailScreen(hiltViewModel(), onBack = { nav.popBackStack() })
            }
            composable(Routes.HISTORY) { HistoryScreen(hiltViewModel()) }
            composable(Routes.LEAVES) { LeavesScreen(hiltViewModel()) }
            composable(Routes.NOTIFICATIONS) { NotificationsScreen(hiltViewModel(), onBack = { nav.popBackStack() }, onOpenSop = { id -> nav.navigate(Routes.sop(id)) }, onOpenTask = { id -> nav.navigate(Routes.task(id)) }) }
            composable(Routes.PROFILE) {
                ProfileScreen(
                    hiltViewModel(),
                    onOpenDiagnostics = { nav.navigate(Routes.DIAGNOSTICS) },
                    onOpenPermissions = { nav.navigate(Routes.permissions(false)) },
                    onOpenSops = { nav.navigate(Routes.SOPS) },
                    onSignedOut = { nav.resetTo(Routes.LOGIN) },
                )
            }
            composable(Routes.DIAGNOSTICS) {
                DiagnosticsScreen(hiltViewModel(), onBack = { nav.popBackStack() }, onOpenPermissions = { nav.navigate(Routes.permissions(false)) })
            }
        }
    }
}
