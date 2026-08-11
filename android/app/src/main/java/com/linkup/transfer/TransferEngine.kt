package com.linkup.transfer

import android.util.Log
import java.io.*
import java.nio.channels.FileChannel
import java.security.MessageDigest
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

class TransferEngine {

    private val tag = "TransferEngine"
    private val defaultChunkSize = 4 * 1024 * 1024 // 4 MB

    fun computeSHA256(file: File, progressCallback: ((Long, Long) -> Unit)? = null): String {
        val digest = MessageDigest.getInstance("SHA-256")
        val totalBytes = file.length()
        var readBytes = 0L
        val buffer = ByteArray(64 * 1024)

        FileInputStream(file).use { inputStream ->
            var bytesRead: Int
            while (inputStream.read(buffer).also { bytesRead = it } != -1) {
                digest.update(buffer, 0, bytesRead)
                readBytes += bytesRead
                progressCallback?.invoke(readBytes, totalBytes)
            }
        }

        val hashBytes = digest.digest()
        val hexString = StringBuilder()
        for (b in hashBytes) {
            val hex = Integer.toHexString(0xff and b.toInt())
            if (hex.length == 1) hexString.append('0')
            hexString.append(hex)
        }
        return hexString.toString()
    }

    fun readChunk(file: File, chunkIndex: Int, chunkSize: Int = defaultChunkSize): ByteArray {
        val offset = chunkIndex.toLong() * chunkSize.toLong()
        val fileLength = file.length()
        if (offset >= fileLength) return ByteArray(0)

        val remaining = fileLength - offset
        val bytesToRead = Math.min(chunkSize.toLong(), remaining).toInt()
        val chunkData = ByteArray(bytesToRead)

        RandomAccessFile(file, "r").use { raf ->
            raf.seek(offset)
            raf.readFully(chunkData)
        }
        return chunkData
    }

    fun writeChunk(partFile: File, chunkIndex: Int, chunkSize: Int = defaultChunkSize, data: ByteArray) {
        val offset = chunkIndex.toLong() * chunkSize.toLong()
        RandomAccessFile(partFile, "rw").use { raf ->
            raf.seek(offset)
            raf.write(data)
        }
    }

    fun encryptChunk(data: ByteArray, secretKeyBytes: ByteArray, nonceBytes: ByteArray): ByteArray {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        val keySpec = SecretKeySpec(secretKeyBytes, "AES")
        val gcmSpec = GCMParameterSpec(128, nonceBytes)
        cipher.init(Cipher.ENCRYPT_MODE, keySpec, gcmSpec)
        return cipher.doFinal(data)
    }

    fun decryptChunk(encryptedData: ByteArray, secretKeyBytes: ByteArray, nonceBytes: ByteArray): ByteArray {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        val keySpec = SecretKeySpec(secretKeyBytes, "AES")
        val gcmSpec = GCMParameterSpec(128, nonceBytes)
        cipher.init(Cipher.DECRYPT_MODE, keySpec, gcmSpec)
        return cipher.doFinal(encryptedData)
    }

    fun finalizeAtomicFile(partFile: File, finalFile: File, expectedSHA256: String): Boolean {
        if (!partFile.exists()) return false

        val calculatedHash = computeSHA256(partFile)
        if (expectedSHA256.isNotEmpty() && !calculatedHash.equals(expectedSHA256, ignoreCase = true)) {
            Log.e(tag, "File integrity mismatch! Expected: $expectedSHA256 vs Calculated: $calculatedHash")
            return false
        }

        if (finalFile.exists()) {
            finalFile.delete()
        }

        val success = partFile.renameTo(finalFile)
        if (!success) {
            // Fallback manual stream copy if cross-filesystem rename
            try {
                FileInputStream(partFile).use { input ->
                    FileOutputStream(finalFile).use { output ->
                        input.copyTo(output)
                    }
                }
                partFile.delete()
                return true
            } catch (e: Exception) {
                Log.e(tag, "Manual copy fallback failed", e)
                return false
            }
        }
        return true
    }
}
