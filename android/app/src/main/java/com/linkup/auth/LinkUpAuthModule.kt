package com.linkup.auth

import android.os.Build
import android.view.WindowManager
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

class LinkUpAuthModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String {
        return "LinkUpAuthModule"
    }

    @ReactMethod
    fun canAuthenticateBiometric(promise: Promise) {
        try {
            val biometricManager = BiometricManager.from(reactContext)
            val authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG or
                    BiometricManager.Authenticators.BIOMETRIC_WEAK or
                    BiometricManager.Authenticators.DEVICE_CREDENTIAL

            val result = biometricManager.canAuthenticate(authenticators)
            val map = Arguments.createMap()

            when (result) {
                BiometricManager.BIOMETRIC_SUCCESS -> {
                    map.putBoolean("available", true)
                    map.putString("status", "SUCCESS")
                }
                BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE -> {
                    map.putBoolean("available", false)
                    map.putString("status", "NO_HARDWARE")
                }
                BiometricManager.BIOMETRIC_ERROR_HW_UNAVAILABLE -> {
                    map.putBoolean("available", false)
                    map.putString("status", "HW_UNAVAILABLE")
                }
                BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> {
                    map.putBoolean("available", false)
                    map.putString("status", "NONE_ENROLLED")
                }
                else -> {
                    map.putBoolean("available", false)
                    map.putString("status", "UNSUPPORTED")
                }
            }
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("BIOMETRIC_CHECK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun authenticateWithBiometric(title: String, subtitle: String, promise: Promise) {
        UiThreadUtil.runOnUiThread {
            try {
                val activity = reactContext.currentActivity as? FragmentActivity
                if (activity == null) {
                    promise.reject("NO_ACTIVITY", "Current activity is null or not a FragmentActivity")
                    return@runOnUiThread
                }

                val executor = ContextCompat.getMainExecutor(activity)
                val callback = object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        promise.resolve("SUCCESS")
                    }

                    override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                        if (errorCode == BiometricPrompt.ERROR_USER_CANCELED ||
                            errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON
                        ) {
                            promise.resolve("CANCELLED")
                        } else {
                            promise.reject("AUTH_ERROR_$errorCode", errString.toString())
                        }
                    }

                    override fun onAuthenticationFailed() {
                        // System prompt manages failed attempts and retry counts automatically
                    }
                }

                val biometricPrompt = BiometricPrompt(activity, executor, callback)
                val authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG or
                        BiometricManager.Authenticators.BIOMETRIC_WEAK or
                        BiometricManager.Authenticators.DEVICE_CREDENTIAL

                val promptInfo = BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title)
                    .setSubtitle(subtitle)
                    .setAllowedAuthenticators(authenticators)
                    .build()

                biometricPrompt.authenticate(promptInfo)
            } catch (e: Exception) {
                promise.reject("BIOMETRIC_PROMPT_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun setSecureWindowFlag(enable: Boolean, promise: Promise) {
        UiThreadUtil.runOnUiThread {
            try {
                val activity = reactContext.currentActivity
                if (activity != null) {
                    if (enable) {
                        activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
                    } else {
                        activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
                    }
                    promise.resolve(true)
                } else {
                    promise.resolve(false)
                }
            } catch (e: Exception) {
                promise.reject("WINDOW_FLAG_ERROR", e.message, e)
            }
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
