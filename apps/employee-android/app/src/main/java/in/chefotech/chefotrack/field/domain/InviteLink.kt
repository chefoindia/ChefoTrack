package `in`.chefotech.chefotrack.field.domain

import java.net.URI
import java.net.URLDecoder

/**
 * The employer's invitation / password-reset link: `https://<portal>/activate?token=…`.
 * Opened on a phone with this app installed, Android hands it to MainActivity (App Links).
 */
object InviteLink {
    /** The token in [link] when it is an activation link on [portalHost] (or any host when null), else null. */
    fun token(link: String?, portalHost: String? = null): String? {
        if (link.isNullOrBlank()) return null
        val uri = runCatching { URI(link.trim()) }.getOrNull() ?: return null
        if (uri.scheme != "https" && uri.scheme != "http") return null
        if (portalHost != null && !uri.host.equals(portalHost, ignoreCase = true)) return null
        if (uri.path?.trimEnd('/') != "/activate") return null
        val token = uri.rawQuery.orEmpty().split('&')
            .map { it.substringBefore('=') to it.substringAfter('=', "") }
            .firstOrNull { it.first == "token" }?.second
            ?.let { runCatching { URLDecoder.decode(it, "UTF-8") }.getOrNull() }
            ?.trim()
        return token?.takeIf { it.length >= 10 }
    }

    /** Which sign-in to use after activation: company code + employee ID, else e-mail, else mobile. */
    fun signIn(companyCode: String?, employeeCode: String?, email: String?, phone: String?): Pair<String, String>? = when {
        !companyCode.isNullOrBlank() && !employeeCode.isNullOrBlank() -> companyCode to employeeCode
        !email.isNullOrBlank() -> "" to email
        !phone.isNullOrBlank() -> "" to phone
        else -> null
    }
}
