package `in`.chefotech.chefotrack.field.data.api

import kotlinx.serialization.json.JsonElement
import okhttp3.MultipartBody
import okhttp3.RequestBody
import retrofit2.http.Body
import retrofit2.http.Multipart
import retrofit2.http.Part
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Path
import retrofit2.http.Query

/** Authenticated endpoints. Paths are relative to `<base>/api/v1/`. */
interface ChefoTrackApi {
    /* ---- me ---- */
    @GET("me/profile")
    suspend fun profile(): ProfileResponse

    @POST("me/consent")
    suspend fun consent(@Body body: ConsentRequest): JsonElement

    @PUT("me/device")
    suspend fun registerDevice(@Body body: DeviceRegistration): JsonElement

    /* ---- attendance ---- */
    @GET("me/route")
    suspend fun myRoute(): MyRouteResponse

    @GET("attendance/today")
    suspend fun today(): TodayResponse

    @POST("attendance/check-in")
    suspend fun checkIn(@Body body: FixRequest): CheckInResponse

    @POST("attendance/check-out")
    suspend fun checkOut(@Body body: FixRequest): CheckOutResponse

    @GET("attendance/me")
    suspend fun history(@Query("from") from: String?, @Query("to") to: String?): HistoryResponse

    @POST("attendance/corrections")
    suspend fun requestCorrection(@Body body: CorrectionRequest): JsonElement

    /* ---- breaks ---- */
    @POST("breaks/start")
    suspend fun startBreak(@Body body: BreakStartRequest): BreakResponse

    @POST("breaks/end")
    suspend fun endBreak(@Body body: FixRequest): BreakResponse

    /* ---- tracking ---- */
    @POST("tracking/start")
    suspend fun trackingStart(@Body body: Diagnostics): HeartbeatResponse

    @POST("tracking/heartbeat")
    suspend fun heartbeat(@Body body: Diagnostics): HeartbeatResponse

    @POST("tracking/stop")
    suspend fun trackingStop(@Body body: StopRequest): StopResponse

    @POST("locations/batch")
    suspend fun uploadLocations(@Body body: LocationBatchRequest): LocationBatchResponse

    /* ---- leaves ---- */
    @GET("leaves/me")
    suspend fun myLeaves(): LeavesResponse

    @POST("leaves")
    suspend fun applyLeave(@Body body: LeaveApplyRequest): JsonElement

    @POST("leaves/{id}/cancel")
    suspend fun cancelLeave(@Path("id") id: String): JsonElement

    /* ---- notifications ---- */
    @GET("notifications")
    suspend fun notifications(@Query("page") page: Int = 1, @Query("limit") limit: Int = 50): NotificationsResponse

    @POST("notifications/{id}/read")
    suspend fun markRead(@Path("id") id: String): JsonElement

    @POST("notifications/read-all")
    suspend fun markAllRead(): JsonElement

    /* ---- password (signed in) ---- */
    @POST("auth/change-password")
    suspend fun changePassword(@Body body: ChangePasswordRequest): JsonElement

    /* ---- help & support (reaches the employer's admins and ChefoTech) ---- */
    @POST("me/support")
    suspend fun sendSupport(@Body body: SupportRequestBody): JsonElement

    /* ---- SOPs ---- */
    @GET("me/sops")
    suspend fun mySops(): SopListResponse

    @GET("me/sops/{id}")
    suspend fun mySop(@Path("id") id: String): SopDetailResponse

    @POST("me/sops/{id}/ack")
    suspend fun ackSop(@Path("id") id: String): SopAckResponse

    /* ---- tasks ---- */
    @GET("me/tasks/summary")
    suspend fun myTaskSummary(): TaskSummaryDto

    @GET("me/tasks")
    suspend fun myTasks(): TaskListResponse

    @GET("me/tasks/{id}")
    suspend fun myTask(@Path("id") id: String): TaskDetailResponse

    @Multipart
    @POST("me/tasks/{id}/submit")
    suspend fun submitTask(@Path("id") id: String, @Part("meta") meta: RequestBody, @Part photos: List<MultipartBody.Part>): TaskSubmitResponse
}

/** Unauthenticated auth endpoints, served by a client WITHOUT the refreshing Authenticator. */
interface AuthApi {
    @POST("auth/login")
    suspend fun login(@Body body: LoginRequest): LoginResponse

    @POST("auth/refresh")
    suspend fun refresh(@Body body: RefreshRequest): RefreshResponse

    @POST("auth/logout")
    suspend fun logout(@Body body: RefreshRequest): JsonElement

    /* Forgot password / first-time activation: e-mail → 4-digit code → reset token → new password. */
    @POST("auth/otp/request")
    suspend fun otpRequest(@Body body: OtpRequest): OtpRequestResponse

    @POST("auth/otp/verify")
    suspend fun otpVerify(@Body body: OtpVerifyRequest): OtpVerifyResponse

    @POST("auth/reset-password")
    suspend fun resetPassword(@Body body: ResetPasswordRequest): ResetPasswordResponse

    /* Joining from the employer's link (new invitation, or a password reset by the employer). */
    @GET("employees/activate/info")
    suspend fun activateInfo(@Query("token") token: String): ActivateInfoResponse

    @POST("employees/activate")
    suspend fun activate(@Body body: ActivateRequest): ActivateResponse

    /** Reachability probe for Diagnostics (any HTTP answer means the server is reachable). */
    @GET("/health")
    suspend fun ping(): retrofit2.Response<okhttp3.ResponseBody>
}
