package com.example.service

import android.content.Context
import android.media.MediaPlayer
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Log
import com.example.catalog.SoundtrackCatalog
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.Locale

class AudioEngine(private val context: Context) : TextToSpeech.OnInitListener {
    private val TAG = "AudioEngine"

    private var tts: TextToSpeech? = null
    private var isTtsReady = false
    private var mediaPlayer: MediaPlayer? = null

    private var currentSpeakingUtteranceId: String? = null
    private var onSpeechEndCallback: (() -> Unit)? = null
    private var onSpeechStartCallback: (() -> Unit)? = null

    private val _isSpeaking = MutableStateFlow(false)
    val isSpeaking: StateFlow<Boolean> = _isSpeaking.asStateFlow()

    private val _isMusicPlaying = MutableStateFlow(false)
    val isMusicPlaying: StateFlow<Boolean> = _isMusicPlaying.asStateFlow()

    private val _currentTrackId = MutableStateFlow("none")
    val currentTrackId: StateFlow<String> = _currentTrackId.asStateFlow()

    private val _musicVolume = MutableStateFlow(0.30f)
    val musicVolume: StateFlow<Float> = _musicVolume.asStateFlow()

    init {
        tts = TextToSpeech(context.applicationContext, this)
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            isTtsReady = true
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {
                    _isSpeaking.value = true
                    onSpeechStartCallback?.invoke()
                }

                override fun onDone(utteranceId: String?) {
                    _isSpeaking.value = false
                    currentSpeakingUtteranceId = null
                    onSpeechEndCallback?.invoke()
                }

                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) {
                    _isSpeaking.value = false
                    currentSpeakingUtteranceId = null
                    onSpeechEndCallback?.invoke()
                }

                override fun onError(utteranceId: String?, errorCode: Int) {
                    _isSpeaking.value = false
                    currentSpeakingUtteranceId = null
                    onSpeechEndCallback?.invoke()
                }
            })
        } else {
            Log.e(TAG, "TTS initialization failed: status $status")
        }
    }

    fun speak(
        text: String,
        language: String = "en",
        pitch: Float = 1.0f,
        speed: Float = 1.0f,
        onStart: (() -> Unit)? = null,
        onEnd: (() -> Unit)? = null
    ) {
        if (!isTtsReady || text.isBlank()) {
            onEnd?.invoke()
            return
        }

        stopSpeech()

        onSpeechStartCallback = onStart
        onSpeechEndCallback = onEnd

        val locale = when (language.lowercase()) {
            "ar" -> Locale("ar")
            "fr" -> Locale.FRENCH
            else -> Locale.ENGLISH
        }

        tts?.apply {
            this.language = locale
            setPitch(pitch.coerceIn(0.5f, 2.0f))
            setSpeechRate(speed.coerceIn(0.5f, 2.0f))

            val utteranceId = "sf_utt_${System.currentTimeMillis()}"
            currentSpeakingUtteranceId = utteranceId

            val params = Bundle().apply {
                putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId)
            }
            speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId)
        }
    }

    fun stopSpeech() {
        if (isTtsReady) {
            tts?.stop()
        }
        _isSpeaking.value = false
        currentSpeakingUtteranceId = null
    }

    fun playMusic(trackId: String, volumePercent: Int = 30) {
        if (trackId == "none") {
            stopMusic()
            return
        }

        val track = SoundtrackCatalog.getTrack(trackId)
        val assetName = track?.assetFileName

        if (assetName == null) {
            stopMusic()
            return
        }

        val vol = (volumePercent.coerceIn(0, 100) / 100f)
        _musicVolume.value = vol

        if (_currentTrackId.value == trackId && mediaPlayer?.isPlaying == true) {
            setMusicVolume(volumePercent)
            return
        }

        stopMusic()

        try {
            val afd = context.assets.openFd(assetName)
            mediaPlayer = MediaPlayer().apply {
                setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
                afd.close()
                isLooping = true
                setVolume(vol, vol)
                prepare()
                start()
            }
            _isMusicPlaying.value = true
            _currentTrackId.value = trackId
        } catch (e: Exception) {
            Log.e(TAG, "Error playing music track: $trackId", e)
            _isMusicPlaying.value = false
            _currentTrackId.value = "none"
        }
    }

    fun pauseMusic() {
        mediaPlayer?.let {
            if (it.isPlaying) {
                it.pause()
            }
        }
        _isMusicPlaying.value = false
    }

    fun stopMusic() {
        try {
            mediaPlayer?.let {
                if (it.isPlaying) {
                    it.stop()
                }
                it.release()
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error stopping media player", e)
        }
        mediaPlayer = null
        _isMusicPlaying.value = false
        _currentTrackId.value = "none"
    }

    fun setMusicVolume(volumePercent: Int) {
        val vol = (volumePercent.coerceIn(0, 100) / 100f)
        _musicVolume.value = vol
        mediaPlayer?.let {
            if (it.isPlaying) {
                it.setVolume(vol, vol)
            }
        }
    }

    fun toggleMusic(trackId: String, volumePercent: Int = 30) {
        if (_isMusicPlaying.value) {
            stopMusic()
        } else {
            playMusic(trackId, volumePercent)
        }
    }

    fun stopAll() {
        stopSpeech()
        stopMusic()
    }

    fun release() {
        stopAll()
        tts?.shutdown()
        tts = null
        isTtsReady = false
    }
}
