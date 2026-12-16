package `in`.chefotech.chefotrack.field.ui.components

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings

/** Deep links into system settings. Each falls back to the app's details page if unavailable. */
object SystemIntents {
    private fun Context.launch(intent: Intent): Boolean = try {
        startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        true
    } catch (_: ActivityNotFoundException) {
        false
    } catch (_: SecurityException) {
        false
    }

    fun appDetails(context: Context) {
        context.launch(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)))
    }

    /** Where "Allow all the time" lives (Android 11+ cannot show that option in a dialog). */
    fun locationPermission(context: Context) = appDetails(context)

    fun locationServices(context: Context) {
        if (!context.launch(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))) appDetails(context)
    }

    fun notificationSettings(context: Context) {
        val ok = context.launch(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
        if (!ok) appDetails(context)
    }

    /**
     * This app's own settings page, where "App battery usage" / "Battery" → "Unrestricted" lives.
     * The system-wide optimisation list made people hunt through every installed app (seen on a
     * moto g85, Android 16). We deliberately do NOT use REQUEST_IGNORE_BATTERY_OPTIMIZATIONS: the
     * user decides in system settings, after reading our explanation.
     */
    fun batteryOptimization(context: Context) = appDetails(context)

    fun openUrl(context: Context, url: String) {
        context.launch(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
    }
}
