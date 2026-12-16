package `in`.chefotech.chefotrack.field.ui.permissions

import `in`.chefotech.chefotrack.field.ui.components.BrandMark
import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.domain.DeviceFacts
import `in`.chefotech.chefotrack.field.domain.LocationAccess
import `in`.chefotech.chefotrack.field.tracking.DeviceStatusReader
import `in`.chefotech.chefotrack.field.tracking.TrackingServiceState
import `in`.chefotech.chefotrack.field.tracking.TrackingStatusRepository
import `in`.chefotech.chefotrack.field.ui.components.LoadingButton
import `in`.chefotech.chefotrack.field.ui.components.SectionCard
import `in`.chefotech.chefotrack.field.ui.components.SystemIntents
import `in`.chefotech.chefotrack.field.ui.theme.SuccessGreen
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class PermissionsViewModel @Inject constructor(
    private val reader: DeviceStatusReader,
    private val settings: SettingsStore,
    private val statusRepo: TrackingStatusRepository,
) : ViewModel() {
    private val _facts = MutableStateFlow(reader.read(TrackingServiceState.running.value))
    val facts: StateFlow<DeviceFacts> = _facts

    fun refresh() {
        _facts.value = reader.read(TrackingServiceState.running.value)
        statusRepo.refresh()
    }

    fun finish(onDone: () -> Unit) {
        viewModelScope.launch {
            settings.setPermissionsOnboarded()
            onDone()
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PermissionsScreen(vm: PermissionsViewModel, onboarding: Boolean, onDone: () -> Unit, onBack: () -> Unit) {
    val context = LocalContext.current
    val facts by vm.facts.collectAsStateWithLifecycle()
    LifecycleResumeEffect(Unit) {
        vm.refresh()
        onPauseOrDispose { }
    }

    val notifLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        vm.refresh()
        if (!granted) SystemIntents.notificationSettings(context)
    }
    val locationLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { res ->
        vm.refresh()
        if (res.values.none { it }) SystemIntents.locationPermission(context)
    }
    // On Android 11+ this request opens the system location page for the app; the user picks there.
    val backgroundLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { vm.refresh() }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (onboarding) "Set up your phone" else "Permissions") },
                navigationIcon = { if (!onboarding) TextButton(onClick = onBack) { Text("Back") } },
                actions = { BrandMark(28.dp); Spacer(Modifier.width(14.dp)) },
            )
        },
    ) { pad ->
        Column(
            Modifier.fillMaxSize().padding(pad).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(
                "ChefoTrack needs these to record attendance and share your location during working hours. " +
                    "Each one says why. You can change them any time in Settings.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            val needsNotif = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
            Step(
                number = 1,
                title = "Notifications",
                why = "So you can always see when your location is being shared, and get check-in reminders and leave decisions.",
                ok = facts.notificationsGranted,
                okText = "Allowed",
                actionLabel = "Allow notifications",
            ) {
                if (needsNotif) notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS) else SystemIntents.notificationSettings(context)
            }

            Step(
                number = 2,
                title = "Precise location",
                why = "Check-in checks that you are inside your work zone; approximate location can be off by kilometres.",
                ok = facts.locationAccess == LocationAccess.PRECISE,
                okText = "Precise location allowed",
                warnText = if (facts.locationAccess == LocationAccess.APPROXIMATE) "Only approximate location is allowed. Turn on \"Use precise location\"." else null,
                actionLabel = if (facts.locationAccess == LocationAccess.APPROXIMATE) "Open location permission" else "Allow location",
            ) {
                if (facts.locationAccess == LocationAccess.APPROXIMATE) {
                    SystemIntents.locationPermission(context)
                } else {
                    locationLauncher.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
                }
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                Step(
                    number = 3,
                    title = "Allow all the time",
                    why = "Lets location sharing continue while the screen is off or you use other apps — still only while you are " +
                        "checked in, and always with a visible notification. On the next screen choose \"Allow all the time\".",
                    ok = facts.backgroundGranted,
                    okText = "Allowed all the time",
                    actionLabel = "Choose \"Allow all the time\"",
                    enabled = facts.locationAccess != LocationAccess.DENIED,
                    disabledText = "Allow location first (step 2).",
                    secondaryLabel = "Open app settings instead",
                    onSecondary = { SystemIntents.locationPermission(context) },
                ) {
                    backgroundLauncher.launch(Manifest.permission.ACCESS_BACKGROUND_LOCATION)
                }
            }

            Step(
                number = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) 4 else 3,
                title = "Battery: unrestricted",
                why = "Some phones stop background apps to save battery, which would interrupt sharing during your shift. " +
                    "On the next screen tap \"App battery usage\" (or \"Battery\") and choose \"Unrestricted\". Recommended, not required.",
                ok = !facts.batteryOptimized,
                okText = "Not restricted",
                actionLabel = "Open battery settings",
            ) { SystemIntents.batteryOptimization(context) }

            Step(
                number = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) 5 else 4,
                title = "Location (GPS) on",
                why = "Turn on Location in quick settings while you work.",
                ok = facts.gpsEnabled,
                okText = "On",
                actionLabel = "Open location settings",
            ) { SystemIntents.locationServices(context) }

            Spacer(Modifier.height(4.dp))
            if (onboarding) {
                LoadingButton("Continue", loading = false, onClick = { vm.finish(onDone) })
                Text(
                    "You can come back to this from Profile → Diagnostics.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            } else {
                LoadingButton("Done", loading = false, onClick = onBack)
            }
        }
    }
}

@Composable
private fun Step(
    number: Int,
    title: String,
    why: String,
    ok: Boolean,
    okText: String,
    actionLabel: String,
    warnText: String? = null,
    enabled: Boolean = true,
    disabledText: String? = null,
    secondaryLabel: String? = null,
    onSecondary: (() -> Unit)? = null,
    onAction: () -> Unit,
) {
    SectionCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("$number", style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.primary)
            Spacer(Modifier.width(12.dp))
            Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
            Icon(
                if (ok) Icons.Filled.CheckCircle else Icons.Filled.Warning,
                contentDescription = if (ok) "Done" else "Needs attention",
                tint = if (ok) SuccessGreen else WarningAmber,
                modifier = Modifier.size(22.dp),
            )
        }
        Text(why, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        when {
            ok -> Text(okText, color = SuccessGreen, style = MaterialTheme.typography.labelLarge)
            !enabled -> Text(disabledText ?: "", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            else -> {
                warnText?.let { Text(it, color = WarningAmber, style = MaterialTheme.typography.bodySmall) }
                OutlinedButton(onClick = onAction, modifier = Modifier.fillMaxWidth()) { Text(actionLabel) }
                if (secondaryLabel != null && onSecondary != null) {
                    TextButton(onClick = onSecondary, modifier = Modifier.fillMaxWidth()) { Text(secondaryLabel) }
                }
            }
        }
    }
}
