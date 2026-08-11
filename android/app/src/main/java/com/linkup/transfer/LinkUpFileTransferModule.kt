package com.linkup.transfer

import android.content.Intent
import android.util.Log
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule

class LinkUpFileTransferModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val tag = "LinkUpFileTransferModule"
    private val manager = TransferManager(reactContext)

    init {
        manager.onProgressUpdateListener = { session ->
            val map = session.toWritableMap()
            sendEvent("onTransferProgress", map)
            updateForegroundService(session)
        }

        manager.onStateChangedListener = { session ->
            val map = session.toWritableMap()
            sendEvent("onTransferStateChanged", map)
            updateForegroundService(session)
        }

        manager.onIncomingOfferListener = { session ->
            val map = session.toWritableMap()
            sendEvent("onIncomingTransferOffer", map)
        }
    }

    override fun getName(): String = "LinkUpFileTransferModule"

    private fun sendEvent(eventName: String, params: WritableMap?) {
        if (reactContext.hasActiveCatalystInstance()) {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit(eventName, params)
        }
    }

    private fun updateForegroundService(session: TransferSession) {
        try {
            if (session.status == TransferStatus.TRANSFERRING || session.status == TransferStatus.PREPARING) {
                val speedMb = session.speedBytesPerSec.toDouble() / (1024.0 * 1024.0)
                val intent = Intent(reactContext, LinkUpTransferService::class.java).apply {
                    putExtra("fileName", session.fileName)
                    putExtra("bytesTransferred", session.bytesTransferred)
                    putExtra("totalBytes", session.fileSize)
                    putExtra("speedMb", speedMb)
                }
                if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                    reactContext.startForegroundService(intent)
                } else {
                    reactContext.startService(intent)
                }
            } else if (session.status == TransferStatus.COMPLETED || session.status == TransferStatus.FAILED || session.status == TransferStatus.CANCELLED) {
                val intent = Intent(reactContext, LinkUpTransferService::class.java)
                reactContext.stopService(intent)
            }
        } catch (e: Exception) {
            Log.e(tag, "Failed to update transfer foreground service", e)
        }
    }

    @ReactMethod
    fun startTransfer(
        peerId: String,
        filePath: String,
        fileName: String,
        fileSize: Double,
        mimeType: String,
        promise: Promise
    ) {
        try {
            val session = manager.startOutboundTransfer(peerId, filePath, fileName, fileSize.toLong(), mimeType)
            promise.resolve(session.toWritableMap())
        } catch (e: Exception) {
            promise.reject("TRANSFER_START_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun acceptTransfer(transferId: String, promise: Promise) {
        val success = manager.acceptIncomingTransfer(transferId)
        promise.resolve(success)
    }

    @ReactMethod
    fun rejectTransfer(transferId: String, promise: Promise) {
        val success = manager.cancelTransfer(transferId, true)
        promise.resolve(success)
    }

    @ReactMethod
    fun pauseTransfer(transferId: String, promise: Promise) {
        val success = manager.pauseTransfer(transferId)
        promise.resolve(success)
    }

    @ReactMethod
    fun resumeTransfer(transferId: String, promise: Promise) {
        val success = manager.resumeTransfer(transferId)
        promise.resolve(success)
    }

    @ReactMethod
    fun cancelTransfer(transferId: String, deletePartial: Boolean, promise: Promise) {
        val success = manager.cancelTransfer(transferId, deletePartial)
        promise.resolve(success)
    }

    @ReactMethod
    fun getTransferState(transferId: String, promise: Promise) {
        val session = manager.getSession(transferId)
        if (session != null) {
            promise.resolve(session.toWritableMap())
        } else {
            promise.resolve(null)
        }
    }

    @ReactMethod
    fun getAllTransfers(promise: Promise) {
        val list = manager.getAllSessions()
        val array = Arguments.createArray()
        list.forEach { array.pushMap(it.toWritableMap()) }
        promise.resolve(array)
    }

    @ReactMethod
    fun checkAvailableStorage(requiredBytes: Double, promise: Promise) {
        val available = manager.checkAvailableStorage(requiredBytes.toLong())
        promise.resolve(available)
    }

    @ReactMethod
    fun addListener(eventName: String) {}

    @ReactMethod
    fun removeListeners(count: Int) {}
}
