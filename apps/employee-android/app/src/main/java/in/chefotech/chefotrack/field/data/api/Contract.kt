package `in`.chefotech.chefotrack.field.data.api

/*
 * The vocabulary the ChefoTrack API, the owner portal and this app agree on.
 *
 * KEEP IN SYNC with packages/shared-types/src/index.ts (and the backend's zod schemas in
 * backend/src/modules/...). Change one, change both.
 */
object Contract {
    const val PLATFORM = "android"
    const val API_PREFIX = "api/v1/"
    const val MAX_BATCH = 500

    object AttendanceStatus {
        const val PRESENT = "present"
        const val ABSENT = "absent"
        const val LATE = "late"
        const val HALF_DAY = "half_day"
        const val ON_LEAVE = "on_leave"
        const val HOLIDAY = "holiday"
        const val WEEKLY_OFF = "weekly_off"
        const val PENDING = "pending"
        const val INCOMPLETE = "incomplete"
        val ALL = listOf(PRESENT, ABSENT, LATE, HALF_DAY, ON_LEAVE, HOLIDAY, WEEKLY_OFF, PENDING, INCOMPLETE)
    }

    /** Attendance.state */
    object AttendanceState {
        const val OPEN = "open"
        const val ON_BREAK = "on_break"
        const val CLOSED = "closed"
    }

    object AttendanceFlag {
        const val MOCK_LOCATION = "mock_location"
        const val POOR_ACCURACY = "poor_accuracy"
        const val OUTSIDE_ZONE = "outside_zone"
        const val NON_WORKING_DAY = "non_working_day"
        const val AUTO_CLOSED = "auto_closed_missing_checkout"
    }

    object LeaveType {
        const val CASUAL = "casual"
        const val SICK = "sick"
        const val PAID = "paid"
        const val UNPAID = "unpaid"
        val ALL = listOf(CASUAL, SICK, PAID, UNPAID)
    }

    object LeaveStatus {
        const val PENDING = "pending"
        const val APPROVED = "approved"
        const val REJECTED = "rejected"
        const val CANCELLED = "cancelled"
    }

    /** Tracking session state as last verified by the server. */
    object TrackingState {
        const val ACTIVE = "active"
        const val INTERRUPTED = "interrupted"
        const val PERMISSION_LOST = "permission_lost"
        const val GPS_OFF = "gps_off"
        const val STOPPED = "stopped"
    }

    /** POST /tracking/stop reasons (backend tracking.routes.ts). */
    object StopReason {
        const val STOPPED_BY_USER = "stopped_by_user"
        const val SERVICE_STOPPED = "service_stopped"
        const val LOCATION_PERMISSION_REVOKED = "location_permission_revoked"
        const val GPS_DISABLED = "gps_disabled"
    }

    /** Diagnostics.locationPermission */
    object LocationPermission {
        const val PRECISE = "precise"
        const val APPROXIMATE = "approximate"
        const val DENIED = "denied"
    }

    /** Reasons the server acks a point without storing it (still delete from the queue). */
    object PointRejection {
        const val OUTSIDE_WORK_SESSION = "outside_work_session"
        const val FUTURE_TIME = "future_time"
        const val TOO_OLD = "too_old"
        const val BAD_TIME = "bad_time"
    }

    object NotificationType {
        const val CHECK_IN = "check_in"
        const val CHECK_OUT = "check_out"
        const val LATE = "late"
        const val ZONE_ENTER = "zone_enter"
        const val ZONE_EXIT = "zone_exit"
        const val NOT_CHECKED_IN = "not_checked_in"
        const val TRACKING_INTERRUPTED = "tracking_interrupted"
        const val LEAVE_REQUEST = "leave_request"
        const val LEAVE_DECIDED = "leave_decided"
        const val CORRECTION_REQUEST = "correction_request"
        const val CORRECTION_DECIDED = "correction_decided"
        const val AUTO_CHECKOUT = "auto_checkout"
        const val SOP_PUBLISHED = "sop.published"
    }

    /** error.code values the app branches on. */
    /** Reasons for checking in again after checking out (server: RECHECKIN_REASONS). */
    object RecheckInReason {
        val ALL: List<Pair<String, String>> = listOf(
            "more_work" to "More work to finish",
            "called_back" to "Called back to work",
            "checked_out_by_mistake" to "Checked out by mistake",
            "travel_for_work" to "Travel for work",
            "other" to "Other",
        )
    }

    object ErrorCode {
        const val VALIDATION = "VALIDATION"
        const val UNAUTHORIZED = "UNAUTHORIZED"
        const val TOKEN_INVALID = "TOKEN_INVALID"
        const val NO_TOKEN = "NO_TOKEN"
        const val NO_REFRESH = "NO_REFRESH"
        const val REFRESH_INVALID = "REFRESH_INVALID"
        const val REFRESH_REVOKED = "REFRESH_REVOKED"
        const val REFRESH_EXPIRED = "REFRESH_EXPIRED"
        const val REFRESH_RACE = "REFRESH_RACE"
        const val BAD_CREDENTIALS = "BAD_CREDENTIALS"
        const val ACCOUNT_LOCKED = "ACCOUNT_LOCKED"
        const val ACCOUNT_SUSPENDED = "ACCOUNT_SUSPENDED"
        const val ACCOUNT_INACTIVE = "ACCOUNT_INACTIVE"
        const val NOT_ACTIVATED = "NOT_ACTIVATED"
        const val EMPLOYEE_INACTIVE = "EMPLOYEE_INACTIVE"
        const val COMPANY_SUSPENDED = "COMPANY_SUSPENDED"
        const val USE_OWNER_PORTAL = "USE_OWNER_PORTAL"
        const val USE_FIELD_APP = "USE_FIELD_APP"
        const val CONSENT_REQUIRED = "CONSENT_REQUIRED"
        const val ALREADY_CHECKED_IN = "ALREADY_CHECKED_IN"
        const val ALREADY_CHECKED_OUT = "ALREADY_CHECKED_OUT"
        /** Checked out earlier today: send FixRequest.resume with one of [RecheckInReason]. */
        const val RECHECKIN_REASON_REQUIRED = "RECHECKIN_REASON_REQUIRED"
        const val FEATURE_DISABLED = "FEATURE_DISABLED"
        const val NOT_CHECKED_IN = "NOT_CHECKED_IN"
        const val ON_LEAVE = "ON_LEAVE"
        const val TOO_EARLY = "TOO_EARLY"
        const val LOCATION_REQUIRED = "LOCATION_REQUIRED"
        const val OUTSIDE_ZONE = "OUTSIDE_ZONE"
        const val NO_ZONE = "NO_ZONE"
        const val ALREADY_ON_BREAK = "ALREADY_ON_BREAK"
        const val INSUFFICIENT_BALANCE = "INSUFFICIENT_BALANCE"
        const val LEAVE_OVERLAP = "LEAVE_OVERLAP"
        const val ATTENDANCE_LOCKED = "ATTENDANCE_LOCKED"
        const val NOT_FOUND = "NOT_FOUND"
        const val COMPANY_CODE_REQUIRED = "COMPANY_CODE_REQUIRED"
        const val OTP_INVALID = "OTP_INVALID"
        const val OTP_EXPIRED = "OTP_EXPIRED"
        const val BAD_PASSWORD = "BAD_PASSWORD"

        /** App-side codes (never sent by the server). */
        const val NETWORK = "NETWORK"
        const val UNKNOWN = "UNKNOWN"

        /** Refresh failures that mean "this session is gone, sign in again". */
        val SESSION_ENDED = setOf(
            NO_REFRESH, REFRESH_INVALID, REFRESH_REVOKED, REFRESH_EXPIRED, ACCOUNT_INACTIVE, ACCOUNT_SUSPENDED,
            EMPLOYEE_INACTIVE, COMPANY_SUSPENDED,
        )
    }
}
