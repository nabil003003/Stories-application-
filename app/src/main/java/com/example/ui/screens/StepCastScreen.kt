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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.PlayArrow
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
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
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
import com.example.model.StoryProject
import com.example.ui.components.CustomVoiceModal
import com.example.ui.theme.BorderBevelDark
import com.example.ui.theme.BorderBevelLight
import com.example.ui.theme.BorderGoldHighlight
import com.example.ui.theme.EmeraldBright
import com.example.ui.theme.EmeraldPrimary
import com.example.ui.theme.EmeraldSoft
import com.example.ui.theme.GoldBright
import com.example.ui.theme.GoldDark
import com.example.ui.theme.GoldPrimary
import com.example.ui.theme.GoldSoft
import com.example.ui.theme.RedAccent
import com.example.ui.theme.StudioBlack
import com.example.ui.theme.StudioCardBg
import com.example.ui.theme.StudioDarkBg
import com.example.ui.theme.StudioElevated
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPureWhite
import com.example.ui.theme.TextSubtle

@Composable
fun StepCastScreen(
    project: StoryProject?,
    characters: List<CharacterDef>,
    onAddCharacter: () -> Unit,
    onAddCustomVoice: (name: String, role: String, voiceBaseId: String, pitch: Float, speed: Float, style: String) -> Unit,
    onUpdateCharacter: (id: String, name: String, role: String, voice: String, pitch: Float, speed: Float, style: String) -> Unit,
    onDeleteCharacter: (String) -> Unit,
    onAuditionVoice: (voiceId: String, lang: String) -> Unit,
    onPrevStep: () -> Unit,
    onNextStep: () -> Unit,
    modifier: Modifier = Modifier
) {
    val lang = project?.language ?: "en"
    val isStory = project?.storyMode == "story"
    var showCustomVoiceModal by remember { mutableStateOf(false) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(StudioBlack)
            .padding(horizontal = 14.dp, vertical = 10.dp)
    ) {
        if (isStory) {
            // Solo Narrator 3D Studio Deck
            val narrator = characters.firstOrNull() ?: CharacterDef(
                id = "c-default",
                projectId = project?.id ?: "",
                name = "Christopher",
                role = "Lead Narrator",
                voice = VoiceCatalog.getDefaultVoice(lang),
                language = lang
            )

            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .shadow(6.dp, RoundedCornerShape(16.dp))
                    .border(1.5.dp, BorderGoldHighlight, RoundedCornerShape(16.dp)),
                colors = CardDefaults.cardColors(containerColor = StudioCardBg),
                shape = RoundedCornerShape(16.dp)
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    // Header Row
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(44.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(EmeraldSoft)
                                    .border(1.5.dp, EmeraldPrimary, RoundedCornerShape(12.dp)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Default.Mic, contentDescription = null, tint = EmeraldBright)
                            }
                            Spacer(modifier = Modifier.width(10.dp))
                            Column {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(
                                        text = narrator.name,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 15.sp,
                                        color = TextPureWhite
                                    )
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = narrator.language.uppercase(),
                                        fontSize = 9.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = GoldBright,
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(4.dp))
                                            .background(StudioElevated)
                                            .border(1.dp, BorderGoldHighlight, RoundedCornerShape(4.dp))
                                            .padding(horizontal = 6.dp, vertical = 2.dp)
                                    )
                                }
                                Text(
                                    text = "Lead Solo Storyteller • Full narrative voice",
                                    fontSize = 11.sp,
                                    color = TextMuted
                                )
                            }
                        }

                        Button(
                            onClick = { onAuditionVoice(narrator.voice, narrator.language) },
                            colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary, contentColor = Color.Black),
                            shape = RoundedCornerShape(8.dp),
                            contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                            modifier = Modifier.height(34.dp)
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Audition", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    Spacer(modifier = Modifier.height(14.dp))

                    // Voice Model Selector Dropdown
                    Text("Select Neural Narrator Timbre", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = TextPureWhite)
                    Spacer(modifier = Modifier.height(6.dp))

                    var voiceDropdownExpanded by remember { mutableStateOf(false) }
                    val currentVoiceInfo = VoiceCatalog.getVoice(narrator.voice)

                    Box(modifier = Modifier.fillMaxWidth()) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .shadow(2.dp, RoundedCornerShape(8.dp))
                                .clip(RoundedCornerShape(8.dp))
                                .background(StudioElevated)
                                .border(1.dp, BorderBevelLight, RoundedCornerShape(8.dp))
                                .clickable { voiceDropdownExpanded = true }
                                .padding(10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "${currentVoiceInfo?.flagEmoji ?: "🎙️"} ${currentVoiceInfo?.name ?: narrator.voice} — ${currentVoiceInfo?.style ?: ""}",
                                fontSize = 12.sp,
                                color = TextPureWhite,
                                fontWeight = FontWeight.SemiBold
                            )
                            Text("Change ▼", fontSize = 11.sp, color = GoldBright, fontWeight = FontWeight.Bold)
                        }

                        DropdownMenu(
                            expanded = voiceDropdownExpanded,
                            onDismissRequest = { voiceDropdownExpanded = false },
                            modifier = Modifier.fillMaxWidth(0.9f)
                        ) {
                            VoiceCatalog.VOICES.forEach { v ->
                                DropdownMenuItem(
                                    text = {
                                        Text("${v.flagEmoji} ${v.name} (${v.lang.uppercase()}) • ${v.style} [${v.gender}]")
                                    },
                                    onClick = {
                                        onUpdateCharacter(
                                            narrator.id,
                                            narrator.name,
                                            narrator.role,
                                            v.id,
                                            narrator.pitch,
                                            narrator.speed,
                                            narrator.style
                                        )
                                        voiceDropdownExpanded = false
                                    }
                                )
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(14.dp))

                    // Pace & Pitch Sliders
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Card(
                            modifier = Modifier.weight(1f),
                            colors = CardDefaults.cardColors(containerColor = StudioElevated),
                            shape = RoundedCornerShape(10.dp),
                            border = androidx.compose.foundation.BorderStroke(1.dp, BorderBevelDark)
                        ) {
                            Column(modifier = Modifier.padding(10.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("Narration Pace", fontSize = 10.sp, fontWeight = FontWeight.SemiBold, color = TextMuted)
                                    Text("${String.format("%.2f", narrator.speed)}x", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = GoldBright)
                                }
                                Slider(
                                    value = narrator.speed,
                                    onValueChange = {
                                        onUpdateCharacter(narrator.id, narrator.name, narrator.role, narrator.voice, narrator.pitch, it, narrator.style)
                                    },
                                    valueRange = 0.75f..1.35f,
                                    colors = SliderDefaults.colors(thumbColor = EmeraldPrimary, activeTrackColor = EmeraldPrimary)
                                )
                            }
                        }

                        Card(
                            modifier = Modifier.weight(1f),
                            colors = CardDefaults.cardColors(containerColor = StudioElevated),
                            shape = RoundedCornerShape(10.dp),
                            border = androidx.compose.foundation.BorderStroke(1.dp, BorderBevelDark)
                        ) {
                            Column(modifier = Modifier.padding(10.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("Vocal Pitch", fontSize = 10.sp, fontWeight = FontWeight.SemiBold, color = TextMuted)
                                    Text("${String.format("%.2f", narrator.pitch)}x", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = GoldBright)
                                }
                                Slider(
                                    value = narrator.pitch,
                                    onValueChange = {
                                        onUpdateCharacter(narrator.id, narrator.name, narrator.role, narrator.voice, it, narrator.speed, narrator.style)
                                    },
                                    valueRange = 0.75f..1.25f,
                                    colors = SliderDefaults.colors(thumbColor = EmeraldPrimary, activeTrackColor = EmeraldPrimary)
                                )
                            }
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.weight(1f))
        } else {
            // Dialogue Cast Mode
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Cast Members (${characters.size})",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = TextPureWhite
                )

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    // Custom Voice Creator Button
                    Button(
                        onClick = { showCustomVoiceModal = true },
                        colors = ButtonDefaults.buttonColors(containerColor = StudioElevated, contentColor = GoldBright),
                        shape = RoundedCornerShape(8.dp),
                        border = androidx.compose.foundation.BorderStroke(1.dp, BorderGoldHighlight),
                        contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 8.dp, vertical = 4.dp),
                        modifier = Modifier.height(32.dp)
                    ) {
                        Icon(Icons.Default.Mic, contentDescription = null, modifier = Modifier.size(14.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Import Voice", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }

                    // Add Standard Cast Member
                    Button(
                        onClick = onAddCharacter,
                        colors = ButtonDefaults.buttonColors(containerColor = GoldPrimary, contentColor = Color.Black),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 8.dp, vertical = 4.dp),
                        modifier = Modifier.height(32.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(14.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Add Actor", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(characters, key = { it.id }) { char ->
                    var voiceMenuExpanded by remember { mutableStateOf(false) }
                    val currentVoice = VoiceCatalog.getVoice(char.voice)

                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .shadow(3.dp, RoundedCornerShape(12.dp))
                            .border(1.dp, BorderBevelLight, RoundedCornerShape(12.dp)),
                        colors = CardDefaults.cardColors(containerColor = StudioCardBg),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            // Top Row: Avatar, Name, Audition & Delete
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Box(
                                        modifier = Modifier
                                            .size(36.dp)
                                            .clip(CircleShape)
                                            .background(GoldSoft)
                                            .border(1.dp, GoldPrimary, CircleShape),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = char.name.take(2).uppercase(),
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 12.sp,
                                            color = GoldBright
                                        )
                                    }

                                    Spacer(modifier = Modifier.width(10.dp))

                                    Column {
                                        Text(
                                            text = char.name,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp,
                                            color = TextPureWhite
                                        )
                                        Text(
                                            text = "${char.role} • ${currentVoice?.name ?: char.voice}",
                                            fontSize = 10.sp,
                                            color = TextMuted
                                        )
                                    }
                                }

                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    IconButton(
                                        onClick = { onAuditionVoice(char.voice, char.language) },
                                        modifier = Modifier.size(30.dp)
                                    ) {
                                        Icon(Icons.Default.PlayArrow, contentDescription = "Audition", tint = GoldBright, modifier = Modifier.size(18.dp))
                                    }

                                    if (characters.size > 1) {
                                        IconButton(
                                            onClick = { onDeleteCharacter(char.id) },
                                            modifier = Modifier.size(28.dp)
                                        ) {
                                            Icon(Icons.Default.Delete, contentDescription = "Delete", tint = RedAccent, modifier = Modifier.size(15.dp))
                                        }
                                    }
                                }
                            }

                            Spacer(modifier = Modifier.height(8.dp))

                            // Voice Model Selector Dropdown
                            Box(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(StudioElevated)
                                        .border(1.dp, BorderBevelDark, RoundedCornerShape(8.dp))
                                        .clickable { voiceMenuExpanded = true }
                                        .padding(horizontal = 10.dp, vertical = 7.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "${currentVoice?.flagEmoji ?: "🎙️"} ${currentVoice?.name ?: char.voice} (${currentVoice?.region ?: ""})",
                                        fontSize = 11.sp,
                                        color = TextPureWhite
                                    )
                                    Text("Change", fontSize = 10.sp, color = GoldBright, fontWeight = FontWeight.Bold)
                                }

                                DropdownMenu(
                                    expanded = voiceMenuExpanded,
                                    onDismissRequest = { voiceMenuExpanded = false }
                                ) {
                                    VoiceCatalog.VOICES.forEach { v ->
                                        DropdownMenuItem(
                                            text = { Text("${v.flagEmoji} ${v.name} (${v.lang.uppercase()}) — ${v.style}") },
                                            onClick = {
                                                onUpdateCharacter(char.id, char.name, char.role, v.id, char.pitch, char.speed, char.style)
                                                voiceMenuExpanded = false
                                            }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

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
                Text("Back: Script", fontSize = 11.sp, color = TextPureWhite)
            }

            Button(
                onClick = onNextStep,
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (isStory) EmeraldPrimary else GoldPrimary,
                    contentColor = Color.Black
                ),
                shape = RoundedCornerShape(8.dp)
            ) {
                Text(
                    text = "Next: Soundtrack",
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp
                )
                Spacer(modifier = Modifier.width(4.dp))
                Icon(Icons.Default.ChevronRight, contentDescription = null, modifier = Modifier.size(15.dp))
            }
        }
    }

    // Custom Voice Synthesis Modal
    CustomVoiceModal(
        isOpen = showCustomVoiceModal,
        currentLang = lang,
        onDismiss = { showCustomVoiceModal = false },
        onAudition = onAuditionVoice,
        onCreateCustomVoice = { name, role, baseVoice, pitch, speed, style ->
            onAddCustomVoice(name, role, baseVoice, pitch, speed, style)
        }
    )
}
