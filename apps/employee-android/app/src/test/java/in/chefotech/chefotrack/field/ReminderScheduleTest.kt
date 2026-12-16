package `in`.chefotech.chefotrack.field

import `in`.chefotech.chefotrack.field.domain.ReminderInfo
import `in`.chefotech.chefotrack.field.domain.ReminderSchedule
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.Instant

class ReminderScheduleTest {
    // 2026-12-15 is a Tuesday. Mon–Sat working, Sunday off.
    private val base = ReminderInfo(
        timezone = "Asia/Kolkata",
        shiftStart = "09:30",
        workingDays = listOf(1, 2, 3, 4, 5, 6),
        date = "2026-12-15",
        minutesAfterStart = 15,
    )

    private fun at(iso: String) = Instant.parse(iso)

    @Test
    fun todayWhenStillAhead() {
        // 08:00 IST = 02:30Z → 09:45 IST = 04:15Z the same day.
        assertEquals(at("2026-12-15T04:15:00Z"), ReminderSchedule.nextAlarm(base, at("2026-12-15T02:30:00Z"), null))
    }

    @Test
    fun usesTheCompanyTimeZoneNotUtc() {
        // 23:00Z on the 14th is already 04:30 on the 15th in India: today's alarm, not tomorrow's.
        assertEquals(at("2026-12-15T04:15:00Z"), ReminderSchedule.nextAlarm(base, at("2026-12-14T23:00:00Z"), null))
        val ny = base.copy(timezone = "America/New_York", date = "2026-12-14")
        // 23:00Z on the 14th is 18:00 on Monday 14th in New York → Tuesday 09:45 EST = 14:45Z.
        assertEquals(at("2026-12-15T14:45:00Z"), ReminderSchedule.nextAlarm(ny, at("2026-12-14T23:00:00Z"), null))
    }

    @Test
    fun nextWorkingDayWhenTodayHasPassed() {
        // 10:00 IST Tuesday → Wednesday 09:45.
        assertEquals(at("2026-12-16T04:15:00Z"), ReminderSchedule.nextAlarm(base, at("2026-12-15T04:30:00Z"), null))
    }

    @Test
    fun skipsWeeklyOff() {
        // Saturday 19th 12:00 IST → Sunday is off → Monday 21st 09:45.
        val sat = base.copy(date = "2026-12-19")
        assertEquals(at("2026-12-21T04:15:00Z"), ReminderSchedule.nextAlarm(sat, at("2026-12-19T06:30:00Z"), null))
    }

    @Test
    fun skipsTodayWhenCheckedInOnLeaveOrAlreadyRang() {
        val morning = at("2026-12-15T02:30:00Z")
        val wed = at("2026-12-16T04:15:00Z")
        assertEquals(wed, ReminderSchedule.nextAlarm(base.copy(checkedInToday = true), morning, null))
        assertEquals(wed, ReminderSchedule.nextAlarm(base.copy(dayOff = "on_leave"), morning, null))
        assertEquals(wed, ReminderSchedule.nextAlarm(base.copy(dayOff = "holiday"), morning, null))
        assertEquals(wed, ReminderSchedule.nextAlarm(base, morning, rangOn = "2026-12-15"))
    }

    @Test
    fun offOrNoShiftMeansNoAlarm() {
        assertNull(ReminderSchedule.nextAlarm(base.copy(enabled = false), at("2026-12-15T02:30:00Z"), null))
        assertNull(ReminderSchedule.nextAlarm(base.copy(shiftStart = null), at("2026-12-15T02:30:00Z"), null))
        assertNull(ReminderSchedule.nextAlarm(base.copy(workingDays = emptyList()), at("2026-12-15T02:30:00Z"), null))
    }

    @Test
    fun workingDaysFromShiftOrWeeklyOff() {
        assertEquals(listOf(1, 2, 3, 4, 5), ReminderSchedule.workingDays(listOf(5, 1, 2, 3, 4, 9), emptyList()))
        assertEquals(listOf(1, 2, 3, 4, 5, 6), ReminderSchedule.workingDays(null, listOf(7)))
    }

    @Test
    fun spokenTime() {
        assertEquals("9:30 AM", ReminderSchedule.spokenTime("09:30"))
        assertEquals("5:10 PM", ReminderSchedule.spokenTime("17:10"))
        assertNull(ReminderSchedule.spokenTime("nope"))
    }
}
