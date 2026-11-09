package com.example.ui.theme

import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color

// Obsidian & Burnished Gold 3D Studio Palette
val StudioBlack = Color(0xFF090807)
val StudioDarkBg = Color(0xFF0F0E0C)
val StudioCardBg = Color(0xFF171613)
val StudioElevated = Color(0xFF211E1A)
val StudioSurfaceLight = Color(0xFF2C2822)

// Tactile Borders & Bevels
val BorderBevelLight = Color(0xFF4A4337)
val BorderBevelDark = Color(0xFF1F1B15)
val BorderGoldHighlight = Color(0xFFF7D070)

// Burnished Antique Gold Suite
val GoldBright = Color(0xFFFFD56B)
val GoldPrimary = Color(0xFFD4A338)
val GoldDark = Color(0xFF946F1C)
val GoldDeep = Color(0xFF59410D)
val GoldGlow = Color(0x38D4A338)
val GoldSoft = Color(0x1AD4A338)

// Emerald & Botanical
val EmeraldBright = Color(0xFF2FD178)
val EmeraldPrimary = Color(0xFF1E824C)
val EmeraldDark = Color(0xFF114E2E)
val EmeraldSoft = Color(0x221E824C)

// Typography
val TextPureWhite = Color(0xFFFAF9F6)
val TextMuted = Color(0xFFB5ADA0)
val TextSubtle = Color(0xFF756E63)
val TextDark = Color(0xFF1A1815)

// Danger & Accents
val RedAccent = Color(0xFFE04545)
val RedSoft = Color(0x25E04545)
val CyanAccent = Color(0xFF00E5FF)
val PurpleAccent = Color(0xFF9D4EDD)

// 3D Gradient Brushes
val GoldBevelGradient = Brush.verticalGradient(
    listOf(GoldBright, GoldPrimary, GoldDark)
)

val Card3DGradient = Brush.verticalGradient(
    listOf(StudioElevated, StudioCardBg)
)

val PhoneMockupBezel = Brush.linearGradient(
    listOf(Color(0xFF38332A), Color(0xFF151412), Color(0xFF2A2620))
)

val ShinyGoldScrim = Brush.horizontalGradient(
    listOf(GoldDark, GoldBright, GoldPrimary)
)
