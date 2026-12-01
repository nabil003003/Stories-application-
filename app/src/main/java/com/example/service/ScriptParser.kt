package com.example.service

import com.example.catalog.VoiceCatalog
import com.example.model.CharacterDef
import com.example.model.StoryLine
import java.util.UUID

data class ParsedScript(
    val title: String,
    val language: String,
    val storyMode: String,
    val characters: List<CharacterDef>,
    val lines: List<StoryLine>,
    val summary: String
)

object ScriptParser {

    private val MALE_NAME_REGEX = Regex(
        "\\b(adam|john|david|michael|james|robert|alex|guy|christopher|roger|william|ryan|eric|thomas|mark|daniel|steven|kevin|brian|george|edward|miller|vance|harris|detective|captain|commander|doctor|inspector|he|him|man|boy|father|dad|brother|son|king|prince|sir|mr|lord|حامد|زيد|شاكر|حمدان|جمال|إسماعيل|الهادي|رامي|ليث|تيم|باسل|أحمد|محمد|علي|عمر|خالد|يوسف|henri|rémy|remy|antoine|gérard|gerard|pierre|jean|paul|julien)\\b",
        RegexOption.IGNORE_CASE
    )

    private val FEMALE_NAME_REGEX = Regex(
        "\\b(sara|sarah|jenny|aria|mary|emily|anna|emma|jessica|elizabeth|laura|lisa|sophia|olivia|chloe|vega|camille|she|her|woman|girl|mother|mom|sister|daughter|queen|princess|lady|mrs|ms|miss|زارية|سلمى|فاطمة|منى|أمينة|ليلى|مريم|نور|هند|ياسمين|denise|éloïse|eloise|vivienne|sylvie|marie|claire)\\b",
        RegexOption.IGNORE_CASE
    )

    private val DIALOGUE_REGEX = Regex(
        "^(\\[|\\()?\\s*([A-Za-z0-9_\\u0600-\\u06FF\\s]{1,30})\\s*([\\]\\)])?\\s*[:–—-]\\s*(.+)$"
    )

    fun detectLanguage(text: String): String {
        val arabicCount = text.count { it in '\u0600'..'\u06FF' }
        if (arabicCount > 5) return "ar"

        val frenchKeywords = listOf("le", "la", "les", "un", "une", "des", "est", "sont", "dans", "pour", "avec", "vous", "nous", "qui", "que", "mais", "cette", "mon", "ton", "son", "il", "elle")
        val lower = text.lowercase()
        val frenchCount = frenchKeywords.count { lower.contains(" $it ") || lower.startsWith("$it ") }
        val frenchAccents = text.count { it in "éèêëàâîïôûùçÉÈÊËÀÂÎÏÔÛÙÇ" }
        if (frenchCount >= 3 || frenchAccents >= 4) return "fr"

        return "en"
    }

    fun cleanSpokenDialogue(text: String): String {
        return text
            .replace(Regex("\\((.*?)\\)"), "")
            .replace(Regex("\\[(.*?)\\]"), "")
            .replace(Regex("\\*(.*?)\\*"), "")
            .replace(Regex("\\s{2,}"), " ")
            .trim()
    }

    fun parseScript(
        rawInput: String,
        forcedMode: String? = null,
        projectId: String = UUID.randomUUID().toString()
    ): ParsedScript {
        val trimmed = rawInput.trim()
        if (trimmed.isBlank()) {
            val lang = "en"
            return ParsedScript(
                title = "Untitled Story",
                language = lang,
                storyMode = forcedMode ?: "story",
                characters = listOf(
                    CharacterDef(
                        id = UUID.randomUUID().toString(),
                        projectId = projectId,
                        name = "Narrator",
                        role = "Lead Narrator",
                        voice = VoiceCatalog.getDefaultVoice(lang),
                        language = lang
                    )
                ),
                lines = emptyList(),
                summary = "Empty script"
            )
        }

        val detectedLang = detectLanguage(trimmed)
        val rawLines = trimmed.split("\n").map { it.trim() }.filter { it.isNotBlank() }

        val dialogueCount = rawLines.count { DIALOGUE_REGEX.matches(it) }
        val isDialogue = if (forcedMode != null) forcedMode == "dialogue" else dialogueCount >= 2

        return if (isDialogue) {
            parseDialogueScript(rawLines, detectedLang, projectId)
        } else {
            parseProseStory(trimmed, detectedLang, projectId)
        }
    }

    private fun parseDialogueScript(
        rawLines: List<String>,
        detectedLang: String,
        projectId: String
    ): ParsedScript {
        var title = if (detectedLang == "ar") "مشروع حوار" else if (detectedLang == "fr") "Scène de Dialogue" else "Dialogue Scene"
        var startIndex = 0

        if (rawLines.size > 1 && !DIALOGUE_REGEX.matches(rawLines[0]) && DIALOGUE_REGEX.matches(rawLines[1])) {
            title = rawLines[0].replace(Regex("^[#*\\s]+|[#*\\s]+$"), "")
            startIndex = 1
        }

        data class RawTurn(val speaker: String, var text: String, val cue: String?)
        val turns = mutableListOf<RawTurn>()
        var pendingCue = ""

        for (i in startIndex until rawLines.size) {
            val lineStr = rawLines[i]
            val match = DIALOGUE_REGEX.find(lineStr)

            if (match != null) {
                val speaker = match.groupValues[2].trim()
                val speech = match.groupValues[4].trim()
                val cleanSpeech = cleanSpokenDialogue(speech)

                if (cleanSpeech.isNotBlank()) {
                    turns.add(RawTurn(speaker, cleanSpeech, pendingCue.ifBlank { null }))
                    pendingCue = ""
                }
            } else {
                if (lineStr.startsWith("(") || lineStr.startsWith("[") || lineStr.startsWith("*")) {
                    pendingCue = lineStr.replace(Regex("^[({\\[*\\s]+|[)}\\]*\\s]+$"), "")
                } else if (turns.isNotEmpty()) {
                    turns.last().text += " ${cleanSpokenDialogue(lineStr)}"
                }
            }
        }

        val uniqueSpeakers = turns.map { it.speaker }.distinct()
        val langVoices = VoiceCatalog.getVoicesForLanguage(detectedLang)
        val maleVoices = langVoices.filter { it.gender == "Male" }.ifEmpty { langVoices }
        val femaleVoices = langVoices.filter { it.gender == "Female" }.ifEmpty { langVoices }

        var maleIdx = 0
        var femaleIdx = 0

        val characters = uniqueSpeakers.map { name ->
            val isMale = MALE_NAME_REGEX.containsMatchIn(name)
            val isFemale = FEMALE_NAME_REGEX.containsMatchIn(name)

            val voiceId = when {
                name.contains("narrat", ignoreCase = true) || name.contains("راوي") -> {
                    VoiceCatalog.getDefaultVoice(detectedLang)
                }
                isMale -> {
                    val v = maleVoices[maleIdx % maleVoices.size].id
                    maleIdx++
                    v
                }
                isFemale -> {
                    val v = femaleVoices[femaleIdx % femaleVoices.size].id
                    femaleIdx++
                    v
                }
                else -> {
                    val v = langVoices[(maleIdx + femaleIdx) % langVoices.size].id
                    maleIdx++
                    v
                }
            }

            CharacterDef(
                id = UUID.randomUUID().toString(),
                projectId = projectId,
                name = name,
                role = "Cast Member",
                voice = voiceId,
                language = detectedLang,
                pitch = 1.0f,
                speed = 1.0f,
                style = "Cinematic"
            )
        }

        val charMap = characters.associateBy { it.name }
        val lines = turns.mapIndexed { idx, turn ->
            val char = charMap[turn.speaker] ?: characters.first()
            val cameraShot = when (idx % 4) {
                0 -> "close-up"
                1 -> "medium"
                2 -> "over-the-shoulder"
                else -> "two-shot"
            }
            StoryLine(
                id = UUID.randomUUID().toString(),
                projectId = projectId,
                speaker = turn.speaker,
                voice = char.voice,
                language = detectedLang,
                text = turn.text,
                mood = char.style,
                cameraShot = cameraShot,
                visualCue = turn.cue,
                videoId = "vid-people-01",
                orderIndex = idx
            )
        }

        return ParsedScript(
            title = title,
            language = detectedLang,
            storyMode = "dialogue",
            characters = characters,
            lines = lines,
            summary = "Parsed ${characters.size} characters and ${lines.size} dialogue lines."
        )
    }

    private fun parseProseStory(
        rawText: String,
        detectedLang: String,
        projectId: String
    ): ParsedScript {
        val paragraphs = rawText.split(Regex("\r?\n\r?\n+")).map { it.trim() }.filter { it.isNotBlank() }
        var title = if (detectedLang == "ar") "قصة سردية" else if (detectedLang == "fr") "Récit Narratif" else "Narrative Story"
        var content = paragraphs

        if (paragraphs.isNotEmpty()) {
            val first = paragraphs.first()
            if (first.startsWith("#") || first.startsWith("Title:", ignoreCase = true) || (first.split(" ").size <= 8 && paragraphs.size > 1)) {
                title = first.replace(Regex("^[#*\\s]+|[#*\\s]+$"), "").replace(Regex("^(Title|Titre|عنوان)\\s*:\\s*", RegexOption.IGNORE_CASE), "")
                content = paragraphs.drop(1)
            }
        }

        val beats = mutableListOf<String>()
        val sentenceRegex = Regex("[^.!?؟;\\n]+[.!?؟;\\n]*|[^.!?؟;\\n]+$")

        for (para in content) {
            val cleanP = cleanSpokenDialogue(para)
            if (cleanP.isBlank()) continue

            val sentences = sentenceRegex.findAll(cleanP).map { it.value.trim() }.filter { it.isNotBlank() }.toList()
            for (sent in sentences) {
                val words = sent.split(Regex("\\s+")).filter { it.isNotBlank() }
                if (words.size <= 16) {
                    beats.add(sent)
                } else {
                    val clauses = sent.split(Regex("[,،;—-]")).map { it.trim() }.filter { it.isNotBlank() }
                    var buffer = ""
                    for (clause in clauses) {
                        if (buffer.isEmpty()) {
                            buffer = clause
                        } else if ((buffer.split(" ").size + clause.split(" ").size) <= 14) {
                            buffer += ", $clause"
                        } else {
                            beats.add(buffer)
                            buffer = clause
                        }
                    }
                    if (buffer.isNotBlank()) beats.add(buffer)
                }
            }
        }

        if (beats.isEmpty()) {
            beats.add(cleanSpokenDialogue(rawText).ifBlank { "The story begins here..." })
        }

        val narratorName = if (detectedLang == "ar") "الراوي (Narrator)" else if (detectedLang == "fr") "Narrateur" else "Story Narrator"
        val narratorVoice = VoiceCatalog.getDefaultVoice(detectedLang)

        val narratorChar = CharacterDef(
            id = UUID.randomUUID().toString(),
            projectId = projectId,
            name = narratorName,
            role = "Lead Narrator",
            voice = narratorVoice,
            language = detectedLang,
            pitch = 1.0f,
            speed = 1.0f,
            style = "Cinematic"
        )

        val lines = beats.mapIndexed { idx, beatText ->
            val cameraShot = when (idx % 3) {
                0 -> "close-up"
                1 -> "medium"
                else -> "two-shot"
            }
            val videoClipId = when (idx % 4) {
                0 -> "vid-nature-02"
                1 -> "vid-war-02"
                2 -> "vid-nature-01"
                else -> "vid-people-01"
            }
            StoryLine(
                id = UUID.randomUUID().toString(),
                projectId = projectId,
                speaker = narratorName,
                voice = narratorVoice,
                language = detectedLang,
                text = beatText,
                mood = "Cinematic",
                cameraShot = cameraShot,
                visualCue = "Cinematic narrative scene beat ${idx + 1}",
                videoId = videoClipId,
                orderIndex = idx
            )
        }

        return ParsedScript(
            title = title,
            language = detectedLang,
            storyMode = "story",
            characters = listOf(narratorChar),
            lines = lines,
            summary = "Story Narration Mode: 1 Narrator, ${lines.size} storytelling scene beats."
        )
    }
}
