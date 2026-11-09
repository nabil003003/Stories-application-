package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.VideoLibrary
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.BorderBevelDark
import com.example.ui.theme.BorderBevelLight
import com.example.ui.theme.BorderGoldHighlight
import com.example.ui.theme.GoldBright
import com.example.ui.theme.GoldDark
import com.example.ui.theme.GoldPrimary
import com.example.ui.theme.StudioBlack
import com.example.ui.theme.StudioCardBg
import com.example.ui.theme.StudioDarkBg
import com.example.ui.theme.StudioElevated
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPureWhite

data class StepItem(
    val step: Int,
    val title: String,
    val titleAr: String,
    val icon: ImageVector
)

val STEPS = listOf(
    StepItem(0, "Script & Text", "النص والحوار", Icons.Default.Description),
    StepItem(1, "Voices & Cast", "الأصوات والشخصيات", Icons.Default.People),
    StepItem(2, "Soundtrack", "الموسيقى", Icons.Default.MusicNote),
    StepItem(3, "Video & Export", "الفيديو والتصدير", Icons.Default.VideoLibrary)
)

@Composable
fun StepNavBar(
    currentStep: Int,
    language: String,
    onStepSelected: (Int) -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        color = StudioDarkBg,
        shadowElevation = 4.dp
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 10.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            STEPS.forEach { item ->
                val isSelected = currentStep == item.step
                val label = if (language == "ar") item.titleAr else item.title

                Row(
                    modifier = Modifier
                        .shadow(if (isSelected) 4.dp else 0.dp, RoundedCornerShape(10.dp))
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (isSelected) StudioElevated else StudioCardBg)
                        .border(
                            1.5.dp,
                            if (isSelected) BorderGoldHighlight else BorderBevelDark,
                            RoundedCornerShape(10.dp)
                        )
                        .clickable { onStepSelected(item.step) }
                        .padding(horizontal = 10.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // Step number badge
                    Box(
                        modifier = Modifier
                            .size(22.dp)
                            .clip(CircleShape)
                            .background(if (isSelected) GoldPrimary else BorderBevelLight),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "${item.step + 1}",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = if (isSelected) Color.Black else TextMuted
                        )
                    }

                    Spacer(modifier = Modifier.width(6.dp))

                    Icon(
                        imageVector = item.icon,
                        contentDescription = label,
                        tint = if (isSelected) GoldBright else TextMuted,
                        modifier = Modifier.size(15.dp)
                    )

                    Spacer(modifier = Modifier.width(6.dp))

                    Text(
                        text = label,
                        fontSize = 11.sp,
                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                        color = if (isSelected) TextPureWhite else TextMuted
                    )
                }
            }
        }
    }
}
