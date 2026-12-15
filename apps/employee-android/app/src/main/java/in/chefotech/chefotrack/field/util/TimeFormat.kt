package `in`.chefotech.chefotrack.field.util

import java.time.Instant
import java.time.LocalDate
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

/**
 * The server clock is authoritative. [anchor] remembers the server time from the last response
 * and the phone's monotonic clock at that moment, so "now" keeps ticking on SERVER time even if
 * the user changes the phone's clock.
 */
data class ServerTimeAnchor(val serverMillis: Long, val elapsedAtSync: Long) {
    fun nowMillis(elapsedNow: Long): Long = serverMillis + (elapsedNow - elapsedAtSync).coerceAtLeast(0)
}

object TimeFormat {
    private val TIME = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH)
    private val TIME_SEC = DateTimeFormatter.ofPattern("h:mm:ss a", Locale.ENGLISH)
    private val DAY = DateTimeFormatter.ofPattern("EEE, d MMM yyyy", Locale.ENGLISH)
    private val SHORT_DAY = DateTimeFormatter.ofPattern("EEE d MMM", Locale.ENGLISH)
    private val DATE_TIME = DateTimeFormatter.ofPattern("d MMM, h:mm a", Locale.ENGLISH)

    fun parseInstant(iso: String?): Instant? = iso?.takeIf { it.isNotBlank() }?.let {
        runCatching { Instant.parse(it) }.getOrNull() ?: runCatching { OffsetDateTime.parse(it).toInstant() }.getOrNull()
    }

    fun zone(tz: String?): ZoneId = runCatching { ZoneId.of(tz ?: "Asia/Kolkata") }.getOrDefault(ZoneId.of("Asia/Kolkata"))

    fun time(iso: String?, tz: String?): String = parseInstant(iso)?.let { TIME.format(it.atZone(zone(tz))) } ?: "—"
    fun time(millis: Long, tz: String?): String = TIME.format(Instant.ofEpochMilli(millis).atZone(zone(tz)))
    fun timeWithSeconds(millis: Long, tz: String?): String = TIME_SEC.format(Instant.ofEpochMilli(millis).atZone(zone(tz)))
    fun day(millis: Long, tz: String?): String = DAY.format(Instant.ofEpochMilli(millis).atZone(zone(tz)))
    fun dateTime(iso: String?, tz: String?): String = parseInstant(iso)?.let { DATE_TIME.format(it.atZone(zone(tz))) } ?: "—"

    /** `2026-12-15` → `Tue 15 Dec`. */
    fun calendarDay(ymd: String): String = runCatching { SHORT_DAY.format(LocalDate.parse(ymd)) }.getOrDefault(ymd)

    /** 452 → `7h 32m`. */
    fun minutes(total: Int): String {
        val m = total.coerceAtLeast(0)
        return when {
            m < 60 -> "${m}m"
            m % 60 == 0 -> "${m / 60}h"
            else -> "${m / 60}h ${m % 60}m"
        }
    }

    /** Ticking duration, `07:32:05`. */
    fun hms(totalSeconds: Long): String {
        val s = totalSeconds.coerceAtLeast(0)
        return String.format(Locale.ENGLISH, "%02d:%02d:%02d", s / 3600, (s % 3600) / 60, s % 60)
    }

    /** "2 min ago" style, for diagnostics. */
    fun ago(millis: Long, now: Long): String {
        if (millis <= 0) return "never"
        val s = ((now - millis) / 1000).coerceAtLeast(0)
        return when {
            s < 60 -> "${s}s ago"
            s < 3600 -> "${s / 60} min ago"
            s < 86_400 -> "${s / 3600} h ago"
            else -> "${s / 86_400} d ago"
        }
    }
}
