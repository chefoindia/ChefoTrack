package `in`.chefotech.chefotrack.field.domain

import `in`.chefotech.chefotrack.field.data.db.QueuedPoint
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.UUID

/**
 * Builds queue rows that the server's schema (tracking.routes.ts `pointSchema`) will always accept:
 * out-of-range optional values become null instead of making the whole batch fail validation.
 */
object PointFactory {
    private val ISO_OFFSET: DateTimeFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSSXXX")

    fun isoWithOffset(epochMillis: Long, zone: ZoneId = ZoneId.systemDefault()): String =
        ISO_OFFSET.format(Instant.ofEpochMilli(epochMillis).atZone(zone))

    @Suppress("LongParameterList")
    fun create(
        lat: Double,
        lng: Double,
        accuracy: Double?,
        speed: Double?,
        bearing: Double?,
        altitude: Double?,
        battery: Int?,
        network: String?,
        provider: String?,
        isMock: Boolean,
        trackingState: String?,
        fixTimeMillis: Long,
        now: Long = System.currentTimeMillis(),
        zone: ZoneId = ZoneId.systemDefault(),
        clientId: String = UUID.randomUUID().toString(),
    ): QueuedPoint? {
        if (lat.isNaN() || lng.isNaN() || lat !in -90.0..90.0 || lng !in -180.0..180.0) return null
        return QueuedPoint(
            clientId = clientId,
            lat = lat,
            lng = lng,
            accuracy = accuracy?.takeIf { it.isFinite() && it in 0.0..100_000.0 },
            speed = speed?.takeIf { it.isFinite() && it in 0.0..1000.0 },
            bearing = bearing?.takeIf { it.isFinite() }?.let { ((it % 360.0) + 360.0) % 360.0 },
            altitude = altitude?.takeIf { it.isFinite() && it in -1000.0..20_000.0 },
            battery = battery?.takeIf { it in 0..100 },
            network = network?.take(20),
            provider = provider?.take(20),
            isMock = isMock,
            trackingState = trackingState?.take(30),
            deviceTime = isoWithOffset(fixTimeMillis, zone),
            createdAt = now,
        )
    }
}
