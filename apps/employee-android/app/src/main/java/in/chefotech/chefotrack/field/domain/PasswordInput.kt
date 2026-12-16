package `in`.chefotech.chefotrack.field.domain

/** The server's password rule (backend auth.schemas.ts `password`): 8+ characters with a letter and a number. */
object PasswordRule {
    const val MIN_LENGTH = 8
    const val MAX_LENGTH = 128
    const val HINT = "At least 8 characters, with a letter and a number."

    /** Null when acceptable, else what is wrong (shown under the field). */
    fun problem(password: String): String? = when {
        password.length < MIN_LENGTH -> "Use at least $MIN_LENGTH characters."
        password.length > MAX_LENGTH -> "Use at most $MAX_LENGTH characters."
        password.none { it.isLetter() } -> "Add at least one letter."
        password.none { it.isDigit() } -> "Add at least one number."
        else -> null
    }
}

/** Simple shape check before asking the server; the server stays the judge. */
object EmailShape {
    private val EMAIL = Regex("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
    fun looksValid(s: String): Boolean = EMAIL.matches(s.trim())
}

/**
 * The 4-digit e-mail code field. The UI is ONE text field drawn as four boxes, so typing advances,
 * backspace goes back, and a paste or keyboard suggestion of the whole code fills every box at once.
 * This object decides what the field holds after each edit.
 */
object OtpInput {
    const val LENGTH = 4

    private fun digits(s: String) = s.filter { it in '0'..'9' }

    /**
     * New field value after the text changed from [old] to [new]: digits only, at most [LENGTH].
     *
     * When a whole code is pasted into a part-filled field (old "12", pasted "5678" → "125678"), the
     * pasted digits win instead of the first four of the combined text. Text around a pasted code
     * ("Your code is 1234.") is dropped.
     */
    fun next(old: String, new: String): String {
        val all = digits(new)
        if (all.length <= LENGTH) return all
        val inserted = digits(insertedText(old, new))
        return if (inserted.length >= LENGTH) inserted.take(LENGTH) else all.take(LENGTH)
    }

    fun isComplete(code: String): Boolean = code.length == LENGTH && code.all { it in '0'..'9' }

    /** Index of the box that shows the cursor (the next empty one; the last when full). */
    fun focusIndex(code: String): Int = code.length.coerceAtMost(LENGTH - 1)

    /** The part of [new] that is not shared with [old] as a common prefix/suffix. */
    internal fun insertedText(old: String, new: String): String {
        var start = 0
        while (start < old.length && start < new.length && old[start] == new[start]) start++
        var endOld = old.length
        var endNew = new.length
        while (endOld > start && endNew > start && old[endOld - 1] == new[endNew - 1]) {
            endOld--
            endNew--
        }
        return new.substring(start, endNew)
    }
}
