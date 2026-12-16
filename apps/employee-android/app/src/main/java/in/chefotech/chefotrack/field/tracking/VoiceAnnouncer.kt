package `in`.chefotech.chefotrack.field.tracking

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.ToneGenerator
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Log
import dagger.hilt.android.qualifiers.ApplicationContext
import java.io.File
import java.util.Locale
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Speaks short confirmations ("Checked in at 9:32 AM…") and the missed check-in reminder.
 *
 * The engine is created on first use and shut down after [IDLE_SHUTDOWN_MS] without speech, so
 * nothing stays bound in the background. Lines asked for before the engine is ready are queued.
 * Speech uses an assistance/alarm audio stream, so it is heard even when media volume is low.
 *
 * The engine only RENDERS the speech to a small file; this app plays it. Android 16 mutes audio
 * from apps in the background, and the speech engine (a separate app) counts as one — on a moto g85
 * the log showed "AudioHardening background playback would be muted for com.google.android.tts".
 * Our own process is in the foreground (screen open, or the location service), so it is heard.
 */
@Singleton
class VoiceAnnouncer @Inject constructor(@ApplicationContext private val context: Context) {
    private val main = Handler(Looper.getMainLooper())
    private var tts: TextToSpeech? = null
    private var ready = false
    private val queue = mutableListOf<Pair<String, Boolean>>()
    private val shutdown = Runnable { release() }
    /** Utterance id → rendered file and whether it is the alarm. */
    private val rendering = mutableMapOf<String, Pair<File, Boolean>>()
    private val players = mutableListOf<MediaPlayer>()

    /** @param alarm true for the missed check-in reminder (alarm stream), false for confirmations. */
    fun speak(text: String, alarm: Boolean = false, chime: Boolean = true) {
        main.post {
            main.removeCallbacks(shutdown)
            if (chime) chime(alarm)
            val engine = tts
            if (engine != null && ready) {
                say(engine, text, alarm)
            } else {
                queue += text to alarm
                if (engine == null) init()
            }
        }
    }

    private fun init() {
        Log.i(TAG, "TTS init")
        tts = TextToSpeech(context.applicationContext) { status ->
            main.post {
                val engine = tts ?: return@post
                if (status != TextToSpeech.SUCCESS) {
                    Log.w(TAG, "TTS init failed ($status)")
                    queue.clear()
                    release()
                    return@post
                }
                val india = Locale("en", "IN")
                val r = engine.setLanguage(india)
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) engine.setLanguage(Locale.ENGLISH)
                engine.setSpeechRate(0.95f)
                engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) { Log.i(TAG, "TTS rendering") }
                    override fun onDone(utteranceId: String?) {
                        main.post {
                            val job = utteranceId?.let { rendering.remove(it) } ?: return@post
                            play(job.first, job.second)
                            scheduleShutdown()
                        }
                    }
                    @Deprecated("Deprecated in Java")
                    override fun onError(utteranceId: String?) {
                        Log.w(TAG, "TTS error")
                        main.post { utteranceId?.let { rendering.remove(it)?.first?.delete() }; scheduleShutdown() }
                    }
                })
                ready = true
                val pending = queue.toList()
                queue.clear()
                pending.forEach { (t, a) -> say(engine, t, a) }
            }
        }
    }

    private fun say(engine: TextToSpeech, text: String, alarm: Boolean) {
        val id = UUID.randomUUID().toString()
        val file = File(context.cacheDir, "voice-$id.wav")
        rendering[id] = file to alarm
        val r = engine.synthesizeToFile(text, Bundle(), file, id)
        Log.i(TAG, "TTS render queued (result=$r, chars=${text.length})")
        if (r != TextToSpeech.SUCCESS) rendering.remove(id)
        scheduleShutdown()
    }

    private fun play(file: File, alarm: Boolean) {
        val mp = MediaPlayer()
        try {
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(if (alarm) AudioAttributes.USAGE_ALARM else AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build(),
            )
            mp.setDataSource(file.absolutePath)
            mp.setOnCompletionListener { done(it, file) }
            mp.setOnErrorListener { p, what, extra -> Log.w(TAG, "Voice playback error $what/$extra"); done(p, file); true }
            mp.prepare()
            players += mp
            mp.start()
            Log.i(TAG, "Voice playing (${mp.duration} ms)")
        } catch (e: Exception) {
            Log.w(TAG, "Voice playback failed", e)
            done(mp, file)
        }
    }

    private fun done(mp: MediaPlayer, file: File) {
        players -= mp
        runCatching { mp.release() }
        file.delete()
    }

    private fun chime(alarm: Boolean) {
        runCatching {
            val tg = ToneGenerator(if (alarm) AudioManager.STREAM_ALARM else AudioManager.STREAM_NOTIFICATION, 60)
            tg.startTone(ToneGenerator.TONE_PROP_ACK, 180)
            main.postDelayed({ runCatching { tg.release() } }, 400)
        }
    }

    private fun scheduleShutdown() {
        main.removeCallbacks(shutdown)
        main.postDelayed(shutdown, IDLE_SHUTDOWN_MS)
    }

    private fun release() {
        if (rendering.isNotEmpty() || players.isNotEmpty()) return scheduleShutdown()
        tts?.let { runCatching { it.stop(); it.shutdown() } }
        tts = null
        ready = false
    }

    companion object {
        private const val TAG = "VoiceAnnouncer"
        private const val IDLE_SHUTDOWN_MS = 60_000L
    }
}
