import java.net.URI
import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ksp)
    alias(libs.plugins.hilt)
}

// Firebase is optional: the google-services plugin is applied only when the config file exists,
// so a fresh checkout builds (and runs, with push disabled) without any Firebase project.
if (file("google-services.json").exists()) {
    apply(plugin = libs.plugins.google.services.get().pluginId)
}

/* ---- configuration: local.properties wins over gradle.properties / -P ---- */
val localProps = Properties().apply {
    val f = rootProject.file("local.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun config(key: String, default: String): String =
    (localProps.getProperty(key) ?: providers.gradleProperty(key).orNull ?: default).trim()

val apiBaseUrl = config("chefotrack.apiBaseUrl", "https://chefotrack-api-v0yq.onrender.com/").let { if (it.endsWith("/")) it else "$it/" }
// Google Maps key for the Home map card. Lives only in local.properties (gitignored); blank = placeholder card.
val mapsApiKey = config("chefotrack.mapsApiKey", "")
val portalUrl = config("chefotrack.portalUrl", "https://track.chefo.in/").let { if (it.endsWith("/")) it else "$it/" }
// Invitation links (https://<portal>/activate?token=…) open this app (Android App Links).
val portalHost = runCatching { URI(portalUrl).host }.getOrNull().orEmpty().ifBlank { "track.chefo.in" }

android {
    namespace = "in.chefotech.chefotrack.field"
    compileSdk = 36

    defaultConfig {
        applicationId = "in.chefotech.chefotrack.field"
        minSdk = 26
        // Google Play: new apps and updates must target Android 16 (API 36) since 31 Aug 2026.
        targetSdk = 36
        // Every Play upload needs a higher versionCode. Bump both here, or pass -Pchefotrack.versionCode=…
        versionCode = config("chefotrack.versionCode", "2").toInt()
        versionName = config("chefotrack.versionName", "1.1.0")
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        buildConfigField("String", "API_BASE_URL", "\"$apiBaseUrl\"")
        buildConfigField("String", "PORTAL_URL", "\"$portalUrl\"")
        // Version of the in-app tracking notice the employee accepts (sent as noticeVersion).
        buildConfigField("String", "TRACKING_NOTICE_VERSION", "\"1\"")
        manifestPlaceholders["mapsApiKey"] = mapsApiKey
        manifestPlaceholders["portalHost"] = portalHost
        // Only whether a key exists; the key itself stays in the manifest placeholder.
        buildConfigField("boolean", "HAS_MAPS_KEY", mapsApiKey.isNotBlank().toString())
    }

    /* Release (upload) key for the Play Store bundle and the APK owners share. The keystore and its
       password live only in local.properties / keystore/ (both gitignored). Without them the release
       build is unsigned. See documentation/PLAY_STORE.md. */
    val releaseStore = config("chefotrack.releaseStoreFile", "")
    if (releaseStore.isNotBlank() && file(rootProject.file(releaseStore)).exists()) {
        signingConfigs.create("release") {
            storeFile = rootProject.file(releaseStore)
            storePassword = config("chefotrack.releaseStorePassword", "")
            keyAlias = config("chefotrack.releaseKeyAlias", "chefotrack")
            keyPassword = config("chefotrack.releaseStorePassword", "")
        }
    }

    buildTypes {
        release {
            signingConfigs.findByName("release")?.let { signingConfig = it }
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
        // Release code, test key, own app id: installs beside the debug app to measure real speed.
        create("bench") {
            initWith(getByName("release"))
            signingConfig = signingConfigs.getByName("debug")
            applicationIdSuffix = ".bench"
            matchingFallbacks += listOf("release")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
    testOptions {
        unitTests.isReturnDefaultValues = true
    }
    lint {
        // Lint runs on every build in CI; real problems fail it, style nits do not.
        abortOnError = true
        checkDependencies = false
        disable += setOf("GradleDependency", "NewerVersionAvailable", "AndroidGradlePluginVersion", "OldTargetApi")
    }
}

ksp {
    arg("room.schemaLocation", "$projectDir/schemas")
}

/*
 * network_security_config.xml is generated per variant:
 *  - debug: clear-text HTTP only to the emulator host (10.0.2.2), localhost, and the host in
 *    chefotrack.apiBaseUrl when that is http:// (a PC on the same Wi-Fi). Everything else HTTPS.
 *  - release: HTTPS only, no exceptions.
 */
abstract class NetworkSecurityConfigTask : DefaultTask() {
    @get:Input
    abstract val cleartextHosts: ListProperty<String>

    @get:OutputDirectory
    abstract val outputDir: DirectoryProperty

    @TaskAction
    fun write() {
        val dir = outputDir.get().asFile.resolve("xml")
        dir.mkdirs()
        val hosts = cleartextHosts.get().distinct()
        val domains = if (hosts.isEmpty()) "" else buildString {
            appendLine("    <domain-config cleartextTrafficPermitted=\"true\">")
            hosts.forEach { appendLine("        <domain includeSubdomains=\"false\">$it</domain>") }
            appendLine("    </domain-config>")
        }
        dir.resolve("network_security_config.xml").writeText(
            """
            |<?xml version="1.0" encoding="utf-8"?>
            |<!-- Generated by app/build.gradle.kts. Do not edit. -->
            |<network-security-config>
            |    <base-config cleartextTrafficPermitted="false">
            |        <trust-anchors>
            |            <certificates src="system" />
            |        </trust-anchors>
            |    </base-config>
            |$domains</network-security-config>
            |""".trimMargin(),
        )
    }
}

androidComponents {
    onVariants { variant ->
        val hosts = mutableListOf<String>()
        if (variant.buildType == "debug") {
            hosts += listOf("10.0.2.2", "localhost", "127.0.0.1")
            val uri = runCatching { URI(apiBaseUrl) }.getOrNull()
            if (uri?.scheme == "http" && !uri.host.isNullOrBlank()) hosts += uri.host
        }
        val cap = variant.name.replaceFirstChar { it.uppercase() }
        val task = tasks.register<NetworkSecurityConfigTask>("generate${cap}NetworkSecurityConfig") {
            cleartextHosts.set(hosts)
            outputDir.set(layout.buildDirectory.dir("generated/nsc/${variant.name}"))
        }
        variant.sources.res?.addGeneratedSourceDirectory(task, NetworkSecurityConfigTask::outputDir)
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.core.splashscreen)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.lifecycle.service)
    implementation(libs.androidx.lifecycle.process)
    implementation(libs.androidx.activity.compose)

    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.core)
    debugImplementation(libs.androidx.compose.ui.tooling)
    implementation(libs.androidx.navigation.compose)

    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)
    implementation(libs.androidx.hilt.navigation.compose)
    implementation(libs.androidx.hilt.work)
    ksp(libs.androidx.hilt.compiler)

    implementation(libs.androidx.room.runtime)
    implementation(libs.androidx.room.ktx)
    ksp(libs.androidx.room.compiler)
    implementation(libs.androidx.work.runtime.ktx)
    implementation(libs.androidx.datastore.preferences)

    implementation(libs.retrofit)
    implementation(libs.retrofit.kotlinx.serialization)
    implementation(libs.okhttp)
    implementation(libs.okhttp.logging)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.kotlinx.coroutines.play.services)

    implementation(libs.play.services.location)
    implementation(libs.play.services.maps)
    implementation(libs.maps.compose)
    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.messaging)

    testImplementation(libs.junit)
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.okhttp.mockwebserver)
}
