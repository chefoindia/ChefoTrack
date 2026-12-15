package `in`.chefotech.chefotrack.field.di

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.preferencesDataStoreFile
import androidx.room.Room
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.AuthApi
import `in`.chefotech.chefotrack.field.data.api.ChefoTrackApi
import `in`.chefotech.chefotrack.field.data.api.Contract
import `in`.chefotech.chefotrack.field.data.api.RefreshRequest
import `in`.chefotech.chefotrack.field.data.auth.AuthInterceptor
import `in`.chefotech.chefotrack.field.data.auth.KeystoreTokenCipher
import `in`.chefotech.chefotrack.field.data.auth.RefreshOutcome
import `in`.chefotech.chefotrack.field.data.auth.TokenAuthenticator
import `in`.chefotech.chefotrack.field.data.auth.TokenRefresher
import `in`.chefotech.chefotrack.field.data.auth.TokenStore
import `in`.chefotech.chefotrack.field.data.db.AppDatabase
import `in`.chefotech.chefotrack.field.data.db.CacheDao
import `in`.chefotech.chefotrack.field.data.db.LocationQueueDao
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.tracking.DeviceStatusReader
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import java.util.concurrent.TimeUnit
import javax.inject.Qualifier
import javax.inject.Singleton

@Qualifier
@Retention(AnnotationRetention.BINARY)
annotation class AppScope

@Module
@InstallIn(SingletonComponent::class)
object AppModule {

    @Provides
    @Singleton
    @AppScope
    fun appScope(): CoroutineScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    @Provides
    @Singleton
    fun settingsStore(@ApplicationContext ctx: Context): SettingsStore =
        SettingsStore(PreferenceDataStoreFactory.create { ctx.preferencesDataStoreFile("settings") })

    @Provides
    @Singleton
    fun tokenStore(@ApplicationContext ctx: Context): TokenStore {
        val ds: DataStore<Preferences> = PreferenceDataStoreFactory.create { ctx.preferencesDataStoreFile("session") }
        return TokenStore(ds, KeystoreTokenCipher())
    }

    @Provides
    @Singleton
    fun database(@ApplicationContext ctx: Context): AppDatabase =
        Room.databaseBuilder(ctx, AppDatabase::class.java, "chefotrack.db").build()

    @Provides
    fun queueDao(db: AppDatabase): LocationQueueDao = db.locationQueue()

    @Provides
    fun cacheDao(db: AppDatabase): CacheDao = db.cache()

    @Provides
    @Singleton
    fun deviceStatusReader(@ApplicationContext ctx: Context) = DeviceStatusReader(ctx)

    private fun baseUrl() = BuildConfig.API_BASE_URL + Contract.API_PREFIX

    private fun baseClient(): OkHttpClient.Builder = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .apply {
            if (BuildConfig.DEBUG) {
                // Bodies are never logged: they carry passwords, tokens and locations.
                addInterceptor(
                    HttpLoggingInterceptor().apply {
                        level = HttpLoggingInterceptor.Level.BASIC
                        redactHeader("Authorization")
                    },
                )
            }
        }

    private fun retrofit(client: OkHttpClient): Retrofit = Retrofit.Builder()
        .baseUrl(baseUrl())
        .client(client)
        .addConverterFactory(ApiErrors.json.asConverterFactory("application/json".toMediaType()))
        .build()

    /** No Authenticator here: login / refresh / logout must never trigger a refresh themselves. */
    @Provides
    @Singleton
    fun authApi(): AuthApi = retrofit(baseClient().build()).create(AuthApi::class.java)

    @Provides
    @Singleton
    fun tokenRefresher(tokens: TokenStore, authApi: AuthApi): TokenRefresher = TokenRefresher(tokens) { rt ->
        try {
            val r = authApi.refresh(RefreshRequest(rt))
            RefreshOutcome.Success(r.accessToken, r.refreshToken)
        } catch (t: Throwable) {
            if (t is kotlinx.coroutines.CancellationException) throw t
            val e = ApiErrors.from(t)
            if (e.code == Contract.ErrorCode.REFRESH_RACE) RefreshOutcome.Transient
            else if (e.httpStatus == 401 || e.code in Contract.ErrorCode.SESSION_ENDED) RefreshOutcome.SessionEnded(e.message)
            else RefreshOutcome.Transient
        }
    }

    @Provides
    @Singleton
    fun api(tokens: TokenStore, refresher: TokenRefresher): ChefoTrackApi = retrofit(
        baseClient()
            .addInterceptor(AuthInterceptor(tokens))
            .authenticator(TokenAuthenticator(refresher))
            .build(),
    ).create(ChefoTrackApi::class.java)
}
