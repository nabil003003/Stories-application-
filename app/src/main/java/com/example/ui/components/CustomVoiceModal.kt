package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.catalog.VoiceCatalog
import com.example.model.VoiceInfo
import com.example.ui.theme.BorderBevelLight
import com.example.ui.theme.BorderGoldHighlight
import com.example.ui.theme.GoldBright
import com.example.ui.theme.GoldDark
import com.example.ui.theme.GoldPrimary
import com.example.ui.theme.GoldSoft
import com.example.ui.theme.StudioCardBg
import com.example.ui.theme.StudioElevated
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPureWhite
import com.example.ui.theme.TextSubtle

@Composable
fun CustomVoiceModal(
    isOpen: Boolean,
    currentLang: String,
    onDismiss: () -> Unit,
    onAudition: (voiceId: String, lang: String) -> Unit,
    onCreateCustomVoice: (name: String, role: String, voiceBaseId: String, pitch: Float, speed: Float, style: String) -> Unit
) {
    if (!isOpen) return

    val availableBases = remember(currentLang) {
        VoiceCatalog.getVoicesForLanguage(currentLang).ifEmpty { VoiceCatalog.VOICES.take(8) }
    }

    var actorName by remember { mutableStateOf("") }
    var actorRole by remember { mutableStateOf("Lead Role") }
    var selectedBaseVoice by remember { mutableStateOf(availableBases.firstOrNull()?.id ?: "en-US-ChristopherNeural") }
    var pitch by remember { mutableFloatStateOf(1.0f) }
    var speed by remember { mutableFloatStateOf(1.0f) }
    var selectedStyle by remember { mutableStateOf("Cinematic") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(36.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .background(GoldSoft)
                            .border(1.dp, GoldPrimary, RoundedCornerShape(8.dp)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.Mic,
                            contentDescription = null,
                            tint = GoldBright,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    Spacer(modifier = Modifier.width(10.dp))
                    Column {
                        Text(
                            text = "Import / Synthesize Voice",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = TextPureWhite
                        )
                        Text(
                            text = "Custom Neural Timbre & Pitch",
                            fontSize = 11.sp,
                            color = GoldBright
                        )
                    }
                }

                IconButton(onClick = onDismiss, modifier = Modifier.size(32.dp)) {
                    Icon(Icons.Default.Close, contentDescription = "Close", tint = TextMuted)
                }
            }
        },
        text = {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Character / Voice Name
                Text("Voice / Character Name", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = TextPureWhite)
                Spacer(modifier = Modifier.height(4.dp))
                OutlinedTextField(
                    value = actorName,
                    onValueChange = { actorName = it },
                    placeholder = { Text("e.g. Ancient Elder, Cyber Hacker, Queen Elissa") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = GoldPrimary,
                        unfocusedBorderColor = BorderBevelLight,
                        focusedContainerColor = StudioElevated,
                        unfocusedContainerColor = StudioElevated
                    ),
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(modifier = Modifier.height(10.dp))

                // Role
                Text("Role & Persona", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = TextPureWhite)
                Spacer(modifier = Modifier.height(4.dp))
                OutlinedTextField(
                    value = actorRole,
                    onValueChange = { actorRole = it },
                    placeholder = { Text("e.g. Antagonist, Mystic Guide, Comic Relief") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = GoldPrimary,
                        unfocusedBorderColor = BorderBevelLight,
                        focusedContainerColor = StudioElevated,
                        unfocusedContainerColor = StudioElevated
                    ),
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(modifier = Modifier.height(12.dp))

                // Base Acoustic Model Selector
                Text("Base Neural Timbre Model", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = TextPureWhite)
                Spacer(modifier = Modifier.height(6.dp))

                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    items(availableBases) { v ->
                        val isSelected = selectedBaseVoice == v.id
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (isSelected) GoldSoft else StudioElevated)
                                .border(
                                    1.dp,
                                    if (isSelected) BorderGoldHighlight else BorderBevelLight,
                                    RoundedCornerShape(8.dp)
                                )
                                .clickable { selectedBaseVoice = v.id }
                                .padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Column {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(text = v.flagEmoji, fontSize = 12.sp)
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = v.name,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isSelected) GoldBright else TextPureWhite
                                    )
                                }
                                Text(
                                    text = "${v.gender} • ${v.style}",
                                    fontSize = 9.sp,
                                    color = TextMuted
                                )
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Pitch & Speed Sliders
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Base Pitch", fontSize = 10.sp, color = TextMuted)
                            Text("${String.format("%.2f", pitch)}x", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = GoldBright)
                        }
                        Slider(
                            value = pitch,
                            onValueChange = { pitch = it },
                            valueRange = 0.70f..1.40f,
                            colors = SliderDefaults.colors(thumbColor = GoldPrimary, activeTrackColor = GoldPrimary)
                        )
                    }

                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Cadence / Speed", fontSize = 10.sp, color = TextMuted)
                            Text("${String.format("%.2f", speed)}x", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = GoldBright)
                        }
                        Slider(
                            value = speed,
                            onValueChange = { speed = it },
                            valueRange = 0.75f..1.35f,
                            colors = SliderDefaults.colors(thumbColor = GoldPrimary, activeTrackColor = GoldPrimary)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                // Audition Preview Button
                OutlinedButton(
                    onClick = { onAudition(selectedBaseVoice, currentLang) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = null, tint = GoldBright, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("Audition Voice Sample", color = GoldBright, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val finalName = actorName.ifBlank { "Custom Character" }
                    onCreateCustomVoice(finalName, actorRole, selectedBaseVoice, pitch, speed, selectedStyle)
                    onDismiss()
                },
                colors = ButtonDefaults.buttonColors(containerColor = GoldPrimary, contentColor = Color.Black)
            ) {
                Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text("Add Custom Voice")
            }
        },
        dismissButton = {
            OutlinedButton(onClick = onDismiss) {
                Text("Cancel", color = TextPureWhite)
            }
        },
        containerColor = StudioCardBg
    )
}
