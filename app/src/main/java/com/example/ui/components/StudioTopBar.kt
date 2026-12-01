package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Folder
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.StoryProject
import com.example.ui.theme.BorderBevelDark
import com.example.ui.theme.BorderBevelLight
import com.example.ui.theme.BorderGoldHighlight
import com.example.ui.theme.EmeraldBright
import com.example.ui.theme.EmeraldPrimary
import com.example.ui.theme.EmeraldSoft
import com.example.ui.theme.GoldBright
import com.example.ui.theme.GoldPrimary
import com.example.ui.theme.GoldSoft
import com.example.ui.theme.StudioBlack
import com.example.ui.theme.StudioCardBg
import com.example.ui.theme.StudioElevated
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPureWhite

@Composable
fun StudioTopBar(
    project: StoryProject?,
    isPlaying: Boolean,
    onTogglePlay: () -> Unit,
    onOpenProjects: () -> Unit,
    onNewProject: () -> Unit,
    onOpenBiblio: () -> Unit,
    onLanguageChange: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        color = StudioBlack,
        shadowElevation = 6.dp
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(StudioBlack)
                .padding(horizontal = 12.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            // App Icon & Story Title (Compact & Elegant)
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                Box(
                    modifier = Modifier
                        .size(34.dp)
                        .shadow(4.dp, RoundedCornerShape(8.dp))
                        .clip(RoundedCornerShape(8.dp))
                        .background(StudioElevated)
                        .border(1.dp, BorderGoldHighlight, RoundedCornerShape(8.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = "⚡", fontSize = 16.sp)
                }

                Spacer(modifier = Modifier.width(8.dp))

                Text(
                    text = project?.title ?: "StoryForge",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                    color = TextPureWhite,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(modifier = Modifier.width(6.dp))

                // Mode Tag
                val isStory = project?.storyMode == "story"
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(4.dp))
                        .background(if (isStory) EmeraldSoft else GoldSoft)
                        .border(
                            1.dp,
                            if (isStory) EmeraldPrimary else GoldPrimary,
                            RoundedCornerShape(4.dp)
                        )
                        .padding(horizontal = 5.dp, vertical = 2.dp)
                ) {
                    Text(
                        text = if (isStory) "Story" else "Cast",
                        fontSize = 9.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isStory) EmeraldBright else GoldBright
                    )
                }
            }

            // Quick Actions: Language, Biblio, Projects, New, Play
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(5.dp)
            ) {
                // Language Switcher (Compact Chip)
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(StudioElevated)
                        .border(1.dp, BorderBevelDark, RoundedCornerShape(6.dp))
                        .clickable {
                            val nextLang = when (project?.language) {
                                "en" -> "ar"
                                "ar" -> "fr"
                                else -> "en"
                            }
                            onLanguageChange(nextLang)
                        }
                        .padding(horizontal = 6.dp, vertical = 4.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = when (project?.language) {
                            "ar" -> "🇸🇦 AR"
                            "fr" -> "🇫🇷 FR"
                            else -> "🇺🇸 EN"
                        },
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = GoldBright
                    )
                }

                // Biblio Library Trigger
                IconButton(
                    onClick = onOpenBiblio,
                    modifier = Modifier
                        .size(32.dp)
                        .shadow(2.dp, RoundedCornerShape(8.dp))
                        .clip(RoundedCornerShape(8.dp))
                        .background(StudioElevated)
                        .border(1.dp, BorderGoldHighlight, RoundedCornerShape(8.dp))
                ) {
                    Icon(
                        imageVector = Icons.Default.Book,
                        contentDescription = "Story Library",
                        tint = GoldBright,
                        modifier = Modifier.size(15.dp)
                    )
                }

                // Saved Projects
                IconButton(
                    onClick = onOpenProjects,
                    modifier = Modifier
                        .size(32.dp)
                        .shadow(2.dp, RoundedCornerShape(8.dp))
                        .clip(RoundedCornerShape(8.dp))
                        .background(StudioElevated)
                        .border(1.dp, BorderBevelLight, RoundedCornerShape(8.dp))
                ) {
                    Icon(
                        imageVector = Icons.Default.Folder,
                        contentDescription = "Projects",
                        tint = TextPureWhite,
                        modifier = Modifier.size(15.dp)
                    )
                }

                // New Story
                IconButton(
                    onClick = onNewProject,
                    modifier = Modifier
                        .size(32.dp)
                        .shadow(2.dp, RoundedCornerShape(8.dp))
                        .clip(RoundedCornerShape(8.dp))
                        .background(StudioElevated)
                        .border(1.dp, BorderBevelLight, RoundedCornerShape(8.dp))
                ) {
                    Icon(
                        imageVector = Icons.Default.Add,
                        contentDescription = "New Story",
                        tint = TextPureWhite,
                        modifier = Modifier.size(15.dp)
                    )
                }

                // Play / Pause Story Button
                Button(
                    onClick = onTogglePlay,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (isPlaying) EmeraldPrimary else GoldPrimary,
                        contentColor = Color.Black
                    ),
                    shape = RoundedCornerShape(8.dp),
                    contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 8.dp, vertical = 4.dp),
                    modifier = Modifier
                        .height(32.dp)
                        .shadow(3.dp, RoundedCornerShape(8.dp))
                ) {
                    Icon(
                        imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                        contentDescription = if (isPlaying) "Pause" else "Play",
                        tint = Color.Black,
                        modifier = Modifier.size(14.dp)
                    )
                    Spacer(modifier = Modifier.width(3.dp))
                    Text(
                        text = if (isPlaying) "Pause" else "Play",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.Black
                    )
                }
            }
        }
    }
}
