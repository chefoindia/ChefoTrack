package `in`.chefotech.chefotrack.field.data.repository

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import `in`.chefotech.chefotrack.field.data.api.AuthApi
import `in`.chefotech.chefotrack.field.data.api.OtpRequest
import `in`.chefotech.chefotrack.field.data.api.OtpRequestResponse
import `in`.chefotech.chefotrack.field.data.api.OtpVerifyRequest
import `in`.chefotech.chefotrack.field.data.api.OtpVerifyResponse
import `in`.chefotech.chefotrack.field.data.api.ResetPasswordRequest
import `in`.chefotech.chefotrack.field.data.api.ResetPasswordResponse
import `in`.chefotech.chefotrack.field.data.api.apiCall
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Forgot password / first-time activation (documentation/AUTH_OTP_AND_SOPS.md §1): e-mail → 4-digit
 * code → reset token → new password. An interface so the view model's state machine is unit-testable.
 */
interface PasswordResetGateway {
    suspend fun requestCode(email: String): Result<OtpRequestResponse>
    suspend fun verifyCode(email: String, code: String): Result<OtpVerifyResponse>
    suspend fun resetPassword(resetToken: String, password: String): Result<ResetPasswordResponse>
}

/** Unauthenticated: served by the [AuthApi] client, which has no refreshing Authenticator. */
@Singleton
class PasswordResetRepository @Inject constructor(private val authApi: AuthApi) : PasswordResetGateway {
    override suspend fun requestCode(email: String) = apiCall { authApi.otpRequest(OtpRequest(email.trim().lowercase())) }

    override suspend fun verifyCode(email: String, code: String) =
        apiCall { authApi.otpVerify(OtpVerifyRequest(email.trim().lowercase(), code)) }

    override suspend fun resetPassword(resetToken: String, password: String) =
        apiCall { authApi.resetPassword(ResetPasswordRequest(resetToken, password, password)) }
}

@Module
@InstallIn(SingletonComponent::class)
abstract class PasswordResetModule {
    @Binds
    abstract fun gateway(impl: PasswordResetRepository): PasswordResetGateway
}
