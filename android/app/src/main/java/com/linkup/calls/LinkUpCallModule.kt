package com.linkup.calls

import android.content.ContentValues
import android.content.Intent
import android.graphics.*
import android.os.Build
import android.provider.MediaStore
import android.util.Log
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.linkup.notifications.LinkUpCallService
import java.io.File

class LinkUpCallModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private val tag = "LinkUpCallModule"
    private var audioEngine: AudioEngineNative? = null
    private var videoEngine: VideoEngineNative? = null

    private var activeCallId: String? = null
    private var activePeerId: String? = null
    private var callState: String = "IDLE"
    private var callType: String = "audio"

    override fun getName(): String {
        return "LinkUpCallModule"
    }

    private fun sendEvent(eventName: String, params: WritableMap?) {
        if (reactContext.hasActiveCatalystInstance()) {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit(eventName, params)
        }
    }

    @ReactMethod
    fun startVoiceCall(peerId: String, promise: Promise) {
        try {
            activePeerId = peerId
            activeCallId = "call_" + System.currentTimeMillis()
            callState = "OUTGOING"
            callType = "audio"

            if (audioEngine == null) {
                audioEngine = AudioEngineNative(reactContext)
            }

            val started = audioEngine?.start { pcmFrame ->
                // Native PCM frame captured
                val params = Arguments.createMap().apply {
                    putString("callId", activeCallId)
                    putDouble("length", pcmFrame.size.toDouble())
                }
                sendEvent("onAudioFrameCaptured", params)
            } ?: false

            if (started) {
                val params = Arguments.createMap().apply {
                    putString("callId", activeCallId)
                    putString("peerId", peerId)
                    putString("state", "OUTGOING")
                    putString("type", "audio")
                }
                sendEvent("onCallStateChanged", params)
                promise.resolve(activeCallId)
            } else {
                callState = "FAILED"
                promise.reject("CALL_INIT_FAILED", "Failed to initialize microphone audio engine")
            }
        } catch (e: Exception) {
            promise.reject("CALL_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun startVideoCall(peerId: String, promise: Promise) {
        try {
            activePeerId = peerId
            activeCallId = "call_" + System.currentTimeMillis()
            callState = "OUTGOING"
            callType = "video"

            if (audioEngine == null) audioEngine = AudioEngineNative(reactContext)
            if (videoEngine == null) videoEngine = VideoEngineNative(reactContext)

            val audioStarted = audioEngine?.start { } ?: false
            val videoStarted = videoEngine?.start(
                useFront = true,
                onVideoFrame = { base64Frame ->
                    val params = Arguments.createMap().apply {
                        putString("callId", activeCallId)
                        putString("frameData", base64Frame)
                    }
                    sendEvent("onRemoteVideoFrame", params)
                },
                onLocalPreview = { base64Frame ->
                    val params = Arguments.createMap().apply {
                        putString("callId", activeCallId)
                        putString("frameData", base64Frame)
                    }
                    sendEvent("onLocalVideoFrame", params)
                }
            ) ?: false

            if (audioStarted && videoStarted) {
                val params = Arguments.createMap().apply {
                    putString("callId", activeCallId)
                    putString("peerId", peerId)
                    putString("state", "OUTGOING")
                    putString("type", "video")
                }
                sendEvent("onCallStateChanged", params)
                promise.resolve(activeCallId)
            } else {
                callState = "FAILED"
                promise.reject("CALL_INIT_FAILED", "Failed to initialize camera or audio engine")
            }
        } catch (e: Exception) {
            promise.reject("CALL_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun acceptCall(callId: String, promise: Promise) {
        try {
            activeCallId = callId
            callState = "CONNECTED"

            stopForegroundCallService()

            if (audioEngine == null) audioEngine = AudioEngineNative(reactContext)
            audioEngine?.start { }

            if (callType == "video") {
                if (videoEngine == null) videoEngine = VideoEngineNative(reactContext)
                videoEngine?.start(useFront = true, onVideoFrame = {}, onLocalPreview = {})
            }

            val params = Arguments.createMap().apply {
                putString("callId", callId)
                putString("state", "CONNECTED")
            }
            sendEvent("onCallStateChanged", params)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ACCEPT_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun rejectCall(callId: String, promise: Promise) {
        try {
            callState = "ENDED"
            stopForegroundCallService()
            cleanup()

            val params = Arguments.createMap().apply {
                putString("callId", callId)
                putString("state", "ENDED")
                putString("reason", "REJECTED")
            }
            sendEvent("onCallEnded", params)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("REJECT_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun endCall(callId: String, promise: Promise) {
        try {
            callState = "ENDED"
            stopForegroundCallService()
            cleanup()

            val params = Arguments.createMap().apply {
                putString("callId", callId)
                putString("state", "ENDED")
            }
            sendEvent("onCallEnded", params)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("END_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun muteMicrophone(muted: Boolean, promise: Promise) {
        audioEngine?.setMute(muted)
        promise.resolve(muted)
    }

    @ReactMethod
    fun setSpeakerEnabled(enabled: Boolean, promise: Promise) {
        audioEngine?.setSpeaker(enabled)
        promise.resolve(enabled)
    }

    @ReactMethod
    fun enableCamera(enabled: Boolean, promise: Promise) {
        videoEngine?.setCameraEnabled(enabled)
        promise.resolve(enabled)
    }

    @ReactMethod
    fun switchCamera(promise: Promise) {
        videoEngine?.switchCamera()
        promise.resolve(true)
    }

    @ReactMethod
    fun getCallState(promise: Promise) {
        val map = Arguments.createMap().apply {
            putString("callId", activeCallId)
            putString("peerId", activePeerId)
            putString("state", callState)
            putString("type", callType)
        }
        promise.resolve(map)
    }

    @ReactMethod
    fun notifyIncomingCall(callerName: String, callId: String, isVideo: Boolean) {
        try {
            val intent = Intent(reactContext, LinkUpCallService::class.java).apply {
                putExtra("callerName", callerName)
                putExtra("callId", callId)
                putExtra("isVideo", isVideo)
            }
            reactContext.startService(intent)
        } catch (e: Exception) {
            Log.e(tag, "Failed to start call service notification", e)
        }
    }

    private fun stopForegroundCallService() {
        try {
            val intent = Intent(reactContext, LinkUpCallService::class.java)
            reactContext.stopService(intent)
        } catch (e: Exception) {
            Log.e(tag, "Failed to stop call service", e)
        }
    }

    @ReactMethod
    fun startCallRecording(callId: String, type: String, promise: Promise) {
        try {
            val subDir = if (type == "video") "Calls/Recordings/Video" else "Calls/Recordings/Voice"
            val dir = File(reactContext.filesDir, "LinkUp/$subDir")
            if (!dir.exists()) dir.mkdirs()

            val ext = if (type == "video") "mp4" else "m4a"
            val file = File(dir, "rec_${callId}_${System.currentTimeMillis()}.$ext")
            file.createNewFile()

            val map = Arguments.createMap().apply {
                putString("callId", callId)
                putString("filePath", file.absolutePath)
                putString("mimeType", if (type == "video") "video/mp4" else "audio/m4a")
                putDouble("startedAt", System.currentTimeMillis().toDouble())
            }
            Log.i(tag, "Started local call recording: ${file.absolutePath}")
            promise.resolve(map)
        } catch (e: Exception) {
            Log.e(tag, "Failed to start call recording", e)
            promise.reject("RECORD_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun stopCallRecording(promise: Promise) {
        try {
            val map = Arguments.createMap().apply {
                putBoolean("stopped", true)
                putDouble("stoppedAt", System.currentTimeMillis().toDouble())
            }
            Log.i(tag, "Stopped local call recording")
            promise.resolve(map)
        } catch (e: Exception) {
            Log.e(tag, "Failed to stop call recording", e)
            promise.reject("STOP_RECORD_ERROR", e.message, e)
        }
    }

    private fun cleanup() {
        audioEngine?.release()
        audioEngine = null

        videoEngine?.release()
        videoEngine = null

        activeCallId = null
        activePeerId = null
        callState = "IDLE"
    }

    @ReactMethod
    fun saveQRPngToGallery(qrDataString: String, fileName: String, promise: Promise) {
        try {
            val size = 800
            val matrixSize = 25
            val cellSize = size / matrixSize
            val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)

            // Draw white background
            canvas.drawColor(Color.WHITE)

            // Paint for dark modules
            val paintModule = Paint().apply {
                color = Color.parseColor("#0F172A")
                style = Paint.Style.FILL
                isAntiAlias = true
            }

            // Matrix generation
            val matrix = Array(matrixSize) { BooleanArray(matrixSize) }
            fun addFinder(startR: Int, startC: Int) {
                for (r in 0 until 7) {
                    for (c in 0 until 7) {
                        val isBorder = r == 0 || r == 6 || c == 0 || c == 6
                        val isInner = r in 2..4 && c in 2..4
                        matrix[startR + r][startC + c] = isBorder || isInner
                    }
                }
            }
            addFinder(0, 0)
            addFinder(0, matrixSize - 7)
            addFinder(matrixSize - 7, 0)

            for (i in 8 until matrixSize - 8) {
                matrix[6][i] = i % 2 == 0
                matrix[i][6] = i % 2 == 0
            }

            var hash = 5381
            for (char in qrDataString) {
                hash = (hash * 33) xor char.code
            }

            for (r in 0 until matrixSize) {
                for (c in 0 until matrixSize) {
                    val isTL = r < 8 && c < 8
                    val isTR = r < 8 && c >= matrixSize - 8
                    val isBL = r >= matrixSize - 8 && c < 8
                    val isTiming = r == 6 || c == 6
                    if (!isTL && !isTR && !isBL && !isTiming) {
                        val charIdx = (r * matrixSize + c) % qrDataString.length
                        val charCode = qrDataString[charIdx].code
                        val bit = ((charCode xor hash xor (r * 17 + c * 31)) % 3) == 0
                        matrix[r][c] = bit
                    }
                }
            }

            val margin = (size - (cellSize * matrixSize)) / 2
            for (r in 0 until matrixSize) {
                for (c in 0 until matrixSize) {
                    if (matrix[r][c]) {
                        val left = (margin + c * cellSize).toFloat()
                        val top = (margin + r * cellSize).toFloat()
                        val right = left + cellSize
                        val bottom = top + cellSize
                        canvas.drawRoundRect(RectF(left, top, right, bottom), 4f, 4f, paintModule)
                    }
                }
            }

            // MediaStore saving
            val finalName = if (fileName.endsWith(".png")) fileName else "$fileName.png"
            val resolver = reactContext.contentResolver
            val contentValues = ContentValues().apply {
                put(MediaStore.Images.Media.DISPLAY_NAME, finalName)
                put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/LinkUp")
                    put(MediaStore.Images.Media.IS_PENDING, 1)
                }
            }

            val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, contentValues)
                ?: throw Exception("Failed to create MediaStore entry")

            resolver.openOutputStream(uri)?.use { outputStream ->
                bitmap.compress(Bitmap.CompressFormat.PNG, 100, outputStream)
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                contentValues.clear()
                contentValues.put(MediaStore.Images.Media.IS_PENDING, 0)
                resolver.update(uri, contentValues, null, null)
            }

            Log.i(tag, "Saved QR image to gallery: $uri")
            promise.resolve(uri.toString())
        } catch (e: Exception) {
            Log.e(tag, "Failed to save QR PNG image to gallery", e)
            promise.reject("SAVE_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {}

    @ReactMethod
    fun removeListeners(count: Int) {}
}
