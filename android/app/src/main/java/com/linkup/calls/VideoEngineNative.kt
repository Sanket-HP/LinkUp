package com.linkup.calls

import android.content.Context
import android.graphics.ImageFormat
import android.graphics.Rect
import android.graphics.YuvImage
import android.hardware.camera2.*
import android.media.ImageReader
import android.os.Handler
import android.os.HandlerThread
import android.util.Base64
import android.util.Log
import android.util.Size
import android.view.Surface
import java.io.ByteArrayOutputStream
import java.util.concurrent.atomic.AtomicBoolean

class VideoEngineNative(private val context: Context) {

    private val tag = "VideoEngineNative"
    private var cameraDevice: CameraDevice? = null
    private var captureSession: CameraCaptureSession? = null
    private var imageReader: ImageReader? = null

    private var backgroundThread: HandlerThread? = null
    private var backgroundHandler: Handler? = null

    private val isCapturing = AtomicBoolean(false)
    @Volatile private var isCameraEnabledFlag: Boolean = true
    @Volatile private var isFrontCameraFlag: Boolean = true

    private var onVideoFrameCapturedListener: ((String) -> Unit)? = null
    private var onLocalPreviewFrameListener: ((String) -> Unit)? = null

    fun start(
        useFront: Boolean = true,
        onVideoFrame: (String) -> Unit,
        onLocalPreview: ((String) -> Unit)? = null
    ): Boolean {
        if (isCapturing.get()) {
            Log.w(tag, "Video Engine already running")
            return true
        }

        isFrontCameraFlag = useFront
        isCameraEnabledFlag = true
        onVideoFrameCapturedListener = onVideoFrame
        onLocalPreviewFrameListener = onLocalPreview

        startBackgroundThread()

        try {
            val manager = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
            val cameraId = getCameraId(manager, isFrontCameraFlag) ?: getCameraId(manager, !isFrontCameraFlag)

            if (cameraId == null) {
                Log.e(tag, "No suitable camera found")
                stopBackgroundThread()
                return false
            }

            imageReader = ImageReader.newInstance(320, 240, ImageFormat.YUV_420_888, 2)
            imageReader?.setOnImageAvailableListener({ reader ->
                val image = reader.acquireNextImage() ?: return@setOnImageAvailableListener
                try {
                    if (isCapturing.get() && isCameraEnabledFlag) {
                        val jpegBytes = yuv420ToJpeg(image)
                        if (jpegBytes != null && jpegBytes.isNotEmpty()) {
                            val base64Frame = Base64.encodeToString(jpegBytes, Base64.NO_WRAP)
                            onVideoFrameCapturedListener?.invoke(base64Frame)
                            onLocalPreviewFrameListener?.invoke(base64Frame)
                        }
                    }
                } catch (e: Exception) {
                    Log.e(tag, "Error processing camera frame", e)
                } finally {
                    image.close()
                }
            }, backgroundHandler)

            manager.openCamera(cameraId, object : CameraDevice.StateCallback() {
                override fun onOpened(camera: CameraDevice) {
                    cameraDevice = camera
                    createCaptureSession()
                }

                override fun onDisconnected(camera: CameraDevice) {
                    camera.close()
                    cameraDevice = null
                }

                override fun onError(camera: CameraDevice, error: Int) {
                    camera.close()
                    cameraDevice = null
                    Log.e(tag, "Camera open error: $error")
                }
            }, backgroundHandler)

            isCapturing.set(true)
            Log.i(tag, "Native VideoEngine camera session started (Front: $isFrontCameraFlag)")
            return true

        } catch (e: Exception) {
            Log.e(tag, "Failed to start VideoEngineNative", e)
            release()
            return false
        }
    }

    private fun createCaptureSession() {
        val camera = cameraDevice ?: return
        val readerSurface = imageReader?.surface ?: return

        try {
            val requestBuilder = camera.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW).apply {
                addTarget(readerSurface)
                set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_VIDEO)
            }

            camera.createCaptureSession(listOf(readerSurface), object : CameraCaptureSession.StateCallback() {
                override fun onConfigured(session: CameraCaptureSession) {
                    captureSession = session
                    try {
                        session.setRepeatingRequest(requestBuilder.build(), null, backgroundHandler)
                    } catch (e: Exception) {
                        Log.e(tag, "Failed to start repeating capture request", e)
                    }
                }

                override fun onConfigureFailed(session: CameraCaptureSession) {
                    Log.e(tag, "Camera capture session configuration failed")
                }
            }, backgroundHandler)

        } catch (e: Exception) {
            Log.e(tag, "Error creating capture session", e)
        }
    }

    fun switchCamera() {
        if (!isCapturing.get()) return
        val newFront = !isFrontCameraFlag
        releaseCameraOnly()
        start(newFront, onVideoFrameCapturedListener!!, onLocalPreviewFrameListener)
    }

    fun setCameraEnabled(enabled: Boolean) {
        isCameraEnabledFlag = enabled
        Log.i(tag, "VideoEngine camera enabled -> $enabled")
    }

    private fun getCameraId(manager: CameraManager, facingFront: Boolean): String? {
        val desiredFacing = if (facingFront) CameraCharacteristics.LENS_FACING_FRONT else CameraCharacteristics.LENS_FACING_BACK
        for (id in manager.cameraIdList) {
            val characteristics = manager.getCameraCharacteristics(id)
            val facing = characteristics.get(CameraCharacteristics.LENS_FACING)
            if (facing == desiredFacing) return id
        }
        return manager.cameraIdList.firstOrNull()
    }

    private fun yuv420ToJpeg(image: android.media.Image): ByteArray? {
        val planes = image.planes
        val yBuffer = planes[0].buffer
        val uBuffer = planes[1].buffer
        val vBuffer = planes[2].buffer

        val ySize = yBuffer.remaining()
        val uSize = uBuffer.remaining()
        val vSize = vBuffer.remaining()

        val nv21 = ByteArray(ySize + uSize + vSize)
        yBuffer.get(nv21, 0, ySize)
        vBuffer.get(nv21, ySize, vSize)
        uBuffer.get(nv21, ySize + vSize, uSize)

        val yuvImage = YuvImage(nv21, ImageFormat.NV21, image.width, image.height, null)
        val out = ByteArrayOutputStream()
        yuvImage.compressToJpeg(Rect(0, 0, image.width, image.height), 50, out)
        return out.toByteArray()
    }

    private fun startBackgroundThread() {
        backgroundThread = HandlerThread("LinkUpVideoThread").apply { start() }
        backgroundHandler = Handler(backgroundThread!!.looper)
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

    private fun releaseCameraOnly() {
        try {
            captureSession?.close()
            captureSession = null

            cameraDevice?.close()
            cameraDevice = null

            imageReader?.close()
            imageReader = null
        } catch (e: Exception) {
            Log.e(tag, "Error releasing camera resources", e)
        }
    }

    fun release() {
        isCapturing.set(false)
        releaseCameraOnly()
        stopBackgroundThread()
        onVideoFrameCapturedListener = null
        onLocalPreviewFrameListener = null
        Log.i(tag, "Native VideoEngine released cleanly")
    }
}
