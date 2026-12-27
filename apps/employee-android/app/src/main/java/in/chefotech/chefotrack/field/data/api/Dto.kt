package `in`.chefotech.chefotrack.field.data.api

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.JsonTransformingSerializer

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

/**
 * A reference the server may send populated (`{_id, name}`) or as a bare id string.
 * A bare id once made sign-in fail outright, so both shapes are accepted.
 */
object NamedRefSerializer : JsonTransformingSerializer<NamedRef>(NamedRef.serializer()) {
    override fun transformDeserialize(element: JsonElement): JsonElement =
        if (element is JsonPrimitive && element.isString) JsonObject(mapOf("_id" to element)) else element
}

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
    val departmentId: @Serializable(with = NamedRefSerializer::class) NamedRef? = null,
    val designationId: @Serializable(with = NamedRefSerializer::class) NamedRef? = null,
    val supervisorUserId: @Serializable(with = NamedRefSerializer::class) NamedRef? = null,
    val shiftId: @Serializable(with = NamedRefSerializer::class) NamedRef? = null,
    val zoneIds: List<@Serializable(with = NamedRefSerializer::class) NamedRef> = emptyList(),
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
    /** Only when checking in again after checking out the same day. */
    val resume: ResumeRequest? = null,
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
    val address: String? = null,
    val zoneName: String? = null,
    val insideZone: Boolean? = null,
    val zoneDistance: Double? = null,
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
    /** Each check-in again after a check-out the same day; the gaps are off duty. */
    val resumes: List<ResumeDto> = emptyList(),
    val offDutyMinutes: Int = 0,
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
    /** What the owner has switched on for this company. */
    val features: FeaturesDto = FeaturesDto(),
    /** "on_leave" | "holiday" | "weekly_off" when no check-in is expected today, else null. */
    val dayOff: String? = null,
    /** Shift working days, 1 = Monday … 7 = Sunday; null = use [weeklyOffDays]. */
    val workingDays: List<Int>? = null,
    val weeklyOffDays: List<Int> = emptyList(),
)

@Serializable
data class FeaturesDto(
    val leaves: Boolean = true,
    val breaks: Boolean = false, // opt-in on the server: off unless the owner turned it on
    val sops: Boolean = true,
    val corrections: Boolean = true,
    val recheckIn: Boolean = true,
    val voiceAnnouncements: Boolean = true,
    val missedCheckInAlarm: Boolean = true,
    val missedCheckInAlarmMinutes: Int = 15,
    /** Work zones are opt-in: off unless the owner turned them on. */
    val zones: Boolean = false,
    /** Tasks from the owner, with photo proof. On unless the owner turns them off. */
    val tasks: Boolean = false, // opt-in: off until the owner turns Tasks on
    /** Live location sharing during duty. Off: nothing is shared after check-in (check-in still sends its one location). */
    val tracking: Boolean = true,
    /** The company's Employee tracking module. Off: no check-in, no tracking, no employee features. */
    val workforce: Boolean = true,
)

@Serializable
data class ResumeRequest(val reason: String, val note: String)

@Serializable
data class ResumeDto(
    val checkedOutAt: String? = null,
    val at: String? = null,
    val reason: String = "",
    val note: String = "",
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
    /** Type-specific payload, e.g. `{sopId}` for `sop.published`. */
    val data: JsonObject? = null,
)

@Serializable
data class NotificationsResponse(
    val items: List<NotificationDto> = emptyList(),
    val page: Int = 1,
    val limit: Int = 20,
    val total: Int = 0,
    val unread: Int = 0,
)

/* ---------------- password: e-mail code (documentation/AUTH_OTP_AND_SOPS.md) ---------------- */
@Serializable
data class OtpRequest(val email: String)

@Serializable
data class OtpRequestResponse(
    val ok: Boolean = true,
    val message: String? = null,
    val expiresInSeconds: Int = 600,
    val resendAfterSeconds: Int = 60,
    val devCode: String? = null,
)

@Serializable
data class OtpVerifyRequest(val email: String, val code: String)

@Serializable
data class OtpVerifyResponse(val resetToken: String, val expiresInSeconds: Int = 600)

@Serializable
data class ResetPasswordRequest(val token: String, val password: String, val confirmPassword: String)

@Serializable
data class ResetPasswordResponse(val ok: Boolean = true, val role: String? = null)

/* ---- joining from the employer's invitation link (…/activate?token=…) ---- */

/** How the person signs in once their password is set. */
@Serializable
data class LoginHints(
    val companyName: String? = null,
    val companyCode: String? = null,
    val employeeCode: String? = null,
    val email: String? = null,
    val phone: String? = null,
)

/** `GET employees/activate/info?token=`: who the link is for; does not use the link up. */
@Serializable
data class ActivateInfoResponse(
    val name: String = "",
    val role: String? = null,
    val companyName: String? = null,
    val companyCode: String? = null,
    val employeeCode: String? = null,
    val email: String? = null,
    val phone: String? = null,
)

@Serializable
data class ActivateRequest(val token: String, val password: String, val confirmPassword: String)

@Serializable
data class ActivateResponse(val ok: Boolean = true, val role: String? = null, val login: LoginHints? = null)

@Serializable
data class ChangePasswordRequest(val currentPassword: String, val newPassword: String)

/** `POST /me/support`; kind is "general" or "account_deletion". */
@Serializable
data class SupportRequestBody(val subject: String, val message: String, val kind: String = "general")

/* ---------------- SOPs ---------------- */
@Serializable
data class SopSummaryDto(
    @SerialName("_id") val id: String = "",
    val title: String = "",
    val category: String = "General",
    val version: Int = 1,
    val publishedAt: String? = null,
    val requireAck: Boolean = false,
    val acknowledged: Boolean = false,
    val updatedAt: String? = null,
)

@Serializable
data class SopListResponse(val items: List<SopSummaryDto> = emptyList())

@Serializable
data class SopAttachment(val url: String = "", val name: String = "")

@Serializable
data class SopDto(
    @SerialName("_id") val id: String = "",
    val title: String = "",
    val category: String = "General",
    val body: String = "",
    val attachments: List<SopAttachment> = emptyList(),
    val version: Int = 1,
    val publishedAt: String? = null,
    val requireAck: Boolean = false,
)

@Serializable
data class SopDetailResponse(val sop: SopDto, val acknowledged: Boolean = false, val acknowledgedAt: String? = null)

@Serializable
data class SopAckResponse(val ok: Boolean = true, val acknowledgedAt: String? = null)

/* ---------------- errors ---------------- */
@Serializable
data class ErrorEnvelope(val error: ErrorBody? = null)

@Serializable
data class ErrorBody(val code: String = Contract.ErrorCode.UNKNOWN, val message: String = "", val details: JsonElement? = null)

/* ---------------- tasks (/me/tasks) ---------------- */
@Serializable
data class TaskSummaryDto(
    val open: Int = 0,
    val rework: Int = 0,
    val submitted: Int = 0,
    val approved: Int = 0,
    val total: Int = 0,
    val unseen: Int = 0,
    val overdue: Int = 0,
) {
    /** Still the employee's to do: new or sent back. */
    val toDo: Int get() = open + rework
}

@Serializable
data class TaskListItemDto(
    @SerialName("_id") val id: String = "",
    val ref: String = "",
    val title: String = "",
    val priority: String = "normal",
    val deadline: String? = null,
    val status: String = "open",
    val overdue: Boolean = false,
    val seen: Boolean = true,
    val createdAt: String? = null,
    val submittedAt: String? = null,
    val completedAt: String? = null,
    val attachmentCount: Int = 0,
    val reviewNote: String? = null,
)

@Serializable
data class TaskListResponse(val items: List<TaskListItemDto> = emptyList())

@Serializable
data class TaskFileDto(val url: String = "", val name: String = "", val mime: String = "", val size: Long = 0)

@Serializable
data class TaskAnswerDto(val key: String = "", val label: String = "", val type: String = "text", val value: JsonElement? = null)

@Serializable
data class TaskFieldDefDto(
    val key: String = "",
    val label: String = "",
    val type: String = "text",
    val required: Boolean = false,
    val options: List<String> = emptyList(),
    val hint: String? = null,
)

@Serializable
data class TaskProofDto(
    val photosMin: Int = 1,
    val photosMax: Int = 5,
    val cameraOnly: Boolean = true,
    /** "off" | "optional" | "required" */
    val note: String = "optional",
    val fields: List<TaskFieldDefDto> = emptyList(),
    val requireApproval: Boolean = true,
    val allowLate: Boolean = true,
)

@Serializable
data class TaskPhotoDto(val url: String = "", val capturedAt: String? = null, val lat: Double? = null, val lng: Double? = null)

@Serializable
data class TaskSubmissionDto(
    val at: String? = null,
    val photos: List<TaskPhotoDto> = emptyList(),
    val note: String = "",
    val answers: List<TaskAnswerDto> = emptyList(),
    val late: Boolean = false,
    val decision: String? = null,
    val decidedAt: String? = null,
    val reviewNote: String = "",
)

@Serializable
data class TaskDetailDto(
    @SerialName("_id") val id: String = "",
    val ref: String = "",
    val title: String = "",
    val description: String = "",
    val keyPoints: List<String> = emptyList(),
    val attachments: List<TaskFileDto> = emptyList(),
    val priority: String = "normal",
    val deadline: String? = null,
    val details: List<TaskAnswerDto> = emptyList(),
    val status: String = "open",
    val overdue: Boolean = false,
    val proof: TaskProofDto = TaskProofDto(),
    val assignedBy: String? = null,
    val createdAt: String? = null,
    val submittedAt: String? = null,
    val completedAt: String? = null,
    val submissions: List<TaskSubmissionDto> = emptyList(),
) {
    val canSubmit: Boolean get() = status == "open" || status == "rework"
}

@Serializable
data class TaskDetailResponse(val task: TaskDetailDto)

@Serializable
data class TaskSubmitResponse(val ok: Boolean = true, val status: String = "submitted")

/** The `meta` part of a submission: note, answers, and one entry per photo (same order as the files). */
@Serializable
data class TaskSubmitMeta(
    val note: String,
    val answers: Map<String, JsonElement>,
    val photos: List<TaskPhotoMeta>,
)

@Serializable
data class TaskPhotoMeta(
    val capturedAt: String,
    val lat: Double? = null,
    val lng: Double? = null,
    val accuracy: Double? = null,
    val source: String = "camera",
)

/** Today's own route for the home map: continuous stretches of [lat, lng], already on the roads when `snapped`. */
@Serializable
data class MyRouteResponse(
    val date: String = "",
    val snapped: Boolean = false,
    val distanceMeters: Double = 0.0,
    val segments: List<List<List<Double>>> = emptyList(),
)
