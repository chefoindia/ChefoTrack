package `in`.chefotech.chefotrack.field.data.api

import kotlinx.coroutines.CancellationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.contentOrNull
import retrofit2.HttpException
import java.io.IOException

/** Every failure the UI sees: a stable [code] to branch on and a [message] to show as-is. */
class ApiException(
    val code: String,
    override val message: String,
    val httpStatus: Int? = null,
    val details: kotlinx.serialization.json.JsonElement? = null,
    cause: Throwable? = null,
) : Exception(message, cause) {
    val isNetwork: Boolean get() = code == Contract.ErrorCode.NETWORK
    val isAuth: Boolean get() = httpStatus == 401

    /** OUTSIDE_ZONE details: `{distance, zone}`. */
    val distanceMeters: Double?
        get() = ((details as? JsonObject)?.get("distance") as? JsonPrimitive)?.doubleOrNull
    val zoneName: String?
        get() = ((details as? JsonObject)?.get("zone") as? JsonPrimitive)?.contentOrNull

    /** OTP_INVALID details: `{attemptsLeft}`. */
    val attemptsLeft: Int?
        get() = ((details as? JsonObject)?.get("attemptsLeft") as? JsonPrimitive)?.contentOrNull?.toDoubleOrNull()?.toInt()

    /** VALIDATION details: `[{path, message}]`. */
    val fieldErrors: List<Pair<String, String>>
        get() = (details as? JsonArray)?.mapNotNull { el ->
            val o = el as? JsonObject ?: return@mapNotNull null
            val path = (o["path"] as? JsonPrimitive)?.contentOrNull ?: ""
            val msg = (o["message"] as? JsonPrimitive)?.contentOrNull ?: return@mapNotNull null
            path to msg
        } ?: emptyList()
}

object ApiErrors {
    // encodeDefaults: request fields with defaults (platform = "android", accepted = true, …) must be sent; the server has its own defaults.
    val json = Json { ignoreUnknownKeys = true; isLenient = true; explicitNulls = false; coerceInputValues = true; encodeDefaults = true }

    /** Parse `{error:{code,message,details}}`; anything else becomes a generic, honest message. */
    fun parse(httpStatus: Int, body: String?): ApiException {
        val parsed = body?.takeIf { it.isNotBlank() }?.let {
            runCatching { json.decodeFromString(ErrorEnvelope.serializer(), it).error }.getOrNull()
        }
        if (parsed != null && parsed.message.isNotBlank()) {
            return ApiException(parsed.code, parsed.message, httpStatus, parsed.details)
        }
        val fallback = when (httpStatus) {
            401 -> "Your session has ended. Please sign in again."
            403 -> "You do not have permission to do this."
            404 -> "Not found."
            429 -> "Too many attempts. Please wait a moment and try again."
            in 500..599 -> "The ChefoTrack server had a problem ($httpStatus). Please try again."
            else -> "Request failed ($httpStatus)."
        }
        return ApiException(parsed?.code ?: Contract.ErrorCode.UNKNOWN, fallback, httpStatus, parsed?.details)
    }

    fun from(t: Throwable): ApiException = when (t) {
        is ApiException -> t
        is HttpException -> parse(t.code(), runCatching { t.response()?.errorBody()?.string() }.getOrNull())
        is IOException -> ApiException(
            Contract.ErrorCode.NETWORK,
            "Cannot reach the ChefoTrack server. Check your internet connection and try again.",
            cause = t,
        )
        else -> ApiException(Contract.ErrorCode.UNKNOWN, t.message ?: "Something went wrong.", cause = t)
    }
}

/** Run an API call, mapping every failure (HTTP, network, parse) to [ApiException]. */
suspend fun <T> apiCall(block: suspend () -> T): Result<T> = try {
    Result.success(block())
} catch (c: CancellationException) {
    throw c
} catch (t: Throwable) {
    Result.failure(ApiErrors.from(t))
}

val Throwable.api: ApiException get() = ApiErrors.from(this)

/** Shown when the owner switched a feature off (403 FEATURE_DISABLED). */
const val FEATURE_OFF_MESSAGE = "Turned off by your company."

val Throwable.isFeatureDisabled: Boolean get() = (this as? ApiException)?.code == Contract.ErrorCode.FEATURE_DISABLED

/** The message to show for a failure; a switched-off feature reads the same everywhere. */
val Throwable.friendlyMessage: String
    get() = if (isFeatureDisabled) FEATURE_OFF_MESSAGE else message ?: "Something went wrong."
