package com.example.catalog

import com.example.model.MediaItem
import com.example.model.ReadingStyleInfo
import com.example.model.SoundtrackTrack
import com.example.model.VoiceInfo
import com.example.model.VoiceTonePreset

object VoiceCatalog {
    val VOICES = listOf(
        // ARABIC VOICES
        VoiceInfo("ar-SA-HamedNeural", "Hamed (حامد)", "ar", "Male", "Epic & Deep MSA Narrator", "SA", "🇸🇦", "Saudi Arabia", "Narrator"),
        VoiceInfo("ar-SA-ZariyahNeural", "Zariyah (زارية)", "ar", "Female", "Dramatic & Regal Queen", "SA", "🇸🇦", "Saudi Arabia", "Dramatic"),
        VoiceInfo("ar-EG-ShakirNeural", "Shakir (شاكر)", "ar", "Male", "Warm Narrative Storyteller", "EG", "🇪🇬", "Egypt", "Warm"),
        VoiceInfo("ar-EG-SalmaNeural", "Salma (سلمى)", "ar", "Female", "Expressive & Lively Egyptian", "EG", "🇪🇬", "Egypt", "Dramatic"),
        VoiceInfo("ar-AE-HamdanNeural", "Hamdan (حمدان)", "ar", "Male", "Calm & Authoritative Gulf", "AE", "🇦🇪", "UAE", "Narrator"),
        VoiceInfo("ar-AE-FatimaNeural", "Fatima (فاطمة)", "ar", "Female", "Eloquent & Melodic Gulf", "AE", "🇦🇪", "UAE", "Warm"),
        VoiceInfo("ar-MA-JamalNeural", "Jamal (جمال)", "ar", "Male", "Historical Maghrebi Storyteller", "MA", "🇲🇦", "Morocco", "Narrator"),
        VoiceInfo("ar-MA-MounaNeural", "Mouna (منى)", "ar", "Female", "Soft & Melodic Storyteller", "MA", "🇲🇦", "Morocco", "Warm"),
        VoiceInfo("ar-DZ-IsmaelNeural", "Ismael (إسماعيل)", "ar", "Male", "Intense & Noble Algerian", "DZ", "🇩🇿", "Algeria", "Narrator"),
        VoiceInfo("ar-DZ-AminaNeural", "Amina (أمينة)", "ar", "Female", "Warm & Gentle Algerian", "DZ", "🇩🇿", "Algeria", "Warm"),
        VoiceInfo("ar-TN-HediNeural", "Hedi (الهادي)", "ar", "Male", "Classical Mediterranean", "TN", "🇹🇳", "Tunisia", "Documentary"),
        VoiceInfo("ar-TN-ReemNeural", "Reem (ريم)", "ar", "Female", "Modern Expressive Tunisian", "TN", "🇹🇳", "Tunisia", "Dramatic"),
        VoiceInfo("ar-LB-RamiNeural", "Rami (رامي)", "ar", "Male", "Engaging Levant Narrator", "LB", "🇱🇧", "Lebanon", "Narrator"),
        VoiceInfo("ar-LB-LaylaNeural", "Layla (ليلى)", "ar", "Female", "Emotive Levant Storyteller", "LB", "🇱🇧", "Lebanon", "Dramatic"),
        VoiceInfo("ar-SY-LaithNeural", "Laith (ليث)", "ar", "Male", "Resonant Syrian Dramatic", "SY", "🇸🇾", "Syria", "Dramatic"),
        VoiceInfo("ar-SY-AmanyNeural", "Amany (أماني)", "ar", "Female", "Poetic Syrian Storyteller", "SY", "🇸🇾", "Syria", "Warm"),
        VoiceInfo("ar-JO-TaimNeural", "Taim (تيم)", "ar", "Male", "Dynamic Youth Storyteller", "JO", "🇯🇴", "Jordan", "Youth"),
        VoiceInfo("ar-JO-SanaNeural", "Sana (سناء)", "ar", "Female", "Gentle Jordanian Narrator", "JO", "🇯🇴", "Jordan", "Warm"),
        VoiceInfo("ar-IQ-BasselNeural", "Bassel (باسل)", "ar", "Male", "Deep Mesopotamian Voice", "IQ", "🇮🇶", "Iraq", "Narrator"),
        VoiceInfo("ar-IQ-RanaNeural", "Rana (رنا)", "ar", "Female", "Expressive Iraqi Storyteller", "IQ", "🇮🇶", "Iraq", "Dramatic"),

        // ENGLISH VOICES
        VoiceInfo("en-US-ChristopherNeural", "Christopher", "en", "Male", "Cinematic Movie Trailer Narrator", "US", "🇺🇸", "United States", "Narrator"),
        VoiceInfo("en-US-JennyNeural", "Jenny", "en", "Female", "Expressive & Warm Storyteller", "US", "🇺🇸", "United States", "Warm"),
        VoiceInfo("en-US-GuyNeural", "Guy", "en", "Male", "Bold & Dynamic Action Hero", "US", "🇺🇸", "United States", "Dramatic"),
        VoiceInfo("en-US-AriaNeural", "Aria", "en", "Female", "Emotional & Dramatic Actress", "US", "🇺🇸", "United States", "Dramatic"),
        VoiceInfo("en-US-EricNeural", "Eric", "en", "Male", "Crisp Modern Documentary Narrator", "US", "🇺🇸", "United States", "Documentary"),
        VoiceInfo("en-US-RogerNeural", "Roger", "en", "Male", "Mature & Wise Elder Voice", "US", "🇺🇸", "United States", "Elder"),
        VoiceInfo("en-US-AnaNeural", "Ana", "en", "Female", "Whimsical & Fairy Tale Voice", "US", "🇺🇸", "United States", "Youth"),
        VoiceInfo("en-US-AndrewMultilingualNeural", "Andrew", "en", "Male", "Confident & Authentic Dialogue", "US", "🇺🇸", "United States", "Narrator"),
        VoiceInfo("en-US-AvaMultilingualNeural", "Ava", "en", "Female", "Caring & Melodic Dialogue", "US", "🇺🇸", "United States", "Warm"),
        VoiceInfo("en-US-BrianMultilingualNeural", "Brian", "en", "Male", "Deep Resonance Storyteller", "US", "🇺🇸", "United States", "Narrator"),
        VoiceInfo("en-US-EmmaMultilingualNeural", "Emma", "en", "Female", "Sophisticated Literary Voice", "US", "🇺🇸", "United States", "Documentary"),
        VoiceInfo("en-GB-RyanNeural", "Ryan", "en", "Male", "British Classical & Aristocratic", "GB", "🇬🇧", "United Kingdom", "Narrator"),
        VoiceInfo("en-GB-SoniaNeural", "Sonia", "en", "Female", "BBC Documentary & Elegance", "GB", "🇬🇧", "United Kingdom", "Documentary"),
        VoiceInfo("en-GB-ThomasNeural", "Thomas", "en", "Male", "British Authoritative Drama", "GB", "🇬🇧", "United Kingdom", "Dramatic"),
        VoiceInfo("en-GB-LibbyNeural", "Libby", "en", "Female", "Warm British Storyteller", "GB", "🇬🇧", "United Kingdom", "Warm"),
        VoiceInfo("en-AU-WilliamMultilingualNeural", "William", "en", "Male", "Rugged Adventurer & Explorer", "AU", "🇦🇺", "Australia", "Narrator"),
        VoiceInfo("en-AU-NatashaNeural", "Natasha", "en", "Female", "Australian Documentary Narrator", "AU", "🇦🇺", "Australia", "Documentary"),
        VoiceInfo("en-CA-LiamNeural", "Liam", "en", "Male", "Deep Natural Canadian Narrator", "CA", "🇨🇦", "Canada", "Narrator"),
        VoiceInfo("en-CA-ClaraNeural", "Clara", "en", "Female", "Warm Canadian Storyteller", "CA", "🇨🇦", "Canada", "Warm"),
        VoiceInfo("en-IE-ConnorNeural", "Connor", "en", "Male", "Charismatic Irish Storyteller", "IE", "🇮🇪", "Ireland", "Dramatic"),

        // FRENCH VOICES
        VoiceInfo("fr-FR-HenriNeural", "Henri", "fr", "Male", "Classic French Cinema Narrator", "FR", "🇫🇷", "France", "Narrator"),
        VoiceInfo("fr-FR-DeniseNeural", "Denise", "fr", "Female", "Elegant Parisian Storyteller", "FR", "🇫🇷", "France", "Warm"),
        VoiceInfo("fr-FR-EloiseNeural", "Éloïse", "fr", "Female", "Young & Dynamic Dramatic Voice", "FR", "🇫🇷", "France", "Dramatic"),
        VoiceInfo("fr-FR-VivienneMultilingualNeural", "Vivienne", "fr", "Female", "Studio Voice Actress", "FR", "🇫🇷", "France", "Dramatic"),
        VoiceInfo("fr-FR-RemyMultilingualNeural", "Rémy", "fr", "Male", "Smooth Modern French", "FR", "🇫🇷", "France", "Narrator"),
        VoiceInfo("fr-FR-AlainNeural", "Alain", "fr", "Male", "Deep Classical Voice & Gravitas", "FR", "🇫🇷", "France", "Elder"),
        VoiceInfo("fr-FR-BrigitteNeural", "Brigitte", "fr", "Female", "Warm Mature French Storyteller", "FR", "🇫🇷", "France", "Warm"),
        VoiceInfo("fr-CA-AntoineNeural", "Antoine", "fr", "Male", "Deep & Resonant Canadian French", "CA", "🇨🇦", "Canada", "Narrator"),
        VoiceInfo("fr-CA-SylvieNeural", "Sylvie", "fr", "Female", "Warm Canadian Storyteller", "CA", "🇨🇦", "Canada", "Warm"),
        VoiceInfo("fr-CA-JeanNeural", "Jean", "fr", "Male", "Authentic Québec Storyteller", "CA", "🇨🇦", "Canada", "Dramatic"),
        VoiceInfo("fr-BE-GerardNeural", "Gérard", "fr", "Male", "Authoritative Belgian French", "BE", "🇧🇪", "Belgium", "Documentary"),
        VoiceInfo("fr-CH-FabriceNeural", "Fabrice", "fr", "Male", "Articulate Swiss French", "CH", "🇨🇭", "Switzerland", "Narrator"),

        // ICONIC & MEME
        VoiceInfo("char-peter-griffin", "Peter G.", "en", "Male", "Comedic Nasal Dad", "US", "🍺", "Iconic Cartoon", "Iconic & Meme"),
        VoiceInfo("char-spongebob", "Bob Sponge", "en", "Male", "High-Pitched Cartoon Energy", "US", "🧽", "Iconic Cartoon", "Iconic & Meme"),
        VoiceInfo("char-dark-overlord", "Dark Overlord", "en", "Male", "Deep Sub-Bass Villain & Sith", "US", "⚔️", "Sci-Fi Villain", "Iconic & Meme"),
        VoiceInfo("char-mad-scientist", "Mad Scientist", "en", "Male", "Cynical Erratic Staccato", "US", "🧪", "Sci-Fi Cartoon", "Iconic & Meme"),
        VoiceInfo("char-film-noir", "Detective Noir", "en", "Male", "Raspy Whisper Monologue", "US", "🕵️", "Film Noir", "Iconic & Meme")
    )

    val STYLES = listOf(
        ReadingStyleInfo("Cinematic", "Cinematic Narration", "ملحمي سينمائي", "Narration Cinématographique", "Deep chest resonance, measured epic pacing, dramatic movie trailer atmosphere.", "-8%", "-5Hz", "+5%"),
        ReadingStyleInfo("Suspense", "Suspense & Thriller", "تشويق وغموض", "Suspense & Mystère", "Slow, calculated cadence, hushed tone, lingering dramatic tension.", "-14%", "-8Hz", "-10%"),
        ReadingStyleInfo("Urgent", "Urgent & Action", "حماسي وحركي", "Action & Urgence", "Rapid tempo, punchy inflections, high-energy forward drive.", "+16%", "+6Hz", "+15%"),
        ReadingStyleInfo("Whisper", "Whisper & Secret", "همس وسري", "Murmure & Confidences", "Soft muted delivery, intimate close-mic confidential delivery.", "-18%", "-6Hz", "-30%"),
        ReadingStyleInfo("Documentary", "Documentary & History", "وثائقي تاريخي", "Documentaire Historique", "Steady, articulate, authoritative gravitas with crisp punctuation.", "-2%", "+0Hz", "+5%"),
        ReadingStyleInfo("Storybook", "Storybook & Fairy Tale", "حكايات وأساطير", "Conte & Merveilleux", "Playful, melodic pitch modulation, warm bedtime tale cadence.", "-5%", "+5Hz", "+0%"),
        ReadingStyleInfo("Emotional", "Emotional & Melancholy", "مؤثر وحزين", "Émotionnel & Tristesse", "Slow, sorrowful lingering pacing, gentle lowered pitch.", "-12%", "-4Hz", "-15%"),
        ReadingStyleInfo("Dramatic", "Dramatic & Theatrical", "مسرحي وتعبيري", "Théâtral & Expressif", "Expressive theatrical delivery with broad dynamics and emotional presence.", "-6%", "-3Hz", "+10%"),
        ReadingStyleInfo("Calm", "Calm & Meditative", "هادئ ومريح", "Calme & Apaisant", "Gentle, soothing flow, peaceful cadence for reflective narration.", "-8%", "-2Hz", "-5%")
    )

    val VOICE_TONE_PRESETS = listOf(
        VoiceTonePreset("deep", "Deep Baritone", "🎙️ Deep", "Deep chest resonance, dramatic movie trailer narrator", "Cinematic", -6, -6, "+5%"),
        VoiceTonePreset("soft", "Soft & Gentle", "🌿 Soft", "Warm, calm, bedtime storyteller & whisper cadence", "Calm", -2, -10, "-8%"),
        VoiceTonePreset("recorded_well", "Recorded Well", "📻 Studio Master", "Ultra-crisp high-definition broadcast audio, BBC documentary clarity", "Documentary", 0, 0, "+10%"),
        VoiceTonePreset("snappy", "Snappy Viral", "⚡ Snappy", "Punchy, fast-paced high energy delivery", "Urgent", 4, 12, "+15%")
    )

    fun getVoicesForLanguage(lang: String): List<VoiceInfo> = VOICES.filter { it.lang == lang }
    fun getVoice(id: String): VoiceInfo? = VOICES.find { it.id == id }
    fun getDefaultVoice(lang: String): String = when (lang) {
        "ar" -> "ar-SA-HamedNeural"
        "fr" -> "fr-FR-HenriNeural"
        else -> "en-US-ChristopherNeural"
    }
}

object SoundtrackCatalog {
    val TRACKS = listOf(
        SoundtrackTrack(
            id = "beethoven_moonlight.ogg",
            title = "Beethoven — Moonlight Sonata (Op. 27)",
            subtitle = "Pure Classical Acoustic Piano • Adagio Sostenuto",
            duration = "05:15",
            category = "Classical Piano",
            assetFileName = "audio/beethoven_fur_elise.ogg" // Bundled classical piano asset
        ),
        SoundtrackTrack(
            id = "beethoven_fur_elise.ogg",
            title = "Beethoven — Für Elise (WoO 59)",
            subtitle = "Pure Acoustic Piano • Bagatelle in A Minor",
            duration = "03:10",
            category = "Classical Piano",
            assetFileName = "audio/beethoven_fur_elise.ogg"
        ),
        SoundtrackTrack(
            id = "spanish_romance_guitar.ogg",
            title = "Spanish Romance (Romance Anónimo)",
            subtitle = "Pure Classical Fingerstyle Acoustic Guitar",
            duration = "02:40",
            category = "Acoustic Guitar",
            assetFileName = "audio/spanish_romance_guitar.ogg"
        ),
        SoundtrackTrack(
            id = "recuerdos_guitar.ogg",
            title = "Tárrega — Recuerdos de la Alhambra",
            subtitle = "Pure Classical Spanish Guitar • Tremolo Mastery",
            duration = "04:15",
            category = "Acoustic Guitar",
            assetFileName = "audio/recuerdos_guitar.ogg"
        ),
        SoundtrackTrack(
            id = "calm_rain.wav",
            title = "Calm Reflection & Soft Rain",
            subtitle = "Acoustic Piano with Subtle Rain Atmosphere",
            duration = "05:30",
            category = "Piano Ambience",
            assetFileName = "audio/calm_rain.wav"
        ),
        SoundtrackTrack(
            id = "epic_tension.wav",
            title = "Epic Tension & Suspense",
            subtitle = "Cinematic Cinematic Orchestral Thriller",
            duration = "03:45",
            category = "Cinematic Drama",
            assetFileName = "audio/epic_tension.wav"
        ),
        SoundtrackTrack(
            id = "desert_mystery.wav",
            title = "Desert Mystery (Cinematic)",
            subtitle = "Atmospheric Ancient Sand Echoes",
            duration = "04:20",
            category = "Cinematic Ambient",
            assetFileName = "audio/desert_mystery.wav"
        ),
        SoundtrackTrack(
            id = "tomb_drone.wav",
            title = "Deep Monolithic Drone",
            subtitle = "Subterranean Atmospheric Resonance",
            duration = "03:50",
            category = "Cinematic Drone",
            assetFileName = "audio/tomb_drone.wav"
        ),
        SoundtrackTrack(
            id = "none",
            title = "No Background Music",
            subtitle = "Dry voice narration only • 100% Pure Dialogue",
            duration = "--:--",
            category = "Mute",
            assetFileName = null
        )
    )

    fun getTrack(id: String): SoundtrackTrack? = TRACKS.find { it.id == id }
}

object VideoCatalog {
    val VIDEOS = listOf(
        // Nature & Landscapes
        MediaItem("vid-nature-01", "Emerald Forest Canopy Breeze", "nature", "https://cdn.coverr.co/videos/user-ai-generation-yzz3afL7dZHy/360p.mp4", "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80", 10, listOf("nature", "forest", "green", "trees", "غابة", "طبيعة")),
        MediaItem("vid-nature-02", "Majestic Mountain Peak at Dawn", "nature", "https://cdn.coverr.co/videos/coverr-temp-49981-459802291-mp4-9098/360p.mp4", "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80", 10, listOf("mountain", "peak", "sunrise", "clouds", "جبل", "طبيعة")),
        MediaItem("vid-nature-03", "Crystal Cascading Waterfall", "nature", "https://cdn.coverr.co/videos/user-ai-generation-2H06QcYweg/360p.mp4", "https://images.unsplash.com/photo-1426604966848-d7adac402bff?auto=format&fit=crop&w=800&q=80", 10, listOf("waterfall", "river", "stream", "شلال", "ماء")),
        MediaItem("vid-nature-04", "Rolling Ocean Waves on Cliffs", "nature", "https://cdn.coverr.co/videos/coverr-temp-lumafoxskunk-mp4-2964/360p.mp4", "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80", 10, listOf("ocean", "sea", "waves", "cliffs", "بحر", "أمواج")),

        // War & Conflict
        MediaItem("vid-war-01", "Soldiers Moving Through Smoke", "war", "https://cdn.coverr.co/videos/coverr-temp-yi65watermarkedvideo03caaddde976548d598f6e8ddcfbe6f7c-1mp4-4832/360p.mp4", "https://images.unsplash.com/photo-1579965342565-16c4e09f5820?auto=format&fit=crop&w=800&q=80", 10, listOf("war", "soldier", "battle", "smoke", "حرب", "معركة")),
        MediaItem("vid-war-02", "Battlefield Horizon in Flames", "war", "https://cdn.coverr.co/videos/user-ai-generation-igtouNvIEwL5/360p.mp4", "https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=800&q=80", 10, listOf("fire", "horizon", "ruins", "flames", "حريق", "نار")),
        MediaItem("vid-war-03", "Ancient Monolith & Historic Shield", "war", "https://cdn.coverr.co/videos/coverr-ancient-roman-general-in-deep-thought/360p.mp4", "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80", 10, listOf("ancient", "general", "history", "armor", "درع", "تاريخ")),

        // Love & Romance
        MediaItem("vid-love-01", "Romantic Sunset Stroll", "love", "https://cdn.coverr.co/videos/coverr-couple-posing-on-a-wooden-bench-6627/360p.mp4", "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=800&q=80", 10, listOf("love", "sunset", "couple", "romance", "حب", "رومانسية")),
        MediaItem("vid-love-02", "Candlelit Evening Whisper", "love", "https://cdn.coverr.co/videos/coverr-couple-sitting-on-a-wooden-bench-3571/360p.mp4", "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80", 10, listOf("evening", "whisper", "candle", "intimacy", "عشق", "لقاء")),

        // People & Portraits
        MediaItem("vid-people-01", "Crowd Crossing Urban Street", "people", "https://cdn.coverr.co/videos/user-ai-generation-tS8KfM5K7CHp/360p.mp4", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80", 10, listOf("people", "city", "street", "crowd", "ناس", "مدينة")),
        MediaItem("vid-people-02", "Portrait of Pensive Observer", "people", "https://cdn.coverr.co/videos/coverr-old-man-standing-on-his-balcony-2117/360p.mp4", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80", 10, listOf("pensive", "portrait", "wisdom", "شخص", "تفكير")),

        // Study & Wisdom
        MediaItem("vid-study-01", "Student Reading in Quiet Library", "study", "https://cdn.coverr.co/videos/coverr-boy-and-girl-studying-outdoors-6650/360p.mp4", "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80", 10, listOf("study", "books", "library", "reading", "كتاب", "دراسة")),
        MediaItem("vid-study-02", "Turning Pages of Ancient Volume", "study", "https://cdn.coverr.co/videos/coverr-pupils-studying-outdoors-6413/360p.mp4", "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80", 10, listOf("scroll", "ancient", "history", "parchment", "تاريخ", "مخطوطة")),

        // Food & Culinary
        MediaItem("vid-food-01", "Master Chef Gourmet Culinary Art", "food", "https://cdn.coverr.co/videos/user-ai-generation-FSf8EMDAeL1Y/360p.mp4", "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=80", 10, listOf("food", "chef", "cooking", "cuisine", "طعام", "طبخ")),

        // Games & Sport
        MediaItem("vid-games-01", "Soccer Player Dribbling on Grass", "games", "https://cdn.coverr.co/videos/user-ai-generation-n4vffVgWFyMb/360p.mp4", "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80", 10, listOf("game", "sport", "ball", "match", "لعبة", "رياضة")),

        // Fighting & Confrontation
        MediaItem("vid-fighting-01", "Martial Artist Focus and Stance", "fighting", "https://cdn.coverr.co/videos/coverr-using-a-punching-bag-95/360p.mp4", "https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=800&q=80", 10, listOf("fight", "boxing", "duel", "punch", "قتال", "مواجهة")),

        // Arguing & Drama
        MediaItem("vid-arguing-01", "Intense Dramatic Argument Stare", "arguing", "https://cdn.coverr.co/videos/coverr-an-intimate-couple-sitting-together-in-a-caf-6275/360p.mp4", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80", 10, listOf("argue", "tension", "conflict", "clash", "شجار", "صراع"))
    )

    val THEMES = listOf("all", "nature", "war", "love", "people", "study", "food", "games", "fighting", "arguing")

    fun getVideosByTheme(theme: String): List<MediaItem> =
        if (theme == "all") VIDEOS else VIDEOS.filter { it.theme == theme }

    fun getVideo(id: String): MediaItem? = VIDEOS.find { it.id == id }
}
