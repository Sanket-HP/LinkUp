package com.linkup.notifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import androidx.core.app.NotificationCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class LinkUpNotificationModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String {
        return "LinkUpNotificationModule"
    }

    @ReactMethod
    fun createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = reactContext.getSystemService(
                Context.NOTIFICATION_SERVICE
            ) as NotificationManager

            val msgChannel = NotificationChannel(
                "messages",
                "LinkUp Messages",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Incoming offline P2P encrypted text & media messages"
            }

            val callChannel = NotificationChannel(
                "calls",
                "LinkUp Calls",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Incoming real-time P2P voice & video call alerts"
            }

            manager.createNotificationChannel(msgChannel)
            manager.createNotificationChannel(callChannel)
        }
    }

    @ReactMethod
    fun showNotification(title: String, body: String, promise: Promise) {
        try {
            createNotificationChannels()
            val manager = reactContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val notificationId = (System.currentTimeMillis() % 10000).toInt()

            val builder = NotificationCompat.Builder(reactContext, "messages")
                .setSmallIcon(android.R.drawable.stat_notify_chat)
                .setContentTitle(title)
                .setContentText(body)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)

            manager.notify(notificationId, builder.build())
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("NOTIFICATION_ERROR", e.message, e)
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

