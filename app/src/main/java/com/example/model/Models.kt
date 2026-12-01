package com.example.model

import androidx.room.Entity
import androidx.room.PrimaryKey

/**
 * StoryEntity represents a full story in the Room database,
 * containing title, narrative content, metadata, and local file paths for audio/generated video assets.
 */
@Entity(tableName = "stories")
data class StoryEntity(
    @PrimaryKey
    val id: String,
    val title: String,
    val content: String, // Full narrative script / screenplay
    val synopsis: String = "",
    val language: String = "en", // "en", "ar", "fr"
    val storyMode: String = "story", // "story", "dialogue"
    val audioFilePath: String? = null, // Local file path for recorded/generated audio narration
    val musicTrackPath: String? = null, // Local file path or asset key for background soundtrack
    val videoAssetPath: String? = null, // Local file path for rendered output video (.mp4)
    val thumbnailPath: String? = null, // Local thumbnail image path
    val videoAspectRatio: String = "9:16",
    val musicVolume: Int = 30,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "projects")
data class StoryProject(
    @PrimaryKey
    val id: String,
    val title: String,
    val synopsis: String = "",
    val language: String = "en", // "en", "ar", "fr"
    val storyMode: String = "story", // "story", "dialogue"
    val backgroundTrack: String = "beethoven_moonlight.ogg",
    val musicVolume: Int = 30,
    val videoAspectRatio: String = "9:16",
    val audioFilePath: String? = null, // Local audio asset path
    val videoAssetPath: String? = null, // Local video asset path
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "story_lines")
data class StoryLine(
    @PrimaryKey
    val id: String,
    val projectId: String,
    val speaker: String,
    val voice: String,
    val language: String,
    val text: String,
    val mood: String = "Cinematic",
    val cameraShot: String = "close-up",
    val visualCue: String? = null,
    val videoId: String? = null,
    val audioPath: String? = null, // Local cache path for line audio
    val orderIndex: Int = 0
)

@Entity(tableName = "characters")
data class CharacterDef(
    @PrimaryKey
    val id: String,
    val projectId: String,
    val name: String,
    val role: String,
    val voice: String,
    val language: String,
    val pitch: Float = 1.0f,
    val speed: Float = 1.0f,
    val style: String = "Cinematic"
)

data class VoiceInfo(
    val id: String,
    val name: String,
    val lang: String, // "ar", "en", "fr"
    val gender: String, // "Male", "Female"
    val style: String,
    val flag: String,
    val flagEmoji: String,
    val region: String,
    val category: String
)

data class ReadingStyleInfo(
    val id: String,
    val name: String,
    val nameAr: String,
    val nameFr: String,
    val description: String,
    val rate: String,
    val pitch: String,
    val volume: String
)

data class VoiceTonePreset(
    val id: String,
    val name: String,
    val badge: String,
    val description: String,
    val style: String,
    val basePitch: Int,
    val baseRate: Int,
    val volume: String
)

data class MediaItem(
    val id: String,
    val title: String,
    val theme: String,
    val url: String,
    val thumbnailUrl: String,
    val duration: Int = 10,
    val tags: List<String> = emptyList(),
    val aspectRatio: String = "16:9"
)

data class SoundtrackTrack(
    val id: String,
    val title: String,
    val subtitle: String,
    val duration: String,
    val category: String,
    val assetFileName: String?
)
