package `in`.chefotech.chefotrack.field.data.db

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Index
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

/**
 * One location fix waiting to be uploaded. The row is deleted only when the server lists its
 * [clientId] in `acked`, so the queue survives offline periods, process death and reboots.
 */
@Entity(tableName = "location_queue", indices = [Index("createdAt")])
data class QueuedPoint(
    @PrimaryKey val clientId: String,
    val lat: Double,
    val lng: Double,
    val accuracy: Double?,
    val speed: Double?,
    val bearing: Double?,
    val altitude: Double?,
    val battery: Int?,
    val network: String?,
    val provider: String?,
    val isMock: Boolean,
    val trackingState: String?,
    /** ISO-8601 with offset, from the fix's own timestamp. */
    val deviceTime: String,
    /** Wall-clock millis when queued (ordering only). */
    val createdAt: Long,
)

@Dao
interface LocationQueueDao {
    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insert(point: QueuedPoint)

    @Query("SELECT * FROM location_queue ORDER BY createdAt ASC LIMIT :limit")
    suspend fun oldest(limit: Int): List<QueuedPoint>

    @Query("DELETE FROM location_queue WHERE clientId IN (:ids)")
    suspend fun deleteIds(ids: List<String>): Int

    @Query("SELECT COUNT(*) FROM location_queue")
    suspend fun count(): Int

    @Query("SELECT COUNT(*) FROM location_queue")
    fun countFlow(): Flow<Int>

    @Query("DELETE FROM location_queue")
    suspend fun clear()
}

/** Last good server answers (today, history, leaves, profile) so screens open offline. */
@Entity(tableName = "cached_response")
data class CachedResponse(
    @PrimaryKey val key: String,
    val json: String,
    val savedAt: Long,
)

@Dao
interface CacheDao {
    @Upsert
    suspend fun put(entry: CachedResponse)

    @Query("SELECT * FROM cached_response WHERE `key` = :key")
    suspend fun get(key: String): CachedResponse?

    @Query("DELETE FROM cached_response")
    suspend fun clear()
}

@Database(entities = [QueuedPoint::class, CachedResponse::class], version = 1, exportSchema = true)
abstract class AppDatabase : RoomDatabase() {
    abstract fun locationQueue(): LocationQueueDao
    abstract fun cache(): CacheDao
}
