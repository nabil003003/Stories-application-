package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Close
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
import com.example.catalog.StoryBiblioCatalog
import com.example.catalog.StoryTemplate
import com.example.ui.theme.BorderBevelLight
import com.example.ui.theme.BorderGoldHighlight
import com.example.ui.theme.EmeraldBright
import com.example.ui.theme.EmeraldPrimary
import com.example.ui.theme.EmeraldSoft
import com.example.ui.theme.GoldBright
import com.example.ui.theme.GoldPrimary
import com.example.ui.theme.GoldSoft
import com.example.ui.theme.StudioCardBg
import com.example.ui.theme.StudioElevated
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPureWhite
import com.example.ui.theme.TextSubtle

@Composable
fun StoryBiblioModal(
    isOpen: Boolean,
    onDismiss: () -> Unit,
    onSelectTemplate: (String) -> Unit
) {
    if (!isOpen) return

    var selectedLangFilter by remember { mutableStateOf("all") }

    val filteredStories = remember(selectedLangFilter) {
        if (selectedLangFilter == "all") {
            StoryBiblioCatalog.TEMPLATES
        } else {
            StoryBiblioCatalog.TEMPLATES.filter { it.language == selectedLangFilter }
        }
    }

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
                            imageVector = Icons.Default.Book,
                            contentDescription = null,
                            tint = GoldBright,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    Spacer(modifier = Modifier.width(10.dp))
                    Column {
                        Text(
                            text = "Free Story Library (Biblio)",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = TextPureWhite
                        )
                        Text(
                            text = "Instant 1-Click Professional Scripts",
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
                Text(
                    text = "Select any curated story to instantly populate your screenplay, narrator casting, background classical music, and video motion sequence.",
                    fontSize = 11.sp,
                    color = TextMuted,
                    lineHeight = 15.sp
                )

                Spacer(modifier = Modifier.height(10.dp))

                // Language Filters Bar
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    listOf(
                        "all" to "All Stories (6)",
                        "en" to "English 🇺🇸",
                        "ar" to "العربية 🇸🇦",
                        "fr" to "Français 🇫🇷"
                    ).forEach { (code, label) ->
                        val isSelected = selectedLangFilter == code
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(if (isSelected) GoldPrimary else StudioElevated)
                                .border(
                                    1.dp,
                                    if (isSelected) BorderGoldHighlight else BorderBevelLight,
                                    RoundedCornerShape(6.dp)
                                )
                                .clickable { selectedLangFilter = code }
                                .padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Text(
                                text = label,
                                fontSize = 11.sp,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                color = if (isSelected) Color.Black else TextPureWhite
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Stories List
                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(340.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    items(filteredStories, key = { it.id }) { story ->
                        StoryCardItem(
                            story = story,
                            onSelect = {
                                onSelectTemplate(story.id)
                                onDismiss()
                            }
                        )
                    }
                }
            }
        },
        confirmButton = {
            OutlinedButton(onClick = onDismiss) {
                Text("Close", color = TextPureWhite)
            }
        },
        containerColor = StudioCardBg
    )
}

@Composable
private fun StoryCardItem(
    story: StoryTemplate,
    onSelect: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .border(1.dp, BorderBevelLight, RoundedCornerShape(12.dp))
            .clickable { onSelect() },
        colors = CardDefaults.cardColors(containerColor = StudioElevated),
        shape = RoundedCornerShape(12.dp)
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            // Header Row: Title & Genre Badges
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        text = story.title,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                        color = TextPureWhite
                    )
                }

                Spacer(modifier = Modifier.width(6.dp))

                // Mode badge
                val isStory = story.mode == "story"
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(4.dp))
                        .background(if (isStory) EmeraldSoft else GoldSoft)
                        .border(
                            1.dp,
                            if (isStory) EmeraldPrimary else GoldPrimary,
                            RoundedCornerShape(4.dp)
                        )
                        .padding(horizontal = 6.dp, vertical = 2.dp)
                ) {
                    Text(
                        text = if (isStory) "Solo Story" else "Dialogue",
                        fontSize = 9.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isStory) EmeraldBright else GoldBright
                    )
                }
            }

            Spacer(modifier = Modifier.height(4.dp))

            // Genre & Language
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = story.genre,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = GoldBright
                )
                Text(
                    text = " • ",
                    fontSize = 11.sp,
                    color = TextSubtle
                )
                Text(
                    text = when (story.language) {
                        "ar" -> "العربية"
                        "fr" -> "Français"
                        else -> "English"
                    },
                    fontSize = 10.sp,
                    color = TextMuted
                )
            }

            Spacer(modifier = Modifier.height(6.dp))

            // Synopsis
            Text(
                text = story.synopsis,
                fontSize = 11.sp,
                color = TextMuted,
                lineHeight = 14.sp
            )

            Spacer(modifier = Modifier.height(10.dp))

            // Load Button
            Button(
                onClick = onSelect,
                colors = ButtonDefaults.buttonColors(
                    containerColor = GoldPrimary,
                    contentColor = Color.Black
                ),
                shape = RoundedCornerShape(8.dp),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(32.dp)
            ) {
                Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(14.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Load into Canvas (Free)", fontSize = 11.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}
