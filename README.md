# StoryForge Studio (Android)

This repository includes the native Android app and the web and desktop editions. See the [web and desktop guide](README.web.md) for local setup and the [hosted beta](README.web.md#hosted-android-beta).

StoryForge Studio is an Android application built with Kotlin and Jetpack Compose for creating narrated stories, dramatic dialogue scenes, and vertical videos with neural AI voices and pure acoustic background soundtracks.

## Key Features

1. **Dual Production Modes**:
   - **Solo Story Narration**: Single lead narrator voice for audiobooks, documentaries, and long-form storytelling.
   - **Dialogue Cast**: Multi-character dramatic screenplay dialogue with per-character voice casting, custom roles, and scene beats.

2. **Multilingual Voice & Reading Styles**:
   - Comprehensive catalogue of 36+ studio neural voices covering Arabic dialects (Saudi Arabia, Egypt, UAE, Morocco, Algeria, Tunisia, Lebanon, Syria, Jordan, Iraq), English (US, UK, Australia, Canada, Ireland), French (France, Canada, Belgium, Switzerland), and iconic character voices.
   - 14 expressive reading delivery styles (Cinematic, Suspense, Urgent, Whisper, Documentary, Storybook, Emotional, etc.).
   - 4 Voice Tone presets (Deep Baritone, Soft & Gentle, Recorded Well, Snappy Viral) with real-time pitch and pace adjustment.

3. **Intelligent Screenplay & Prose Parser**:
   - Auto-detects language (Arabic, English, French).
   - Automatically cleans spoken dialogue by stripping parentheticals and stage directions.
   - Splits paragraphs into digestible cinematic scene beats (8–15 words).
   - Heuristic voice casting based on character names and roles.

4. **Pure Acoustic Background Soundtracks**:
   - Real bundled audio tracks: Beethoven (Moonlight Sonata, Für Elise), Tárrega (Recuerdos de la Alhambra), Spanish Romance Acoustic Guitar, Calm Reflection & Rain, Epic Tension & Suspense, Desert Mystery, and Dry Voice Only.
   - Steady, clean volume slider (0–100%) and instant playback preview.

5. **Vertical Video & Caption Player**:
   - TikTok / Reels 9:16 vertical video player mockup with widescreen 16:9 option.
   - Dynamic motion video loop catalogue across 10 curated themes (Nature, War, Love, People, Study, Food, Games, Fighting, Arguing).
   - Multi-clip timeline sequencer with auto-distribution of unique visual clips.
   - High-contrast gold karaoke subtitles synchronized with narration.
   - Production video export simulator supporting 720p (Fast) and 1080p (HQ).

6. **SQLite Persistence with Room**:
   - Local database storage for projects, dialogue lines, and cast definitions.
   - Auto-saving and project management (Create, Open, Delete).

7. **Design**:
   - Editorial *Blanc Cassé* aesthetic: cream/alabaster canvas (`#F3EFE6`, `#F9F7F2`), deep espresso charcoal typography (`#1A1815`), antique bronze-gold accents (`#8F691B`), and forest emerald green (`#1A5435`).
   - Seamless RTL support for Arabic.

## Tech Stack
- **Framework**: Jetpack Compose (Material 3)
- **Language**: Kotlin 2.2.10
- **Build System**: Gradle 9.3.1 with Android Gradle Plugin 9.1.1
- **Database**: Room Persistence Library with KSP
- **Audio & Speech**: Android `TextToSpeech` & `MediaPlayer`
- **Image Loading**: Coil Compose
