package `in`.chefotech.chefotrack.field.domain

import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.TodayResponse
import `in`.chefotech.chefotrack.field.util.TimeFormat

/** Worked time from SERVER instants: since the first check-in, minus breaks and off-duty gaps. */
object WorkedTime {
    fun millis(t: TodayResponse, now: Long): Long? {
        val a = t.attendance ?: return null
        val checkIn = TimeFormat.parseInstant(a.checkIn?.at)?.toEpochMilli() ?: return null
        val open = a.state != Contract.AttendanceState.CLOSED
        if (!open) return a.workedMinutes * 60_000L
        val breaks = t.breaks.sumOf { b ->
            val s = TimeFormat.parseInstant(b.startAt)?.toEpochMilli() ?: return@sumOf 0L
            val e = TimeFormat.parseInstant(b.endAt)?.toEpochMilli() ?: now
            (e - s).coerceAtLeast(0)
        }
        // Gaps between a check-out and the next "check in again" are off duty.
        val gaps = a.resumes.sumOf { r ->
            val out = TimeFormat.parseInstant(r.checkedOutAt)?.toEpochMilli() ?: return@sumOf 0L
            val back = TimeFormat.parseInstant(r.at)?.toEpochMilli() ?: return@sumOf 0L
            (back - out).coerceAtLeast(0)
        }
        val offDuty = maxOf(gaps, a.offDutyMinutes * 60_000L)
        return (now - checkIn - breaks - offDuty).coerceAtLeast(0)
    }

    /** "7 hours 20 minutes" for speech. */
    fun spoken(minutes: Int): String {
        val h = minutes / 60
        val m = minutes % 60
        val hs = if (h == 1) "1 hour" else "$h hours"
        val ms = if (m == 1) "1 minute" else "$m minutes"
        return when {
            h == 0 -> ms
            m == 0 -> hs
            else -> "$hs $ms"
        }
    }
}
