package com.example.ui.screens

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.Movie
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.example.catalog.VideoCatalog
import com.example.catalog.VoiceCatalog
import com.example.model.MediaItem
import com.example.model.StoryLine
import com.example.model.StoryProject
import com.example.ui.theme.BorderBevelDark
import com.example.ui.theme.BorderBevelLight
import com.example.ui.theme.BorderGoldHighlight
import com.example.ui.theme.EmeraldBright
import com.example.ui.theme.EmeraldPrimary
import com.example.ui.theme.GoldBright
import com.example.ui.theme.GoldDark
import com.example.ui.theme.GoldDeep
import com.example.ui.theme.GoldPrimary
import com.example.ui.theme.GoldSoft
import com.example.ui.theme.StudioBlack
import com.example.ui.theme.StudioCardBg
import com.example.ui.theme.StudioDarkBg
import com.example.ui.theme.StudioElevated
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPureWhite
import com.example.ui.theme.TextSubtle
import kotlinx.coroutines.delay

@Composable
fun StepVideoScreen(
    project: StoryProject?,
    lines: List<StoryLine>,
    selectedVideoId: String,
    videoSequence: List<String>,
    videoAspectRatio: String,
    videoResolution: String,
    isPlaying: Boolean,
    playingLineId: String?,
    playbackSeconds: Float,
    selectedToneId: String,
    pitchOffset: Float,
    speedOffset: Float,
    onSetAspectRatio: (String) -> Unit,
    onSetResolution: (String) -> Unit,
    onSelectTonePreset: (String) -> Unit,
    onSetPitchOffset: (Float) -> Unit,
    onSetSpeedOffset: (Float) -> Unit,
    onAssignVideoToLine: (lineId: String, videoId: String) -> Unit,
    onAssignVideoToAllLines: (videoId: String) -> Unit,
    onAddTimelineClip: (videoId: String) -> Unit,
    onRemoveTimelineClip: (index: Int) -> Unit,
    onAutoDistributeClips: () -> Unit,
    onTogglePlay: () -> Unit,
    onPrevStep: () -> Unit,
    modifier: Modifier = Modifier
) {
    var searchQuery by remember { mutableStateOf("") }
    var selectedTheme by remember { mutableStateOf("all") }
    var showExportDialog by remember { mutableStateOf(false) }

    val currentLine = lines.find { it.id == playingLineId } ?: lines.firstOrNull() ?: StoryLine(
        id = "sample",
        projectId = project?.id ?: "",
        speaker = "Narrator",
        voice = VoiceCatalog.getDefaultVoice(project?.language ?: "en"),
        language = project?.language ?: "en",
        text = "StoryForge Studio ready to export your vertical cinematic story.",
        videoId = selectedVideoId
    )

    val activeVideo = VideoCatalog.getVideo(selectedVideoId) ?: VideoCatalog.VIDEOS.first()

    val filteredClips = remember(selectedTheme, searchQuery) {
        VideoCatalog.getVideosByTheme(selectedTheme).filter { clip ->
            searchQuery.isBlank() || clip.title.contains(searchQuery, ignoreCase = true) ||
                clip.tags.any { it.contains(searchQuery, ignoreCase = true) }
        }
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(StudioBlack)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 14.dp, vertical = 10.dp)
    ) {
        // Format & Export Bar
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .shadow(4.dp, RoundedCornerShape(12.dp))
                .border(1.dp, BorderBevelLight, RoundedCornerShape(12.dp)),
            colors = CardDefaults.cardColors(containerColor = StudioCardBg),
            shape = RoundedCornerShape(12.dp)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Ratio
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(StudioElevated)
                        .border(1.dp, BorderBevelDark, RoundedCornerShape(6.dp))
                        .padding(2.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    listOf("9:16" to "📱 9:16", "16:9" to "🖥️ 16:9").forEach { (ratio, label) ->
                        val isSelected = videoAspectRatio == ratio
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(4.dp))
                                .background(if (isSelected) GoldPrimary else Color.Transparent)
                                .clickable { onSetAspectRatio(ratio) }
                                .padding(horizontal = 8.dp, vertical = 5.dp)
                        ) {
                            Text(
                                text = label,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isSelected) Color.Black else TextMuted
                            )
                        }
                    }
                }

                // Resolution
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(StudioElevated)
                        .border(1.dp, BorderBevelDark, RoundedCornerShape(6.dp))
                        .padding(2.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    listOf("720p" to "720p", "1080p" to "1080p HQ").forEach { (res, label) ->
                        val isSelected = videoResolution == res
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(4.dp))
                                .background(if (isSelected) GoldPrimary else Color.Transparent)
                                .clickable { onSetResolution(res) }
                                .padding(horizontal = 8.dp, vertical = 5.dp)
                        ) {
                            Text(
                                text = label,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isSelected) Color.Black else TextMuted
                            )
                        }
                    }
                }

                // Export Button
                Button(
                    onClick = { showExportDialog = true },
                    colors = ButtonDefaults.buttonColors(containerColor = GoldPrimary, contentColor = Color.Black),
                    shape = RoundedCornerShape(8.dp),
                    contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                    modifier = Modifier.height(32.dp)
                ) {
                    Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(14.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Export", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Center 3D Smartphone Frame Mockup with Burnished Gold Bevel
        Box(
            modifier = Modifier.fillMaxWidth(),
            contentAlignment = Alignment.Center
        ) {
            Card(
                modifier = Modifier
                    .width(if (videoAspectRatio == "9:16") 270.dp else 340.dp)
                    .aspectRatio(if (videoAspectRatio == "9:16") 9f / 16f else 16f / 9f)
                    .shadow(16.dp, RoundedCornerShape(26.dp))
                    .border(2.5.dp, BorderGoldHighlight, RoundedCornerShape(26.dp)),
                colors = CardDefaults.cardColors(containerColor = StudioBlack),
                shape = RoundedCornerShape(26.dp)
            ) {
                Box(modifier = Modifier.fillMaxSize()) {
                    // Video Motion Texture
                    AsyncImage(
                        model = activeVideo.thumbnailUrl,
                        contentDescription = activeVideo.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )

                    // Cinematic Gradient Scrim
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(
                                Brush.verticalGradient(
                                    listOf(
                                        Color.Black.copy(alpha = 0.45f),
                                        Color.Transparent,
                                        Color.Black.copy(alpha = 0.88f)
                                    )
                                )
                            )
                    )

                    // Top Status Overlay
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(Color.Black.copy(alpha = 0.7f))
                                .border(1.dp, BorderGoldHighlight, RoundedCornerShape(6.dp))
                                .padding(horizontal = 8.dp, vertical = 3.dp)
                        ) {
                            Text(
                                text = currentLine.speaker,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = GoldBright
                            )
                        }

                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(Color.Black.copy(alpha = 0.7f))
                                .padding(horizontal = 8.dp, vertical = 3.dp)
                        ) {
                            Text(
                                text = "${String.format("%.1f", playbackSeconds)}s",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                        }
                    }

                    // Tactile Play/Pause Center Trigger
                    Box(
                        modifier = Modifier
                            .size(54.dp)
                            .shadow(8.dp, CircleShape)
                            .clip(CircleShape)
                            .background(Color.Black.copy(alpha = 0.65f))
                            .border(2.dp, BorderGoldHighlight, CircleShape)
                            .clickable { onTogglePlay() }
                            .align(Alignment.Center),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                            contentDescription = if (isPlaying) "Pause" else "Play",
                            tint = GoldBright,
                            modifier = Modifier.size(28.dp)
                        )
                    }

                    // Synchronized Karaoke Subtitles Banner
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .align(Alignment.BottomCenter)
                            .padding(12.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .shadow(8.dp, RoundedCornerShape(10.dp))
                                .clip(RoundedCornerShape(10.dp))
                                .background(Color.Black.copy(alpha = 0.82f))
                                .border(1.5.dp, GoldPrimary, RoundedCornerShape(10.dp))
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = currentLine.text.ifBlank { "..." },
                                fontSize = 12.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color.White,
                                textAlign = TextAlign.Center,
                                lineHeight = 17.sp
                            )
                        }

                        Spacer(modifier = Modifier.height(6.dp))

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.VolumeUp, contentDescription = null, tint = GoldBright, modifier = Modifier.size(11.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = "${activeVideo.title} • ${currentLine.voice.substringAfterLast("-").take(12)}",
                                fontSize = 9.sp,
                                color = Color.LightGray,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Multi-Video Timeline Sequencer
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .shadow(3.dp, RoundedCornerShape(12.dp))
                .border(1.dp, BorderBevelLight, RoundedCornerShape(12.dp)),
            colors = CardDefaults.cardColors(containerColor = StudioCardBg),
            shape = RoundedCornerShape(12.dp)
        ) {
            Column(modifier = Modifier.padding(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Movie, contentDescription = null, tint = GoldBright, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "Timeline Sequencer (${videoSequence.size} Clips)",
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            color = TextPureWhite
                        )
                    }

                    Button(
                        onClick = onAutoDistributeClips,
                        colors = ButtonDefaults.buttonColors(containerColor = StudioElevated, contentColor = GoldBright),
                        shape = RoundedCornerShape(6.dp),
                        border = androidx.compose.foundation.BorderStroke(1.dp, BorderGoldHighlight),
                        contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                        modifier = Modifier.height(26.dp)
                    ) {
                        Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(11.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Auto-Distribute", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))

                // Timeline Slots
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    items(videoSequence.mapIndexed { idx, vid -> idx to vid }) { (slotIdx, vidId) ->
                        val vid = VideoCatalog.getVideo(vidId) ?: VideoCatalog.VIDEOS.first()
                        val isCurrentVideo = selectedVideoId == vid.id

                        Box(
                            modifier = Modifier
                                .width(96.dp)
                                .height(115.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .border(
                                    1.5.dp,
                                    if (isCurrentVideo) BorderGoldHighlight else BorderBevelDark,
                                    RoundedCornerShape(8.dp)
                                )
                                .clickable { onAssignVideoToLine(currentLine.id, vid.id) }
                        ) {
                            AsyncImage(
                                model = vid.thumbnailUrl,
                                contentDescription = vid.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )

                            Box(modifier = Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.35f)))

                            Text(
                                text = "#${slotIdx + 1}",
                                fontSize = 9.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color.Black,
                                modifier = Modifier
                                    .padding(4.dp)
                                    .align(Alignment.TopStart)
                                    .clip(RoundedCornerShape(3.dp))
                                    .background(GoldPrimary)
                                    .padding(horizontal = 4.dp, vertical = 1.dp)
                            )

                            if (videoSequence.size > 1) {
                                Box(
                                    modifier = Modifier
                                        .padding(4.dp)
                                        .size(16.dp)
                                        .clip(CircleShape)
                                        .background(Color.Black.copy(alpha = 0.75f))
                                        .clickable { onRemoveTimelineClip(slotIdx) }
                                        .align(Alignment.TopEnd),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(Icons.Default.Close, contentDescription = "Remove", tint = Color.White, modifier = Modifier.size(10.dp))
                                }
                            }

                            Text(
                                text = vid.title,
                                fontSize = 8.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.align(Alignment.BottomCenter).padding(4.dp)
                            )
                        }
                    }

                    // Add Clip Slot
                    item {
                        Box(
                            modifier = Modifier
                                .width(85.dp)
                                .height(115.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .border(1.dp, BorderBevelLight, RoundedCornerShape(8.dp))
                                .background(StudioElevated)
                                .clickable {
                                    val unused = VideoCatalog.VIDEOS.find { !videoSequence.contains(it.id) } ?: VideoCatalog.VIDEOS.random()
                                    onAddTimelineClip(unused.id)
                                },
                            contentAlignment = Alignment.Center
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Icon(Icons.Default.Add, contentDescription = null, tint = GoldBright, modifier = Modifier.size(18.dp))
                                Spacer(modifier = Modifier.height(2.dp))
                                Text("Add Clip", fontSize = 9.sp, fontWeight = FontWeight.Bold, color = GoldBright)
                            }
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Curated Video Clips Library
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .shadow(3.dp, RoundedCornerShape(12.dp))
                .border(1.dp, BorderBevelLight, RoundedCornerShape(12.dp)),
            colors = CardDefaults.cardColors(containerColor = StudioCardBg),
            shape = RoundedCornerShape(12.dp)
        ) {
            Column(modifier = Modifier.padding(12.dp)) {
                Text(
                    text = "Curated Video Library (${filteredClips.size} Clips)",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = TextPureWhite
                )

                Spacer(modifier = Modifier.height(8.dp))

                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search forest, soldiers, stars, rain...", fontSize = 11.sp, color = TextSubtle) },
                    leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, modifier = Modifier.size(15.dp), tint = TextMuted) },
                    modifier = Modifier.fillMaxWidth(),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = BorderGoldHighlight,
                        unfocusedBorderColor = BorderBevelDark,
                        focusedContainerColor = StudioElevated,
                        unfocusedContainerColor = StudioElevated,
                        focusedTextColor = TextPureWhite,
                        unfocusedTextColor = TextPureWhite
                    ),
                    shape = RoundedCornerShape(8.dp)
                )

                Spacer(modifier = Modifier.height(8.dp))

                // Categories
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    VideoCatalog.THEMES.forEach { theme ->
                        val isSelected = selectedTheme == theme
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(if (isSelected) GoldPrimary else StudioElevated)
                                .border(
                                    1.dp,
                                    if (isSelected) BorderGoldHighlight else BorderBevelDark,
                                    RoundedCornerShape(6.dp)
                                )
                                .clickable { selectedTheme = theme }
                                .padding(horizontal = 9.dp, vertical = 4.dp)
                        ) {
                            Text(
                                text = theme.capitalize(),
                                fontSize = 10.sp,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                color = if (isSelected) Color.Black else TextMuted
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                // Motion Loop Cards
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    items(filteredClips, key = { it.id }) { clip ->
                        val isCurrent = selectedVideoId == clip.id

                        Card(
                            modifier = Modifier
                                .width(120.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .border(
                                    1.5.dp,
                                    if (isCurrent) BorderGoldHighlight else BorderBevelDark,
                                    RoundedCornerShape(8.dp)
                                )
                                .clickable { onAssignVideoToLine(currentLine.id, clip.id) },
                            colors = CardDefaults.cardColors(containerColor = StudioElevated)
                        ) {
                            Column {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(75.dp)
                                ) {
                                    AsyncImage(
                                        model = clip.thumbnailUrl,
                                        contentDescription = clip.title,
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier.fillMaxSize()
                                    )
                                    if (isCurrent) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxSize()
                                                .background(GoldPrimary.copy(alpha = 0.25f))
                                        )
                                    }
                                }
                                Column(modifier = Modifier.padding(6.dp)) {
                                    Text(
                                        text = clip.title,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = TextPureWhite,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = clip.theme.capitalize(),
                                        fontSize = 8.sp,
                                        color = TextMuted
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Navigation Footer
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 6.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedButton(onClick = onPrevStep) {
                Icon(Icons.Default.ChevronLeft, contentDescription = null, modifier = Modifier.size(15.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text("Back: Soundtrack", fontSize = 11.sp, color = TextPureWhite)
            }

            Button(
                onClick = { showExportDialog = true },
                colors = ButtonDefaults.buttonColors(containerColor = GoldPrimary, contentColor = Color.Black),
                shape = RoundedCornerShape(8.dp)
            ) {
                Icon(Icons.Default.Movie, contentDescription = null, modifier = Modifier.size(15.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text("Export Production Video", fontWeight = FontWeight.Bold, fontSize = 12.sp)
            }
        }
    }

    // Export Modal Dialog
    if (showExportDialog) {
        var exportProgress by remember { mutableFloatStateOf(0f) }
        var isRendering by remember { mutableStateOf(true) }
        var isRenderDone by remember { mutableStateOf(false) }

        LaunchedEffect(Unit) {
            for (step in 1..20) {
                delay(100)
                exportProgress = step / 20f
            }
            isRendering = false
            isRenderDone = true
        }

        AlertDialog(
            onDismissRequest = { if (!isRendering) showExportDialog = false },
            title = {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = if (isRenderDone) Icons.Default.CheckCircle else Icons.Default.Movie,
                        contentDescription = null,
                        tint = if (isRenderDone) EmeraldBright else GoldBright,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = if (isRenderDone) "Production Video Mastered!" else "Rendering Video (.mp4)",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                        color = TextPureWhite
                    )
                }
            },
            text = {
                Column(modifier = Modifier.fillMaxWidth()) {
                    if (isRendering) {
                        Text(
                            text = "Stitching ${videoSequence.size} motion loops, mastering $videoAspectRatio ($videoResolution) audio mix and synchronized captions...",
                            fontSize = 11.sp,
                            color = TextMuted
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        LinearProgressIndicator(
                            progress = { exportProgress },
                            modifier = Modifier.fillMaxWidth(),
                            color = GoldPrimary,
                            trackColor = StudioElevated
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "${(exportProgress * 100).toInt()}% Done",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = GoldBright,
                            modifier = Modifier.align(Alignment.End)
                        )
                    } else {
                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(150.dp),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Box(modifier = Modifier.fillMaxSize()) {
                                AsyncImage(
                                    model = activeVideo.thumbnailUrl,
                                    contentDescription = null,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.fillMaxSize()
                                )
                                Box(
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .background(Color.Black.copy(alpha = 0.5f)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                        Icon(Icons.Default.PlayArrow, contentDescription = null, tint = GoldBright, modifier = Modifier.size(34.dp))
                                        Text("Preview Ready", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        Text(
                            text = "✓ Master video formatted for $videoAspectRatio ($videoResolution) with acoustic score and synced gold captions.",
                            fontSize = 11.sp,
                            color = EmeraldBright,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }
            },
            confirmButton = {
                if (isRenderDone) {
                    Button(
                        onClick = { showExportDialog = false },
                        colors = ButtonDefaults.buttonColors(containerColor = GoldPrimary, contentColor = Color.Black)
                    ) {
                        Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Save Video to Device")
                    }
                }
            },
            dismissButton = {
                OutlinedButton(onClick = { showExportDialog = false }) {
                    Text(if (isRenderDone) "Close" else "Cancel", color = TextPureWhite)
                }
            },
            containerColor = StudioCardBg
        )
    }
}

private fun String.capitalize(): String =
    replaceFirstChar { if (it.isLowerCase()) it.titlecase() else it.toString() }
