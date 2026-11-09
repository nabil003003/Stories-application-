package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Info
import androidx.compose.material3.Icon
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.ui.components.NewProjectDialog
import com.example.ui.components.ProjectsDrawer
import com.example.ui.components.StepNavBar
import com.example.ui.components.StoryBiblioModal
import com.example.ui.components.StudioTopBar
import com.example.ui.screens.StepCastScreen
import com.example.ui.screens.StepScriptScreen
import com.example.ui.screens.StepSoundtrackScreen
import com.example.ui.screens.StepVideoScreen
import com.example.ui.theme.BorderGoldHighlight
import com.example.ui.theme.GoldBright
import com.example.ui.theme.GoldPrimary
import com.example.ui.theme.StoryForgeTheme
import com.example.ui.theme.StudioBlack
import com.example.ui.theme.StudioCardBg
import com.example.ui.theme.TextPureWhite
import com.example.ui.viewmodel.StudioViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            StoryForgeTheme {
                StoryForgeApp()
            }
        }
    }
}

@Composable
fun StoryForgeApp(
    viewModel: StudioViewModel = viewModel()
) {
    val activeProject by viewModel.activeProject.collectAsState()
    val allProjects by viewModel.allProjects.collectAsState()
    val lines by viewModel.lines.collectAsState()
    val characters by viewModel.characters.collectAsState()
    val currentStep by viewModel.currentStep.collectAsState()
    val isPlayingStory by viewModel.isPlayingStory.collectAsState()
    val playingLineId by viewModel.playingLineId.collectAsState()
    val playbackSeconds by viewModel.playbackSeconds.collectAsState()
    val isMusicPlaying by viewModel.audioEngine.isMusicPlaying.collectAsState()
    val smartActingEnabled by viewModel.smartActingEnabled.collectAsState()
    val selectedToneId by viewModel.selectedToneId.collectAsState()
    val pitchOffset by viewModel.pitchOffset.collectAsState()
    val speedOffset by viewModel.speedOffset.collectAsState()
    val selectedVideoId by viewModel.selectedVideoId.collectAsState()
    val videoSequence by viewModel.videoSequence.collectAsState()
    val videoAspectRatio by viewModel.videoAspectRatio.collectAsState()
    val videoResolution by viewModel.videoResolution.collectAsState()
    val toastMessage by viewModel.toastMessage.collectAsState()

    var showNewProjectModal by remember { mutableStateOf(false) }
    var showProjectsDrawer by remember { mutableStateOf(false) }
    var showBiblioModal by remember { mutableStateOf(false) }

    // Support Arabic RTL layout direction automatically
    val layoutDirection = if (activeProject?.language == "ar") LayoutDirection.Rtl else LayoutDirection.Ltr

    // Android back navigation handler
    BackHandler(enabled = currentStep > 0 || showNewProjectModal || showProjectsDrawer || showBiblioModal) {
        when {
            showBiblioModal -> showBiblioModal = false
            showNewProjectModal -> showNewProjectModal = false
            showProjectsDrawer -> showProjectsDrawer = false
            currentStep > 0 -> viewModel.setStep(currentStep - 1)
        }
    }

    CompositionLocalProvider(LocalLayoutDirection provides layoutDirection) {
        Scaffold(
            topBar = {
                Column {
                    StudioTopBar(
                        project = activeProject,
                        isPlaying = isPlayingStory,
                        onTogglePlay = { viewModel.togglePlayFullStory() },
                        onOpenProjects = { showProjectsDrawer = true },
                        onNewProject = { showNewProjectModal = true },
                        onOpenBiblio = { showBiblioModal = true },
                        onLanguageChange = { viewModel.setPrimaryLang(it) }
                    )
                    StepNavBar(
                        currentStep = currentStep,
                        language = activeProject?.language ?: "en",
                        onStepSelected = { viewModel.setStep(it) }
                    )
                }
            },
            containerColor = StudioBlack
        ) { paddingValues ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(paddingValues)
            ) {
                // Workflow Screens
                when (currentStep) {
                    0 -> StepScriptScreen(
                        project = activeProject,
                        lines = lines,
                        characters = characters,
                        playingLineId = playingLineId,
                        smartActingEnabled = smartActingEnabled,
                        onToggleSmartActing = { viewModel.toggleSmartActing() },
                        onSetMode = { viewModel.setStoryMode(it) },
                        onSetLanguage = { viewModel.setPrimaryLang(it) },
                        onAddLine = { viewModel.addLine() },
                        onUpdateLineText = { id, text -> viewModel.updateLineText(id, text) },
                        onUpdateLineSpeaker = { id, spk, voice -> viewModel.updateLineSpeaker(id, spk, voice) },
                        onUpdateLineMood = { id, mood -> viewModel.updateLineMood(id, mood) },
                        onUpdateLineCameraShot = { id, shot -> viewModel.updateLineCameraShot(id, shot) },
                        onDeleteLine = { viewModel.deleteLine(it) },
                        onSplitLine = { viewModel.splitLine(it) },
                        onMergeLine = { viewModel.mergeLine(it) },
                        onClearAllLines = { viewModel.clearAllLines() },
                        onPreviewLine = { viewModel.previewLine(it) },
                        onImportScript = { viewModel.importScript(it) },
                        onOpenBiblio = { showBiblioModal = true },
                        onNextStep = { viewModel.setStep(1) }
                    )

                    1 -> StepCastScreen(
                        project = activeProject,
                        characters = characters,
                        onAddCharacter = { viewModel.addCharacter() },
                        onAddCustomVoice = { name, role, baseVoice, pitch, speed, style ->
                            viewModel.addCustomVoice(name, role, baseVoice, pitch, speed, style)
                        },
                        onUpdateCharacter = { id, name, role, voice, pitch, speed, style ->
                            viewModel.updateCharacter(id, name, role, voice, pitch, speed, style)
                        },
                        onDeleteCharacter = { viewModel.deleteCharacter(it) },
                        onAuditionVoice = { voiceId, lang -> viewModel.auditionVoice(voiceId, lang) },
                        onPrevStep = { viewModel.setStep(0) },
                        onNextStep = { viewModel.setStep(2) }
                    )

                    2 -> StepSoundtrackScreen(
                        project = activeProject,
                        isMusicPlaying = isMusicPlaying,
                        onSelectTrack = { viewModel.selectBackgroundTrack(it) },
                        onTogglePreview = { viewModel.toggleBackgroundMusicPreview(it) },
                        onSetVolume = { viewModel.setMusicVolume(it) },
                        onPrevStep = { viewModel.setStep(1) },
                        onNextStep = { viewModel.setStep(3) }
                    )

                    3 -> StepVideoScreen(
                        project = activeProject,
                        lines = lines,
                        selectedVideoId = selectedVideoId,
                        videoSequence = videoSequence,
                        videoAspectRatio = videoAspectRatio,
                        videoResolution = videoResolution,
                        isPlaying = isPlayingStory,
                        playingLineId = playingLineId,
                        playbackSeconds = playbackSeconds,
                        selectedToneId = selectedToneId,
                        pitchOffset = pitchOffset,
                        speedOffset = speedOffset,
                        onSetAspectRatio = { viewModel.setVideoAspectRatio(it) },
                        onSetResolution = { viewModel.setVideoResolution(it) },
                        onSelectTonePreset = { viewModel.applyTonePreset(it) },
                        onSetPitchOffset = { viewModel.setPitchOffset(it) },
                        onSetSpeedOffset = { viewModel.setSpeedOffset(it) },
                        onAssignVideoToLine = { lineId, vid -> viewModel.assignVideoToLine(lineId, vid) },
                        onAssignVideoToAllLines = { viewModel.assignVideoToAllLines(it) },
                        onAddTimelineClip = { viewModel.addTimelineClip(it) },
                        onRemoveTimelineClip = { viewModel.removeTimelineClip(it) },
                        onAutoDistributeClips = { viewModel.autoDistributeClips() },
                        onTogglePlay = { viewModel.togglePlayFullStory() },
                        onPrevStep = { viewModel.setStep(2) }
                    )
                }

                // Tactile 3D Toast Feedback Notification Banner
                AnimatedVisibility(
                    visible = toastMessage != null,
                    enter = slideInVertically(initialOffsetY = { -it }) + fadeIn(),
                    exit = slideOutVertically(targetOffsetY = { -it }) + fadeOut(),
                    modifier = Modifier
                        .align(Alignment.TopCenter)
                        .padding(14.dp)
                ) {
                    toastMessage?.let { msg ->
                        Box(
                            modifier = Modifier
                                .shadow(8.dp, RoundedCornerShape(12.dp))
                                .clip(RoundedCornerShape(12.dp))
                                .background(StudioCardBg)
                                .border(1.5.dp, BorderGoldHighlight, RoundedCornerShape(12.dp))
                                .padding(horizontal = 14.dp, vertical = 9.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.Info, contentDescription = null, tint = GoldBright, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = msg,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPureWhite
                                )
                            }
                        }
                    }
                }
            }
        }

        // Modals
        NewProjectDialog(
            isOpen = showNewProjectModal,
            onDismiss = { showNewProjectModal = false },
            onCreate = { title, lang, mode ->
                viewModel.createNewProject(title, lang, mode)
            }
        )

        ProjectsDrawer(
            isOpen = showProjectsDrawer,
            projects = allProjects,
            activeProjectId = activeProject?.id,
            onDismiss = { showProjectsDrawer = false },
            onSelectProject = { viewModel.openProject(it) },
            onDeleteProject = { viewModel.deleteProject(it) },
            onNewProject = {
                showProjectsDrawer = false
                showNewProjectModal = true
            }
        )

        // Free Story Library (Biblio) Modal
        StoryBiblioModal(
            isOpen = showBiblioModal,
            onDismiss = { showBiblioModal = false },
            onSelectTemplate = { templateId ->
                viewModel.loadBiblioTemplate(templateId)
            }
        )
    }
}
