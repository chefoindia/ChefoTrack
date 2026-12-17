package `in`.chefotech.chefotrack.field.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.foundation.Image
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.draw.blur
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import com.google.maps.android.compose.MapEffect
import com.google.maps.android.compose.MapsComposeExperimentalApi
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.google.android.gms.maps.CameraUpdateFactory
import com.google.android.gms.maps.model.CameraPosition
import com.google.android.gms.maps.model.LatLng
import com.google.maps.android.compose.CameraPositionState
import com.google.maps.android.compose.GoogleMap
import com.google.maps.android.compose.MapProperties
import com.google.maps.android.compose.MapType
import com.google.maps.android.compose.MapUiSettings
import com.google.maps.android.compose.Marker
import com.google.maps.android.compose.Circle
import com.google.maps.android.compose.Polyline
import com.google.android.gms.maps.model.LatLngBounds
import com.google.android.gms.maps.model.JointType
import com.google.android.gms.maps.model.RoundCap
import com.google.maps.android.compose.rememberCameraPositionState
import com.google.maps.android.compose.rememberMarkerState
import `in`.chefotech.chefotrack.field.BuildConfig
import `in`.chefotech.chefotrack.field.ui.theme.BrandBlue
import `in`.chefotech.chefotrack.field.ui.theme.SuccessGreen
import `in`.chefotech.chefotrack.field.util.TimeFormat

private val MapShape = RoundedCornerShape(20.dp)
private val INDIA = LatLng(20.5937, 78.9629)
private val RouteBlue = Color(0xFF1F6FEB)

/**
 * Where the employee is now: satellite with labels, a marker, zoom/pan by gesture, nothing else
 * (no map-type switch, no toolbar). Shows a neat placeholder when there is no Maps key or no
 * position yet.
 */
@OptIn(MapsComposeExperimentalApi::class)
@Composable
fun HomeMapCard(
    point: MapPoint?,
    /** Today's route from check-in, one list per continuous stretch (gaps in tracking split it). */
    route: List<List<MapPoint>> = emptyList(),
    routeMeters: Double = 0.0,
    checkedIn: Boolean,
    locating: Boolean,
    cameraState: CameraPositionState,
    modifier: Modifier = Modifier,
    /** Not checked in: the map is blurred behind "You are off duty — check in to get started". */
    offDuty: Boolean = false,
    offDutyText: String = "Check in to get started",
    onCheckIn: (() -> Unit)? = null,
) {
    // A live map draws on its own surface, which a blur modifier cannot reach; so when off duty a
    // snapshot of the map is taken and shown blurred on top of it.
    var snapshot by remember { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(offDuty) { if (!offDuty) snapshot = null }
    Card(
        shape = MapShape,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        modifier = modifier.fillMaxWidth(),
    ) {
        Box(Modifier.fillMaxWidth().height(220.dp).clip(MapShape)) {
            if (!BuildConfig.HAS_MAPS_KEY) {
                MapPlaceholder(
                    title = "Map not set up",
                    text = point?.let { "You are at %.5f, %.5f".format(java.util.Locale.ENGLISH, it.lat, it.lng) }
                        ?: if (checkedIn) "Waiting for your first location…" else "Location shows after you check in",
                )
            } else {
                val markerState = rememberMarkerState(position = point?.let { LatLng(it.lat, it.lng) } ?: INDIA)
                LaunchedEffect(point?.lat, point?.lng) {
                    val p = point ?: return@LaunchedEffect
                    val ll = LatLng(p.lat, p.lng)
                    markerState.position = ll
                    if (cameraState.position.zoom < 12f) {
                        // First position: jump straight there instead of flying in from the whole country.
                        cameraState.position = CameraPosition.fromLatLngZoom(ll, 16.5f)
                    } else {
                        runCatching { cameraState.animate(CameraUpdateFactory.newLatLngZoom(ll, cameraState.position.zoom), 700) }
                    }
                }
                // The first time a route arrives, show all of it; after that follow the live position.
                var fittedRoute by remember { mutableStateOf(false) }
                LaunchedEffect(route.isNotEmpty()) {
                    if (route.isEmpty() || fittedRoute) return@LaunchedEffect
                    val all = route.flatten() + listOfNotNull(point)
                    if (all.size < 2) return@LaunchedEffect
                    val b = LatLngBounds.builder()
                    all.forEach { b.include(LatLng(it.lat, it.lng)) }
                    runCatching { cameraState.animate(CameraUpdateFactory.newLatLngBounds(b.build(), 90), 800) }
                    if (cameraState.position.zoom > 17f) runCatching { cameraState.animate(CameraUpdateFactory.zoomTo(17f), 300) }
                    fittedRoute = true
                }
                GoogleMap(
                    modifier = Modifier.fillMaxSize(),
                    cameraPositionState = cameraState,
                    properties = remember { MapProperties(mapType = MapType.HYBRID, isBuildingEnabled = true, isIndoorEnabled = false) },
                    uiSettings = remember(offDuty) {
                        MapUiSettings(
                            compassEnabled = false,
                            indoorLevelPickerEnabled = false,
                            mapToolbarEnabled = false,
                            myLocationButtonEnabled = false,
                            zoomControlsEnabled = false,
                            rotationGesturesEnabled = false,
                            tiltGesturesEnabled = false,
                            scrollGesturesEnabled = !offDuty,
                            zoomGesturesEnabled = !offDuty,
                        )
                    },
                ) {
                    MapEffect(offDuty, point?.lat, point?.lng) { map ->
                        if (offDuty) map.setOnMapLoadedCallback { map.snapshot { b -> snapshot = b?.asImageBitmap() } }
                    }
                    if (!offDuty && route.isNotEmpty()) {
                        route.forEachIndexed { i, seg ->
                            var pts = seg.map { LatLng(it.lat, it.lng) }
                            // Join the newest stretch to where they are right now.
                            if (i == route.lastIndex && point != null && point.live) pts = pts + LatLng(point.lat, point.lng)
                            // A white casing under the blue line keeps it readable on the satellite picture.
                            Polyline(points = pts, color = Color.White, width = 16f, jointType = JointType.ROUND, startCap = RoundCap(), endCap = RoundCap(), zIndex = 1f)
                            Polyline(points = pts, color = RouteBlue, width = 10f, jointType = JointType.ROUND, startCap = RoundCap(), endCap = RoundCap(), zIndex = 2f)
                        }
                        // Where the day started.
                        route.first().first().let { s ->
                            Circle(center = LatLng(s.lat, s.lng), radius = 9.0, fillColor = SuccessGreen, strokeColor = Color.White, strokeWidth = 6f, zIndex = 3f)
                        }
                    }
                    if (point != null && !offDuty) Marker(state = markerState, title = if (checkedIn) "Your last location" else "You are here")
                }
                if (point == null && !offDuty) {
                    Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.35f)), contentAlignment = Alignment.Center) {
                        Text(
                            if (locating) "Finding you…" else if (checkedIn) "Waiting for your first location…" else "Location shows after you check in",
                            color = Color.White,
                            style = MaterialTheme.typography.titleSmall,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(24.dp),
                        )
                    }
                }
            }
            if (offDuty) {
                snapshot?.let { Image(it, null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize().blur(18.dp)) }
                Box(
                    Modifier.fillMaxSize().background(Color(0xFF0F1B33).copy(alpha = if (snapshot != null) 0.45f else 0.8f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(20.dp)) {
                        Box(Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(Color.White.copy(alpha = 0.18f)), contentAlignment = Alignment.Center) {
                            Icon(Icons.Filled.Lock, null, tint = Color.White)
                        }
                        Spacer(Modifier.height(10.dp))
                        Text("You are off duty", color = Color.White, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        Text(
                            offDutyText,
                            color = Color.White.copy(alpha = 0.88f),
                            style = MaterialTheme.typography.bodyMedium,
                            textAlign = TextAlign.Center,
                        )
                        if (onCheckIn != null) {
                            Spacer(Modifier.height(12.dp))
                            Button(
                                onClick = onCheckIn,
                                shape = RoundedCornerShape(12.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = BrandBlue),
                            ) { Text("Check in", fontWeight = FontWeight.SemiBold) }
                        }
                    }
                }
            } else if (point != null) {
            // A small caption pill over the map.
                Surface(
                    color = Color.White.copy(alpha = 0.94f),
                    shape = RoundedCornerShape(50),
                    modifier = Modifier.align(Alignment.TopStart).padding(10.dp),
                ) {
                    Row(Modifier.padding(horizontal = 10.dp, vertical = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(8.dp).clip(RoundedCornerShape(50)).background(if (point.live) SuccessGreen else BrandBlue))
                        Spacer(Modifier.width(6.dp))
                        Text(
                            buildString {
                                append(if (point.live) "Live · ${TimeFormat.ago(point.at, System.currentTimeMillis())}" else "You are here")
                                if (route.isNotEmpty() && routeMeters >= 50) append(" · %.1f km today".format(java.util.Locale.ENGLISH, routeMeters / 1000))
                            },
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold,
                            color = Color(0xFF0F1B33),
                        )
                    }
                }
            } else if (locating) {
                CircularProgressIndicator(Modifier.align(Alignment.TopEnd).padding(12.dp).size(18.dp), strokeWidth = 2.dp, color = Color.White)
            }
        }
    }
}

@Composable
private fun MapPlaceholder(title: String, text: String) {
    Box(
        Modifier.fillMaxSize().background(
            androidx.compose.ui.graphics.Brush.linearGradient(listOf(Color(0xFFDDE7F6), Color(0xFFEFF3FA))),
        ),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.padding(24.dp)) {
            Box(Modifier.size(48.dp).clip(RoundedCornerShape(14.dp)).background(BrandBlue.copy(alpha = 0.14f)), contentAlignment = Alignment.Center) {
                Icon(Icons.Filled.LocationOn, contentDescription = null, tint = BrandBlue)
            }
            Text(title, style = MaterialTheme.typography.titleSmall, color = Color(0xFF0F1B33))
            Text(text, style = MaterialTheme.typography.bodySmall, color = Color(0xFF44506A), textAlign = TextAlign.Center)
        }
    }
}

@Composable
fun rememberHomeCamera(): CameraPositionState = rememberCameraPositionState { position = CameraPosition.fromLatLngZoom(INDIA, 4f) }
