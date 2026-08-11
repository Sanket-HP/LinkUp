package com.linkup.transfer

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap

enum class TransferStatus {
    IDLE,
    WAITING_ACCEPT,
    PREPARING,
    TRANSFERRING,
    PAUSED,
    VERIFYING,
    COMPLETED,
    FAILED,
    CANCELLED
}

enum class TransportType {
    WIFI_DIRECT,
    LOCAL_SOCKET,
    NEARBY_CONNECTIONS,
    BLUETOOTH
}

data class TransferSession(
    val transferId: String,
    val fileId: String,
    val peerId: String,
    val fileName: String,
    val fileSize: Long,
    val mimeType: String,
    var localFilePath: String,
    val chunkSize: Int = 4 * 1024 * 1024, // 4 MB chunk size
    val totalChunks: Int,
    var completedChunks: Int = 0,
    var bytesTransferred: Long = 0L,
    var currentChunkIndex: Int = 0,
    var sha256Hash: String = "",
    var isOutgoing: Boolean = true,
    var status: TransferStatus = TransferStatus.IDLE,
    var transport: TransportType = TransportType.WIFI_DIRECT,
    var speedBytesPerSec: Long = 0L,
    var etaSeconds: Long = 0L,
    var createdAt: Long = System.currentTimeMillis(),
    var updatedAt: Long = System.currentTimeMillis(),
    var errorMessage: String? = null
) {
    fun toWritableMap(): WritableMap {
        val map = Arguments.createMap()
        map.putString("transferId", transferId)
        map.putString("fileId", fileId)
        map.putString("peerId", peerId)
        map.putString("fileName", fileName)
        map.putDouble("fileSize", fileSize.toDouble())
        map.putString("mimeType", mimeType)
        map.putString("localFilePath", localFilePath)
        map.putInt("chunkSize", chunkSize)
        map.putInt("totalChunks", totalChunks)
        map.putInt("completedChunks", completedChunks)
        map.putDouble("bytesTransferred", bytesTransferred.toDouble())
        map.putInt("currentChunkIndex", currentChunkIndex)
        map.putString("sha256Hash", sha256Hash)
        map.putBoolean("isOutgoing", isOutgoing)
        map.putString("status", status.name)
        map.putString("transport", transport.name)
        map.putDouble("speedBytesPerSec", speedBytesPerSec.toDouble())
        map.putDouble("etaSeconds", etaSeconds.toDouble())
        map.putDouble("createdAt", createdAt.toDouble())
        map.putDouble("updatedAt", updatedAt.toDouble())
        if (errorMessage != null) {
            map.putString("errorMessage", errorMessage)
        }
        val percent = if (fileSize > 0) ((bytesTransferred.toDouble() / fileSize.toDouble()) * 100.0) else 0.0
        map.putDouble("progressPercent", percent)
        return map
    }
}
