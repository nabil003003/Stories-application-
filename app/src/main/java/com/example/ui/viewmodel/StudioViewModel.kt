package com.example.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.catalog.SoundtrackCatalog
import com.example.catalog.VideoCatalog
import com.example.catalog.VoiceCatalog
import com.example.data.StoryForgeDatabase
import com.example.data.StoryForgeRepository
import com.example.model.CharacterDef
import com.example.model.StoryLine
import com.example.model.StoryProject
import com.example.service.AudioEngine
import com.example.service.ScriptParser
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch
import java.util.UUID

class StudioViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = StoryForgeRepository(StoryForgeDatabase.getDatabase(application))
    val audioEngine = AudioEngine(application)

    // Workflow Steps: 0 = Script & Text, 1 = Voices & Cast, 2 = Soundtrack, 3 = Video & Export
    private val _currentStep = MutableStateFlow(0)
    val currentStep: StateFlow<Int> = _currentStep.asStateFlow()

    // Saved projects list
    private val _allProjects = MutableStateFlow<List<StoryProject>>(emptyList())
    val allProjects: StateFlow<List<StoryProject>> = _allProjects.asStateFlow()

    // Active project state
    private val _activeProject = MutableStateFlow<StoryProject?>(null)
    val activeProject: StateFlow<StoryProject?> = _activeProject.asStateFlow()

    private val _lines = MutableStateFlow<List<StoryLine>>(emptyList())
    val lines: StateFlow<List<StoryLine>> = _lines.asStateFlow()

    private val _characters = MutableStateFlow<List<CharacterDef>>(emptyList())
    val characters: StateFlow<List<CharacterDef>> = _characters.asStateFlow()

    // Playback state
    private val _isPlayingStory = MutableStateFlow(false)
    val isPlayingStory: StateFlow<Boolean> = _isPlayingStory.asStateFlow()

    private val _playingLineId = MutableStateFlow<String?>(null)
    val playingLineId: StateFlow<String?> = _playingLineId.asStateFlow()

    private val _playbackSeconds = MutableStateFlow(0f)
    val playbackSeconds: StateFlow<Float> = _playbackSeconds.asStateFlow()

    // Prosody & Tone controls
    private val _smartActingEnabled = MutableStateFlow(true)
    val smartActingEnabled: StateFlow<Boolean> = _smartActingEnabled.asStateFlow()

    private val _selectedToneId = MutableStateFlow("deep")
    val selectedToneId: StateFlow<String> = _selectedToneId.asStateFlow()

    private val _pitchOffset = MutableStateFlow(0f)
    val pitchOffset: StateFlow<Float> = _pitchOffset.asStateFlow()

    private val _speedOffset = MutableStateFlow(0f)
    val speedOffset: StateFlow<Float> = _speedOffset.asStateFlow()

    // Video & timeline sequencer
    private val _selectedVideoId = MutableStateFlow("vid-nature-02")
    val selectedVideoId: StateFlow<String> = _selectedVideoId.asStateFlow()

    private val _videoSequence = MutableStateFlow<List<String>>(listOf("vid-nature-02", "vid-war-02", "vid-nature-01"))
    val videoSequence: StateFlow<List<String>> = _videoSequence.asStateFlow()

    private val _videoAspectRatio = MutableStateFlow("9:16")
    val videoAspectRatio: StateFlow<String> = _videoAspectRatio.asStateFlow()

    private val _videoResolution = MutableStateFlow("720p")
    val videoResolution: StateFlow<String> = _videoResolution.asStateFlow()

    // Feedback toast
    private val _toastMessage = MutableStateFlow<String?>(null)
    val toastMessage: StateFlow<String?> = _toastMessage.asStateFlow()

    private var playbackJob: Job? = null
    private var playbackTimerJob: Job? = null

    init {
        // Observe projects in DB
        viewModelScope.launch {
            repository.allProjects.collectLatest { list ->
                _allProjects.value = list
            }
        }

        // Initialize seed project if first launch
        viewModelScope.launch {
            val project = repository.createInitialSeedProjectIfEmpty()
            loadProject(project.id)
        }
    }

    fun setStep(step: Int) {
        _currentStep.value = step.coerceIn(0, 3)
    }

    fun showToast(msg: String) {
        _toastMessage.value = msg
        viewModelScope.launch {
            delay(3500)
            if (_toastMessage.value == msg) {
                _toastMessage.value = null
            }
        }
    }

    fun clearToast() {
        _toastMessage.value = null
    }

    fun setPrimaryLang(lang: String) {
        val proj = _activeProject.value ?: return
        val updated = proj.copy(language = lang)
        _activeProject.value = updated

        // If Solo Story mode, update the narrator's voice to language default
        if (proj.storyMode == "story") {
            val defaultVoice = VoiceCatalog.getDefaultVoice(lang)
            _characters.value = _characters.value.map {
                it.copy(language = lang, voice = defaultVoice)
            }
            _lines.value = _lines.value.map {
                it.copy(language = lang, voice = defaultVoice)
            }
        }
        autoSave()
    }

    fun setStoryMode(mode: String) {
        val proj = _activeProject.value ?: return
        _activeProject.value = proj.copy(storyMode = mode)

        if (mode == "story") {
            val narratorName = if (proj.language == "ar") "الراوي (Narrator)" else if (proj.language == "fr") "Narrateur" else "Story Narrator"
            val voice = VoiceCatalog.getDefaultVoice(proj.language)
            _characters.value = listOf(
                CharacterDef(
                    id = "c-narrator-${proj.id}",
                    projectId = proj.id,
                    name = narratorName,
                    role = "Lead Narrator",
                    voice = voice,
                    language = proj.language
                )
            )
            _lines.value = _lines.value.map {
                it.copy(speaker = narratorName, voice = voice)
            }
        }
        autoSave()
    }

    fun toggleSmartActing() {
        _smartActingEnabled.value = !_smartActingEnabled.value
        showToast(if (_smartActingEnabled.value) "Smart Acting Prosody Enabled" else "Smart Acting Prosody Disabled")
    }

    fun updateProjectTitle(newTitle: String) {
        val proj = _activeProject.value ?: return
        _activeProject.value = proj.copy(title = newTitle)
        autoSave()
    }

    fun updateProjectSynopsis(newSynopsis: String) {
        val proj = _activeProject.value ?: return
        _activeProject.value = proj.copy(synopsis = newSynopsis)
        autoSave()
    }

    // Line CRUD
    fun addLine() {
        val proj = _activeProject.value ?: return
        val speakerChar = _characters.value.firstOrNull()
        val speakerName = if (proj.storyMode == "story") {
            if (proj.language == "ar") "الراوي (Narrator)" else if (proj.language == "fr") "Narrateur" else "Story Narrator"
        } else {
            speakerChar?.name ?: "Speaker 1"
        }
        val voice = speakerChar?.voice ?: VoiceCatalog.getDefaultVoice(proj.language)
        val defaultVideo = VideoCatalog.VIDEOS.randomOrNull()?.id ?: "vid-nature-02"

        val newLine = StoryLine(
            id = UUID.randomUUID().toString(),
            projectId = proj.id,
            speaker = speakerName,
            voice = voice,
            language = proj.language,
            text = "",
            mood = "Cinematic",
            cameraShot = "close-up",
            videoId = defaultVideo,
            orderIndex = _lines.value.size
        )
        _lines.value = _lines.value + newLine
        autoSave()
    }

    fun updateLineText(lineId: String, newText: String) {
        _lines.value = _lines.value.map {
            if (it.id == lineId) it.copy(text = newText) else it
        }
        autoSave()
    }

    fun updateLineSpeaker(lineId: String, newSpeaker: String, newVoice: String) {
        _lines.value = _lines.value.map {
            if (it.id == lineId) it.copy(speaker = newSpeaker, voice = newVoice) else it
        }
        autoSave()
    }

    fun updateLineMood(lineId: String, newMood: String) {
        _lines.value = _lines.value.map {
            if (it.id == lineId) it.copy(mood = newMood) else it
        }
        autoSave()
    }

    fun updateLineCameraShot(lineId: String, newShot: String) {
        _lines.value = _lines.value.map {
            if (it.id == lineId) it.copy(cameraShot = newShot) else it
        }
        autoSave()
    }

    fun deleteLine(lineId: String) {
        _lines.value = _lines.value.filter { it.id != lineId }
        autoSave()
    }

    fun clearAllLines() {
        _lines.value = emptyList()
        showToast("Script canvas cleared")
        autoSave()
    }

    fun splitLine(lineId: String) {
        val list = _lines.value
        val index = list.indexOfFirst { it.id == lineId }
        if (index == -1) return
        val target = list[index]
        val words = target.text.trim().split(Regex("\\s+")).filter { it.isNotBlank() }

        if (words.size <= 1) {
            val newLine = target.copy(id = UUID.randomUUID().toString(), text = "")
            val updated = list.toMutableList()
            updated.add(index + 1, newLine)
            _lines.value = updated
        } else {
            val mid = words.size / 2
            val firstHalf = words.take(mid).joinToString(" ")
            val secondHalf = words.drop(mid).joinToString(" ")
            val part1 = target.copy(text = firstHalf)
            val part2 = target.copy(id = UUID.randomUUID().toString(), text = secondHalf)
            val updated = list.toMutableList()
            updated[index] = part1
            updated.add(index + 1, part2)
            _lines.value = updated
        }
        showToast("Line split into two scene beats")
        autoSave()
    }

    fun mergeLine(lineId: String) {
        val list = _lines.value
        val index = list.indexOfFirst { it.id == lineId }
        if (index == -1 || index >= list.size - 1) return
        val current = list[index]
        val next = list[index + 1]
        val mergedText = "${current.text.trim()} ${next.text.trim()}".trim()
        val mergedLine = current.copy(text = mergedText)

        val updated = list.toMutableList()
        updated[index] = mergedLine
        updated.removeAt(index + 1)
        _lines.value = updated
        showToast("Lines merged into a single beat")
        autoSave()
    }

    // Script Importer
    fun importScript(rawText: String) {
        val proj = _activeProject.value ?: return
        val parsed = ScriptParser.parseScript(rawText, forcedMode = proj.storyMode, projectId = proj.id)

        _activeProject.value = proj.copy(
            title = parsed.title.ifBlank { proj.title },
            language = parsed.language,
            storyMode = parsed.storyMode
        )
        _characters.value = parsed.characters
        _lines.value = parsed.lines

        // Also update timeline video sequence if lines have videos
        val vids = parsed.lines.mapNotNull { it.videoId }.distinct()
        if (vids.isNotEmpty()) {
            _videoSequence.value = vids
            _selectedVideoId.value = vids.first()
        }

        showToast("Successfully parsed ${parsed.lines.size} scene beats!")
        autoSave()
    }

    // Load from Story Biblio Catalog
    fun loadBiblioTemplate(templateId: String) {
        val template = com.example.catalog.StoryBiblioCatalog.TEMPLATES.find { it.id == templateId } ?: return
        val proj = _activeProject.value ?: return

        val parsed = ScriptParser.parseScript(template.rawScript, forcedMode = template.mode, projectId = proj.id)

        _activeProject.value = proj.copy(
            title = template.title,
            synopsis = template.synopsis,
            language = template.language,
            storyMode = template.mode,
            backgroundTrack = template.backgroundTrack
        )
        _characters.value = parsed.characters
        _lines.value = parsed.lines

        val vids = parsed.lines.mapNotNull { it.videoId }.distinct()
        if (vids.isNotEmpty()) {
            _videoSequence.value = vids
            _selectedVideoId.value = vids.first()
        }

        if (template.backgroundTrack != "none") {
            audioEngine.playMusic(template.backgroundTrack, proj.musicVolume)
        }

        showToast("Loaded \"${template.title}\" from Story Library!")
        autoSave()
    }

    // Character CRUD
    fun addCharacter() {
        val proj = _activeProject.value ?: return
        val count = _characters.value.size + 1
        val langVoices = VoiceCatalog.getVoicesForLanguage(proj.language)
        val voice = langVoices[(count - 1) % langVoices.size].id

        val newChar = CharacterDef(
            id = UUID.randomUUID().toString(),
            projectId = proj.id,
            name = if (proj.language == "ar") "شخصية $count" else "Character $count",
            role = "Supporting Cast",
            voice = voice,
            language = proj.language,
            pitch = 1.0f,
            speed = 1.0f,
            style = "Cinematic"
        )
        _characters.value = _characters.value + newChar
        autoSave()
    }

    fun addCustomVoice(name: String, role: String, voiceBaseId: String, pitch: Float, speed: Float, style: String) {
        val proj = _activeProject.value ?: return
        val newChar = CharacterDef(
            id = UUID.randomUUID().toString(),
            projectId = proj.id,
            name = name.ifBlank { "Custom Actor" },
            role = role.ifBlank { "Custom Cast" },
            voice = voiceBaseId,
            language = proj.language,
            pitch = pitch,
            speed = speed,
            style = style
        )
        _characters.value = _characters.value + newChar
        showToast("Created custom voice: ${newChar.name}")
        autoSave()
    }

    fun updateCharacter(charId: String, name: String, role: String, voice: String, pitch: Float, speed: Float, style: String) {
        _characters.value = _characters.value.map {
            if (it.id == charId) it.copy(name = name, role = role, voice = voice, pitch = pitch, speed = speed, style = style) else it
        }
        // Also sync lines with this character
        val updatedChar = _characters.value.find { it.id == charId }
        if (updatedChar != null) {
            _lines.value = _lines.value.map {
                if (it.speaker == updatedChar.name) it.copy(voice = updatedChar.voice, mood = updatedChar.style) else it
            }
        }
        autoSave()
    }

    fun deleteCharacter(charId: String) {
        if (_characters.value.size <= 1) {
            showToast("At least one character is required.")
            return
        }
        _characters.value = _characters.value.filter { it.id != charId }
        autoSave()
    }

    // Soundtrack
    fun selectBackgroundTrack(trackId: String) {
        val proj = _activeProject.value ?: return
        _activeProject.value = proj.copy(backgroundTrack = trackId)
        if (trackId != "none") {
            audioEngine.playMusic(trackId, proj.musicVolume)
        } else {
            audioEngine.stopMusic()
        }
        autoSave()
    }

    fun setMusicVolume(volume: Int) {
        val proj = _activeProject.value ?: return
        _activeProject.value = proj.copy(musicVolume = volume)
        audioEngine.setMusicVolume(volume)
        autoSave()
    }

    fun toggleBackgroundMusicPreview(trackId: String) {
        audioEngine.toggleMusic(trackId, _activeProject.value?.musicVolume ?: 30)
    }

    // Audio Playback & TTS
    fun previewLine(line: StoryLine) {
        if (audioEngine.isSpeaking.value && _playingLineId.value == line.id) {
            audioEngine.stopSpeech()
            _playingLineId.value = null
            return
        }

        _playingLineId.value = line.id
        val preset = VoiceCatalog.VOICE_TONE_PRESETS.find { it.id == _selectedToneId.value }
        val effectivePitch = 1.0f + ((preset?.basePitch ?: 0) + _pitchOffset.value) * 0.05f
        val effectiveSpeed = 1.0f + ((preset?.baseRate ?: 0) + _speedOffset.value) * 0.05f

        audioEngine.speak(
            text = line.text,
            language = line.language,
            pitch = effectivePitch,
            speed = effectiveSpeed,
            onEnd = {
                _playingLineId.value = null
            }
        )
    }

    fun auditionVoice(voiceId: String, lang: String) {
        val phrase = when (lang) {
            "ar" -> "في أعماق الليل الساكن، حيث تتلألأ النجوم، تبدأ حكايتنا في ستوريفورج ستوديو."
            "fr" -> "Sous le ciel étoilé où résonne le murmure des vagues, commence notre histoire."
            else -> "Across the quiet horizon where ancient starlight meets the sea, our journey begins."
        }
        audioEngine.speak(phrase, language = lang)
    }

    fun togglePlayFullStory() {
        if (_isPlayingStory.value) {
            stopPlayback()
            return
        }

        val storyLines = _lines.value.filter { it.text.isNotBlank() }
        if (storyLines.isEmpty()) {
            showToast("Add some script lines first to play story.")
            return
        }

        _isPlayingStory.value = true
        _playbackSeconds.value = 0f

        // Start background music if selected
        val proj = _activeProject.value
        val bgTrack = proj?.backgroundTrack ?: "none"
        if (bgTrack != "none") {
            audioEngine.playMusic(bgTrack, proj?.musicVolume ?: 30)
        }

        // Start ticker
        playbackTimerJob = viewModelScope.launch {
            val startTime = System.currentTimeMillis()
            while (_isPlayingStory.value) {
                _playbackSeconds.value = (System.currentTimeMillis() - startTime) / 1000f
                delay(100)
            }
        }

        // Play sequence of lines sequentially
        playbackJob = viewModelScope.launch {
            val preset = VoiceCatalog.VOICE_TONE_PRESETS.find { it.id == _selectedToneId.value }
            val effectivePitch = 1.0f + ((preset?.basePitch ?: 0) + _pitchOffset.value) * 0.05f
            val effectiveSpeed = 1.0f + ((preset?.baseRate ?: 0) + _speedOffset.value) * 0.05f

            for (line in storyLines) {
                if (!_isPlayingStory.value) break

                _playingLineId.value = line.id
                // Also update selected video to line's video
                line.videoId?.let { _selectedVideoId.value = it }

                var lineDone = false
                audioEngine.speak(
                    text = line.text,
                    language = line.language,
                    pitch = effectivePitch,
                    speed = effectiveSpeed,
                    onEnd = { lineDone = true }
                )

                // Wait for spoken line to finish or timeout
                val maxWait = (line.text.length * 90L).coerceAtLeast(2000L)
                val waitedStart = System.currentTimeMillis()
                while (!lineDone && (System.currentTimeMillis() - waitedStart) < maxWait && _isPlayingStory.value) {
                    delay(50)
                }
                delay(300) // Natural dialogue turn pause
            }

            stopPlayback()
        }
    }

    fun stopPlayback() {
        playbackJob?.cancel()
        playbackTimerJob?.cancel()
        playbackJob = null
        playbackTimerJob = null
        audioEngine.stopAll()
        _isPlayingStory.value = false
        _playingLineId.value = null
    }

    // Video & Tone Controls
    fun applyTonePreset(presetId: String) {
        _selectedToneId.value = presetId
        _pitchOffset.value = 0f
        _speedOffset.value = 0f
        val preset = VoiceCatalog.VOICE_TONE_PRESETS.find { it.id == presetId }
        showToast("Applied ${preset?.name ?: presetId} voice profile")
    }

    fun setPitchOffset(offset: Float) {
        _pitchOffset.value = offset
    }

    fun setSpeedOffset(offset: Float) {
        _speedOffset.value = offset
    }

    fun setVideoAspectRatio(ratio: String) {
        _videoAspectRatio.value = ratio
        _activeProject.value = _activeProject.value?.copy(videoAspectRatio = ratio)
        autoSave()
    }

    fun setVideoResolution(res: String) {
        _videoResolution.value = res
    }

    fun assignVideoToLine(lineId: String, videoId: String) {
        _lines.value = _lines.value.map {
            if (it.id == lineId) it.copy(videoId = videoId) else it
        }
        _selectedVideoId.value = videoId
        if (!_videoSequence.value.contains(videoId)) {
            _videoSequence.value = _videoSequence.value + videoId
        }
        showToast("Assigned video to scene beat")
        autoSave()
    }

    fun assignVideoToAllLines(videoId: String) {
        _lines.value = _lines.value.map { it.copy(videoId = videoId) }
        _selectedVideoId.value = videoId
        _videoSequence.value = listOf(videoId)
        showToast("Applied clip to all scene beats")
        autoSave()
    }

    fun addTimelineClip(videoId: String) {
        _videoSequence.value = _videoSequence.value + videoId
        _selectedVideoId.value = videoId
        showToast("Added clip #${_videoSequence.value.size} to video timeline")
    }

    fun removeTimelineClip(index: Int) {
        if (_videoSequence.value.size <= 1) {
            showToast("Timeline requires at least 1 video clip")
            return
        }
        val mutable = _videoSequence.value.toMutableList()
        mutable.removeAt(index)
        _videoSequence.value = mutable
        _selectedVideoId.value = mutable.first()
        showToast("Removed clip from timeline")
    }

    fun autoDistributeClips() {
        val clips = VideoCatalog.VIDEOS
        val count = _lines.value.size.coerceAtLeast(3)
        val newSeq = (0 until count).map { clips[it % clips.size].id }
        _videoSequence.value = newSeq
        _selectedVideoId.value = newSeq.first()

        _lines.value = _lines.value.mapIndexed { idx, line ->
            line.copy(videoId = newSeq[idx % newSeq.size])
        }
        showToast("Distributed ${newSeq.size} dynamic clips across scene timeline")
        autoSave()
    }

    // Projects Management
    fun createNewProject(title: String, language: String, mode: String) {
        viewModelScope.launch {
            val newProject = StoryProject(
                id = UUID.randomUUID().toString(),
                title = title.ifBlank { "Untitled Story" },
                synopsis = "A cinematic narrative story in StoryForge Studio.",
                language = language,
                storyMode = mode,
                backgroundTrack = "beethoven_moonlight.ogg",
                musicVolume = 30,
                videoAspectRatio = "9:16"
            )

            val narratorName = if (language == "ar") "الراوي (Narrator)" else if (language == "fr") "Narrateur" else "Story Narrator"
            val voice = VoiceCatalog.getDefaultVoice(language)

            val initialChar = CharacterDef(
                id = UUID.randomUUID().toString(),
                projectId = newProject.id,
                name = narratorName,
                role = "Lead Narrator",
                voice = voice,
                language = language
            )

            val initialLine = StoryLine(
                id = UUID.randomUUID().toString(),
                projectId = newProject.id,
                speaker = narratorName,
                voice = voice,
                language = language,
                text = if (language == "ar") "تبدأ القصة هنا في أعماق الليل الساكن..." else "The story begins here in the quiet of the night...",
                mood = "Cinematic",
                cameraShot = "close-up",
                videoId = "vid-nature-02",
                orderIndex = 0
            )

            repository.saveFullProject(newProject, listOf(initialLine), listOf(initialChar))
            loadProject(newProject.id)
            _currentStep.value = 0
            showToast("Created new project: ${newProject.title}")
        }
    }

    fun openProject(projectId: String) {
        loadProject(projectId)
        _currentStep.value = 0
        showToast("Opened project: ${_activeProject.value?.title}")
    }

    fun deleteProject(projectId: String) {
        viewModelScope.launch {
            repository.deleteProject(projectId)
            if (_activeProject.value?.id == projectId) {
                val remaining = repository.getProject("default-seed-proj")
                if (remaining != null) {
                    loadProject(remaining.id)
                } else {
                    val initial = repository.createInitialSeedProjectIfEmpty()
                    loadProject(initial.id)
                }
            }
            showToast("Deleted project")
        }
    }

    private fun loadProject(projectId: String) {
        viewModelScope.launch {
            val proj = repository.getProject(projectId) ?: return@launch
            _activeProject.value = proj
            val lines = repository.getLinesSync(projectId)
            val characters = repository.getCharactersSync(projectId)
            _lines.value = lines
            _characters.value = characters
            _videoAspectRatio.value = proj.videoAspectRatio

            val vids = lines.mapNotNull { it.videoId }.distinct()
            if (vids.isNotEmpty()) {
                _videoSequence.value = vids
                _selectedVideoId.value = vids.first()
            }
        }
    }

    private fun autoSave() {
        val proj = _activeProject.value ?: return
        viewModelScope.launch {
            repository.saveFullProject(proj, _lines.value, _characters.value)
        }
    }

    override fun onCleared() {
        super.onCleared()
        audioEngine.release()
    }
}
