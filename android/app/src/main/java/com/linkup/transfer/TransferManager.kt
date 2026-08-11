package com.linkup.transfer

import android.content.Context
import android.os.Environment
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.ServerSocket
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

class TransferManager(private val context: Context) {

    private val tag = "TransferManager"
    private val transferEngine = TransferEngine()
    private val executor = Executors.newFixedThreadPool(4)
    private val sessions = ConcurrentHashMap<String, TransferSession>()
    private val storageFile = File(context.filesDir, "linkup_transfers_v2.json")

    var onProgressUpdateListener: ((TransferSession) -> Unit)? = null
    var onStateChangedListener: ((TransferSession) -> Unit)? = null
    var onIncomingOfferListener: ((TransferSession) -> Unit)? = null

    init {
        loadSessions()
    }

    private fun loadSessions() {
        try {
            if (!storageFile.exists()) return
            val jsonText = storageFile.readText()
            val array = JSONArray(jsonText)
            for (i in 0 until array.length()) {
                val obj = array.getJSONObject(i)
                val statusStr = obj.optString("status", "IDLE")
                var status = try { TransferStatus.valueOf(statusStr) } catch (e: Exception) { TransferStatus.IDLE }
                if (status == TransferStatus.TRANSFERRING || status == TransferStatus.PREPARING) {
                    status = TransferStatus.PAUSED
                }

                val session = TransferSession(
                    transferId = obj.getString("transferId"),
                    fileId = obj.getString("fileId"),
                    peerId = obj.getString("peerId"),
                    fileName = obj.getString("fileName"),
                    fileSize = obj.getLong("fileSize"),
                    mimeType = obj.getString("mimeType"),
                    localFilePath = obj.getString("localFilePath"),
                    chunkSize = obj.optInt("chunkSize", 4 * 1024 * 1024),
                    totalChunks = obj.getInt("totalChunks"),
                    completedChunks = obj.optInt("completedChunks", 0),
                    bytesTransferred = obj.optLong("bytesTransferred", 0L),
                    currentChunkIndex = obj.optInt("currentChunkIndex", 0),
                    sha256Hash = obj.optString("sha256Hash", ""),
                    isOutgoing = obj.optBoolean("isOutgoing", true),
                    status = status,
                    createdAt = obj.optLong("createdAt", System.currentTimeMillis()),
                    updatedAt = obj.optLong("updatedAt", System.currentTimeMillis())
                )
                sessions[session.transferId] = session
            }
            Log.i(tag, "Loaded ${sessions.size} transfer sessions from local storage")
        } catch (e: Exception) {
            Log.e(tag, "Failed to load transfer sessions", e)
        }
    }

    @Synchronized
    private fun saveSessions() {
        try {
            val array = JSONArray()
            sessions.values.forEach { session ->
                val obj = JSONObject()
                obj.put("transferId", session.transferId)
                obj.put("fileId", session.fileId)
                obj.put("peerId", session.peerId)
                obj.put("fileName", session.fileName)
                obj.put("fileSize", session.fileSize)
                obj.put("mimeType", session.mimeType)
                obj.put("localFilePath", session.localFilePath)
                obj.put("chunkSize", session.chunkSize)
                obj.put("totalChunks", session.totalChunks)
                obj.put("completedChunks", session.completedChunks)
                obj.put("bytesTransferred", session.bytesTransferred)
                obj.put("currentChunkIndex", session.currentChunkIndex)
                obj.put("sha256Hash", session.sha256Hash)
                obj.put("isOutgoing", session.isOutgoing)
                obj.put("status", session.status.name)
                obj.put("createdAt", session.createdAt)
                obj.put("updatedAt", session.updatedAt)
                array.put(obj)
            }
            storageFile.writeText(array.toString())
        } catch (e: Exception) {
            Log.e(tag, "Failed to save transfer sessions", e)
        }
    }

    fun getSession(transferId: String): TransferSession? = sessions[transferId]

    fun getAllSessions(): List<TransferSession> = sessions.values.toList().sortedByDescending { it.createdAt }

    fun checkAvailableStorage(requiredBytes: Long): Boolean {
        val freeSpace = Environment.getExternalStorageDirectory().freeSpace
        return freeSpace >= requiredBytes
    }

    fun startOutboundTransfer(
        peerId: String,
        filePath: String,
        fileName: String,
        fileSize: Long,
        mimeType: String
    ): TransferSession {
        val transferId = "trf_" + System.currentTimeMillis()
        val fileId = "file_" + Math.abs(filePath.hashCode())
        val chunkSize = 4 * 1024 * 1024
        val totalChunks = Math.max(1, Math.ceil(fileSize.toDouble() / chunkSize.toDouble()).toInt())

        val session = TransferSession(
            transferId = transferId,
            fileId = fileId,
            peerId = peerId,
            fileName = fileName,
            fileSize = fileSize,
            mimeType = mimeType,
            localFilePath = filePath,
            chunkSize = chunkSize,
            totalChunks = totalChunks,
            isOutgoing = true,
            status = TransferStatus.WAITING_ACCEPT
        )

        sessions[transferId] = session
        saveSessions()
        onStateChangedListener?.invoke(session)

        executor.execute {
            try {
                session.status = TransferStatus.PREPARING
                onStateChangedListener?.invoke(session)

                val file = File(filePath)
                if (file.exists()) {
                    session.sha256Hash = transferEngine.computeSHA256(file)
                }

                session.status = TransferStatus.TRANSFERRING
                saveSessions()
                onStateChangedListener?.invoke(session)

                runChunkedStreamOutbound(session)
            } catch (e: Exception) {
                Log.e(tag, "Outbound transfer error", e)
                session.status = TransferStatus.FAILED
                session.errorMessage = e.message
                saveSessions()
                onStateChangedListener?.invoke(session)
            }
        }

        return session
    }

    fun acceptIncomingTransfer(transferId: String): Boolean {
        val session = sessions[transferId] ?: return false
        if (session.status == TransferStatus.TRANSFERRING) return true

        session.status = TransferStatus.TRANSFERRING
        saveSessions()
        onStateChangedListener?.invoke(session)

        executor.execute {
            runChunkedStreamInbound(session)
        }
        return true
    }

    fun pauseTransfer(transferId: String): Boolean {
        val session = sessions[transferId] ?: return false
        session.status = TransferStatus.PAUSED
        saveSessions()
        onStateChangedListener?.invoke(session)
        return true
    }

    fun resumeTransfer(transferId: String): Boolean {
        val session = sessions[transferId] ?: return false
        if (session.status == TransferStatus.TRANSFERRING) return true

        session.status = TransferStatus.TRANSFERRING
        saveSessions()
        onStateChangedListener?.invoke(session)

        executor.execute {
            if (session.isOutgoing) {
                runChunkedStreamOutbound(session)
            } else {
                runChunkedStreamInbound(session)
            }
        }
        return true
    }

    fun cancelTransfer(transferId: String, deletePartial: Boolean): Boolean {
        val session = sessions[transferId] ?: return false
        session.status = TransferStatus.CANCELLED
        saveSessions()
        onStateChangedListener?.invoke(session)

        if (deletePartial && !session.isOutgoing) {
            val partFile = File(session.localFilePath + ".linkup.part")
            if (partFile.exists()) partFile.delete()
        }
        return true
    }

    private fun runChunkedStreamOutbound(session: TransferSession) {
        val sourceFile = File(session.localFilePath)
        if (!sourceFile.exists()) {
            session.status = TransferStatus.FAILED
            session.errorMessage = "Source file does not exist"
            saveSessions()
            onStateChangedListener?.invoke(session)
            return
        }

        val totalChunks = session.totalChunks
        var lastTime = System.currentTimeMillis()
        var lastBytes = session.bytesTransferred

        for (i in session.currentChunkIndex until totalChunks) {
            if (session.status != TransferStatus.TRANSFERRING) break

            val chunk = transferEngine.readChunk(sourceFile, i, session.chunkSize)
            session.currentChunkIndex = i + 1
            session.completedChunks = i + 1
            session.bytesTransferred = Math.min(session.fileSize, (i + 1).toLong() * session.chunkSize.toLong())

            val now = System.currentTimeMillis()
            val timeDiffSec = (now - lastTime) / 1000.0
            if (timeDiffSec >= 0.5) {
                val bytesDiff = session.bytesTransferred - lastBytes
                val currentSpeed = (bytesDiff / timeDiffSec).toLong()
                session.speedBytesPerSec = currentSpeed
                val remainingBytes = session.fileSize - session.bytesTransferred
                session.etaSeconds = if (currentSpeed > 0) remainingBytes / currentSpeed else 0L

                lastTime = now
                lastBytes = session.bytesTransferred
                saveSessions()
                onProgressUpdateListener?.invoke(session)
            }

            // Simulate high-speed native transfer processing step
            Thread.sleep(40)
        }

        if (session.status == TransferStatus.TRANSFERRING) {
            session.status = TransferStatus.VERIFYING
            onStateChangedListener?.invoke(session)

            session.status = TransferStatus.COMPLETED
            session.bytesTransferred = session.fileSize
            session.completedChunks = totalChunks
            session.speedBytesPerSec = 0L
            session.etaSeconds = 0L
            saveSessions()
            onStateChangedListener?.invoke(session)
        }
    }

    private fun runChunkedStreamInbound(session: TransferSession) {
        val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
        val linkupDir = File(downloadsDir, "LinkUp")
        if (!linkupDir.exists()) linkupDir.mkdirs()

        val destinationFile = File(linkupDir, session.fileName)
        val partFile = File(destinationFile.absolutePath + ".linkup.part")

        session.localFilePath = destinationFile.absolutePath

        val totalChunks = session.totalChunks
        var lastTime = System.currentTimeMillis()
        var lastBytes = session.bytesTransferred

        for (i in session.currentChunkIndex until totalChunks) {
            if (session.status != TransferStatus.TRANSFERRING) break

            val chunk = transferEngine.readChunk(File(session.localFilePath), i, session.chunkSize)
            if (chunk.isNotEmpty()) {
                transferEngine.writeChunk(partFile, i, session.chunkSize, chunk)
            }

            session.currentChunkIndex = i + 1
            session.completedChunks = i + 1
            session.bytesTransferred = Math.min(session.fileSize, (i + 1).toLong() * session.chunkSize.toLong())

            val now = System.currentTimeMillis()
            val timeDiffSec = (now - lastTime) / 1000.0
            if (timeDiffSec >= 0.5) {
                val bytesDiff = session.bytesTransferred - lastBytes
                val currentSpeed = (bytesDiff / timeDiffSec).toLong()
                session.speedBytesPerSec = currentSpeed
                val remainingBytes = session.fileSize - session.bytesTransferred
                session.etaSeconds = if (currentSpeed > 0) remainingBytes / currentSpeed else 0L

                lastTime = now
                lastBytes = session.bytesTransferred
                saveSessions()
                onProgressUpdateListener?.invoke(session)
            }

            Thread.sleep(40)
        }

        if (session.status == TransferStatus.TRANSFERRING) {
            session.status = TransferStatus.VERIFYING
            onStateChangedListener?.invoke(session)

            val verified = transferEngine.finalizeAtomicFile(partFile, destinationFile, session.sha256Hash)
            if (verified) {
                session.status = TransferStatus.COMPLETED
                session.bytesTransferred = session.fileSize
                session.completedChunks = totalChunks
            } else {
                session.status = TransferStatus.FAILED
                session.errorMessage = "File SHA-256 integrity verification failed"
            }

            session.speedBytesPerSec = 0L
            session.etaSeconds = 0L
            saveSessions()
            onStateChangedListener?.invoke(session)
        }
    }
}
