package `in`.chefotech.chefotrack.field.ui.components

import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.statusBars
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import `in`.chefotech.chefotrack.field.R
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.ui.theme.BrandRed
import `in`.chefotech.chefotrack.field.ui.theme.BrandYellow
import `in`.chefotech.chefotrack.field.ui.theme.SuccessGreen
import `in`.chefotech.chefotrack.field.ui.theme.WarningAmber

@Composable
fun BrandMark(size: Dp = 56.dp) {
    Image(painterResource(R.drawable.ic_mark_brand), contentDescription = null, modifier = Modifier.size(size))
}

/** The slim brand bar above every main tab: logo and name, under the status bar. */
@Composable
fun BrandTopBar(modifier: Modifier = Modifier, actions: @Composable () -> Unit = {}) {
    androidx.compose.material3.Surface(color = MaterialTheme.colorScheme.background, modifier = modifier) {
        Row(
            Modifier.fillMaxWidth()
                .windowInsetsPadding(WindowInsets.statusBars)
                .padding(horizontal = 16.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BrandMark(30.dp)
            Spacer(Modifier.width(10.dp))
            Text(
                "ChefoTrack",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
                color = MaterialTheme.colorScheme.onBackground,
            )
            Spacer(Modifier.weight(1f))
            actions()
        }
    }
}

@Composable
fun SectionCard(
    modifier: Modifier = Modifier,
    title: String? = null,
    action: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (title != null || action != null) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (title != null) {
                        Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                    } else {
                        Spacer(Modifier.weight(1f))
                    }
                    action?.invoke()
                }
            }
            content()
        }
    }
}

enum class BannerKind { ERROR, WARNING, INFO, SUCCESS }

@Composable
fun Banner(
    kind: BannerKind,
    title: String,
    text: String? = null,
    modifier: Modifier = Modifier,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
) {
    val (bg, fg) = when (kind) {
        BannerKind.ERROR -> MaterialTheme.colorScheme.errorContainer to MaterialTheme.colorScheme.onErrorContainer
        BannerKind.WARNING -> MaterialTheme.colorScheme.secondaryContainer to MaterialTheme.colorScheme.onSecondaryContainer
        BannerKind.INFO -> MaterialTheme.colorScheme.primaryContainer to MaterialTheme.colorScheme.onPrimaryContainer
        BannerKind.SUCCESS -> MaterialTheme.colorScheme.tertiaryContainer to MaterialTheme.colorScheme.onTertiaryContainer
    }
    Surface(color = bg, contentColor = fg, shape = RoundedCornerShape(16.dp), modifier = modifier.fillMaxWidth()) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.Top) {
            Icon(
                if (kind == BannerKind.ERROR || kind == BannerKind.WARNING) Icons.Filled.Warning else Icons.Filled.Info,
                contentDescription = null,
                modifier = Modifier.padding(top = 2.dp).size(20.dp),
            )
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                if (!text.isNullOrBlank()) Text(text, style = MaterialTheme.typography.bodyMedium)
                if (actionLabel != null && onAction != null) {
                    TextButton(onClick = onAction, contentPadding = ButtonDefaults.TextButtonContentPadding) {
                        Text(actionLabel, color = fg, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
fun StatusChip(label: String, color: Color, modifier: Modifier = Modifier) {
    Box(
        modifier
            .clip(RoundedCornerShape(50))
            .background(color.copy(alpha = 0.14f))
            .padding(horizontal = 10.dp, vertical = 4.dp),
    ) {
        Text(label, color = color, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
fun Dot(color: Color, size: Dp = 10.dp) {
    Box(Modifier.size(size).clip(CircleShape).background(color))
}

@Composable
fun LoadingButton(
    text: String,
    loading: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    containerColor: Color = MaterialTheme.colorScheme.primary,
) {
    Button(
        onClick = onClick,
        enabled = enabled && !loading,
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.buttonColors(containerColor = containerColor),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(vertical = 14.dp),
    ) {
        if (loading) {
            CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
            Spacer(Modifier.width(10.dp))
        }
        Text(text, style = MaterialTheme.typography.labelLarge)
    }
}

@Composable
fun CenteredMessage(title: String, text: String? = null, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) {
    Column(
        modifier.fillMaxSize().padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(title, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
        if (text != null) Text(text, style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant)
        action?.invoke()
    }
}

@Composable
fun KeyValue(label: String, value: String, valueColor: Color = MaterialTheme.colorScheme.onSurface) {
    Row(Modifier.fillMaxWidth().padding(vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.weight(1f))
        Text(value, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, color = valueColor, textAlign = TextAlign.End, modifier = Modifier.weight(1.2f))
    }
}

/** Label + colour for an attendance status chip. */
@Composable
fun attendanceStatusStyle(status: String): Pair<String, Color> = when (status) {
    Contract.AttendanceStatus.PRESENT -> "Present" to SuccessGreen
    Contract.AttendanceStatus.LATE -> "Late" to WarningAmber
    Contract.AttendanceStatus.HALF_DAY -> "Half day" to WarningAmber
    Contract.AttendanceStatus.ABSENT -> "Absent" to BrandRed
    Contract.AttendanceStatus.ON_LEAVE -> "On leave" to MaterialTheme.colorScheme.primary
    Contract.AttendanceStatus.HOLIDAY -> "Holiday" to MaterialTheme.colorScheme.primary
    Contract.AttendanceStatus.WEEKLY_OFF -> "Weekly off" to MaterialTheme.colorScheme.onSurfaceVariant
    Contract.AttendanceStatus.INCOMPLETE -> "Incomplete" to BrandRed
    Contract.AttendanceStatus.PENDING -> "In progress" to MaterialTheme.colorScheme.primary
    else -> status.replace('_', ' ').replaceFirstChar { it.uppercase() } to MaterialTheme.colorScheme.onSurfaceVariant
}

@Composable
fun leaveStatusStyle(status: String): Pair<String, Color> = when (status) {
    Contract.LeaveStatus.APPROVED -> "Approved" to SuccessGreen
    Contract.LeaveStatus.REJECTED -> "Rejected" to BrandRed
    Contract.LeaveStatus.CANCELLED -> "Cancelled" to MaterialTheme.colorScheme.onSurfaceVariant
    else -> "Pending" to WarningAmber
}

fun flagLabel(flag: String): String = when (flag) {
    Contract.AttendanceFlag.MOCK_LOCATION -> "Mock location"
    Contract.AttendanceFlag.POOR_ACCURACY -> "Poor GPS accuracy"
    Contract.AttendanceFlag.OUTSIDE_ZONE -> "Outside zone"
    Contract.AttendanceFlag.NON_WORKING_DAY -> "Non-working day"
    Contract.AttendanceFlag.AUTO_CLOSED -> "Auto checked out"
    else -> flag.replace('_', ' ')
}

val ChipYellow = BrandYellow

/**
 * Reloads a screen whenever it comes back into view: switching tabs, returning from another screen,
 * or bringing the app back to the front. Without it a list showed what it held when first opened
 * (a leave approved meanwhile still read "Pending" until pulled down). Loads must ignore a call made
 * while one is already running.
 */
@Composable
fun RefreshOnResume(refresh: () -> Unit) {
    LifecycleResumeEffect(Unit) {
        refresh()
        onPauseOrDispose { }
    }
}
