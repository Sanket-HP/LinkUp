package com.linkup.storage

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.StatFs
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import java.io.File

class LinkUpStorageModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private var pendingPickerPromise: Promise? = null
    private var pendingPickerType: String = "file"
    private var cameraCapturedFile: File? = null
    private val PICK_FILE_REQUEST_CODE = 48291
    private val CAPTURE_CAMERA_REQUEST_CODE = 48292

    private val activityEventListener: ActivityEventListener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode == PICK_FILE_REQUEST_CODE) {
                val promise = pendingPickerPromise
                pendingPickerPromise = null
                if (promise != null) {
                    if (resultCode == Activity.RESULT_OK && data?.data != null) {
                        val uri = data.data!!
                        processUriAndResolve(uri, pendingPickerType, promise)
                    } else {
                        promise.reject("PICKER_CANCELLED", "User cancelled file picker")
                    }
                }
            } else if (requestCode == CAPTURE_CAMERA_REQUEST_CODE) {
                val promise = pendingPickerPromise
                val file = cameraCapturedFile
                pendingPickerPromise = null
                cameraCapturedFile = null
                if (promise != null) {
                    if (resultCode == Activity.RESULT_OK && file != null && file.exists()) {
                        processFileAndResolve(file, pendingPickerType, promise)
                    } else {
                        promise.reject("CAMERA_CANCELLED", "User cancelled camera capture")
                    }
                }
            }
        }
    }

    init {
        reactContext.addActivityEventListener(activityEventListener)
    }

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

    @ReactMethod
    fun copyContentUriToCache(uriString: String, type: String, promise: Promise) {
        try {
            val context = reactApplicationContext
            val uri = android.net.Uri.parse(uriString)

            var fileName = "file_" + System.currentTimeMillis()
            var fileSize = 0L
            var mimeType = context.contentResolver.getType(uri) ?: "application/octet-stream"

            if (uri.scheme == "content") {
                context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
                    if (cursor.moveToFirst()) {
                        val nameIndex = cursor.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME)
                        val sizeIndex = cursor.getColumnIndex(android.provider.OpenableColumns.SIZE)
                        if (nameIndex != -1) {
                            val name = cursor.getString(nameIndex)
                            if (!name.isNullOrEmpty()) fileName = name
                        }
                        if (sizeIndex != -1 && !cursor.isNull(sizeIndex)) {
                            fileSize = cursor.getLong(sizeIndex)
                        }
                    }
                }
            } else if (uri.scheme == "file") {
                val f = File(uri.path ?: "")
                if (f.exists()) {
                    fileName = f.name
                    fileSize = f.length()
                }
            }

            val subDir = when (type) {
                "image" -> "media/images"
                "video" -> "media/videos"
                "audio" -> "media/audio"
                else -> "media/documents"
            }

            val targetDir = File(context.filesDir, "LinkUp/$subDir")
            if (!targetDir.exists()) targetDir.mkdirs()

            val targetFile = File(targetDir, fileName)
            context.contentResolver.openInputStream(uri)?.use { inputStream ->
                java.io.FileOutputStream(targetFile).use { outputStream ->
                    inputStream.copyTo(outputStream)
                }
            }

            if (fileSize == 0L && targetFile.exists()) {
                fileSize = targetFile.length()
            }

            val resultMap: WritableMap = Arguments.createMap().apply {
                putString("filePath", targetFile.absolutePath)
                putString("fileName", fileName)
                putDouble("fileSize", fileSize.toDouble())
                putString("mimeType", mimeType)
                putString("uri", android.net.Uri.fromFile(targetFile).toString())
            }
            promise.resolve(resultMap)
        } catch (e: Exception) {
            promise.reject("COPY_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun calculateSha256(filePath: String, promise: Promise) {
        try {
            val file = File(filePath)
            if (!file.exists()) {
                promise.reject("FILE_NOT_FOUND", "File does not exist: $filePath")
                return
            }
            val digest = java.security.MessageDigest.getInstance("SHA-256")
            file.inputStream().use { inputStream ->
                val buffer = ByteArray(8192)
                var bytesRead: Int
                while (inputStream.read(buffer).also { bytesRead = it } != -1) {
                    digest.update(buffer, 0, bytesRead)
                }
            }
            val hashBytes = digest.digest()
            val hexString = hashBytes.joinToString("") { "%02x".format(it) }
            promise.resolve(hexString)
        } catch (e: Exception) {
            promise.reject("HASH_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun launchMediaPicker(type: String, promise: Promise) {
        val currentAct = reactApplicationContext.currentActivity
        if (currentAct == null) {
            promise.reject("NO_ACTIVITY", "Current activity unavailable for media picker")
            return
        }

        pendingPickerPromise = promise
        pendingPickerType = type

        if (type == "camera" || type == "camera_photo" || type == "camera_video") {
            try {
                val isVideo = type == "camera_video"
                val action = if (isVideo) android.provider.MediaStore.ACTION_VIDEO_CAPTURE else android.provider.MediaStore.ACTION_IMAGE_CAPTURE
                val intent = Intent(action)

                val subDir = if (isVideo) "media/videos" else "media/images"
                val prefix = if (isVideo) "vid_" else "img_"
                val ext = if (isVideo) ".mp4" else ".jpg"

                val dir = File(reactApplicationContext.filesDir, "LinkUp/$subDir")
                if (!dir.exists()) dir.mkdirs()

                val capturedFile = File(dir, "${prefix}${System.currentTimeMillis()}${ext}")
                cameraCapturedFile = capturedFile

                val photoURI = androidx.core.content.FileProvider.getUriForFile(
                    currentAct,
                    "${currentAct.packageName}.provider",
                    capturedFile
                )

                intent.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, photoURI)
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)

                currentAct.startActivityForResult(intent, CAPTURE_CAMERA_REQUEST_CODE)
            } catch (e: Exception) {
                pendingPickerPromise = null
                cameraCapturedFile = null
                promise.reject("CAMERA_ERROR", e.message, e)
            }
            return
        }

        val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
            val mime = when (type) {
                "image" -> "image/*"
                "video" -> "video/*"
                "audio" -> "audio/*"
                else -> "*/*"
            }
            setType(mime)
            addCategory(Intent.CATEGORY_OPENABLE)
        }

        try {
            currentAct.startActivityForResult(
                Intent.createChooser(intent, "Select Attachment"),
                PICK_FILE_REQUEST_CODE
            )
        } catch (e: Exception) {
            pendingPickerPromise = null
            promise.reject("PICKER_ERROR", e.message, e)
        }
    }

    private fun processFileAndResolve(file: File, type: String, promise: Promise) {
        try {
            val mimeType = if (type == "camera_video") "video/mp4" else "image/jpeg"
            val resultMap: WritableMap = Arguments.createMap().apply {
                putString("filePath", file.absolutePath)
                putString("fileName", file.name)
                putDouble("fileSize", file.length().toDouble())
                putString("mimeType", mimeType)
                putString("uri", Uri.fromFile(file).toString())
            }
            promise.resolve(resultMap)
        } catch (e: Exception) {
            promise.reject("FILE_PROCESS_ERROR", e.message, e)
        }
    }

    private fun processUriAndResolve(uri: Uri, type: String, promise: Promise) {
        try {
            copyContentUriToCache(uri.toString(), type, promise)
        } catch (e: Exception) {
            promise.reject("PROCESS_URI_ERROR", e.message, e)
        }
    }
}
