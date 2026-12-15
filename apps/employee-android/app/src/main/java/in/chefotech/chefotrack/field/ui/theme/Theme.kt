package `in`.chefotech.chefotrack.field.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/* ChefoTech brand (from documentation/chefotech_logo.png). */
val BrandBlue = Color(0xFF1F5FAF)
val BrandBlueDark = Color(0xFF184C8C)
val BrandYellow = Color(0xFFF2B705)
val BrandRed = Color(0xFFD7263D)
val BrandInk = Color(0xFF0F1B33)
val SuccessGreen = Color(0xFF1E8E4E)
val WarningAmber = Color(0xFFB27C00)

private val Light = lightColorScheme(
    primary = BrandBlue,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD9E5F7),
    onPrimaryContainer = BrandInk,
    secondary = BrandYellow,
    onSecondary = BrandInk,
    secondaryContainer = Color(0xFFFFF1C2),
    onSecondaryContainer = Color(0xFF3D2E00),
    tertiary = SuccessGreen,
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFD4F2DF),
    onTertiaryContainer = Color(0xFF0A3A1F),
    error = BrandRed,
    onError = Color.White,
    errorContainer = Color(0xFFFCDDE1),
    onErrorContainer = Color(0xFF5C0A16),
    background = Color(0xFFF6F8FC),
    onBackground = BrandInk,
    surface = Color.White,
    onSurface = BrandInk,
    surfaceVariant = Color(0xFFEDF1F8),
    onSurfaceVariant = Color(0xFF44506A),
    outline = Color(0xFFB8C2D6),
    outlineVariant = Color(0xFFDCE2EE),
)

private val Dark = darkColorScheme(
    primary = Color(0xFF9CC0F2),
    onPrimary = Color(0xFF0A2F5E),
    primaryContainer = BrandBlueDark,
    onPrimaryContainer = Color(0xFFD9E5F7),
    secondary = BrandYellow,
    onSecondary = BrandInk,
    secondaryContainer = Color(0xFF5A4600),
    onSecondaryContainer = Color(0xFFFFF1C2),
    tertiary = Color(0xFF7FD9A3),
    onTertiary = Color(0xFF00391C),
    tertiaryContainer = Color(0xFF0F5530),
    onTertiaryContainer = Color(0xFFD4F2DF),
    error = Color(0xFFFF8A98),
    onError = Color(0xFF5C0A16),
    errorContainer = Color(0xFF8C1427),
    onErrorContainer = Color(0xFFFCDDE1),
    background = Color(0xFF0B1426),
    onBackground = Color(0xFFE3E8F2),
    surface = Color(0xFF111C33),
    onSurface = Color(0xFFE3E8F2),
    surfaceVariant = Color(0xFF1C2944),
    onSurfaceVariant = Color(0xFFB8C2D6),
    outline = Color(0xFF55627E),
    outlineVariant = Color(0xFF2A3753),
)

private val base = Typography()
private val AppTypography = base.copy(
    headlineLarge = base.headlineLarge.copy(fontWeight = FontWeight.Bold),
    headlineMedium = base.headlineMedium.copy(fontWeight = FontWeight.Bold),
    headlineSmall = base.headlineSmall.copy(fontWeight = FontWeight.SemiBold),
    titleLarge = base.titleLarge.copy(fontWeight = FontWeight.SemiBold),
    titleMedium = base.titleMedium.copy(fontWeight = FontWeight.SemiBold),
    labelLarge = base.labelLarge.copy(fontWeight = FontWeight.SemiBold),
)

val ClockStyle = TextStyle(fontSize = 44.sp, fontWeight = FontWeight.Bold, letterSpacing = (-0.5).sp)

@Composable
fun ChefoTrackTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (dark) Dark else Light, typography = AppTypography, content = content)
}
