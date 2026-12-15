package `in`.chefotech.chefotrack.field.ui.home

import android.os.SystemClock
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.repository.TodayState
import `in`.chefotech.chefotrack.field.domain.Problem
import `in`.chefotech.chefotrack.field.domain.ProblemKind
import `in`.chefotech.chefotrack.field.domain.Severity
import `in`.chefotech.chefotrack.field.domain.TrackingPhase
import `in`.chefotech.chefotrack.field.domain.TrackingStatus
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.Dot
import `in`.chefotech.chefotrack.field.ui.components.KeyValue
import `in`.chefotech.chefotrack.field.ui.components.SectionCard
import `in`.chefotech.chefotrack.field.ui.components.StatusChip
import `in`.chefotech.chefotrack.field.ui.components.SystemIntents
import `in`.chefotech.chefotrack.field.ui.components.attendanceStatusStyle
import `in`.chefotech.chefotrack.field.ui.components.flagLabel
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.BrandRed
import `in`.chefotech.chefotrack.field.ui.theme.ClockStyle
import `in`.chefotech.chefotrack.field.ui.theme.SuccessGreen
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.delay

@Composable
fun HomeScreen(
    vm: HomeViewModel,
    onOpenPermissions: () -> Unit,
    onOpenDiagnostics: () -> Unit,
    onNeedConsent: () -> Unit,
) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val today by vm.today.collectAsStateWithLifecycle()
    val status by vm.status.collectAsStateWithLifecycle()
    val context = LocalContext.current
    var pickBreak by remember { mutableStateOf(false) }
    var confirmCheckOut by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        vm.events.collect { e ->
            when (e) {
                HomeEvent.NeedConsent -> onNeedConsent()
                HomeEvent.NeedPermissions -> onOpenPermissions()
            }
        }
    }
    LifecycleResumeEffect(Unit) {
        vm.refresh()
        onPauseOrDispose { }
    }
    val elapsed by produceState(SystemClock.elapsedRealtime()) {
        while (true) {
            delay(1_000)
            value = SystemClock.elapsedRealtime()
        }
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(
                    if (ui.employeeName.isNotBlank()) "Hi, ${ui.employeeName.substringBefore(' ')}" else "ChefoTrack Field",
                    style = MaterialTheme.typography.headlineSmall,
                )
                if (ui.companyName.isNotBlank()) Text(ui.companyName, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            if (ui.refreshing) CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
            else IconButton(onClick = vm::refresh) { Icon(Icons.Filled.Refresh, contentDescription = "Refresh") }
        }

        ui.loadError?.let { Banner(BannerKind.WARNING, "Not up to date", it) }
        status?.let { TrackingProblems(it, today, onOpenPermissions, vm::resumeTracking, context) }

        val t = today
        if (t == null) {
            SectionCard {
                Text(if (ui.loadError != null) "Could not load today's attendance." else "Loading today…", style = MaterialTheme.typography.bodyLarge)
            }
        } else {
            ClockCard(t, elapsed)
            AttendanceCard(t, elapsed)
            ui.actionError?.let { Banner(BannerKind.ERROR, it.title, it.message, actionLabel = "OK", onAction = vm::dismissError) }
            ui.info?.let { Banner(BannerKind.SUCCESS, it, null, actionLabel = "OK", onAction = vm::dismissError) }
            ActionArea(
                today = t,
                action = ui.action,
                onCheckIn = { vm.checkIn() },
                onCheckOut = { confirmCheckOut = true },
                onStartBreak = { pickBreak = true },
                onEndBreak = vm::endBreak,
            )
            status?.let { TrackingCard(it, t, onOpenDiagnostics) }
        }
        Spacer(Modifier.height(8.dp))
    }

    if (pickBreak) {
        val types = today?.today?.breakTypes.orEmpty()
        AlertDialog(
            onDismissRequest = { pickBreak = false },
            title = { Text("Start a break") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (types.isEmpty()) Text("Your company has not set up break types.")
                    types.forEach { type ->
                        OutlinedButton(onClick = { pickBreak = false; vm.startBreak(type) }, modifier = Modifier.fillMaxWidth()) {
                            Text(type.replaceFirstChar { it.uppercase() })
                        }
                    }
                    today?.today?.breakAllowanceMinutes?.let {
                        Text("Allowed: ${TimeFormat.minutes(it)} per day", style = MaterialTheme.typography.bodySmall)
                    }
                    if (today?.today?.tracking?.trackDuringBreaks == false) {
                        Text("Location sharing pauses during breaks.", style = MaterialTheme.typography.bodySmall)
                    }
                }
            },
            confirmButton = {},
            dismissButton = { TextButton(onClick = { pickBreak = false }) { Text("Cancel") } },
        )
    }
    if (confirmCheckOut) {
        AlertDialog(
            onDismissRequest = { confirmCheckOut = false },
            title = { Text("Check out now?") },
            text = { Text("This ends your working day and stops location sharing.") },
            confirmButton = {
                Button(onClick = { confirmCheckOut = false; vm.checkOut() }, colors = ButtonDefaults.buttonColors(containerColor = BrandRed)) { Text("Check out") }
            },
            dismissButton = { TextButton(onClick = { confirmCheckOut = false }) { Text("Cancel") } },
        )
    }
    if (ui.askBackgroundBeforeCheckIn) {
        AlertDialog(
            onDismissRequest = vm::dismissBackgroundPrompt,
            title = { Text("Allow location all the time?") },
            text = {
                Text(
                    "Without \"Allow all the time\", Android may stop sharing your location when the screen is off, and your " +
                        "employer will see tracking as interrupted. Location is still only shared while you are checked in.",
                )
            },
            confirmButton = { Button(onClick = { vm.dismissBackgroundPrompt(); onOpenPermissions() }) { Text("Fix now") } },
            dismissButton = { TextButton(onClick = { vm.checkIn(skipBackgroundCheck = true) }) { Text("Check in anyway") } },
        )
    }
}

private fun serverNow(t: TodayState, elapsed: Long): Long? = t.anchor?.nowMillis(elapsed)

@Composable
private fun ClockCard(t: TodayState, elapsed: Long) {
    val tz = t.today.timezone
    val now = serverNow(t, elapsed)
    SectionCard {
        if (now != null) {
            Text(TimeFormat.day(now, tz), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(TimeFormat.timeWithSeconds(now, tz), style = ClockStyle, color = MaterialTheme.colorScheme.onSurface)
            Text("Server time · $tz", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else {
            Text(TimeFormat.calendarDay(t.today.date), style = MaterialTheme.typography.titleMedium)
            Text("Server time unavailable offline", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        t.today.shift?.let { s ->
            Spacer(Modifier.height(4.dp))
            KeyValue("Shift", listOfNotNull(s.name, if (s.start != null && s.end != null) "${s.start} – ${s.end}" else null).joinToString(" · "))
        }
    }
}

@Composable
private fun AttendanceCard(t: TodayState, elapsed: Long) {
    val a = t.attendance
    val tz = t.today.timezone
    val now = serverNow(t, elapsed)
    SectionCard(title = "Today") {
        if (a == null || a.checkIn?.at == null) {
            Text("Not checked in yet", style = MaterialTheme.typography.titleLarge)
            if (a != null && a.status != Contract.AttendanceStatus.PENDING) {
                val (label, color) = attendanceStatusStyle(a.status)
                StatusChip(label, color)
            }
            return@SectionCard
        }
        val (label, color) = attendanceStatusStyle(a.status)
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                when {
                    t.onBreak -> "On a break"
                    t.isOpen -> "Checked in"
                    else -> "Checked out"
                },
                style = MaterialTheme.typography.titleLarge,
                modifier = Modifier.weight(1f),
            )
            StatusChip(label, color)
            if (a.late) StatusChip("Late ${TimeFormat.minutes(a.lateMinutes)}", WarningAmber)
        }
        // Worked time from SERVER instants only.
        val checkInMs = TimeFormat.parseInstant(a.checkIn?.at)?.toEpochMilli()
        if (t.isOpen && checkInMs != null && now != null) {
            val breakMs = t.today.breaks.sumOf { b ->
                val s = TimeFormat.parseInstant(b.startAt)?.toEpochMilli() ?: return@sumOf 0L
                val e = TimeFormat.parseInstant(b.endAt)?.toEpochMilli() ?: now
                (e - s).coerceAtLeast(0)
            }
            Text(TimeFormat.hms((now - checkInMs - breakMs) / 1000), style = MaterialTheme.typography.displaySmall, fontWeight = FontWeight.Bold, color = BrandBlue)
            Text("worked so far", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else {
            KeyValue("Worked", TimeFormat.minutes(a.workedMinutes))
        }
        KeyValue("Checked in", TimeFormat.time(a.checkIn?.at, tz))
        a.checkIn?.zoneName?.let { z ->
            KeyValue("Check-in zone", z + when (a.checkIn?.insideZone) { true -> " (inside)"; false -> " (outside)"; null -> "" })
        }
        a.checkOut?.at?.let { KeyValue("Checked out", TimeFormat.time(it, tz)) }
        if (a.breakMinutes > 0 || t.today.breaks.isNotEmpty()) KeyValue("Breaks", "${t.today.breaks.size} · ${TimeFormat.minutes(a.breakMinutes)}")
        if (t.onBreak) {
            t.today.breaks.lastOrNull { it.endAt == null }?.let { b ->
                KeyValue("Break", "${b.type.replaceFirstChar { it.uppercase() }} since ${TimeFormat.time(b.startAt, tz)}")
            }
        }
        if (a.earlyDeparture) KeyValue("Left early", TimeFormat.minutes(a.earlyMinutes), WarningAmber)
        if (a.flags.isNotEmpty()) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { a.flags.take(3).forEach { StatusChip(flagLabel(it), WarningAmber) } }
        }
    }
}

@Composable
private fun ActionArea(
    today: TodayState,
    action: HomeAction,
    onCheckIn: () -> Unit,
    onCheckOut: () -> Unit,
    onStartBreak: () -> Unit,
    onEndBreak: () -> Unit,
) {
    val busy = action != HomeAction.Idle
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        when (action) {
            is HomeAction.Locating -> {
                LinearProgressIndicator(Modifier.fillMaxWidth())
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.LocationOn, null, tint = BrandBlue)
                    Spacer(Modifier.width(6.dp))
                    Text(
                        if (action.accuracy == null) "${action.purpose}: getting your location…"
                        else "${action.purpose}: improving accuracy (±${action.accuracy.toInt()} m)…",
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
            is HomeAction.Submitting -> {
                LinearProgressIndicator(Modifier.fillMaxWidth())
                Text("${action.purpose}: sending to the server…", style = MaterialTheme.typography.bodyMedium)
            }
            HomeAction.Idle -> Unit
        }
        when {
            today.isOpen -> {
                BigButton("Check out", BrandRed, enabled = !busy, onClick = onCheckOut)
                if (today.onBreak) {
                    OutlinedButton(onClick = onEndBreak, enabled = !busy, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(14.dp)) { Text("End break") }
                } else if (today.today.breakTypes.isNotEmpty()) {
                    OutlinedButton(onClick = onStartBreak, enabled = !busy, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(14.dp)) { Text("Start break") }
                }
            }
            today.attendance?.checkOut?.at != null -> {
                BigButton("Done for today", MaterialTheme.colorScheme.outline, enabled = false, onClick = {})
                Text("You have checked out. See you next shift.", style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
            }
            today.attendance?.status == Contract.AttendanceStatus.ON_LEAVE -> {
                BigButton("On leave today", MaterialTheme.colorScheme.outline, enabled = false, onClick = {})
            }
            else -> BigButton("Check in", BrandBlue, enabled = !busy && !today.fromCache, onClick = onCheckIn)
        }
        if (today.fromCache && !today.isOpen) {
            Text("Connect to the internet to check in.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun BigButton(text: String, color: Color, enabled: Boolean, onClick: () -> Unit) {
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = Modifier.fillMaxWidth().height(64.dp),
        shape = RoundedCornerShape(18.dp),
        colors = ButtonDefaults.buttonColors(containerColor = color),
    ) { Text(text, style = MaterialTheme.typography.titleLarge) }
}

@Composable
private fun TrackingProblems(
    s: TrackingStatus,
    today: TodayState?,
    onOpenPermissions: () -> Unit,
    onResume: () -> Unit,
    context: android.content.Context,
) {
    if (s.phase == TrackingPhase.INTERRUPTED) {
        val p = s.blocking.first()
        Banner(
            BannerKind.ERROR,
            "Location sharing is interrupted: ${p.title.replaceFirstChar { it.lowercase() }}",
            p.howToFix + " Your employer can see that tracking is interrupted.",
            actionLabel = fixLabel(p),
            onAction = { fix(p, onOpenPermissions, onResume, context) },
        )
    }
    s.warnings.firstOrNull { it.kind == ProblemKind.MOCK_LOCATION }?.let { Banner(BannerKind.WARNING, it.title, it.howToFix) }
    if (today?.isOpen != true) {
        // Before check-in: point out what will get in the way.
        s.problems.firstOrNull { it.severity == Severity.BLOCKING || it.kind == ProblemKind.LOCATION_APPROXIMATE }?.let { p ->
            Banner(BannerKind.INFO, "Before you check in: ${p.title.replaceFirstChar { it.lowercase() }}", p.howToFix, actionLabel = fixLabel(p), onAction = { fix(p, onOpenPermissions, onResume, context) })
        }
    }
}

private fun fixLabel(p: Problem) = when (p.kind) {
    ProblemKind.SERVICE_NOT_RUNNING -> "Resume location sharing"
    ProblemKind.GPS_OFF -> "Turn on location"
    else -> "Fix"
}

private fun fix(p: Problem, onOpenPermissions: () -> Unit, onResume: () -> Unit, context: android.content.Context) = when (p.kind) {
    ProblemKind.SERVICE_NOT_RUNNING -> onResume()
    ProblemKind.GPS_OFF -> SystemIntents.locationServices(context)
    ProblemKind.BATTERY_OPTIMIZED -> SystemIntents.batteryOptimization(context)
    ProblemKind.NOTIFICATIONS_OFF -> SystemIntents.notificationSettings(context)
    else -> onOpenPermissions()
}

@Composable
private fun TrackingCard(s: TrackingStatus, t: TodayState, onOpenDiagnostics: () -> Unit) {
    val now = System.currentTimeMillis()
    val (label, color) = when (s.phase) {
        TrackingPhase.LIVE -> "Live — sharing location" to SuccessGreen
        TrackingPhase.PAUSED_FOR_BREAK -> "Paused for your break" to WarningAmber
        TrackingPhase.INTERRUPTED -> "Interrupted" to BrandRed
        TrackingPhase.OFF -> "Off — not checked in" to MaterialTheme.colorScheme.onSurfaceVariant
    }
    SectionCard(title = "Location sharing", action = { TextButton(onClick = onOpenDiagnostics) { Text("Diagnostics") } }) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Dot(color)
            Spacer(Modifier.width(8.dp))
            Text(label, style = MaterialTheme.typography.titleMedium, color = color)
        }
        if (s.phase == TrackingPhase.OFF) {
            Text("Nothing is collected until you check in.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else {
            KeyValue("Last location", TimeFormat.ago(s.local.lastFixAt, now))
            KeyValue("Waiting to upload", "${s.local.pendingUploads}")
            KeyValue("Last upload", TimeFormat.ago(s.local.lastSyncAt, now))
            val iv = t.today.tracking
            KeyValue("Interval", "${iv.movingIntervalSec}s moving · ${iv.stationaryIntervalSec}s still")
        }
        s.warnings.filter { it.kind != ProblemKind.MOCK_LOCATION }.take(3).forEach { w ->
            Text("• ${w.title}", style = MaterialTheme.typography.bodySmall, color = WarningAmber)
        }
    }
}
