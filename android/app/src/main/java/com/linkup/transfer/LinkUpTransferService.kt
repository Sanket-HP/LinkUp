package com.linkup.transfer

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.linkup.app.R

class LinkUpTransferService : Service() {

    private val channelId = "linkup_file_transfer_channel"
    private val notificationId = 8842

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val fileName = intent?.getStringExtra("fileName") ?: "LinkUp File"
        val bytesTransferred = intent?.getLongExtra("bytesTransferred", 0L) ?: 0L
        val totalBytes = intent?.getLongExtra("totalBytes", 1L) ?: 1L
        val speedMb = intent?.getDoubleExtra("speedMb", 0.0) ?: 0.0

        val percent = if (totalBytes > 0) ((bytesTransferred.toDouble() / totalBytes.toDouble()) * 100).toInt() else 0
        val formattedTransferred = formatBytes(bytesTransferred)
        val formattedTotal = formatBytes(totalBytes)

        val title = "LinkUp File Transfer ($percent%)"
        val text = "$fileName • $formattedTransferred / $formattedTotal • ${String.format("%.1f", speedMb)} MB/s"

        val notification = buildNotification(title, text, percent)
        startForeground(notificationId, notification)

        return START_NOT_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "LinkUp P2P File Transfer",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Shows progress for ongoing 20GB P2P file transfers"
                setSound(null, null)
                enableVibration(false)
            }
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(title: String, text: String, progress: Int): Notification {
        return NotificationCompat.Builder(this, channelId)
            .setContentTitle(title)
            .setContentText(text)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setOngoing(true)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setProgress(100, progress, false)
            .setOnlyAlertOnce(true)
            .build()
    }

    private fun formatBytes(bytes: Long): String {
        if (bytes < 1024) return "$bytes B"
        val kb = bytes / 1024.0
        if (kb < 1024) return String.format("%.1f KB", kb)
        val mb = kb / 1024.0
        if (mb < 1024) return String.format("%.1f MB", mb)
        val gb = mb / 1024.0
        return String.format("%.2f GB", gb)
    }
}
