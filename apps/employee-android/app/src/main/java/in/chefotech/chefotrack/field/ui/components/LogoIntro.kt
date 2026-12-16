package `in`.chefotech.chefotrack.field.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import kotlinx.coroutines.flow.first
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.atan2
import kotlin.math.PI

/**
 * Opening animation, about 1.75 s:
 *  1. ping   — the centre dot (what the system splash showed) pulses and sends out two location rings;
 *  2. unfold — the logo's dots spring out from the centre to their places, sweeping clockwise, with the
 *              lines stretching between them as they fly, so the mark forms like a living network;
 *  3. settle — a soft glow, then the name rises in with the tagline;
 *  4. exit   — fades and lifts a touch into the app.
 *
 * Smoothness: one clock drives everything, and every animated value is read only inside draw or
 * graphicsLayer blocks, so a frame never recomposes — it only redraws one Canvas. The geometry is the
 * brand mark (res/drawable/ic_mark_brand.xml, a 108×108 viewport).
 */
@Composable
fun LogoIntro(ready: Boolean, onFinished: () -> Unit) {
    val clock = remember { Animatable(0f) } // milliseconds
    val isReady by rememberUpdatedState(ready)
    LaunchedEffect(Unit) {
        withFrameNanos { } // first frame drawn, splash handed over
        // Build the logo straight away; the session check runs meanwhile.
        clock.animateTo(EXIT_AT, tween(EXIT_AT.toInt(), easing = LinearEasing))
        // Still checking the session? Hold the finished logo until the first screen is known.
        snapshotFlow { isReady }.first { it }
        clock.animateTo(TOTAL, tween((TOTAL - EXIT_AT).toInt(), easing = LinearEasing))
        onFinished()
    }
    Box(
        Modifier.fillMaxSize()
            .graphicsLayer {
                val k = phase(clock.value, EXIT_AT, TOTAL)
                alpha = 1f - k
            }
            .background(Color.White),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Spacer(Modifier.height(TEXT_BLOCK)) // keeps the logo's centre where the splash drew its dot
            Canvas(
                Modifier.size(LOGO).graphicsLayer {
                    val k = phase(clock.value, EXIT_AT, TOTAL)
                    scaleX = 1f + 0.08f * k; scaleY = scaleX
                },
            ) {
                val t = clock.value
                val s = size.minDimension / 108f
                val c = Offset(54f * s, 54f * s)

                // 1. Location ping rings.
                for (i in 0..1) {
                    val k = phase(t, i * 180f, 650f + i * 180f)
                    if (k in 0.001f..0.999f) {
                        drawCircle(
                            BLUE.copy(alpha = 0.35f * (1f - k)),
                            radius = (6f + 52f * easeOut(k)) * s,
                            center = c,
                            style = Stroke(width = (3f - 2f * k) * s),
                        )
                    }
                }
                // 3. Glow behind the finished mark.
                val g = phase(t, 850f, 1450f)
                if (g > 0f && g < 1f) {
                    val a = 0.16f * kotlin.math.sin(g * PI.toFloat())
                    drawCircle(
                        Brush.radialGradient(listOf(BLUE.copy(alpha = a), Color.Transparent), center = c, radius = 62f * s),
                        radius = 62f * s, center = c,
                    )
                }

                // 2. Where every dot is right now (centre → its place, with a springy overshoot).
                val pos = Array(NODES.size) { i ->
                    val n = NODES[i]
                    if (i == 0) c else {
                        val k = easeOutBack(phase(t, n.delay, n.delay + 520f))
                        Offset((54f + (n.x - 54f) * k) * s, (54f + (n.y - 54f) * k) * s)
                    }
                }
                EDGES.forEach { e ->
                    val k = phase(t, maxOf(NODES[e.a].delay, NODES[e.b].delay) + 60f, maxOf(NODES[e.a].delay, NODES[e.b].delay) + 360f)
                    if (k > 0f) drawLine(e.color.copy(alpha = k), pos[e.a], pos[e.b], strokeWidth = 4f * s, cap = StrokeCap.Round)
                }
                NODES.forEachIndexed { i, n ->
                    if (i == 0) {
                        // The ping: a quick double beat of the centre dot.
                        val beat = phase(t, 0f, 260f)
                        val pulse = 1f + 0.35f * kotlin.math.sin(beat * PI.toFloat())
                        drawCircle(BLUE, radius = 5.5f * s * pulse, center = c)
                    } else {
                        val k = phase(t, n.delay, n.delay + 220f)
                        if (k > 0f) {
                            drawCircle(n.color, radius = 5.5f * s * easeOutBack(k), center = pos[i])
                            drawCircle(Color.White.copy(alpha = 0.55f * (1f - k)), radius = 2.4f * s, center = pos[i])
                        }
                    }
                }
            }
            Spacer(Modifier.height(20.dp))
            Box(Modifier.height(TEXT_BLOCK - 20.dp), contentAlignment = Alignment.TopCenter) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        "ChefoTrack",
                        color = INK,
                        fontSize = 28.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.graphicsLayer {
                            val k = easeOut(phase(clock.value, 800f, 1200f))
                            alpha = k; translationY = (1f - k) * 18.dp.toPx()
                        },
                    )
                    Text(
                        "Attendance & field tracking",
                        color = INK.copy(alpha = 0.6f),
                        fontSize = 14.sp,
                        modifier = Modifier.graphicsLayer {
                            val k = easeOut(phase(clock.value, 950f, 1350f))
                            alpha = k; translationY = (1f - k) * 12.dp.toPx()
                        },
                    )
                }
            }
        }
    }
}

private val LOGO = 150.dp
private val TEXT_BLOCK = 78.dp
private const val TOTAL = 1750f
private const val EXIT_AT = 1500f
private val BLUE = Color(0xFF1F5FAF)
private val YELLOW = Color(0xFFF2B705)
private val RED = Color(0xFFD7263D)
private val INK = Color(0xFF0F1B33)

private fun phase(t: Float, from: Float, to: Float) = ((t - from) / (to - from)).coerceIn(0f, 1f)
private fun easeOut(k: Float) = 1f - (1f - k) * (1f - k) * (1f - k)
private fun easeOutBack(k: Float): Float {
    val c1 = 1.6f; val c3 = c1 + 1f
    val x = k - 1f
    return 1f + c3 * x * x * x + c1 * x * x
}

private class IntroNode(val x: Float, val y: Float, val color: Color, val delay: Float)
private class IntroEdge(val a: Int, val b: Int, val color: Color)

/** Index 0 is the centre. The rest fly out clockwise from the top, 45 ms apart, after the ping. */
private val NODES: List<IntroNode> = run {
    val raw = listOf(
        Triple(54f, 54f, BLUE),
        Triple(54f, 10f, BLUE), Triple(15.89f, 32f, BLUE), Triple(15.89f, 76f, BLUE),
        Triple(54f, 34.2f, YELLOW), Triple(74.96f, 41.9f, YELLOW),
        Triple(92.11f, 32f, RED), Triple(92.11f, 76f, RED), Triple(54f, 98f, RED), Triple(74.96f, 66.1f, RED), Triple(54f, 73.8f, RED),
    )
    // Clockwise order starting at 12 o'clock.
    val order = raw.indices.drop(1).sortedBy { i ->
        val (x, y) = raw[i]
        val a = atan2((x - 54f).toDouble(), -(y - 54f).toDouble())
        if (a < 0) a + 2 * PI else a
    }
    val delay = FloatArray(raw.size)
    order.forEachIndexed { rank, i -> delay[i] = 120f + rank * 45f }
    raw.mapIndexed { i, (x, y, c) -> IntroNode(x, y, c, delay[i]) }
}

private val EDGES: List<IntroEdge> = run {
    fun idx(x: Float, y: Float) = NODES.indexOfFirst { kotlin.math.abs(it.x - x) < 0.5f && kotlin.math.abs(it.y - y) < 0.5f }
    fun parse(d: String, c: Color) = Regex("M([\\d.]+),([\\d.]+) L([\\d.]+),([\\d.]+)").findAll(d).map {
        val (a, b, x, y) = it.destructured
        IntroEdge(idx(a.toFloat(), b.toFloat()), idx(x.toFloat(), y.toFloat()), c)
    }.toList()
    (parse("M54.00,10.00 L15.89,32.00 M15.89,32.00 L15.89,76.00 M15.89,76.00 L54.00,98.00 M15.89,32.00 L54.00,34.20 M15.89,76.00 L54.00,73.80 M15.89,32.00 L92.11,76.00 M54.00,10.00 L15.89,76.00", BLUE) +
        parse("M54.00,10.00 L92.11,32.00 M54.00,34.20 L74.96,41.90 M74.96,41.90 L54.00,54.00 M54.00,10.00 L54.00,34.20 M92.11,32.00 L54.00,54.00", YELLOW) +
        parse("M92.11,32.00 L92.11,76.00 M92.11,76.00 L54.00,98.00 M54.00,54.00 L74.96,66.10 M74.96,66.10 L54.00,73.80 M54.00,98.00 L54.00,73.80 M92.11,32.00 L54.00,98.00", RED))
        .filter { it.a >= 0 && it.b >= 0 }
}
