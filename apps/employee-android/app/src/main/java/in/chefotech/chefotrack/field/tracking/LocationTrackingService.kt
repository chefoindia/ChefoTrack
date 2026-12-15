package `in`.chefotech.chefotrack.field.tracking

import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationManager
import android.net.ConnectivityManager
import android.net.Network
import android.os.Build
import android.os.Looper
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleService
import androidx.lifecycle.lifecycleScope
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import dagger.hilt.android.AndroidEntryPoint
import `in`.chefotech.chefotrack.field.data.repository.AttendanceRepository
import `in`.chefotech.chefotrack.field.data.repository.TrackingRepository
import `in`.chefotech.chefotrack.field.data.settings.AppSettings
import `in`.chefotech.chefotrack.field.data.settings.SettingsStore
import `in`.chefotech.chefotrack.field.domain.AdaptiveIntervalPolicy
import `in`.chefotech.chefotrack.field.domain.Fix
import `in`.chefotech.chefotrack.field.domain.PointFactory
import `in`.chefotech.chefotrack.field.domain.RequestSpec
import `in`.chefotech.chefotrack.field.domain.TrackingPhase
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import javax.inject.Inject

/**
 * The visible, location-type foreground service that runs ONLY between check-in and check-out.
 *
 * Honesty rules: it always shows its notification, never runs when the employee is not checked in,
 * stops itself when the server says the session is over, and reports (never hides) every reason it
 * cannot collect location.
 */
@AndroidEntryPoint
class LocationTrackingService : LifecycleService() {

    @Inject lateinit var settings: SettingsStore
    @Inject lateinit var tracking: TrackingRepository
    @Inject lateinit var attendance: AttendanceRepository
    @Inject lateinit var statusRepo: TrackingStatusRepository
    @Inject lateinit var reader: DeviceStatusReader
    @Inject lateinit var scheduler: SyncScheduler

    private lateinit var fused: FusedLocationProviderClient
    private val policy = AdaptiveIntervalPolicy()
    private var currentSpec: RequestSpec? = null
    private var updatesActive = false
    private var started = false
    private var deliberateStop = false
    private var lastUploadAt = 0L
    private val loopJobs = mutableListOf<Job>()
    private val requestMutex = Mutex()
    private var networkCallback: ConnectivityManager.NetworkCallback? = null

    private val callback = object : LocationCallback() {
        override fun onLocationResult(result: LocationResult) {
            val locs = result.locations
            lifecycleScope.launch { locs.forEach { onLocation(it) } }
        }
    }

    private val providerReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            // GPS switched on/off: report it right away and update the notification.
            lifecycleScope.launch {
                refreshNotification()
                reportNow()
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        fused = LocationServices.getFusedLocationProviderClient(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        super.onStartCommand(intent, flags, startId)
        when (intent?.action) {
            ACTION_STOP -> {
                stopTracking(deliberate = true)
                return START_NOT_STICKY
            }
            ACTION_REFRESH -> {
                if (started) lifecycleScope.launch { applyState(settings.current()) }
                return START_STICKY
            }
            else -> {
                // ACTION_START, or a null intent when Android re-creates a sticky service.
                if (!goForeground()) return START_NOT_STICKY
                if (!started) begin()
            }
        }
        return START_STICKY
    }

    /** Must be called within a few seconds of startForegroundService(). */
    private fun goForeground(): Boolean {
        if (!reader.hasForegroundLocation()) {
            // Without location permission a location FGS cannot start (and must not pretend to).
            stopSelf()
            return false
        }
        return try {
            val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION else 0
            ServiceCompat.startForeground(this, Notifications.ID_TRACKING, Notifications.tracking(this, null, null, null), type)
            true
        } catch (e: RuntimeException) {
            // ForegroundServiceStartNotAllowedException / SecurityException (e.g. started from the
            // background without "Allow all the time"). Ask the user to open the app instead.
            Notifications.postResumeNeeded(this)
            stopSelf()
            false
        }
    }

    private fun begin() {
        started = true
        deliberateStop = false
        TrackingServiceState.set(true)
        lifecycleScope.launch {
            val s = settings.current()
            if (!s.checkedIn) {
                // Never track outside working time.
                stopTracking(deliberate = true)
                return@launch
            }
            policy.updateConfig(s.trackingConfig)
            Notifications.cancelProblem(this@LocationTrackingService)
            refreshNotification()
            applyState(s)
            confirmWithServer()
        }
        ContextCompat.registerReceiver(
            this, providerReceiver, IntentFilter(LocationManager.PROVIDERS_CHANGED_ACTION), ContextCompat.RECEIVER_NOT_EXPORTED,
        )
        registerNetworkCallback()
        startLoops()
    }

    private suspend fun confirmWithServer() {
        tracking.confirmStarted(statusRepo.snapshot()).onFailure { e ->
            if (TrackingRepository.isNoSession(e)) {
                // The server says there is no open working session → there is nothing to track.
                attendance.refreshToday()
                if (!settings.current().checkedIn) stopTracking(deliberate = true)
            }
        }
    }

    private fun startLoops() {
        // Heartbeat on the server's interval (re-read each time: the server may change it).
        loopJobs += lifecycleScope.launch {
            while (isActive) {
                delay(settings.current().trackingConfig.heartbeatIntervalSec.coerceAtLeast(30) * 1000L)
                reportNow()
            }
        }
        // Periodic upload so points never sit for long even when few are queued.
        loopJobs += lifecycleScope.launch {
            while (isActive) {
                delay(UPLOAD_EVERY_MS)
                uploadIfUseful(force = true)
            }
        }
        // React to break start/end, check-out from another path and config changes.
        loopJobs += lifecycleScope.launch {
            settings.settings
                .map { Triple(it.checkedIn, it.onBreak, it.trackingConfig) }
                .distinctUntilChanged()
                .collect { applyState(settings.current()) }
        }
    }

    private suspend fun applyState(s: AppSettings) {
        if (!s.checkedIn) {
            stopTracking(deliberate = true)
            return
        }
        if (policy.updateConfig(s.trackingConfig)) currentSpec = null
        val pausedForBreak = s.onBreak && !s.trackingConfig.trackDuringBreaks
        if (pausedForBreak) removeUpdates() else requestUpdates(policy.spec())
        refreshNotification()
    }

    @SuppressLint("MissingPermission") // permission is re-checked immediately before requesting
    private suspend fun requestUpdates(spec: RequestSpec) = requestMutex.withLock {
        if (updatesActive && spec == currentSpec) return@withLock
        if (!reader.hasForegroundLocation()) {
            reportNow()
            return@withLock
        }
        val priority = if (spec.highAccuracy) Priority.PRIORITY_HIGH_ACCURACY else Priority.PRIORITY_BALANCED_POWER_ACCURACY
        val req = LocationRequest.Builder(priority, spec.intervalMillis)
            .setMinUpdateIntervalMillis(spec.intervalMillis / 2)
            .setMaxUpdateDelayMillis(spec.intervalMillis * 2)
            .setWaitForAccurateLocation(false)
            .build()
        try {
            if (updatesActive) fused.removeLocationUpdates(callback)
            fused.requestLocationUpdates(req, callback, Looper.getMainLooper())
            updatesActive = true
            currentSpec = spec
        } catch (e: SecurityException) {
            updatesActive = false
            reportNow()
        }
    }

    private suspend fun removeUpdates() = requestMutex.withLock {
        if (updatesActive) fused.removeLocationUpdates(callback)
        updatesActive = false
        currentSpec = null
    }

    private suspend fun onLocation(loc: Location) {
        val s = settings.current()
        if (!s.checkedIn) {
            stopTracking(deliberate = true)
            return
        }
        val mock = loc.isMockCompat()
        if (mock) settings.setMockDetected(System.currentTimeMillis())
        val decision = policy.onFix(
            Fix(loc.latitude, loc.longitude, if (loc.hasAccuracy()) loc.accuracy.toDouble() else null, if (loc.hasSpeed()) loc.speed.toDouble() else null, loc.time),
        )
        settings.setLastFix(System.currentTimeMillis())
        if (decision.record) {
            val point = PointFactory.create(
                lat = loc.latitude,
                lng = loc.longitude,
                accuracy = if (loc.hasAccuracy()) loc.accuracy.toDouble() else null,
                speed = if (loc.hasSpeed()) loc.speed.toDouble() else null,
                bearing = if (loc.hasBearing()) loc.bearing.toDouble() else null,
                altitude = if (loc.hasAltitude()) loc.altitude else null,
                battery = reader.batteryPercent(),
                network = reader.networkType(),
                provider = loc.provider,
                isMock = mock,
                trackingState = if (s.onBreak) "on_break" else decision.mode.name.lowercase(),
                fixTimeMillis = loc.time,
            )
            point?.let { tracking.enqueue(it) }
        }
        if (decision.modeChanged) requestUpdates(policy.spec())
        uploadIfUseful(force = false)
    }

    private suspend fun uploadIfUseful(force: Boolean) {
        val pending = tracking.pending()
        if (pending == 0) return
        val due = force || pending >= TrackingRepository.UPLOAD_THRESHOLD || System.currentTimeMillis() - lastUploadAt >= UPLOAD_EVERY_MS
        if (!due) return
        if (!reader.online()) {
            // WorkManager uploads the moment the network is back, even if this process is gone by then.
            scheduler.syncSoon()
            return
        }
        lastUploadAt = System.currentTimeMillis()
        val r = tracking.uploadNow()
        if (!r.ok) scheduler.syncSoon()
    }

    private suspend fun reportNow() {
        val status = statusRepo.snapshot()
        tracking.report(status).onSuccess { r ->
            if (r.session == null) {
                // No open session on the server: verify, and stop if the employee was checked out.
                attendance.refreshToday()
                if (!settings.current().checkedIn) stopTracking(deliberate = true)
            }
        }
        if (status.phase == TrackingPhase.INTERRUPTED) {
            status.blocking.firstOrNull()?.let { Notifications.postProblem(this, it.title, it.howToFix) }
        } else {
            Notifications.cancelProblem(this)
        }
        refreshNotification()
    }

    private suspend fun refreshNotification() {
        if (!started) return
        val s = settings.current()
        val detail = when {
            !reader.gpsEnabled() -> "Location is turned off — sharing is interrupted. Turn Location on."
            !reader.hasForegroundLocation() -> "Location permission is off — sharing is interrupted."
            s.onBreak && !s.trackingConfig.trackDuringBreaks -> "On a break — location sharing is paused."
            s.onBreak -> "On a break."
            else -> null
        }
        val n = Notifications.tracking(this, s.checkInAt, s.companyTimezone, detail)
        try {
            androidx.core.app.NotificationManagerCompat.from(this).notify(Notifications.ID_TRACKING, n)
        } catch (_: SecurityException) {
            // Without notification permission Android still shows FGS in the task manager.
        }
    }

    private fun registerNetworkCallback() {
        val cm = getSystemService(ConnectivityManager::class.java) ?: return
        val cb = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                lifecycleScope.launch { uploadIfUseful(force = true) }
            }
        }
        runCatching { cm.registerDefaultNetworkCallback(cb) }.onSuccess { networkCallback = cb }
    }

    private fun stopTracking(deliberate: Boolean) {
        deliberateStop = deliberate
        loopJobs.forEach { it.cancel() }
        loopJobs.clear()
        if (updatesActive) fused.removeLocationUpdates(callback)
        updatesActive = false
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        if (updatesActive) fused.removeLocationUpdates(callback)
        updatesActive = false
        if (started) {
            runCatching { unregisterReceiver(providerReceiver) }
            networkCallback?.let { cb -> runCatching { getSystemService(ConnectivityManager::class.java)?.unregisterNetworkCallback(cb) } }
        }
        started = false
        TrackingServiceState.set(false)
        // If Android (not the employee checking out) stopped us, the worker reports it honestly
        // ("service not running") and uploads whatever is still queued.
        if (!deliberateStop) scheduler.syncSoon()
        super.onDestroy()
    }

    companion object {
        const val ACTION_START = "in.chefotech.chefotrack.field.action.START_TRACKING"
        const val ACTION_STOP = "in.chefotech.chefotrack.field.action.STOP_TRACKING"
        const val ACTION_REFRESH = "in.chefotech.chefotrack.field.action.REFRESH_TRACKING"
        private const val UPLOAD_EVERY_MS = 60_000L

        fun startIntent(context: Context) = Intent(context, LocationTrackingService::class.java).setAction(ACTION_START)
        fun stopIntent(context: Context) = Intent(context, LocationTrackingService::class.java).setAction(ACTION_STOP)
    }
}
