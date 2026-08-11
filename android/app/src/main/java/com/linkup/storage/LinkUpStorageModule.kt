package com.linkup.storage

import android.os.StatFs
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import java.io.File

class LinkUpStorageModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String {
        return "LinkUpStorageModule"
    }

    private fun isPathInsideLinkUpRoot(target: File): Boolean {
        val baseDir = File(reactApplicationContext.filesDir, "LinkUp").canonicalFile
        val canonicalTarget = target.canonicalFile
        return canonicalTarget.path.startsWith(baseDir.path)
    }

    private fun calculateDirectorySize(dir: File): Long {
        if (!dir.exists()) return 0L
        var totalSize = 0L
        val files = dir.listFiles() ?: return 0L
        for (file in files) {
            totalSize += if (file.isDirectory) {
                calculateDirectorySize(file)
            } else {
                file.length()
            }
        }
        return totalSize
    }

    private fun deleteRecursive(fileOrDirectory: File): Boolean {
        if (!fileOrDirectory.exists()) return true
        if (!isPathInsideLinkUpRoot(fileOrDirectory)) {
            android.util.Log.w("LinkUpStorageModule", "Blocked attempted path traversal deletion: " + fileOrDirectory.path)
            return false
        }
        if (fileOrDirectory.isDirectory) {
            val children = fileOrDirectory.listFiles()
            if (children != null) {
                for (child in children) {
                    deleteRecursive(child)
                }
            }
        }
        return fileOrDirectory.delete()
    }

    @ReactMethod
    fun getStorageRootPath(promise: Promise) {
        try {
            val baseDir = File(reactApplicationContext.filesDir, "LinkUp")
            if (!baseDir.exists()) {
                baseDir.mkdirs()
            }
            promise.resolve(baseDir.absolutePath)
        } catch (e: Exception) {
            promise.reject("STORAGE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun createDirectory(dirPath: String, promise: Promise) {
        try {
            val dir = File(dirPath)
            if (!dir.exists()) {
                dir.mkdirs()
            }
            promise.resolve(dir.exists())
        } catch (e: Exception) {
            promise.reject("STORAGE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun fileExists(filePath: String, promise: Promise) {
        try {
            val file = File(filePath)
            promise.resolve(file.exists())
        } catch (e: Exception) {
            promise.reject("STORAGE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun deleteFile(filePath: String, promise: Promise) {
        try {
            val file = File(filePath)
            if (!isPathInsideLinkUpRoot(file)) {
                promise.reject("PATH_TRAVERSAL_BLOCKED", "Refused file deletion outside LinkUp root: $filePath")
                return
            }
            if (file.exists()) {
                promise.resolve(file.delete())
            } else {
                promise.resolve(true)
            }
        } catch (e: Exception) {
            promise.reject("STORAGE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getAvailableStorageBytes(promise: Promise) {
        try {
            val filesDir = reactApplicationContext.filesDir
            val stat = StatFs(filesDir.absolutePath)
            val availableBytes = stat.availableBytes
            promise.resolve(availableBytes.toDouble())
        } catch (e: Exception) {
            promise.reject("STORAGE_UNAVAILABLE", "Real Android StatFs API unavailable: " + e.message, e)
        }
    }

    @ReactMethod
    fun getDirectorySizeBytes(dirPath: String, promise: Promise) {
        try {
            val dir = File(dirPath)
            val size = calculateDirectorySize(dir)
            promise.resolve(size.toDouble())
        } catch (e: Exception) {
            promise.reject("STORAGE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun deleteDirectoryContents(dirPath: String, promise: Promise) {
        try {
            val dir = File(dirPath)
            if (!isPathInsideLinkUpRoot(dir)) {
                promise.reject("PATH_TRAVERSAL_BLOCKED", "Refused deletion outside LinkUp root directory: $dirPath")
                return
            }
            if (dir.exists() && dir.isDirectory) {
                val children = dir.listFiles()
                if (children != null) {
                    for (child in children) {
                        deleteRecursive(child)
                    }
                }
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("STORAGE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getAppPrivateStorageStats(promise: Promise) {
        try {
            val baseDir = File(reactApplicationContext.filesDir, "LinkUp")
            val dbDir = File(baseDir, "database")
            val imagesDir = File(baseDir, "media/images")
            val videosDir = File(baseDir, "media/videos")
            val audioDir = File(baseDir, "media/audio")
            val docsDir = File(baseDir, "media/documents")
            val transfersDir = File(baseDir, "transfers")
            val cacheDir = File(baseDir, "cache")

            val dbSize = calculateDirectorySize(dbDir)
            val imagesSize = calculateDirectorySize(imagesDir)
            val videosSize = calculateDirectorySize(videosDir)
            val audioSize = calculateDirectorySize(audioDir)
            val docsSize = calculateDirectorySize(docsDir)
            val transfersSize = calculateDirectorySize(transfersDir)
            val cacheSize = calculateDirectorySize(cacheDir)
            val mediaSize = imagesSize + videosSize + audioSize + docsSize
            val totalSize = dbSize + mediaSize + transfersSize + cacheSize

            val stat = StatFs(reactApplicationContext.filesDir.absolutePath)
            val availableBytes = stat.availableBytes

            val map: WritableMap = Arguments.createMap()
            map.putDouble("databaseSizeBytes", dbSize.toDouble())
            map.putDouble("mediaSizeBytes", mediaSize.toDouble())
            map.putDouble("imagesSizeBytes", imagesSize.toDouble())
            map.putDouble("videosSizeBytes", videosSize.toDouble())
            map.putDouble("audioSizeBytes", audioSize.toDouble())
            map.putDouble("documentsSizeBytes", docsSize.toDouble())
            map.putDouble("transfersSizeBytes", transfersSize.toDouble())
            map.putDouble("cacheSizeBytes", cacheSize.toDouble())
            map.putDouble("totalSizeBytes", totalSize.toDouble())
            map.putDouble("availableDeviceBytes", availableBytes.toDouble())

            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("STORAGE_ERROR", e.message, e)
        }
    }
}
