package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.CallMerge
import androidx.compose.material.icons.filled.CallSplit
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.ImportExport
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.catalog.VoiceCatalog
import com.example.model.CharacterDef
import com.example.model.StoryLine
import com.example.model.StoryProject
import com.example.ui.theme.BorderBevelDark
import com.example.ui.theme.BorderBevelLight
import com.example.ui.theme.BorderGoldHighlight
import com.example.ui.theme.EmeraldBright
import com.example.ui.theme.EmeraldDark
import com.example.ui.theme.EmeraldPrimary
import com.example.ui.theme.EmeraldSoft
import com.example.ui.theme.GoldBright
import com.example.ui.theme.GoldDark
import com.example.ui.theme.GoldPrimary
import com.example.ui.theme.GoldSoft
import com.example.ui.theme.RedAccent
import com.example.ui.theme.RedSoft
import com.example.ui.theme.StudioBlack
import com.example.ui.theme.StudioCardBg
import com.example.ui.theme.StudioDarkBg
import com.example.ui.theme.StudioElevated
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPureWhite
import com.example.ui.theme.TextSubtle

@Composable
fun StepScriptScreen(
    project: StoryProject?,
    lines: List<StoryLine>,
    characters: List<CharacterDef>,
    playingLineId: String?,
    smartActingEnabled: Boolean,
    onToggleSmartActing: () -> Unit,
    onSetMode: (String) -> Unit,
    onSetLanguage: (String) -> Unit,
    onAddLine: () -> Unit,
    onUpdateLineText: (String, String) -> Unit,
    onUpdateLineSpeaker: (String, String, String) -> Unit,
    onUpdateLineMood: (String, String) -> Unit,
    onUpdateLineCameraShot: (String, String) -> Unit,
    onDeleteLine: (String) -> Unit,
    onSplitLine: (String) -> Unit,
    onMergeLine: (String) -> Unit,
    onClearAllLines: () -> Unit,
    onPreviewLine: (StoryLine) -> Unit,
    onImportScript: (String) -> Unit,
    onOpenBiblio: () -> Unit,
    onNextStep: () -> Unit,
    modifier: Modifier = Modifier
) {
    var showImportDialog by remember { mutableStateOf(false) }
    var importText by remember { mutableStateOf("") }
    var showClearConfirm by remember { mutableStateOf(false) }

    val totalWords = lines.sumOf {
        it.text.trim().split(Regex("\\s+")).count { w -> w.isNotBlank() }
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(StudioBlack)
            .padding(horizontal = 14.dp, vertical = 10.dp)
    ) {
        // Top 3D Control Console: Mode (Story vs Dialogue), Smart Acting, Biblio, Import, Clear
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .shadow(4.dp, RoundedCornerShape(12.dp))
                .border(1.dp, BorderBevelLight, RoundedCornerShape(12.dp)),
            colors = CardDefaults.cardColors(containerColor = StudioCardBg),
            shape = RoundedCornerShape(12.dp)
        ) {
            Column(modifier = Modifier.padding(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // Production Mode Switcher: Solo Story vs Dialogue Cast
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .background(StudioElevated)
                            .border(1.dp, BorderBevelDark, RoundedCornerShape(8.dp))
                            .padding(2.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        val isStory = project?.storyMode == "story"
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(if (isStory) EmeraldPrimary else Color.Transparent)
                                .clickable { onSetMode("story") }
                                .padding(horizontal = 8.dp, vertical = 5.dp)
                        ) {
                            Text(
                                text = "Solo Story",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isStory) Color.Black else TextMuted
                            )
                        }

                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(if (!isStory) GoldPrimary else Color.Transparent)
                                .clickable { onSetMode("dialogue") }
                                .padding(horizontal = 8.dp, vertical = 5.dp)
                        ) {
                            Text(
                                text = "Dialogue Cast",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (!isStory) Color.Black else TextMuted
                            )
                        }
                    }

                    // Smart Acting Prosody Badge Toggle
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .background(if (smartActingEnabled) GoldSoft else StudioElevated)
                            .border(
                                1.dp,
                                if (smartActingEnabled) BorderGoldHighlight else BorderBevelDark,
                                RoundedCornerShape(8.dp)
                            )
                            .clickable { onToggleSmartActing() }
                            .padding(horizontal = 8.dp, vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.GraphicEq,
                            contentDescription = null,
                            tint = if (smartActingEnabled) GoldBright else TextMuted,
                            modifier = Modifier.size(13.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = if (smartActingEnabled) "Smart Acting" else "Dry Speech",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (smartActingEnabled) GoldBright else TextMuted
                        )
                    }

                    // Biblio & Import Action Buttons
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        // Biblio Quick Button
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(StudioElevated)
                                .border(1.dp, BorderGoldHighlight, RoundedCornerShape(6.dp))
                                .clickable { onOpenBiblio() }
                                .padding(horizontal = 8.dp, vertical = 5.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.Book, contentDescription = null, tint = GoldBright, modifier = Modifier.size(12.dp))
                                Spacer(modifier = Modifier.width(3.dp))
                                Text("Biblio", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = GoldBright)
                            }
                        }

                        Spacer(modifier = Modifier.width(4.dp))

                        // Import Script Button
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(StudioElevated)
                                .border(1.dp, BorderBevelLight, RoundedCornerShape(6.dp))
                                .clickable { showImportDialog = true }
                                .padding(horizontal = 8.dp, vertical = 5.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.ImportExport, contentDescription = null, tint = TextPureWhite, modifier = Modifier.size(12.dp))
                                Spacer(modifier = Modifier.width(3.dp))
                                Text("Paste", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = TextPureWhite)
                            }
                        }

                        Spacer(modifier = Modifier.width(4.dp))

                        // Clear Button
                        IconButton(
                            onClick = { showClearConfirm = true },
                            modifier = Modifier.size(28.dp)
                        ) {
                            Icon(Icons.Default.Delete, contentDescription = "Clear", tint = RedAccent, modifier = Modifier.size(15.dp))
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(10.dp))

        // Scene Beats & Canvas List
        if (lines.isEmpty()) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .shadow(4.dp, RoundedCornerShape(16.dp))
                    .clip(RoundedCornerShape(16.dp))
                    .background(StudioCardBg)
                    .border(1.5.dp, BorderBevelDark, RoundedCornerShape(16.dp))
                    .padding(20.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Box(
                        modifier = Modifier
                            .size(54.dp)
                            .clip(CircleShape)
                            .background(StudioElevated)
                            .border(1.5.dp, BorderGoldHighlight, CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(text = "✍️", fontSize = 24.sp)
                    }

                    Spacer(modifier = Modifier.height(12.dp))

                    Text(
                        text = if (project?.language == "ar") "ابدأ كتابة قصتك أو اختر من المكتبة" else "Script Canvas Ready",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                        color = TextPureWhite
                    )

                    Spacer(modifier = Modifier.height(4.dp))

                    Text(
                        text = if (project?.language == "ar") "اختر قصة جاهزة مجاناً من المكتبة أو أضف مقطعك السردي الأول" else "Load a ready-made script from the Free Library or write your first scene beat.",
                        fontSize = 11.sp,
                        color = TextMuted,
                        textAlign = androidx.compose.ui.text.style.TextAlign.Center
                    )

                    Spacer(modifier = Modifier.height(16.dp))

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = onOpenBiblio,
                            colors = ButtonDefaults.buttonColors(containerColor = GoldPrimary, contentColor = Color.Black),
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Free Story Library", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }

                        Button(
                            onClick = onAddLine,
                            colors = ButtonDefaults.buttonColors(containerColor = StudioElevated, contentColor = TextPureWhite),
                            shape = RoundedCornerShape(8.dp),
                            border = androidx.compose.foundation.BorderStroke(1.dp, BorderBevelLight)
                        ) {
                            Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Add Beat", fontSize = 11.sp)
                        }
                    }
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                itemsIndexed(lines, key = { _, line -> line.id }) { index, line ->
                    val isPlaying = playingLineId == line.id

                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .shadow(if (isPlaying) 6.dp else 2.dp, RoundedCornerShape(12.dp))
                            .border(
                                1.5.dp,
                                if (isPlaying) BorderGoldHighlight else BorderBevelDark,
                                RoundedCornerShape(12.dp)
                            ),
                        colors = CardDefaults.cardColors(
                            containerColor = if (isPlaying) StudioElevated else StudioCardBg
                        ),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            // Top Row: Speaker, Shot, Mood & Audio Preview
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    // Speaker Pill with Dropdown
                                    var speakerMenuExpanded by remember { mutableStateOf(false) }
                                    Box {
                                        Row(
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(6.dp))
                                                .background(if (project?.storyMode == "story") EmeraldSoft else GoldSoft)
                                                .border(
                                                    1.dp,
                                                    if (project?.storyMode == "story") EmeraldPrimary else GoldPrimary,
                                                    RoundedCornerShape(6.dp)
                                                )
                                                .clickable { speakerMenuExpanded = true }
                                                .padding(horizontal = 8.dp, vertical = 3.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = line.speaker,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 11.sp,
                                                color = if (project?.storyMode == "story") EmeraldBright else GoldBright
                                            )
                                        }

                                        DropdownMenu(
                                            expanded = speakerMenuExpanded,
                                            onDismissRequest = { speakerMenuExpanded = false }
                                        ) {
                                            characters.forEach { char ->
                                                DropdownMenuItem(
                                                    text = { Text("${char.name} (${char.voice})") },
                                                    onClick = {
                                                        onUpdateLineSpeaker(line.id, char.name, char.voice)
                                                        speakerMenuExpanded = false
                                                    }
                                                )
                                            }
                                        }
                                    }

                                    Spacer(modifier = Modifier.width(6.dp))

                                    // Camera Shot
                                    var shotMenuExpanded by remember { mutableStateOf(false) }
                                    Box {
                                        Text(
                                            text = line.cameraShot.replace("-", " ").capitalize(),
                                            fontSize = 9.sp,
                                            color = TextMuted,
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(4.dp))
                                                .background(StudioElevated)
                                                .border(1.dp, BorderBevelDark, RoundedCornerShape(4.dp))
                                                .clickable { shotMenuExpanded = true }
                                                .padding(horizontal = 6.dp, vertical = 3.dp)
                                        )

                                        DropdownMenu(
                                            expanded = shotMenuExpanded,
                                            onDismissRequest = { shotMenuExpanded = false }
                                        ) {
                                            listOf("close-up", "medium", "over-the-shoulder", "two-shot", "reaction").forEach { shot ->
                                                DropdownMenuItem(
                                                    text = { Text(shot.replace("-", " ").capitalize()) },
                                                    onClick = {
                                                        onUpdateLineCameraShot(line.id, shot)
                                                        shotMenuExpanded = false
                                                    }
                                                )
                                            }
                                        }
                                    }

                                    Spacer(modifier = Modifier.width(6.dp))

                                    // Mood / Style
                                    var moodMenuExpanded by remember { mutableStateOf(false) }
                                    Box {
                                        Text(
                                            text = line.mood,
                                            fontSize = 9.sp,
                                            color = TextSubtle,
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(4.dp))
                                                .background(StudioElevated)
                                                .clickable { moodMenuExpanded = true }
                                                .padding(horizontal = 6.dp, vertical = 3.dp)
                                        )

                                        DropdownMenu(
                                            expanded = moodMenuExpanded,
                                            onDismissRequest = { moodMenuExpanded = false }
                                        ) {
                                            VoiceCatalog.STYLES.forEach { style ->
                                                DropdownMenuItem(
                                                    text = { Text(style.name) },
                                                    onClick = {
                                                        onUpdateLineMood(line.id, style.id)
                                                        moodMenuExpanded = false
                                                    }
                                                )
                                            }
                                        }
                                    }
                                }

                                // Actions: Listen, Split, Merge, Delete
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    // Play / Preview Button
                                    IconButton(
                                        onClick = { onPreviewLine(line) },
                                        modifier = Modifier.size(30.dp)
                                    ) {
                                        Icon(
                                            imageVector = if (isPlaying) Icons.Default.Stop else Icons.Default.PlayArrow,
                                            contentDescription = if (isPlaying) "Stop" else "Listen",
                                            tint = if (isPlaying) RedAccent else GoldBright,
                                            modifier = Modifier.size(17.dp)
                                        )
                                    }

                                    // Split Button
                                    IconButton(
                                        onClick = { onSplitLine(line.id) },
                                        modifier = Modifier.size(26.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.CallSplit,
                                            contentDescription = "Split beat",
                                            tint = TextMuted,
                                            modifier = Modifier.size(13.dp)
                                        )
                                    }

                                    // Merge Button
                                    if (index < lines.size - 1) {
                                        IconButton(
                                            onClick = { onMergeLine(line.id) },
                                            modifier = Modifier.size(26.dp)
                                        ) {
                                            Icon(
                                                imageVector = Icons.Default.CallMerge,
                                                contentDescription = "Merge beat",
                                                tint = TextMuted,
                                                modifier = Modifier.size(13.dp)
                                            )
                                        }
                                    }

                                    // Delete Button
                                    IconButton(
                                        onClick = { onDeleteLine(line.id) },
                                        modifier = Modifier.size(26.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Delete,
                                            contentDescription = "Delete beat",
                                            tint = RedAccent.copy(alpha = 0.8f),
                                            modifier = Modifier.size(13.dp)
                                        )
                                    }
                                }
                            }

                            Spacer(modifier = Modifier.height(6.dp))

                            // Beat Spoken Text Field
                            OutlinedTextField(
                                value = line.text,
                                onValueChange = { onUpdateLineText(line.id, it) },
                                placeholder = { Text("Write cinematic narrative beat or character dialogue...", fontSize = 12.sp, color = TextSubtle) },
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
                        }
                    }
                }

                item {
                    Button(
                        onClick = onAddLine,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 4.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = StudioElevated,
                            contentColor = GoldBright
                        ),
                        shape = RoundedCornerShape(10.dp),
                        border = androidx.compose.foundation.BorderStroke(1.dp, BorderBevelLight)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (project?.storyMode == "story") "Add Scene Beat" else "Add Dialogue Beat",
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        // Navigation Footer: Word count & Proceed to Cast
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 4.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "${lines.size} ${if (lines.size == 1) "beat" else "beats"} • $totalWords words",
                fontSize = 11.sp,
                color = TextMuted
            )

            Button(
                onClick = onNextStep,
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (project?.storyMode == "story") EmeraldPrimary else GoldPrimary,
                    contentColor = Color.Black
                ),
                shape = RoundedCornerShape(8.dp)
            ) {
                Text(
                    text = if (project?.storyMode == "story") "Next: Solo Narrator" else "Next: Voice Cast",
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp
                )
                Spacer(modifier = Modifier.width(4.dp))
                Icon(Icons.Default.ChevronRight, contentDescription = null, modifier = Modifier.size(15.dp))
            }
        }
    }

    // Import Script Dialog
    if (showImportDialog) {
        AlertDialog(
            onDismissRequest = { showImportDialog = false },
            title = {
                Text(
                    text = "Import Screenplay or Prose",
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp,
                    color = TextPureWhite
                )
            },
            text = {
                Column {
                    Text(
                        text = "Paste text with 'Speaker: Dialogue' or prose paragraphs. StoryForge parses beats, voices, and camera shots automatically.",
                        fontSize = 11.sp,
                        color = TextMuted
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = importText,
                        onValueChange = { importText = it },
                        placeholder = { Text("Narrator: High above the obsidian mountains, ancient stars aligned...") },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(160.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = GoldPrimary,
                            unfocusedBorderColor = BorderBevelLight,
                            focusedContainerColor = StudioElevated,
                            unfocusedContainerColor = StudioElevated,
                            focusedTextColor = TextPureWhite,
                            unfocusedTextColor = TextPureWhite
                        )
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (importText.isNotBlank()) {
                            onImportScript(importText)
                            importText = ""
                            showImportDialog = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = GoldPrimary, contentColor = Color.Black)
                ) {
                    Text("Parse & Import", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                OutlinedButton(onClick = { showImportDialog = false }) {
                    Text("Cancel", color = TextPureWhite)
                }
            },
            containerColor = StudioCardBg
        )
    }

    // Clear confirmation dialog
    if (showClearConfirm) {
        AlertDialog(
            onDismissRequest = { showClearConfirm = false },
            title = { Text("Clear Canvas?", fontWeight = FontWeight.Bold, color = TextPureWhite) },
            text = { Text("This will remove all scene beats from the current story.", color = TextMuted) },
            confirmButton = {
                Button(
                    onClick = {
                        onClearAllLines()
                        showClearConfirm = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = RedAccent, contentColor = Color.White)
                ) {
                    Text("Clear Canvas")
                }
            },
            dismissButton = {
                OutlinedButton(onClick = { showClearConfirm = false }) {
                    Text("Cancel", color = TextPureWhite)
                }
            },
            containerColor = StudioCardBg
        )
    }
}

private fun String.capitalize(): String =
    replaceFirstChar { if (it.isLowerCase()) it.titlecase() else it.toString() }
