package `in`.chefotech.chefotrack.field.domain

import kotlinx.serialization.Serializable
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.format.DateTimeParseException

/**
 * What the missed check-in reminder needs to decide offline, cached from the last
 * GET /attendance/today (SettingsStore).
 */
@Serializable
data class ReminderInfo(
    val timezone: String = "Asia/Kolkata",
    /** Shift start "HH:mm" in [timezone]; null = no shift, no reminder. */
    val shiftStart: String? = null,
    /** ISO weekdays the employee works, 1 = Monday … 7 = Sunday. */
    val workingDays: List<Int> = listOf(1, 2, 3, 4, 5, 6),
    /** The company date [dayOff] and [checkedInToday] describe. */
    val date: String = "",
    /** "on_leave" | "holiday" | "weekly_off" for [date], else null. */
    val dayOff: String? = null,
    /** A check-in exists for [date] (open or already checked out). */
    val checkedInToday: Boolean = false,
    val enabled: Boolean = true,
    val minutesAfterStart: Int = 15,
)

object ReminderSchedule {
    fun workingDays(workingDays: List<Int>?, weeklyOffDays: List<Int>): List<Int> =
        workingDays?.filter { it in 1..7 }?.distinct()?.sorted() ?: (1..7).filterNot { it in weeklyOffDays }

    private fun parseTime(hhmm: String?): LocalTime? = try {
        hhmm?.trim()?.takeIf { it.isNotEmpty() }?.let { LocalTime.parse(if (it.length == 4) "0$it" else it) }
    } catch (_: DateTimeParseException) {
        null
    }

    /** True when a reminder for [day] makes sense with what we know (holidays are only known for [ReminderInfo.date]). */
    fun shouldRemindOn(info: ReminderInfo, day: LocalDate, rangOn: String?): Boolean {
        if (!info.enabled) return false
        if (day.dayOfWeek.value !in info.workingDays) return false
        if (rangOn == day.toString()) return false
        if (day.toString() == info.date && (info.dayOff != null || info.checkedInToday)) return false
        return true
    }

    /**
     * The next instant to ring: shift start + [ReminderInfo.minutesAfterStart] in the company time
     * zone, today if that is still ahead and today qualifies, else the next working day.
     * Null when reminders are off, there is no shift or no working day in the next week.
     */
    fun nextAlarm(info: ReminderInfo, now: Instant, rangOn: String?): Instant? {
        if (!info.enabled) return null
        val start = parseTime(info.shiftStart) ?: return null
        val zone = runCatching { ZoneId.of(info.timezone) }.getOrDefault(ZoneId.of("Asia/Kolkata"))
        val today = now.atZone(zone).toLocalDate()
        for (i in 0..7) {
            val day = today.plusDays(i.toLong())
            if (!shouldRemindOn(info, day, rangOn)) continue
            val at = day.atTime(start).plusMinutes(info.minutesAfterStart.toLong().coerceAtLeast(0)).atZone(zone).toInstant()
            if (at.isAfter(now)) return at
        }
        return null
    }

    /** "9:30 AM" for speech. */
    fun spokenTime(hhmm: String?): String? = parseTime(hhmm)?.let {
        java.time.format.DateTimeFormatter.ofPattern("h:mm a", java.util.Locale.ENGLISH).format(it)
    }
}
