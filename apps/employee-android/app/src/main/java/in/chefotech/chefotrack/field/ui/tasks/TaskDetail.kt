package `in`.chefotech.chefotrack.field.ui.tasks

import android.content.ActivityNotFoundException
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.FileProvider
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import `in`.chefotech.chefotrack.field.data.api.TaskAnswerDto
import `in`.chefotech.chefotrack.field.data.api.TaskDetailDto
import `in`.chefotech.chefotrack.field.data.api.TaskFieldDefDto
import `in`.chefotech.chefotrack.field.data.api.friendlyMessage
import `in`.chefotech.chefotrack.field.data.repository.ProofPhoto
import `in`.chefotech.chefotrack.field.data.repository.TaskRepository
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.tracking.LocationFetcher
import `in`.chefotech.chefotrack.field.ui.components.*
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.BrandRed
import `in`.chefotech.chefotrack.field.ui.theme.SuccessGreen
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber
import `in`.chefotech.chefotrack.field.util.TimeFormat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import java.io.File
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import javax.inject.Inject

data class TaskDetailUi(
    val loading: Boolean = false,
    val task: TaskDetailDto? = null,
    val error: String? = null,
    val timezone: String = "Asia/Kolkata",
    /** The submit step is open. */
    val submitting: Boolean = false,
    val photos: List<ProofPhoto> = emptyList(),
    val note: String = "",
    val answers: Map<String, String> = emptyMap(),
    val sending: Boolean = false,
    val submitError: String? = null,
    val doneMessage: String? = null,
)

@HiltViewModel
class TaskDetailViewModel @Inject constructor(
    saved: SavedStateHandle,
    private val repo: TaskRepository,
    private val settings: SettingsStore,
    private val location: LocationFetcher,
) : ViewModel() {
    val id: String = saved["id"] ?: ""
    private val _ui = MutableStateFlow(TaskDetailUi())
    val ui: StateFlow<TaskDetailUi> = _ui

    init {
        viewModelScope.launch { _ui.update { it.copy(timezone = settings.current().companyTimezone) } }
        load()
    }

    fun load() {
        if (_ui.value.loading) return
        _ui.update { it.copy(loading = true) }
        viewModelScope.launch {
            repo.detail(id)
                .onSuccess { r -> _ui.update { it.copy(loading = false, task = r.task, error = null) } }
                .onFailure { e -> _ui.update { it.copy(loading = false, error = e.friendlyMessage) } }
            repo.refreshSummary()
        }
    }

    fun openSubmit() = _ui.update { it.copy(submitting = true, submitError = null) }
    fun closeSubmit() = _ui.update { it.copy(submitting = false, submitError = null) }
    fun setNote(v: String) = _ui.update { it.copy(note = v.take(4000)) }
    fun setAnswer(key: String, v: String) = _ui.update { it.copy(answers = it.answers + (key to v)) }
    fun newPhotoFile(): File = repo.newPhotoFile()

    /** The camera finished writing [file]: keep it, stamped with the time and (if quick) where it was taken. */
    fun addPhoto(file: File) {
        val at = Instant.now().toString()
        val p = ProofPhoto(file, at)
        _ui.update { it.copy(photos = it.photos + p, submitError = null) }
        viewModelScope.launch {
            val fix = location.quickFix(6_000)?.takeIf { System.currentTimeMillis() - it.time < 10 * 60_000 } ?: return@launch
            _ui.update { u -> u.copy(photos = u.photos.map { if (it.file == file) it.copy(lat = fix.latitude, lng = fix.longitude, accuracy = fix.accuracy.toDouble()) else it }) }
        }
    }

    fun removePhoto(p: ProofPhoto) {
        runCatching { p.file.delete() }
        _ui.update { it.copy(photos = it.photos - p) }
    }

    fun submit() {
        val u = _ui.value
        val t = u.task ?: return
        if (u.sending) return
        val problem = missing(t, u)
        if (problem != null) return _ui.update { it.copy(submitError = problem) }
        val answers = buildMap<String, JsonElement> {
            for (f in t.proof.fields) {
                val v = u.answers[f.key]?.trim().orEmpty()
                if (v.isEmpty()) continue
                put(f.key, when (f.type) {
                    "number" -> JsonPrimitive(v.toDoubleOrNull() ?: return _ui.update { it.copy(submitError = "${f.label} must be a number.") })
                    "yes_no" -> JsonPrimitive(v == "yes")
                    else -> JsonPrimitive(v)
                })
            }
        }
        _ui.update { it.copy(sending = true, submitError = null) }
        viewModelScope.launch {
            repo.submit(t.id, u.photos, u.note, answers)
                .onSuccess { r ->
                    _ui.update {
                        it.copy(
                            sending = false, submitting = false, photos = emptyList(), note = "", answers = emptyMap(),
                            doneMessage = if (r.status == "approved") "Task completed. Well done!" else "Submitted. You will be told when it is checked.",
                        )
                    }
                    load()
                }
                .onFailure { e -> _ui.update { it.copy(sending = false, submitError = e.friendlyMessage) } }
        }
    }

    fun dismissDone() = _ui.update { it.copy(doneMessage = null) }

    override fun onCleared() {
        // Photos not sent are not kept.
        _ui.value.photos.forEach { runCatching { it.file.delete() } }
    }

    companion object {
        fun missing(t: TaskDetailDto, u: TaskDetailUi): String? {
            val min = t.proof.photosMin
            return when {
                u.photos.size < min -> if (min == 1) "Take at least one photo." else "Take at least $min photos."
                u.photos.size > t.proof.photosMax -> "Remove photos: at most ${t.proof.photosMax}."
                t.proof.note == "required" && u.note.trim().length < 3 -> "Write a short note about the work."
                else -> t.proof.fields.firstOrNull { it.required && u.answers[it.key].isNullOrBlank() }?.let { "Fill in ${it.label}." }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TaskDetailScreen(vm: TaskDetailViewModel, onBack: () -> Unit) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val t = ui.task
    val haptic = rememberHaptic()
    // The app draws edge to edge, so the window does not shrink for the keyboard by itself:
    // imePadding lifts the Submit bar and the form above it, and the focused field scrolls into view.
    Scaffold(
        modifier = Modifier.imePadding(),
        topBar = {
            TopAppBar(
                title = { Text(if (ui.submitting) "Submit proof" else t?.ref ?: "Task") },
                navigationIcon = {
                    IconButton(onClick = { if (ui.submitting && !ui.sending) vm.closeSubmit() else if (!ui.sending) onBack() }) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
            )
        },
        bottomBar = {
            if (t != null && t.canSubmit) {
                Surface(tonalElevation = 3.dp, shadowElevation = 8.dp) {
                    Column(Modifier.fillMaxWidth().consumeWindowInsets(WindowInsets.ime).navigationBarsPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (ui.submitting) {
                            ui.submitError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium) }
                            val ok = TaskDetailViewModel.missing(t, ui) == null
                            SheetPrimaryButton(if (ui.sending) "Sending…" else "Submit task", { haptic(); vm.submit() }, enabled = ok, loading = ui.sending)
                        } else {
                            val late = t.overdue && !t.proof.allowLate
                            if (late) Text("The deadline has passed. Ask your manager to extend it.", color = BrandRed, style = MaterialTheme.typography.bodyMedium)
                            SheetPrimaryButton(if (t.status == "rework") "Submit again" else "Submit task", { haptic(); vm.openSubmit() }, enabled = !late)
                        }
                    }
                }
            }
        },
    ) { pad ->
        when {
            t == null && ui.loading -> Column(Modifier.padding(pad).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                SkeletonCard(lines = 2); SkeletonCard(lines = 5)
            }
            t == null -> CenteredMessage("Could not open this task", ui.error, modifier = Modifier.padding(pad)) {
                OutlinedButton(onClick = vm::load) { Text("Try again") }
            }
            ui.submitting -> SubmitStep(t, ui, vm, Modifier.padding(pad))
            else -> TaskBody(t, ui, vm, Modifier.padding(pad))
        }
    }
    ui.doneMessage?.let { msg ->
        AppSheet(onDismiss = vm::dismissDone, title = "Sent", icon = Icons.Filled.CheckCircle, iconTint = SuccessGreen, footer = { SheetPrimaryButton("OK", vm::dismissDone) }) {
            Text(msg, style = MaterialTheme.typography.bodyLarge)
        }
    }
}

@Composable
private fun TaskBody(t: TaskDetailDto, ui: TaskDetailUi, vm: TaskDetailViewModel, modifier: Modifier) {
    val context = LocalContext.current
    var viewer by remember { mutableStateOf<String?>(null) }
    Column(modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        val (label, color) = taskStatusStyle(t.status, t.overdue)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            StatusChip(label, color)
            priorityStyle(t.priority)?.let { (l, c) -> StatusChip(l, c) }
        }
        Text(t.title, style = MaterialTheme.typography.headlineSmall)
        val done = !t.canSubmit
        dueText(t.deadline, ui.timezone, done)?.let {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.DateRange, contentDescription = null, tint = if (t.overdue) BrandRed else MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text(it, style = MaterialTheme.typography.titleSmall, color = if (t.overdue) BrandRed else MaterialTheme.colorScheme.onSurface)
            }
        }
        t.assignedBy?.let { Text("Given by $it on ${TimeFormat.dateTime(t.createdAt, ui.timezone)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }

        // What the reviewer said last time: the first thing to read on a sent-back task.
        val last = t.submissions.lastOrNull()
        if (t.status == "rework" && last != null) {
            Surface(color = WarningAmber.copy(alpha = 0.12f), shape = RoundedCornerShape(16.dp), border = BorderStroke(1.dp, WarningAmber.copy(alpha = 0.5f))) {
                Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Sent back: please redo", style = MaterialTheme.typography.titleSmall, color = WarningAmber, fontWeight = FontWeight.Bold)
                    Text(last.reviewNote.ifBlank { "Submit new proof." }, style = MaterialTheme.typography.bodyLarge)
                }
            }
        }
        if (t.status == "submitted") Banner(BannerKind.INFO, "Submitted", "Waiting to be checked. You will get a notification.")
        if (t.status == "approved") Banner(BannerKind.SUCCESS, "Done", last?.reviewNote?.takeIf { it.isNotBlank() } ?: "Your proof was accepted.")

        if (t.description.isNotBlank()) SectionCard(title = "Details") { Text(t.description, style = MaterialTheme.typography.bodyLarge) }
        if (t.keyPoints.isNotEmpty()) {
            SectionCard(title = "Key points") {
                t.keyPoints.forEach { p ->
                    Row(verticalAlignment = Alignment.Top) {
                        Box(Modifier.padding(top = 9.dp).size(7.dp).clip(RoundedCornerShape(4.dp)).background(BrandBlue))
                        Spacer(Modifier.width(10.dp))
                        Text(p, style = MaterialTheme.typography.bodyLarge)
                    }
                }
            }
        }
        if (t.details.isNotEmpty()) SectionCard(title = "More") { t.details.forEach { KeyValue(it.label, answerText(it)) } }
        if (t.attachments.isNotEmpty()) {
            SectionCard(title = "Files") {
                t.attachments.forEach { f ->
                    val image = f.mime.startsWith("image/")
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable { if (image) viewer = f.url else SystemIntents.openUrl(context, f.url) }.padding(vertical = 6.dp),
                    ) {
                        if (image) NetImage(f.url, Modifier.size(48.dp).clip(RoundedCornerShape(10.dp)), maxSide = 200)
                        else Box(Modifier.size(48.dp).clip(RoundedCornerShape(10.dp)).background(BrandBlue.copy(alpha = 0.1f)), contentAlignment = Alignment.Center) {
                            Text(f.name.substringAfterLast('.', "FILE").take(4).uppercase(), style = MaterialTheme.typography.labelSmall, color = BrandBlue, fontWeight = FontWeight.Bold)
                        }
                        Spacer(Modifier.width(12.dp))
                        Text(f.name, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f), maxLines = 2)
                        Text("Open", style = MaterialTheme.typography.labelLarge, color = BrandBlue)
                    }
                }
            }
        }
        // Proof needed: said plainly before the employee starts.
        if (t.canSubmit) {
            SectionCard(title = "To finish") {
                val n = if (t.proof.photosMin == t.proof.photosMax) "${t.proof.photosMax}" else "${t.proof.photosMin} to ${t.proof.photosMax}"
                Text(
                    "Take $n photo${if (t.proof.photosMax == 1) "" else "s"}" + (if (t.proof.cameraOnly) " with the camera" else "") +
                        (if (t.proof.note == "required") " and write a short note" else "") +
                        (if (t.proof.fields.isNotEmpty()) ", and answer ${t.proof.fields.size} question${if (t.proof.fields.size == 1) "" else "s"}" else "") + ".",
                    style = MaterialTheme.typography.bodyLarge,
                )
                if (t.proof.cameraOnly) Text("Photos from the gallery cannot be used.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        if (t.submissions.isNotEmpty()) {
            Text("Your submissions", style = MaterialTheme.typography.titleMedium)
            t.submissions.reversed().forEach { s ->
                SectionCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(TimeFormat.dateTime(s.at, ui.timezone), style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                        when (s.decision) {
                            "approved" -> StatusChip("Approved", SuccessGreen)
                            "rework" -> StatusChip("Sent back", WarningAmber)
                            else -> StatusChip("Waiting", MaterialTheme.colorScheme.tertiary)
                        }
                    }
                    if (s.late) Text("After the deadline", style = MaterialTheme.typography.bodySmall, color = BrandRed)
                    PhotoRow(s.photos.map { it.url }, onOpen = { viewer = it })
                    if (s.note.isNotBlank()) Text(s.note, style = MaterialTheme.typography.bodyMedium)
                    s.answers.forEach { KeyValue(it.label, answerText(it)) }
                    if (s.reviewNote.isNotBlank()) Text("Reply: ${s.reviewNote}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        Spacer(Modifier.height(8.dp))
    }
    viewer?.let { PhotoViewer(it) { viewer = null } }
}

@Composable
private fun PhotoRow(urls: List<String>, onOpen: (String) -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        urls.take(5).forEach { u -> NetImage(u, Modifier.size(58.dp).clip(RoundedCornerShape(10.dp)).clickable { onOpen(u) }, maxSide = 240) }
    }
}

@Composable
private fun PhotoViewer(source: String, onClose: () -> Unit) {
    Dialog(onDismissRequest = onClose, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Box(Modifier.fillMaxSize().background(Color.Black).clickable(onClick = onClose), contentAlignment = Alignment.Center) {
            NetImage(source, Modifier.fillMaxWidth(), maxSide = 1600, contentScale = ContentScale.Fit)
            IconButton(onClick = onClose, modifier = Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(8.dp)) {
                Icon(Icons.Filled.Close, contentDescription = "Close", tint = Color.White)
            }
        }
    }
}

fun answerText(a: TaskAnswerDto): String {
    val p = a.value as? JsonPrimitive ?: return "—"
    return when (a.type) {
        "yes_no" -> if (p.booleanOrNull == true) "Yes" else "No"
        "number" -> p.contentOrNull?.removeSuffix(".0") ?: "—"
        "date" -> p.contentOrNull?.let { TimeFormat.calendarDay(it) } ?: "—"
        else -> p.contentOrNull ?: "—"
    }
}

/** The submit step: camera photos (never the gallery), the note, and the owner's own questions. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SubmitStep(t: TaskDetailDto, ui: TaskDetailUi, vm: TaskDetailViewModel, modifier: Modifier) {
    val context = LocalContext.current
    var pending by rememberSaveable { mutableStateOf<String?>(null) }
    var cameraError by remember { mutableStateOf<String?>(null) }
    var viewer by remember { mutableStateOf<String?>(null) }
    val camera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        val f = pending?.let { File(it) }
        pending = null
        if (ok && f != null && f.length() > 0) vm.addPhoto(f) else f?.delete()
    }
    fun takePhoto() {
        cameraError = null
        val f = vm.newPhotoFile()
        val uri: Uri = FileProvider.getUriForFile(context, "${context.packageName}.proof", f)
        pending = f.path
        try {
            camera.launch(uri)
        } catch (_: ActivityNotFoundException) {
            pending = null
            f.delete()
            cameraError = "No camera app was found on this phone."
        }
    }
    val max = t.proof.photosMax
    Column(modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text(t.title, style = MaterialTheme.typography.titleLarge)
        if (max > 0) {
            SectionCard(title = "Photos (${ui.photos.size} of ${if (t.proof.photosMin > 0) "${t.proof.photosMin}–" else "up to "}$max)") {
                Text(
                    if (t.proof.cameraOnly) "Take the photos now with the camera. Photos from the gallery are not allowed." else "Take the photos with the camera.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    ui.photos.forEach { p ->
                        Box(Modifier.size(96.dp)) {
                            NetImage(p.file.path, Modifier.fillMaxSize().clip(RoundedCornerShape(14.dp)).clickable { viewer = p.file.path }, maxSide = 300)
                            if (p.lat != null) Icon(Icons.Filled.LocationOn, contentDescription = "Location saved", tint = Color.White, modifier = Modifier.align(Alignment.BottomStart).padding(4.dp).size(16.dp).background(Color.Black.copy(alpha = 0.45f), RoundedCornerShape(8.dp)))
                            IconButton(
                                onClick = { vm.removePhoto(p) },
                                enabled = !ui.sending,
                                modifier = Modifier.align(Alignment.TopEnd).padding(2.dp).size(28.dp).background(Color.Black.copy(alpha = 0.55f), RoundedCornerShape(14.dp)),
                            ) { Icon(Icons.Filled.Close, contentDescription = "Remove photo", tint = Color.White, modifier = Modifier.size(16.dp)) }
                        }
                    }
                    if (ui.photos.size < max) {
                        Box(
                            Modifier.size(96.dp).clip(RoundedCornerShape(14.dp)).border(1.5.dp, BrandBlue, RoundedCornerShape(14.dp)).background(BrandBlue.copy(alpha = 0.06f)).clickable(enabled = !ui.sending) { takePhoto() },
                            contentAlignment = Alignment.Center,
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Icon(Icons.Filled.Add, contentDescription = null, tint = BrandBlue)
                                Text(if (ui.photos.isEmpty()) "Take photo" else "Add photo", style = MaterialTheme.typography.labelMedium, color = BrandBlue)
                            }
                        }
                    }
                }
                cameraError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
            }
        }
        if (t.proof.note != "off") {
            SectionCard(title = if (t.proof.note == "required") "Note (required)" else "Note (optional)") {
                SoftTextField(ui.note, vm::setNote, "What did you do? Anything to mention?", singleLine = false, minLines = 3, enabled = !ui.sending)
            }
        }
        if (t.proof.fields.isNotEmpty()) {
            SectionCard(title = "Questions") {
                t.proof.fields.forEach { f -> AnswerField(f, ui.answers[f.key].orEmpty(), !ui.sending) { vm.setAnswer(f.key, it) } }
            }
        }
        Row(verticalAlignment = Alignment.Top) {
            Icon(Icons.Filled.Info, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(16.dp).padding(top = 2.dp))
            Spacer(Modifier.width(6.dp))
            Text(
                "Each photo is saved with the time it was taken and, if location is on, where." + if (t.proof.requireApproval) " Your manager checks it before the task is done." else "",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Spacer(Modifier.height(8.dp))
    }
    viewer?.let { PhotoViewer(it) { viewer = null } }
}

@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
@Composable
private fun AnswerField(f: TaskFieldDefDto, value: String, enabled: Boolean, onChange: (String) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        SheetLabel(f.label + if (f.required) " *" else "")
        when (f.type) {
            "select" -> FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                f.options.forEach { o -> FilterChip(selected = value == o, onClick = { onChange(if (value == o) "" else o) }, label = { Text(o) }, enabled = enabled) }
            }
            "yes_no" -> Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = value == "yes", onClick = { onChange("yes") }, label = { Text("Yes") }, enabled = enabled)
                FilterChip(selected = value == "no", onClick = { onChange("no") }, label = { Text("No") }, enabled = enabled)
            }
            "date" -> {
                var picking by remember { mutableStateOf(false) }
                SoftPickerField(value.takeIf { it.isNotBlank() }?.let { TimeFormat.calendarDay(it) }, "Choose a date", { picking = true }, enabled = enabled)
                if (picking) {
                    val state = rememberDatePickerState(initialSelectedDateMillis = runCatching { LocalDate.parse(value).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli() }.getOrNull())
                    DatePickerDialog(
                        onDismissRequest = { picking = false },
                        confirmButton = {
                            TextButton(onClick = {
                                state.selectedDateMillis?.let { onChange(Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate().toString()) }
                                picking = false
                            }) { Text("OK") }
                        },
                        dismissButton = { TextButton(onClick = { picking = false }) { Text("Cancel") } },
                    ) { DatePicker(state = state, showModeToggle = false) }
                }
            }
            "number" -> SoftTextField(value, { v -> onChange(v.filter { it.isDigit() || it == '.' || it == '-' }) }, "0", keyboardType = KeyboardType.Decimal, enabled = enabled)
            "textarea" -> SoftTextField(value, onChange, f.hint ?: "", singleLine = false, minLines = 3, enabled = enabled)
            else -> SoftTextField(value, onChange, f.hint ?: "", enabled = enabled)
        }
        if (!f.hint.isNullOrBlank() && f.type != "text" && f.type != "textarea") Text(f.hint, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}
