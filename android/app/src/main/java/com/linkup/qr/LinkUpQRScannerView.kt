package com.linkup.qr

import android.content.Context
import android.graphics.ImageFormat
import android.graphics.SurfaceTexture
import android.hardware.camera2.*
import android.media.ImageReader
import android.os.Handler
import android.os.HandlerThread
import android.util.Log
import android.view.Surface
import android.view.TextureView
import android.widget.FrameLayout
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.uimanager.events.RCTEventEmitter
import com.google.zxing.BinaryBitmap
import com.google.zxing.MultiFormatReader
import com.google.zxing.NotFoundException
import com.google.zxing.PlanarYUVLuminanceSource
import com.google.zxing.common.HybridBinarizer

class LinkUpQRScannerView(private val reactContext: ReactContext) : FrameLayout(reactContext), TextureView.SurfaceTextureListener {

    private val tag = "LinkUpQRScannerView"
    private val textureView = TextureView(reactContext)
    private var cameraDevice: CameraDevice? = null
    private var captureSession: CameraCaptureSession? = null
    private var imageReader: ImageReader? = null
    private var captureRequestBuilder: CaptureRequest.Builder? = null

    private var backgroundThread: HandlerThread? = null
    private var backgroundHandler: Handler? = null

    private val qrReader = MultiFormatReader()
    @Volatile private var isScanning = true
    @Volatile private var torchEnabled = false
    @Volatile private var isCameraActive = false

    init {
        textureView.surfaceTextureListener = this
        addView(textureView, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    }

    override fun onSurfaceTextureAvailable(surface: SurfaceTexture, width: Int, height: Int) {
        startCamera()
    }

    override fun onSurfaceTextureSizeChanged(surface: SurfaceTexture, width: Int, height: Int) {}

    override fun onSurfaceTextureDestroyed(surface: SurfaceTexture): Boolean {
        stopCamera()
        return true
    }

    override fun onSurfaceTextureUpdated(surface: SurfaceTexture) {}

    fun setTorch(enable: Boolean) {
        torchEnabled = enable
        if (captureSession != null && captureRequestBuilder != null) {
            try {
                captureRequestBuilder?.set(
                    CaptureRequest.FLASH_MODE,
                    if (enable) CaptureRequest.FLASH_MODE_TORCH else CaptureRequest.FLASH_MODE_OFF
                )
                captureSession?.setRepeatingRequest(captureRequestBuilder!!.build(), null, backgroundHandler)
            } catch (e: Exception) {
                Log.e(tag, "Failed to toggle torch mode", e)
            }
        }
    }

    fun setScannerActive(active: Boolean) {
        isScanning = active
        if (active && !isCameraActive && textureView.isAvailable) {
            startCamera()
        } else if (!active && isCameraActive) {
            stopCamera()
        }
    }

    private fun startCamera() {
        if (isCameraActive) return
        startBackgroundThread()

        try {
            val manager = reactContext.getSystemService(Context.CAMERA_SERVICE) as CameraManager
            val cameraId = manager.cameraIdList.firstOrNull { id ->
                val characteristics = manager.getCameraCharacteristics(id)
                val facing = characteristics.get(CameraCharacteristics.LENS_FACING)
                facing == CameraCharacteristics.LENS_FACING_BACK
            } ?: manager.cameraIdList.firstOrNull()

            if (cameraId == null) {
                emitError("No suitable camera found on device")
                return
            }

            imageReader = ImageReader.newInstance(640, 480, ImageFormat.YUV_420_888, 2)
            imageReader?.setOnImageAvailableListener({ reader ->
                val image = reader.acquireNextImage() ?: return@setOnImageAvailableListener
                try {
                    if (isScanning) {
                        val planes = image.planes
                        val yBuffer = planes[0].buffer
                        val ySize = yBuffer.remaining()
                        val yBytes = ByteArray(ySize)
                        yBuffer.get(yBytes)

                        val source = PlanarYUVLuminanceSource(
                            yBytes, image.width, image.height,
                            0, 0, image.width, image.height, false
                        )
                        val bitmap = BinaryBitmap(HybridBinarizer(source))

                        try {
                            val result = qrReader.decode(bitmap)
                            if (result != null && result.text != null && result.text.isNotEmpty()) {
                                isScanning = false // Lock immediately to prevent duplicate scans
                                val event = Arguments.createMap().apply {
                                    putString("qrData", result.text)
                                }
                                reactContext
                                    .getJSModule(RCTEventEmitter::class.java)
                                    .receiveEvent(id, "onQRScanned", event)
                            }
                        } catch (e: NotFoundException) {
                            // Expected when no QR in frame
                        } catch (e: Exception) {
                            Log.e(tag, "ZXing decoding exception", e)
                        }
                    }
                } catch (e: Exception) {
                    Log.e(tag, "Frame capture exception", e)
                } finally {
                    image.close()
                }
            }, backgroundHandler)

            manager.openCamera(cameraId, object : CameraDevice.StateCallback() {
                override fun onOpened(camera: CameraDevice) {
                    cameraDevice = camera
                    createPreviewSession()
                }

                override fun onDisconnected(camera: CameraDevice) {
                    camera.close()
                    cameraDevice = null
                    isCameraActive = false
                }

                override fun onError(camera: CameraDevice, error: Int) {
                    camera.close()
                    cameraDevice = null
                    isCameraActive = false
                    emitError("Camera open error code: $error")
                }
            }, backgroundHandler)

            isCameraActive = true
            Log.i(tag, "Camera2 QR scanner session started successfully")
        } catch (e: SecurityException) {
            emitError("Camera permission denied")
            stopBackgroundThread()
        } catch (e: Exception) {
            emitError("Camera start exception: ${e.message}")
            stopBackgroundThread()
        }
    }

    private fun createPreviewSession() {
        val camera = cameraDevice ?: return
        val surfaceTexture = textureView.surfaceTexture ?: return
        surfaceTexture.setDefaultBufferSize(640, 480)

        val previewSurface = Surface(surfaceTexture)
        val readerSurface = imageReader?.surface ?: return

        try {
            captureRequestBuilder = camera.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW).apply {
                addTarget(previewSurface)
                addTarget(readerSurface)
                set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_PICTURE)
                if (torchEnabled) {
                    set(CaptureRequest.FLASH_MODE, CaptureRequest.FLASH_MODE_TORCH)
                }
            }

            camera.createCaptureSession(listOf(previewSurface, readerSurface), object : CameraCaptureSession.StateCallback() {
                override fun onConfigured(session: CameraCaptureSession) {
                    captureSession = session
                    try {
                        session.setRepeatingRequest(captureRequestBuilder!!.build(), null, backgroundHandler)
                    } catch (e: Exception) {
                        Log.e(tag, "Failed to start repeating preview request", e)
                    }
                }

                override fun onConfigureFailed(session: CameraCaptureSession) {
                    emitError("Capture session configuration failed")
                }
            }, backgroundHandler)
        } catch (e: Exception) {
            Log.e(tag, "Error creating capture session", e)
        }
    }

    private fun emitError(msg: String) {
        val event = Arguments.createMap().apply {
            putString("error", msg)
        }
        reactContext
            .getJSModule(RCTEventEmitter::class.java)
            .receiveEvent(id, "onCameraError", event)
    }

    private fun stopCamera() {
        isCameraActive = false
        try {
            captureSession?.close()
            captureSession = null

            cameraDevice?.close()
            cameraDevice = null

            imageReader?.close()
            imageReader = null
        } catch (e: Exception) {
            Log.e(tag, "Error stopping camera session", e)
        }
        stopBackgroundThread()
    }

    private fun startBackgroundThread() {
        if (backgroundThread == null) {
            backgroundThread = HandlerThread("LinkUpQRScanThread").apply { start() }
            backgroundHandler = Handler(backgroundThread!!.looper)
        }
    }

    private fun stopBackgroundThread() {
        backgroundThread?.quitSafely()
        try {
            backgroundThread?.join()
            backgroundThread = null
            backgroundHandler = null
        } catch (e: Exception) {
            Log.e(tag, "Error stopping background thread", e)
        }
    }

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        stopCamera()
    }
}
