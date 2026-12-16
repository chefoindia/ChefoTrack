package `in`.chefotech.chefotrack.field.data.repository

import `in`.chefotech.chefotrack.field.data.api.ApiErrors
import `in`.chefotech.chefotrack.field.data.api.ChefoTrackApi
import `in`.chefotech.chefotrack.field.data.api.SopAckResponse
import `in`.chefotech.chefotrack.field.data.api.SopDetailResponse
import `in`.chefotech.chefotrack.field.data.api.SopListResponse
import `in`.chefotech.chefotrack.field.data.api.SopSummaryDto
import `in`.chefotech.chefotrack.field.data.api.apiCall
import `in`.chefotech.chefotrack.field.data.db.CacheDao
import `in`.chefotech.chefotrack.field.data.db.CachedResponse
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import javax.inject.Inject
import javax.inject.Singleton

/** Company SOPs addressed to the signed-in employee (`/me/sops`). The list is cached for offline reading. */
@Singleton
class SopRepository @Inject constructor(
    private val api: ChefoTrackApi,
    private val cache: CacheDao,
) {
    private val _items = MutableStateFlow<List<SopSummaryDto>?>(null)

    /** Last known list (null until loaded once). Home's "N to read" card and the list screen share it. */
    val items: StateFlow<List<SopSummaryDto>?> = _items

    suspend fun loadCached() {
        if (_items.value != null) return
        cache.get(KEY_LIST)?.let { c ->
            runCatching { ApiErrors.json.decodeFromString(SopListResponse.serializer(), c.json) }.getOrNull()?.let { _items.value = it.items }
        }
    }

    suspend fun refresh(): Result<List<SopSummaryDto>> = apiCall { api.mySops() }
        .onSuccess { r ->
            _items.value = r.items
            cache.put(CachedResponse(KEY_LIST, ApiErrors.json.encodeToString(SopListResponse.serializer(), r), System.currentTimeMillis()))
        }
        .map { it.items }

    suspend fun detail(id: String): Result<SopDetailResponse> = apiCall { api.mySop(id) }

    suspend fun acknowledge(id: String): Result<SopAckResponse> = apiCall { api.ackSop(id) }
        .onSuccess { _items.update { list -> list?.map { if (it.id == id) it.copy(acknowledged = true) else it } } }

    /** Clear the in-memory copy on sign-out (the Room cache is wiped by AccountRepository.clearLocal). */
    fun clear() {
        _items.value = null
    }

    private companion object {
        const val KEY_LIST = "sops"
    }
}

/** SOPs that still need the employee's "I have read this". */
fun List<SopSummaryDto>.toRead(): Int = count { it.requireAck && !it.acknowledged }
