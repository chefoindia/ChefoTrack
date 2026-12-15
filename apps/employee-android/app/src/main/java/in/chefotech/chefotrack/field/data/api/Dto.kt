package `in`.chefotech.chefotrack.field.data.api

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

/*
 * Wire shapes for the endpoints this app uses (documentation/API.md). Every field the server may
 * omit is nullable with a default, and the Json instance ignores unknown keys, so additive server
 * changes never break the app. Instants are kept as ISO strings and parsed at the edge (TimeFormat).
 */

/* ---------------- auth ---------------- */
@Serializable
data class DeviceInfo(
    val manufacturer: String? = null,
    val model: String? = null,
    val osVersion: String? = null,
    val appVersion: String? = null,
)

@Serializable
data class LoginRequest(
    val identifier: String,
    val password: String,
    val platform: String = Contract.PLATFORM,
    val companyCode: String? = null,
    val deviceId: String,
    val device: DeviceInfo,
)

@Serializable
data class LoginResponse(
    val accessToken: String,
    val refreshToken: String? = null,
    val refreshExpiresAt: String? = null,
    val user: UserDto? = null,
    val company: CompanyDto? = null,
    val employee: EmployeeDto? = null,
)

@Serializable
data class RefreshRequest(val refreshToken: String)

@Serializable
data class RefreshResponse(val accessToken: String, val refreshToken: String? = null, val refreshExpiresAt: String? = null)

@Serializable
data class UserDto(
    @SerialName("_id") val id: String = "",
    val name: String? = null,
    val email: String? = null,
    val phone: String? = null,
    val role: String? = null,
)

@Serializable
data class CompanyAddress(val line: String? = null, val city: String? = null, val state: String? = null, val pin: String? = null)

@Serializable
data class CompanyDto(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val code: String? = null,
    val logoUrl: String? = null,
    val timezone: String? = null,
    val phone: String? = null,
    val email: String? = null,
    val address: CompanyAddress? = null,
)

/** A populated reference (`departmentId: {_id, name}`). */
@Serializable
data class NamedRef(
    @SerialName("_id") val id: String = "",
    val name: String? = null,
    val type: String? = null,
    val start: String? = null,
    val end: String? = null,
    val email: String? = null,
)

@Serializable
data class EmployeeDto(
    @SerialName("_id") val id: String = "",
    val code: String = "",
    val name: String = "",
    val email: String? = null,
    val phone: String? = null,
    val photoUrl: String? = null,
    val status: String? = null,
    val joiningDate: String? = null,
    val trackingConsentAt: String? = null,
    val departmentId: NamedRef? = null,
    val designationId: NamedRef? = null,
    val supervisorUserId: NamedRef? = null,
    val shiftId: NamedRef? = null,
    val zoneIds: List<NamedRef> = emptyList(),
)

@Serializable
data class ProfileResponse(val employee: EmployeeDto)

@Serializable
data class ConsentRequest(val accepted: Boolean = true, val noticeVersion: String)

@Serializable
data class DeviceRegistration(
    val deviceId: String,
    val fcmToken: String? = null,
    val manufacturer: String? = null,
    val model: String? = null,
    val osVersion: String? = null,
    val appVersion: String? = null,
)

/* ---------------- attendance ---------------- */
@Serializable
data class FixRequest(
    val lat: Double? = null,
    val lng: Double? = null,
    val accuracy: Double? = null,
    val isMock: Boolean? = null,
    val deviceTime: String? = null,
    val deviceId: String? = null,
)

@Serializable
data class BreakStartRequest(val type: String, val lat: Double? = null, val lng: Double? = null)

@Serializable
data class FixDto(
    val at: String? = null,
    val deviceAt: String? = null,
    val lat: Double? = null,
    val lng: Double? = null,
    val accuracy: Double? = null,
    val zoneName: String? = null,
    val insideZone: Boolean? = null,
    val source: String? = null,
)

@Serializable
data class ShiftDto(
    val name: String? = null,
    val start: String? = null,
    val end: String? = null,
    val graceMinutes: Int? = null,
    val startAt: String? = null,
    val endAt: String? = null,
)

@Serializable
data class AttendanceDto(
    @SerialName("_id") val id: String = "",
    val date: String = "",
    val state: String = Contract.AttendanceState.CLOSED,
    val status: String = Contract.AttendanceStatus.PENDING,
    val checkIn: FixDto? = null,
    val checkOut: FixDto? = null,
    val workedMinutes: Int = 0,
    val breakMinutes: Int = 0,
    val overtimeMinutes: Int = 0,
    val late: Boolean = false,
    val lateMinutes: Int = 0,
    val earlyDeparture: Boolean = false,
    val earlyMinutes: Int = 0,
    val flags: List<String> = emptyList(),
    val manual: Boolean = false,
    val note: String? = null,
    val shift: ShiftDto? = null,
)

@Serializable
data class BreakDto(
    @SerialName("_id") val id: String = "",
    val type: String = "break",
    val startAt: String? = null,
    val endAt: String? = null,
    val minutes: Int = 0,
)

@Serializable
data class TrackingConfig(
    val movingIntervalSec: Int = 30,
    val lowMovementIntervalSec: Int = 90,
    val stationaryIntervalSec: Int = 240,
    val distanceFilterMeters: Int = 25,
    val staleAfterMinutes: Int = 10,
    val trackDuringBreaks: Boolean = true,
    val heartbeatIntervalSec: Int = 120,
)

@Serializable
data class TrackingSessionDto(
    @SerialName("_id") val id: String = "",
    val state: String? = null,
    val startedAt: String? = null,
    val stoppedAt: String? = null,
    val lastHeartbeatAt: String? = null,
    val lastLocationAt: String? = null,
    val pointCount: Int = 0,
)

@Serializable
data class TodayResponse(
    val serverTime: String,
    val timezone: String = "Asia/Kolkata",
    val date: String = "",
    val shift: ShiftDto? = null,
    val attendance: AttendanceDto? = null,
    val breaks: List<BreakDto> = emptyList(),
    val trackingSession: TrackingSessionDto? = null,
    val tracking: TrackingConfig = TrackingConfig(),
    val breakTypes: List<String> = emptyList(),
    val breakAllowanceMinutes: Int? = null,
    val requireLocation: Boolean = true,
    val requireGeofence: Boolean = false,
    val consentAccepted: Boolean = false,
)

@Serializable
data class CheckInResponse(
    val attendance: AttendanceDto,
    val trackingSession: TrackingSessionDto? = null,
    val serverTime: String? = null,
)

@Serializable
data class CheckOutResponse(val attendance: AttendanceDto, val serverTime: String? = null)

@Serializable
data class BreakResponse(
    @SerialName("break") val breakRecord: BreakDto? = null,
    val attendance: AttendanceDto? = null,
    val overAllowance: Boolean? = null,
)

@Serializable
data class HistoryResponse(
    val from: String? = null,
    val to: String? = null,
    val items: List<AttendanceDto> = emptyList(),
    val summary: Map<String, Int> = emptyMap(),
    val workedMinutes: Int = 0,
)

@Serializable
data class CorrectionRequest(
    val date: String,
    val requestedCheckIn: String? = null,
    val requestedCheckOut: String? = null,
    val reason: String,
)

/* ---------------- tracking ---------------- */
@Serializable
data class Diagnostics(
    val locationPermission: String? = null,
    val backgroundPermission: Boolean? = null,
    val gpsEnabled: Boolean? = null,
    val batteryOptimized: Boolean? = null,
    val serviceRunning: Boolean? = null,
    val notificationPermission: Boolean? = null,
    val battery: Int? = null,
    val network: String? = null,
    val appVersion: String? = null,
    val pendingUploads: Int? = null,
)

@Serializable
data class HeartbeatResponse(
    val session: TrackingSessionDto? = null,
    val serverTime: String? = null,
    val tracking: Boolean = false,
    val config: TrackingConfig? = null,
)

@Serializable
data class StopRequest(val reason: String)

@Serializable
data class StopResponse(val ok: Boolean = true, val tracking: Boolean = false)

@Serializable
data class LocationPointDto(
    val clientId: String,
    val lat: Double,
    val lng: Double,
    val accuracy: Double? = null,
    val speed: Double? = null,
    val bearing: Double? = null,
    val altitude: Double? = null,
    val battery: Int? = null,
    val network: String? = null,
    val provider: String? = null,
    val isMock: Boolean? = null,
    val trackingState: String? = null,
    val deviceTime: String,
)

@Serializable
data class LocationBatchRequest(val points: List<LocationPointDto>)

@Serializable
data class RejectedPoint(val clientId: String, val reason: String)

@Serializable
data class LocationBatchResponse(
    val accepted: Int = 0,
    val duplicates: Int = 0,
    val rejected: List<RejectedPoint> = emptyList(),
    val acked: List<String> = emptyList(),
    val serverTime: String? = null,
)

/* ---------------- leaves ---------------- */
@Serializable
data class LeaveDto(
    @SerialName("_id") val id: String = "",
    val type: String = "",
    val from: String = "",
    val to: String = "",
    val halfDay: Boolean = false,
    val days: Double = 0.0,
    val reason: String? = null,
    val status: String = Contract.LeaveStatus.PENDING,
    val reviewNote: String? = null,
    val reviewedAt: String? = null,
    val createdAt: String? = null,
)

@Serializable
data class LeaveBalance(
    val type: String,
    val quota: Double = 0.0,
    val used: Double = 0.0,
    val pending: Double = 0.0,
    val available: Double? = null,
)

@Serializable
data class LeavesResponse(val items: List<LeaveDto> = emptyList(), val balances: List<LeaveBalance> = emptyList())

@Serializable
data class LeaveApplyRequest(
    val type: String,
    val from: String,
    val to: String,
    val halfDay: Boolean,
    val reason: String,
)

/* ---------------- notifications ---------------- */
@Serializable
data class NotificationDto(
    @SerialName("_id") val id: String = "",
    val type: String = "",
    val title: String = "",
    val body: String = "",
    val readAt: String? = null,
    val createdAt: String? = null,
)

@Serializable
data class NotificationsResponse(
    val items: List<NotificationDto> = emptyList(),
    val page: Int = 1,
    val limit: Int = 20,
    val total: Int = 0,
    val unread: Int = 0,
)

/* ---------------- errors ---------------- */
@Serializable
data class ErrorEnvelope(val error: ErrorBody? = null)

@Serializable
data class ErrorBody(val code: String = Contract.ErrorCode.UNKNOWN, val message: String = "", val details: JsonElement? = null)
