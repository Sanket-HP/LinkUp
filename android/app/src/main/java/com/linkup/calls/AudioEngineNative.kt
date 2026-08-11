package com.linkup.calls

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import android.media.audiofx.AcousticEchoCanceler
import android.media.audiofx.NoiseSuppressor
import android.util.Log
import java.util.concurrent.atomic.AtomicBoolean

class AudioEngineNative(private val context: Context) {

    private val tag = "AudioEngineNative"
    private val sampleRate = 16000
    private val channelConfigIn = AudioFormat.CHANNEL_IN_MONO
    private val channelConfigOut = AudioFormat.CHANNEL_OUT_MONO
    private val audioFormat = AudioFormat.ENCODING_PCM_16BIT

    private var audioRecord: AudioRecord? = null
    private var audioTrack: AudioTrack? = null

    private var aec: AcousticEchoCanceler? = null
    private var ns: NoiseSuppressor? = null

    private val isCapturing = AtomicBoolean(false)
    private val isPlaying = AtomicBoolean(false)

    @Volatile var isMuted: Boolean = false
    @Volatile var isSpeakerOn: Boolean = false

    private var recordThread: Thread? = null
    private var onAudioFrameCapturedListener: ((ByteArray) -> Unit)? = null

    private val audioManager: AudioManager by lazy {
        context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    }

    fun start(onAudioFrame: (ByteArray) -> Unit): Boolean {
        if (isCapturing.get()) {
            Log.w(tag, "Audio engine already running")
            return true
        }

        onAudioFrameCapturedListener = onAudioFrame

        try {
            val minRecordBufSize = AudioRecord.getMinBufferSize(sampleRate, channelConfigIn, audioFormat)
            val bufferSizeRecord = Math.max(minRecordBufSize, 1280)

            audioRecord = AudioRecord(
                MediaRecorder.AudioSource.VOICE_COMMUNICATION,
                sampleRate,
                channelConfigIn,
                audioFormat,
                bufferSizeRecord
            )

            if (audioRecord?.state != AudioRecord.STATE_INITIALIZED) {
                Log.e(tag, "AudioRecord failed to initialize")
                return false
            }

            // Enable Hardware Acoustic Echo Cancellation if supported
            val sessionId = audioRecord?.audioSessionId ?: 0
            if (sessionId != 0 && AcousticEchoCanceler.isAvailable()) {
                aec = AcousticEchoCanceler.create(sessionId)
                aec?.enabled = true
                Log.i(tag, "AcousticEchoCanceler attached & enabled")
            }

            // Enable Hardware Noise Suppression if supported
            if (sessionId != 0 && NoiseSuppressor.isAvailable()) {
                ns = NoiseSuppressor.create(sessionId)
                ns?.enabled = true
                Log.i(tag, "NoiseSuppressor attached & enabled")
            }

            // Setup AudioTrack for playback
            val minTrackBufSize = AudioTrack.getMinBufferSize(sampleRate, channelConfigOut, audioFormat)
            val bufferSizeTrack = Math.max(minTrackBufSize, 1280)

            audioTrack = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(audioFormat)
                        .setSampleRate(sampleRate)
                        .setChannelMask(channelConfigOut)
                        .build()
                )
                .setBufferSizeInBytes(bufferSizeTrack)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .setSessionId(sessionId)
                .build()

            // Setup Audio Manager mode for voice communication
            audioManager.mode = AudioManager.MODE_IN_COMMUNICATION
            audioManager.isSpeakerphoneOn = isSpeakerOn

            audioTrack?.play()
            isPlaying.set(true)

            audioRecord?.startRecording()
            isCapturing.set(true)

            // Start capture thread
            recordThread = Thread {
                val pcmBuffer = ByteArray(640) // 20ms of 16kHz 16-bit mono audio
                while (isCapturing.get()) {
                    val bytesRead = audioRecord?.read(pcmBuffer, 0, pcmBuffer.size) ?: -1
                    if (bytesRead > 0) {
                        if (isMuted) {
                            // Muted: Send silent PCM buffer
                            val silentBuffer = ByteArray(bytesRead)
                            onAudioFrameCapturedListener?.invoke(silentBuffer)
                        } else {
                            val frameCopy = pcmBuffer.copyOf(bytesRead)
                            onAudioFrameCapturedListener?.invoke(frameCopy)
                        }
                    }
                }
            }.apply {
                name = "LinkUpAudioRecordThread"
                priority = Thread.MAX_PRIORITY
                start()
            }

            Log.i(tag, "Native AudioEngine started successfully")
            return true

        } catch (e: Exception) {
            Log.e(tag, "Error starting AudioEngineNative", e)
            release()
            return false
        }
    }

    fun playAudioFrame(pcmData: ByteArray) {
        if (isPlaying.get() && audioTrack != null && audioTrack?.playState == AudioTrack.PLAYSTATE_PLAYING) {
            audioTrack?.write(pcmData, 0, pcmData.size)
        }
    }

    fun setMute(muted: Boolean) {
        isMuted = muted
        Log.i(tag, "AudioEngine mute state -> $muted")
    }

    fun setSpeaker(speakerOn: Boolean) {
        isSpeakerOn = speakerOn
        audioManager.isSpeakerphoneOn = speakerOn
        Log.i(tag, "AudioEngine speaker state -> $speakerOn")
    }

    fun release() {
        isCapturing.set(false)
        isPlaying.set(false)

        try {
            recordThread?.interrupt()
            recordThread = null

            audioRecord?.stop()
            audioRecord?.release()
            audioRecord = null

            audioTrack?.stop()
            audioTrack?.release()
            audioTrack = null

            aec?.release()
            aec = null

            ns?.release()
            ns = null

            audioManager.mode = AudioManager.MODE_NORMAL
            audioManager.isSpeakerphoneOn = false

            onAudioFrameCapturedListener = null
            Log.i(tag, "Native AudioEngine released cleanly")
        } catch (e: Exception) {
            Log.e(tag, "Error releasing AudioEngineNative", e)
        }
    }
}
