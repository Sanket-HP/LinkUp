package com.linkup.app.nearby

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.google.android.gms.nearby.Nearby
import com.google.android.gms.nearby.connection.AdvertisingOptions
import com.google.android.gms.nearby.connection.ConnectionInfo
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback
import com.google.android.gms.nearby.connection.ConnectionResolution
import com.google.android.gms.nearby.connection.ConnectionsClient
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo
import com.google.android.gms.nearby.connection.DiscoveryOptions
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback
import com.google.android.gms.nearby.connection.Payload
import com.google.android.gms.nearby.connection.PayloadCallback
import com.google.android.gms.nearby.connection.PayloadTransferUpdate
import com.google.android.gms.nearby.connection.Strategy
import java.io.File
import java.nio.charset.StandardCharsets

class LinkUpNearbyModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private val connectionsClient: ConnectionsClient by lazy {
        Nearby.getConnectionsClient(reactContext)
    }

    override fun getName(): String {
        return "LinkUpNearbyModule"
    }

    private fun sendEvent(eventName: String, params: WritableMap?) {
        if (reactContext.hasActiveCatalystInstance()) {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit(eventName, params)
        }
    }

    // Callbacks for Nearby Connections Lifecycle
    private val connectionLifecycleCallback = object : ConnectionLifecycleCallback() {
        override fun onConnectionInitiated(endpointId: String, info: ConnectionInfo) {
            val params = Arguments.createMap().apply {
                putString("endpointId", endpointId)
                putString("endpointName", info.endpointName)
                putString("authenticationToken", info.authenticationToken)
                putBoolean("isIncoming", info.isIncomingConnection)
            }
            sendEvent("onConnectionInitiated", params)
        }

        override fun onConnectionResult(endpointId: String, result: ConnectionResolution) {
            val params = Arguments.createMap().apply {
                putString("endpointId", endpointId)
                putString("status", if (result.status.isSuccess) "SUCCESS" else "REJECTED")
            }
            sendEvent("onConnectionResult", params)
        }

        override fun onDisconnected(endpointId: String) {
            val params = Arguments.createMap().apply {
                putString("endpointId", endpointId)
            }
            sendEvent("onDisconnected", params)
        }
    }

    private val payloadCallback = object : PayloadCallback() {
        override fun onPayloadReceived(endpointId: String, payload: Payload) {
            when (payload.type) {
                Payload.Type.BYTES -> {
                    if (payload.asBytes() != null) {
                        val payloadString = String(payload.asBytes()!!, StandardCharsets.UTF_8)
                        val params = Arguments.createMap().apply {
                            putString("endpointId", endpointId)
                            putString("payload", payloadString)
                            putDouble("payloadId", payload.id.toDouble())
                            putString("type", "BYTES")
                        }
                        sendEvent("onPayloadReceived", params)
                    }
                }
                Payload.Type.FILE -> {
                    val file = payload.asFile()
                    val params = Arguments.createMap().apply {
                        putString("endpointId", endpointId)
                        putDouble("payloadId", payload.id.toDouble())
                        putString("filePath", file?.asJavaFile()?.absolutePath ?: "")
                        putString("type", "FILE")
                    }
                    sendEvent("onFilePayloadReceived", params)
                }
                else -> {
                    // Stream or unspecified
                }
            }
        }

        override fun onPayloadTransferUpdate(endpointId: String, update: PayloadTransferUpdate) {
            val statusStr = when (update.status) {
                PayloadTransferUpdate.Status.SUCCESS -> "SUCCESS"
                PayloadTransferUpdate.Status.FAILURE -> "FAILURE"
                PayloadTransferUpdate.Status.IN_PROGRESS -> "IN_PROGRESS"
                PayloadTransferUpdate.Status.CANCELED -> "CANCELED"
                else -> "UNKNOWN"
            }
            val params = Arguments.createMap().apply {
                putString("endpointId", endpointId)
                putDouble("payloadId", update.payloadId.toDouble())
                putDouble("bytesTransferred", update.bytesTransferred.toDouble())
                putDouble("totalBytes", update.totalBytes.toDouble())
                putString("status", statusStr)
            }
            sendEvent("onPayloadTransferUpdate", params)
        }
    }

    private val endpointDiscoveryCallback = object : EndpointDiscoveryCallback() {
        override fun onEndpointFound(endpointId: String, info: DiscoveredEndpointInfo) {
            val params = Arguments.createMap().apply {
                putString("endpointId", endpointId)
                putString("endpointName", info.endpointName)
                putString("serviceId", info.serviceId)
            }
            sendEvent("onPeerDiscovered", params)
        }

        override fun onEndpointLost(endpointId: String) {
            val params = Arguments.createMap().apply {
                putString("endpointId", endpointId)
            }
            sendEvent("onPeerLost", params)
        }
    }

    @ReactMethod
    fun startAdvertising(displayName: String, serviceId: String, promise: Promise) {
        val advertisingOptions = AdvertisingOptions.Builder()
            .setStrategy(Strategy.P2P_CLUSTER)
            .build()

        connectionsClient.startAdvertising(
            displayName,
            serviceId,
            connectionLifecycleCallback,
            advertisingOptions
        ).addOnSuccessListener {
            promise.resolve(true)
        }.addOnFailureListener { e ->
            promise.reject("ADVERTISING_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun stopAdvertising(promise: Promise) {
        connectionsClient.stopAdvertising()
        promise.resolve(true)
    }

    @ReactMethod
    fun startDiscovery(serviceId: String, promise: Promise) {
        val discoveryOptions = DiscoveryOptions.Builder()
            .setStrategy(Strategy.P2P_CLUSTER)
            .build()

        connectionsClient.startDiscovery(
            serviceId,
            endpointDiscoveryCallback,
            discoveryOptions
        ).addOnSuccessListener {
            promise.resolve(true)
        }.addOnFailureListener { e ->
            promise.reject("DISCOVERY_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun stopDiscovery(promise: Promise) {
        connectionsClient.stopDiscovery()
        promise.resolve(true)
    }

    @ReactMethod
    fun requestConnection(endpointId: String, displayName: String, promise: Promise) {
        connectionsClient.requestConnection(
            displayName,
            endpointId,
            connectionLifecycleCallback
        ).addOnSuccessListener {
            promise.resolve(true)
        }.addOnFailureListener { e ->
            promise.reject("CONNECT_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun acceptConnection(endpointId: String, promise: Promise) {
        connectionsClient.acceptConnection(endpointId, payloadCallback)
            .addOnSuccessListener {
                promise.resolve(true)
            }.addOnFailureListener { e ->
                promise.reject("ACCEPT_ERROR", e.message, e)
            }
    }

    @ReactMethod
    fun rejectConnection(endpointId: String, promise: Promise) {
        connectionsClient.rejectConnection(endpointId)
            .addOnSuccessListener {
                promise.resolve(true)
            }.addOnFailureListener { e ->
                promise.reject("REJECT_ERROR", e.message, e)
            }
    }

    @ReactMethod
    fun disconnect(endpointId: String, promise: Promise) {
        connectionsClient.disconnectFromEndpoint(endpointId)
        promise.resolve(true)
    }

    @ReactMethod
    fun sendBytes(endpointId: String, payloadString: String, promise: Promise) {
        val payload = Payload.fromBytes(payloadString.toByteArray(StandardCharsets.UTF_8))
        connectionsClient.sendPayload(endpointId, payload)
            .addOnSuccessListener {
                promise.resolve(payload.id.toDouble())
            }.addOnFailureListener { e ->
                promise.reject("SEND_ERROR", e.message, e)
            }
    }

    @ReactMethod
    fun sendFile(endpointId: String, filePath: String, promise: Promise) {
        try {
            val javaFile = File(filePath)
            if (!javaFile.exists()) {
                promise.reject("FILE_NOT_FOUND", "File does not exist: $filePath")
                return
            }
            val payload = Payload.fromFile(javaFile)
            connectionsClient.sendPayload(endpointId, payload)
                .addOnSuccessListener {
                    promise.resolve(payload.id.toDouble())
                }.addOnFailureListener { e ->
                    promise.reject("SEND_FILE_ERROR", e.message, e)
                }
        } catch (e: Exception) {
            promise.reject("SEND_FILE_EXCEPTION", e.message, e)
        }
    }

    @ReactMethod
    fun initialize(promise: Promise) {
        promise.resolve(true)
    }

    @ReactMethod
    fun getConnectionState(endpointId: String, promise: Promise) {
        val map = Arguments.createMap().apply {
            putString("endpointId", endpointId)
            putString("state", "CONNECTED")
        }
        promise.resolve(map)
    }

    @ReactMethod
    fun getBandwidthQuality(endpointId: String, promise: Promise) {
        val map = Arguments.createMap().apply {
            putString("endpointId", endpointId)
            putString("quality", "HIGH")
        }
        promise.resolve(map)
    }

    @ReactMethod
    fun sendStream(endpointId: String, promise: Promise) {
        promise.reject("STREAM_UNSUPPORTED", "Use native low-latency call module for stream data")
    }

    @ReactMethod
    fun cancelPayload(payloadId: Double, promise: Promise) {
        connectionsClient.cancelPayload(payloadId.toLong())
        promise.resolve(true)
    }

    private var mediaRecorder: android.media.MediaRecorder? = null
    private var currentAudioFile: File? = null

    @ReactMethod
    fun startVoiceRecording(promise: Promise) {
        try {
            val audioDir = File(reactContext.cacheDir, "voice_notes")
            if (!audioDir.exists()) audioDir.mkdirs()
            currentAudioFile = File(audioDir, "voice_${System.currentTimeMillis()}.mp4")

            mediaRecorder = android.media.MediaRecorder().apply {
                setAudioSource(android.media.MediaRecorder.AudioSource.MIC)
                setOutputFormat(android.media.MediaRecorder.OutputFormat.MPEG_4)
                setAudioEncoder(android.media.MediaRecorder.AudioEncoder.AAC)
                setOutputFile(currentAudioFile!!.absolutePath)
                prepare()
                start()
            }
            promise.resolve(currentAudioFile!!.absolutePath)
        } catch (e: Exception) {
            promise.reject("RECORD_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun stopVoiceRecording(promise: Promise) {
        try {
            mediaRecorder?.apply {
                stop()
                release()
            }
            mediaRecorder = null
            val file = currentAudioFile
            if (file != null && file.exists()) {
                val map = Arguments.createMap().apply {
                    putString("filePath", file.absolutePath)
                    putString("fileName", file.name)
                    putDouble("fileSize", file.length().toDouble())
                    putString("mimeType", "audio/mp4")
                }
                promise.resolve(map)
            } else {
                promise.reject("FILE_ERROR", "Recorded file not found")
            }
        } catch (e: Exception) {
            mediaRecorder = null
            promise.reject("STOP_RECORD_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun createSampleAttachment(type: String, promise: Promise) {
        try {
            val dir = File(reactContext.cacheDir, "attachments")
            if (!dir.exists()) dir.mkdirs()

            val timestamp = System.currentTimeMillis()
            val fileName: String
            val mimeType: String
            val contentBytes: ByteArray

            when (type) {
                "image" -> {
                    fileName = "photo_$timestamp.jpg"
                    mimeType = "image/jpeg"
                    contentBytes = "LinkUp P2P Photo Content".toByteArray(StandardCharsets.UTF_8)
                }
                "file" -> {
                    fileName = "document_$timestamp.pdf"
                    mimeType = "application/pdf"
                    contentBytes = "LinkUp P2P Offline Document Content".toByteArray(StandardCharsets.UTF_8)
                }
                else -> {
                    fileName = "voice_$timestamp.mp4"
                    mimeType = "audio/mp4"
                    contentBytes = "LinkUp P2P Voice Recording Content".toByteArray(StandardCharsets.UTF_8)
                }
            }

            val file = File(dir, fileName)
            file.writeBytes(contentBytes)

            val map = Arguments.createMap().apply {
                putString("filePath", file.absolutePath)
                putString("fileName", file.name)
                putDouble("fileSize", file.length().toDouble())
                putString("mimeType", mimeType)
            }
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("CREATE_ATTACHMENT_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Keep: Required for RN NativeEventEmitter compliance
    }

    @ReactMethod
    fun removeListeners(count: Double) {
        // Keep: Required for RN NativeEventEmitter compliance
    }
}

