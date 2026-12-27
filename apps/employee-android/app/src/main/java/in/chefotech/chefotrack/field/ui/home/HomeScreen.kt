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
import androidx.compose.material.icons.automirrored.filled.ExitToApp
import androidx.compose.material.icons.filled.Face
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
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
import `in`.chefotech.chefotrack.field.data.api.FeaturesDto
import `in`.chefotech.chefotrack.field.data.repository.TodayState
import `in`.chefotech.chefotrack.field.data.repository.toRead
import `in`.chefotech.chefotrack.field.data.settings.AppSettings
import `in`.chefotech.chefotrack.field.domain.DistanceAccumulator
import `in`.chefotech.chefotrack.field.domain.Problem
import `in`.chefotech.chefotrack.field.domain.ProblemKind
import `in`.chefotech.chefotrack.field.domain.ReminderSchedule
import `in`.chefotech.chefotrack.field.domain.Severity
import `in`.chefotech.chefotrack.field.domain.TrackingPhase
import `in`.chefotech.chefotrack.field.domain.TrackingStatus
import `in`.chefotech.chefotrack.field.domain.WorkedTime
import `in`.chefotech.chefotrack.field.ui.components.AppSheet
import `in`.chefotech.chefotrack.field.ui.components.Banner
import `in`.chefotech.chefotrack.field.ui.components.BannerKind
import `in`.chefotech.chefotrack.field.ui.components.ConfirmSheet
import `in`.chefotech.chefotrack.field.ui.components.Dot
import `in`.chefotech.chefotrack.field.ui.components.IconTile
import `in`.chefotech.chefotrack.field.ui.components.KeyValue
import `in`.chefotech.chefotrack.field.ui.components.SectionCard
import `in`.chefotech.chefotrack.field.ui.components.SelectableRow
import `in`.chefotech.chefotrack.field.ui.components.SheetError
import `in`.chefotech.chefotrack.field.ui.components.SheetLabel
import `in`.chefotech.chefotrack.field.ui.components.SheetMessage
import `in`.chefotech.chefotrack.field.ui.components.SheetPrimaryButton
import `in`.chefotech.chefotrack.field.ui.components.SheetSecondaryButton
import `in`.chefotech.chefotrack.field.ui.components.SkeletonBlock
import `in`.chefotech.chefotrack.field.ui.components.SkeletonCard
import `in`.chefotech.chefotrack.field.ui.components.SoftTextField
import `in`.chefotech.chefotrack.field.ui.components.StatusChip
import `in`.chefotech.chefotrack.field.ui.components.SystemIntents
import `in`.chefotech.chefotrack.field.ui.components.attendanceStatusStyle
import `in`.chefotech.chefotrack.field.ui.components.flagLabel
import `in`.chefotech.chefotrack.field.ui.components.rememberHaptic
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.BrandRed
import `in`.chefotech.chefotrack.field.ui.theme.SuccessGreen
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.delay

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    vm: HomeViewModel,
    onOpenPermissions: () -> Unit,
    onOpenDiagnostics: () -> Unit,
    onNeedConsent: () -> Unit,
    onOpenSops: () -> Unit,
    tasksCard: @Composable () -> Unit = {},
) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val sops by vm.sops.collectAsStateWithLifecycle()
    val today by vm.today.collectAsStateWithLifecycle()
    val status by vm.status.collectAsStateWithLifecycle()
    val s by vm.appSettings.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val haptic = rememberHaptic()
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
    val t = today
    val features = t?.today?.features ?: s.features
    val camera = rememberHomeCamera()
    val busy = ui.action != HomeAction.Idle

    PullToRefreshBox(isRefreshing = ui.refreshing && t != null, onRefresh = vm::refresh, modifier = Modifier.fillMaxSize()) {
        Column(
            // The map takes pan gestures; the page must not scroll while the map is moving.
            Modifier.fillMaxSize().verticalScroll(rememberScrollState(), enabled = !camera.isMoving).padding(horizontal = 16.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Header(ui, t, onRefresh = vm::refresh)

            ui.loadError?.let { Banner(BannerKind.WARNING, "Not up to date", it) }
            status?.let { TrackingProblems(it, t, onOpenPermissions, vm::resumeTracking, context) }

            if (t == null) {
                if (ui.loadError == null) {
                    SkeletonBlock(Modifier.fillMaxWidth(), height = 220.dp, corner = 20.dp)
                    SkeletonCard(lines = 3)
                    SkeletonBlock(Modifier.fillMaxWidth(), height = 60.dp, corner = 18.dp)
                } else {
                    SectionCard { Text("Could not load today's attendance. Pull down to try again.", style = MaterialTheme.typography.bodyLarge) }
                }
            } else {
                val livePoint = if (t.isOpen && s.lastFixLat != null && s.lastFixLng != null) {
                    MapPoint(s.lastFixLat!!, s.lastFixLng!!, s.lastFixAt, live = true)
                } else null
                HomeMapCard(
                    point = livePoint ?: ui.herePoint,
                    route = if (t.isOpen) ui.route else emptyList(),
                    routeMeters = ui.routeMeters,
                    checkedIn = t.isOpen,
                    locating = ui.locatingHere,
                    cameraState = camera,
                    offDuty = !t.isOpen,
                    offDutyText = when {
                        !features.workforce -> "Your company does not use ChefoTrack for attendance right now, so there is nothing to check in to."
                        t.attendance?.checkOut?.at == null && !features.tracking -> "Check in to get started."
                        t.attendance?.checkOut?.at == null -> "Check in to get started. Your location is shared only while you are checked in."
                        features.recheckIn -> "You checked out for today. Need to work again? Check in with a reason."
                        else -> "You have checked out for today."
                    },
                    onCheckIn = when {
                        t.fromCache || !features.workforce -> null
                        t.attendance?.checkOut?.at == null -> ({ haptic(); vm.checkIn() })
                        features.recheckIn -> ({ haptic(); vm.openRecheckIn() })
                        else -> null
                    },
                )
                TodayCard(t, elapsed)
                tasksCard()
                ui.actionError?.let { Banner(BannerKind.ERROR, it.title, it.message, actionLabel = "OK", onAction = vm::dismissError) }
                ui.info?.let { Banner(BannerKind.SUCCESS, it, null, actionLabel = "OK", onAction = vm::dismissError) }
                if (features.workforce) ActionArea(
                    today = t,
                    features = features,
                    action = ui.action,
                    onCheckIn = { haptic(); vm.checkIn() },
                    onCheckInAgain = { haptic(); vm.openRecheckIn() },
                    onCheckOut = { haptic(); confirmCheckOut = true },
                    onStartBreak = { haptic(); pickBreak = true },
                    onEndBreak = { haptic(); vm.endBreak() },
                )
            }
            Spacer(Modifier.height(8.dp))
        }
    }

    if (pickBreak) {
        BreakSheet(
            types = today?.today?.breakTypes.orEmpty(),
            allowance = today?.today?.breakAllowanceMinutes,
            pausesTracking = features.tracking && today?.today?.tracking?.trackDuringBreaks == false,
            onStart = { type -> pickBreak = false; vm.startBreak(type) },
            onDismiss = { pickBreak = false },
        )
    }
    if (confirmCheckOut) {
        val worked = t?.let { WorkedTime.millis(it.today, it.anchor?.nowMillis(elapsed) ?: System.currentTimeMillis()) }
        ConfirmSheet(
            title = "Check out now?",
            subtitle = worked?.let { "Worked ${TimeFormat.minutes((it / 60_000).toInt())} so far" },
            message = (if (features.tracking) "This ends your working day and stops location sharing." else "This ends your working day.") +
                if (features.recheckIn) " If you have to work again later today, you can check in again with a reason." else "",
            icon = Icons.AutoMirrored.Filled.ExitToApp,
            confirmText = "Check out",
            destructive = true,
            onConfirm = { confirmCheckOut = false; vm.checkOut() },
            onDismiss = { confirmCheckOut = false },
        )
    }
    if (ui.askBackgroundBeforeCheckIn) {
        AppSheet(
            onDismiss = vm::dismissBackgroundPrompt,
            title = "Allow location all the time?",
            subtitle = "Keeps sharing reliable with the screen off",
            icon = Icons.Filled.LocationOn,
            footer = {
                SheetPrimaryButton("Fix now", { vm.dismissBackgroundPrompt(); onOpenPermissions() })
                SheetSecondaryButton("Check in anyway", { vm.checkIn(skipBackgroundCheck = true) })
            },
        ) {
            SheetMessage(
                "Without \"Allow all the time\", Android may stop sharing your location when the screen is off, and your " +
                    "employer will see tracking as interrupted. Location is still only shared while you are checked in.",
            )
        }
    }
    if (ui.recheckIn.open) {
        RecheckInSheet(
            busy = busy,
            busyLabel = when (val a = ui.action) {
                is HomeAction.Locating -> if (a.accuracy == null) "Getting your location…" else "Improving accuracy ±${a.accuracy.toInt()} m…"
                is HomeAction.Submitting -> "Checking in…"
                HomeAction.Idle -> null
            },
            error = ui.recheckIn.error,
            onSubmit = { reason, note -> haptic(); vm.checkInAgain(reason, note) },
            onDismiss = vm::closeRecheckIn,
        )
    }
}

@Composable
private fun Header(ui: HomeUi, t: TodayState?, onRefresh: () -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                if (ui.employeeName.isNotBlank()) "Hi, ${ui.employeeName.substringBefore(' ')}" else "ChefoTrack Field",
                style = MaterialTheme.typography.headlineSmall,
            )
            val day = t?.today?.date?.takeIf { it.isNotBlank() }?.let { TimeFormat.calendarDay(it) }
            val shift = t?.today?.shift?.let { sh ->
                val a = ReminderSchedule.spokenTime(sh.start)
                val b = ReminderSchedule.spokenTime(sh.end)
                listOfNotNull(sh.name, if (a != null && b != null) "$a – $b" else null).joinToString(" ").ifBlank { null }
            }
            Text(
                listOfNotNull(ui.companyName.ifBlank { null }, day).joinToString(" · "),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            if (shift != null) {
                Text("Shift $shift", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        if (ui.refreshing) CircularProgressIndicator(Modifier.padding(12.dp).size(20.dp), strokeWidth = 2.dp)
        else androidx.compose.material3.IconButton(onClick = onRefresh) { Icon(Icons.Filled.Refresh, contentDescription = "Refresh", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
    }
}

@Composable
private fun BreakSheet(types: List<String>, allowance: Int?, pausesTracking: Boolean, onStart: (String) -> Unit, onDismiss: () -> Unit) {
    var chosen by remember { mutableStateOf(types.firstOrNull()) }
    AppSheet(
        onDismiss = onDismiss,
        title = "Start a break",
        subtitle = allowance?.let { "Allowed: ${TimeFormat.minutes(it)} per day" } ?: "Pick the kind of break",
        icon = Icons.Filled.Face,
        iconTint = WarningAmber,
        footer = { SheetPrimaryButton("Start break", { chosen?.let(onStart) }, enabled = chosen != null) },
    ) {
        if (types.isEmpty()) {
            SheetMessage("Your company has not set up break types.")
        } else {
            SheetLabel("Break type")
            types.forEach { type ->
                SelectableRow(type.replace('_', ' ').replaceFirstChar { it.uppercase() }, selected = type == chosen, onClick = { chosen = type })
            }
        }
        if (pausesTracking) SheetMessage("Location sharing pauses during breaks.")
    }
}

@Composable
private fun RecheckInSheet(busy: Boolean, busyLabel: String?, error: String?, onSubmit: (String, String) -> Unit, onDismiss: () -> Unit) {
    var reason by remember { mutableStateOf<String?>(null) }
    var note by remember { mutableStateOf("") }
    val valid = reason != null && note.trim().length >= 3
    AppSheet(
        onDismiss = onDismiss,
        title = "Check in again",
        subtitle = "You checked out earlier today",
        icon = Icons.Filled.Refresh,
        dismissible = !busy,
        footer = {
            SheetPrimaryButton(busyLabel ?: "Check in again", { reason?.let { onSubmit(it, note) } }, enabled = valid, loading = busy)
        },
    ) {
        SheetMessage("Your first check-in time stays as it was; the time in between counts as off duty.")
        SheetLabel("Reason")
        Contract.RecheckInReason.ALL.forEach { (code, label) ->
            SelectableRow(label, selected = reason == code, onClick = { reason = code }, enabled = !busy)
        }
        SheetLabel("Note")
        SoftTextField(
            note,
            { note = it },
            "What are you working on?",
            singleLine = false,
            minLines = 2,
            enabled = !busy,
            help = "Required, at least 3 characters",
        )
        SheetError(error)
    }
}

private fun reasonLabel(code: String) = Contract.RecheckInReason.ALL.firstOrNull { it.first == code }?.second ?: code.replace('_', ' ')

@Composable
private fun TodayCard(t: TodayState, elapsed: Long) {
    val a = t.attendance
    val tz = t.today.timezone
    val now = t.anchor?.nowMillis(elapsed)
    SectionCard(title = "Today") {
        if (a == null || a.checkIn?.at == null) {
            Text(
                when (t.today.dayOff) {
                    "on_leave" -> "On leave today"
                    "holiday" -> "Holiday today"
                    "weekly_off" -> "Weekly off today"
                    else -> "Not checked in yet"
                },
                style = MaterialTheme.typography.titleLarge,
            )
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
                    t.isOpen && a.resumes.isNotEmpty() -> "Checked in again"
                    t.isOpen -> "Checked in"
                    else -> "Checked out"
                },
                style = MaterialTheme.typography.titleLarge,
                modifier = Modifier.weight(1f),
            )
            // "Late 7h 23m" already says "Late"; don't show the bare status chip beside it.
            if (!(a.late && a.status == Contract.AttendanceStatus.LATE)) StatusChip(label, color)
            if (a.late) StatusChip("Late ${TimeFormat.minutes(a.lateMinutes)}", WarningAmber)
        }
        // Worked time from SERVER instants only.
        val workedMs = if (now != null) WorkedTime.millis(t.today, now) else null
        if (t.isOpen && workedMs != null) {
            Text(TimeFormat.hms(workedMs / 1000), style = MaterialTheme.typography.displaySmall, fontWeight = FontWeight.Bold, color = if (t.onBreak) WarningAmber else BrandBlue)
            Text(if (t.onBreak) "worked so far · paused for your break" else "worked so far", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else {
            KeyValue("Worked", TimeFormat.minutes(a.workedMinutes))
        }
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant, modifier = Modifier.padding(vertical = 2.dp))
        KeyValue("Checked in", TimeFormat.time(a.checkIn?.at, tz))
        a.checkIn?.address?.let { KeyValue("Location", it) }
        if (t.today.features.zones) a.checkIn?.zoneName?.let { z ->
            KeyValue("Check-in zone", z + when (a.checkIn?.insideZone) { true -> " (inside)"; false -> " (outside)"; null -> "" })
        }
        a.resumes.forEach { r ->
            KeyValue("Checked out", TimeFormat.time(r.checkedOutAt, tz))
            KeyValue("Checked in again", TimeFormat.time(r.at, tz))
            Text(
                "${reasonLabel(r.reason)}${if (r.note.isNotBlank()) " — ${r.note}" else ""}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        a.checkOut?.at?.let { if (!t.isOpen) KeyValue("Checked out", TimeFormat.time(it, tz)) }
        if (a.offDutyMinutes > 0) KeyValue("Off duty", TimeFormat.minutes(a.offDutyMinutes))
        if (a.breakMinutes > 0 || t.today.breaks.isNotEmpty()) KeyValue("Breaks", "${t.today.breaks.size} · ${TimeFormat.minutes(a.breakMinutes)}")
        if (t.onBreak) {
            t.today.breaks.lastOrNull { it.endAt == null }?.let { b ->
                KeyValue("Break", "${b.type.replaceFirstChar { it.uppercase() }} since ${TimeFormat.time(b.startAt, tz)}")
            }
        }
        if (a.earlyDeparture) KeyValue("Left early", TimeFormat.minutes(a.earlyMinutes), WarningAmber)
        if (a.flags.isNotEmpty()) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { a.flags.filter { t.today.features.zones || it != Contract.AttendanceFlag.OUTSIDE_ZONE }.take(3).forEach { StatusChip(flagLabel(it), WarningAmber) } }
        }
    }
}

@Composable
private fun ActionArea(
    today: TodayState,
    features: FeaturesDto,
    action: HomeAction,
    onCheckIn: () -> Unit,
    onCheckInAgain: () -> Unit,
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
                    OutlinedButton(onClick = onEndBreak, enabled = !busy, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(14.dp)) { Text("End break") }
                } else if (features.breaks && today.today.breakTypes.isNotEmpty()) {
                    OutlinedButton(onClick = onStartBreak, enabled = !busy, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(14.dp)) { Text("Start break") }
                }
            }
            today.attendance?.checkOut?.at != null -> {
                if (features.recheckIn) {
                    BigButton("Check in again", BrandBlue, enabled = !busy && !today.fromCache, onClick = onCheckInAgain)
                    Text(
                        "You checked out at ${TimeFormat.time(today.attendance?.checkOut?.at, today.today.timezone)}. Checking in again needs a reason.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth(),
                    )
                } else {
                    DoneCard()
                }
            }
            today.today.dayOff == "on_leave" || today.attendance?.status == Contract.AttendanceStatus.ON_LEAVE -> {
                BigButton("On leave today", MaterialTheme.colorScheme.outline, enabled = false, onClick = {})
            }
            else -> {
                BigButton("Check in", BrandBlue, enabled = !busy && !today.fromCache, onClick = onCheckIn)
                when (today.today.dayOff) {
                    "holiday" -> Hint("Today is a holiday. You can still check in if you are working.")
                    "weekly_off" -> Hint("Today is your weekly off. You can still check in if you are working.")
                }
            }
        }
        if (today.fromCache && !today.isOpen) Hint("Connect to the internet to check in.")
    }
}

@Composable
private fun Hint(text: String) {
    Text(text, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
}

@Composable
private fun DoneCard() {
    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = SuccessGreen.copy(alpha = 0.10f)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            IconTile(Icons.AutoMirrored.Filled.ExitToApp, SuccessGreen, size = 40.dp)
            Spacer(Modifier.width(12.dp))
            Column {
                Text("Done for today", style = MaterialTheme.typography.titleMedium, color = SuccessGreen)
                Text("You have checked out. See you next shift.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@Composable
private fun BigButton(text: String, color: Color, enabled: Boolean, onClick: () -> Unit) {
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = Modifier.fillMaxWidth().height(60.dp),
        shape = RoundedCornerShape(16.dp),
        colors = ButtonDefaults.buttonColors(containerColor = color),
    ) { Text(text, style = MaterialTheme.typography.titleMedium) }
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

