package `in`.chefotech.chefotrack.field.tracking

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.location.LocationManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build
import android.os.PowerManager
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.location.LocationManagerCompat
import `in`.chefotech.chefotrack.field.domain.DeviceFacts
import `in`.chefotech.chefotrack.field.domain.LocationAccess

/** Reads the real permission / device state. Nothing is assumed or cached. */
class DeviceStatusReader(private val context: Context) {

    private fun granted(p: String) = ContextCompat.checkSelfPermission(context, p) == PackageManager.PERMISSION_GRANTED

    fun locationAccess(): LocationAccess = when {
        granted(Manifest.permission.ACCESS_FINE_LOCATION) -> LocationAccess.PRECISE
        granted(Manifest.permission.ACCESS_COARSE_LOCATION) -> LocationAccess.APPROXIMATE
        else -> LocationAccess.DENIED
    }

    fun hasForegroundLocation(): Boolean = locationAccess() != LocationAccess.DENIED

    fun backgroundGranted(): Boolean =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) granted(Manifest.permission.ACCESS_BACKGROUND_LOCATION) else hasForegroundLocation()

    fun notificationsGranted(): Boolean {
        val runtime = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || granted(Manifest.permission.POST_NOTIFICATIONS)
        return runtime && NotificationManagerCompat.from(context).areNotificationsEnabled()
    }

    fun gpsEnabled(): Boolean {
        val lm = context.getSystemService(LocationManager::class.java) ?: return false
        return LocationManagerCompat.isLocationEnabled(lm)
    }

    /** True when Android battery optimisation still applies (the app is NOT on the "unrestricted" list). */
    fun batteryOptimized(): Boolean {
        val pm = context.getSystemService(PowerManager::class.java) ?: return false
        return !pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    fun batteryPercent(): Int? {
        val bm = context.getSystemService(BatteryManager::class.java)
        val v = bm?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: Int.MIN_VALUE
        if (v in 0..100) return v
        // Fallback for devices that do not implement the property.
        val i = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED)) ?: return null
        val level = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
        val scale = i.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
        return if (level >= 0 && scale > 0) (level * 100 / scale) else null
    }

    /** `wifi`, `cellular`, `ethernet`, `vpn`, `other` or `none`. */
    fun networkType(): String {
        val cm = context.getSystemService(ConnectivityManager::class.java) ?: return "none"
        val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return "none"
        return when {
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "cellular"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "ethernet"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN) -> "vpn"
            else -> "other"
        }
    }

    fun online(): Boolean {
        val cm = context.getSystemService(ConnectivityManager::class.java) ?: return false
        val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    fun read(serviceRunning: Boolean): DeviceFacts = DeviceFacts(
        locationAccess = locationAccess(),
        backgroundGranted = backgroundGranted(),
        gpsEnabled = gpsEnabled(),
        batteryOptimized = batteryOptimized(),
        notificationsGranted = notificationsGranted(),
        serviceRunning = serviceRunning,
        batteryPercent = batteryPercent(),
        network = networkType(),
        online = online(),
    )
}
