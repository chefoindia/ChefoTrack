package `in`.chefotech.chefotrack.field.ui.profile

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import `in`.chefotech.chefotrack.field.data.api.AttendanceDto
import `in`.chefotech.chefotrack.field.ui.components.SectionCard
import `in`.chefotech.chefotrack.field.ui.components.attendanceStatusStyle
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale

private val MONTH = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH)

/** A month of attendance, one coloured day per record. Tapping a day with a record opens its details. */
@Composable
fun AttendanceCalendar(
    month: YearMonth,
    today: LocalDate,
    days: Map<String, AttendanceDto>,
    loading: Boolean,
    onMonth: (YearMonth) -> Unit,
    onDay: (AttendanceDto) -> Unit,
) {
    SectionCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text("Attendance", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Text(month.format(MONTH), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            if (loading) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
            IconButton(onClick = { onMonth(month.minusMonths(1)) }) { Icon(Icons.AutoMirrored.Filled.KeyboardArrowLeft, contentDescription = "Previous month") }
            IconButton(onClick = { onMonth(month.plusMonths(1)) }, enabled = month < YearMonth.from(today)) {
                Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = "Next month")
            }
        }
        Row(Modifier.fillMaxWidth()) {
            listOf("M", "T", "W", "T", "F", "S", "S").forEach {
                Text(it, Modifier.weight(1f), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
            }
        }
        val lead = month.atDay(1).dayOfWeek.value - 1 // Monday first
        val cells = lead + month.lengthOfMonth()
        val weeks = (cells + 6) / 7
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            for (w in 0 until weeks) {
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    for (d in 0 until 7) {
                        val n = w * 7 + d - lead + 1
                        Box(Modifier.weight(1f).aspectRatio(1f)) {
                            if (n in 1..month.lengthOfMonth()) {
                                val date = month.atDay(n)
                                DayCell(date, date == today, date.isAfter(today), days[date.toString()], onDay)
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(4.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            listOf("present", "late", "half_day", "absent", "on_leave").forEach { st ->
                val (label, color) = attendanceStatusStyle(st)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(8.dp).clip(CircleShape).background(color))
                    Text(" $label", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}

@Composable
private fun DayCell(date: LocalDate, isToday: Boolean, future: Boolean, a: AttendanceDto?, onDay: (AttendanceDto) -> Unit) {
    val color = a?.let { attendanceStatusStyle(it.status).second }
    val shape = RoundedCornerShape(10.dp)
    var m = Modifier.fillMaxWidth().aspectRatio(1f).clip(shape)
    m = if (color != null) m.background(color.copy(alpha = 0.14f)) else m.background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = if (future) 0.15f else 0.4f))
    if (isToday) m = m.border(2.dp, MaterialTheme.colorScheme.primary, shape)
    if (a != null) m = m.clickable { onDay(a) }
    Column(m, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Text(
            "${date.dayOfMonth}",
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = if (a != null || isToday) FontWeight.SemiBold else FontWeight.Normal,
            color = if (future) MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f) else MaterialTheme.colorScheme.onSurface,
        )
        if (color != null) Box(Modifier.padding(top = 3.dp).size(6.dp).clip(CircleShape).background(color))
    }
}
