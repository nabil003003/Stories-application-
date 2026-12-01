/**
 * StoryForge Studio — Intelligent Script & Dialogue Parser with Deep Emotion Intelligence
 * Supports:
 *  1. Two-Person Conversational Dialogue Mode (with deep contextual emotion detection)
 *  2. Story Narration Mode (Solo Story / Audiobook / Long-form Prose)
 *
 * Automatically:
 *  - Parses 2-person dialogues in multiple formats (Name: Text, [Name]: Text, "Quotes" said Name, Alternating lines)
 *  - Strips stage directions from spoken TTS audio while using them for deep emotional cues
 *  - Detects fine-grained dialogue emotions:
 *      • 💔 Cheating & Betrayal (infidelity, secret messages, lying, confrontation)
 *      • 😡 Scream & Rage (yelling, ALL CAPS, multiple '!', explosive anger)
 *      • 😰 Fear & Panic (dread, terror, whisper, trembling, danger)
 *      • 😤 Frustration & Annoyance (exasperation, eye-rolling, 'tired of this')
 *      • 🤔 Confusion & Hesitation (stammering, 'wh-what?', disbelief, questions)
 *      • 🎭 Intense Drama (heavy stakes, heartbreak, tears, ultimatums)
 *      • ✨ Happy & Celebration (joy, excitement, laughing, victory)
 *  - Directly maps acoustic prosody (rate, pitch, volume, vocal style) to each line
 *  - Intelligently pairs complementary voices for Speaker 1 & Speaker 2
 */

import { CATALOG_VOICES } from "./voiceCatalog";

export type DialogueEmotionType =
  | "cheating"
  | "happy"
  | "drama"
  | "fear"
  | "scream"
  | "frustration"
  | "confusion";

export interface EmotionProfile {
  id: DialogueEmotionType;
  label: string;
  badge: string;
  icon: string;
  color: string;
  bgColor: string;
  borderColor: string;
  style: string;
  pitchOffset: string;
  rateOffset: string;
  volumeOffset: string;
  description: string;
}

export const DIALOGUE_EMOTION_PROFILES: Record<DialogueEmotionType, EmotionProfile> = {
  cheating: {
    id: "cheating",
    label: "Cheating & Betrayal",
    badge: "💔 Cheating / Betrayal",
    icon: "💔",
    color: "#ef4444",
    bgColor: "rgba(239, 68, 68, 0.12)",
    borderColor: "rgba(239, 68, 68, 0.35)",
    style: "BitterSarcasm",
    pitchOffset: "-2Hz",
    rateOffset: "+3%",
    volumeOffset: "+8%",
    description: "Suspicion, betrayal, affair confrontation, secret messages, and bitter heartache.",
  },
  scream: {
    id: "scream",
    label: "Scream & Rage",
    badge: "😡 Scream & Rage",
    icon: "😡",
    color: "#dc2626",
    bgColor: "rgba(220, 38, 38, 0.15)",
    borderColor: "rgba(220, 38, 38, 0.4)",
    style: "HeatedArgument",
    pitchOffset: "+3Hz",
    rateOffset: "+8%",
    volumeOffset: "+14%",
    description: "Explosive vocal projection and passionate delivery simulating heated emotional confrontation.",
  },
  fear: {
    id: "fear",
    label: "Fear & Panic",
    badge: "😰 Fear & Panic",
    icon: "😰",
    color: "#a855f7",
    bgColor: "rgba(168, 85, 247, 0.12)",
    borderColor: "rgba(168, 85, 247, 0.35)",
    style: "Whisper",
    pitchOffset: "+1Hz",
    rateOffset: "+2%",
    volumeOffset: "-8%",
    description: "Hushed, breathless dread, trembling panic and desperate urgency.",
  },
  frustration: {
    id: "frustration",
    label: "Frustration & Annoyance",
    badge: "😤 Frustration",
    icon: "😤",
    color: "#f97316",
    bgColor: "rgba(249, 115, 22, 0.12)",
    borderColor: "rgba(249, 115, 22, 0.35)",
    style: "BitterSarcasm",
    pitchOffset: "-2Hz",
    rateOffset: "+4%",
    volumeOffset: "+6%",
    description: "Exasperated sighs, eye-rolling sarcasm and impatience with repeated excuses.",
  },
  confusion: {
    id: "confusion",
    label: "Confusion & Hesitation",
    badge: "🤔 Confusion",
    icon: "🤔",
    color: "#eab308",
    bgColor: "rgba(234, 179, 8, 0.12)",
    borderColor: "rgba(234, 179, 8, 0.35)",
    style: "DefensiveStammer",
    pitchOffset: "+1Hz",
    rateOffset: "-3%",
    volumeOffset: "-2%",
    description: "Hesitant pauses, stammering disbelief, defensive uncertainty and questioning intonation.",
  },
  drama: {
    id: "drama",
    label: "Intense Drama",
    badge: "🎭 Intense Drama",
    icon: "🎭",
    color: "#3b82f6",
    bgColor: "rgba(59, 130, 246, 0.12)",
    borderColor: "rgba(59, 130, 246, 0.35)",
    style: "Dramatic",
    pitchOffset: "-2Hz",
    rateOffset: "-4%",
    volumeOffset: "+6%",
    description: "High emotional stakes, grave ultimatums, solemn heartbreak and cinematic weight.",
  },
  happy: {
    id: "happy",
    label: "Happy & Celebration",
    badge: "✨ Happy & Joy",
    icon: "✨",
    color: "#10b981",
    bgColor: "rgba(16, 185, 129, 0.12)",
    borderColor: "rgba(16, 185, 129, 0.35)",
    style: "Radio",
    pitchOffset: "+2Hz",
    rateOffset: "+5%",
    volumeOffset: "+8%",
    description: "Upbeat celebration, bright smiling pitch, victory, relief and joyful laughter.",
  },
};

export interface ParsedScriptResult {
  title: string;
  language: "en" | "ar" | "fr";
  storyMode: "dialogue" | "story";
  overallEmotion?: {
    emotion: DialogueEmotionType;
    label: string;
    description: string;
    badge: string;
    confidence: number;
  };
  characters: {
    id: string;
    name: string;
    role: string;
    voice: string;
    language: "en" | "ar" | "fr";
    pitch: number;
    speed: number;
    style: string;
  }[];
  lines: {
    id: string;
    speaker: string;
    voice: string;
    language: "en" | "ar" | "fr";
    text: string;
    mood: string;
    cameraShot?: "close-up" | "medium" | "over-the-shoulder" | "two-shot" | "reaction";
    visualCue?: string;
    emotion?: DialogueEmotionType;
    emotionLabel?: string;
    style?: string;
    pitchOffset?: string;
    rateOffset?: string;
    volumeOffset?: string;
  }[];
  summary: string;
}

// Common male and female name markers for voice casting heuristics
export const MALE_NAME_REGEX = /\b(nabil|youssef|yousef|yousuf|karim|tariq|omar|samir|ali|hassan|hussein|mustafa|khalil|ibrahim|nour|malik|zayd|adam|john|david|michael|james|robert|alex|guy|christopher|roger|william|ryan|eric|thomas|mark|daniel|steven|kevin|brian|george|edward|miller|vance|harris|leo|lucas|liam|peter|detective|captain|commander|doctor|inspector|he|him|man|boy|father|dad|husband|brother|son|mr|نبيل|يوسف|كريم|طارق|سمير|علي|حسن|حسين|مصطفى|خليل|إبراهيم|مالك|حامد|زيد|شاكر|حمدان|جمال|إسماعيل|الهادي|رامي|ليث|تيم|باسل|أحمد|محمد|عمر|خالد|زوج|henri|rémy|remy|antoine|gérard|gerard|pierre|jean|paul|julien)\b/i;

export const FEMALE_NAME_REGEX = /\b(sara|sarah|jenny|aria|mary|emily|anna|emma|jessica|elizabeth|laura|lisa|sophia|olivia|chloe|maya|sophie|vega|camille|she|her|woman|girl|mother|mom|wife|sister|daughter|mrs|ms|miss|زارية|سلمى|فاطمة|منى|أمينة|ليلى|مريم|نور|هند|ياسمين|زوجة|denise|éloïse|eloise|vivienne|sylvie|marie|claire)\b/i;

// =========================================================================
// LEXICAL & CONTEXTUAL EMOTION DICTIONARIES
// =========================================================================

const CHEATING_REGEX = /\b(affair|cheat|cheating|cheated|another woman|another man|who is she|who is he|who was she|who was he|saw your phone|texting her|texting him|messages|hotel room|secret lover|unfaithful|betrayed|betrayal|mistress|side chick|sleeping with|lipstick|perfume on your|ex-girlfriend|ex-boyfriend|lying to me|admit it|caught you|sneak around|who was that girl|who was that guy|who's that girl|who's that guy|خيانة|تخونني|تخونينني|امرأة أخرى|رجل آخر|من هي|من هو|رأيت هاتفك|رسائل|فندق|خنتني|تكذب علي|كسرت ثقتي|علاقة سرية|عشيقة|مع من تتحدث|trompé|tromper|trahison|maîtresse|amant|qui est-elle|qui est-il|vu ton téléphone|messages secrets|menteur|chambre d'hôtel|tu m'as trahi)\b/i;

const SCREAM_REGEX = /\b(shut up|get out|stop it|i hate you|how dare you|screw you|leave now|get away from me|liar|screaming|yelling|furious|enough|shut your mouth|die|don't touch me|damn you|اخرس|اخرج|اصمت|أكرهك|كيف تجرؤ|كاذب|صراخ|كفى|توقف|اغرب عن وجهي|ابتعد عني|tais-toi|dégage|ferme-la|je te hais|comment oses-tu|menteur|ça suffit|arrête|hors de ma vue|va-t'en)\b/i;

const FEAR_REGEX = /\b(scared|terrified|horror|run away|run|behind you|in the dark|monster|blood|knife|gun|weapon|don't hurt me|don't kill me|trapped|no way out|it's watching|it's coming|whisper|nightmare|shaking with fear|hide|quiet|creepy|someone's here|footsteps|خائف|مرعوب|رعب|اهرب|اركض|خلفك|في الظلام|يراقبنا|سلاح|سكين|مسدس|لا تقتلني|أرجوك لا تؤذني|محاصرون|لا مخرج|يرتجف|كابوس|اختبئ|قادم إلينا|صوت أقدام|j'ai peur|terrifié|horreur|fuis|cours|derrière toi|dans le noir|monstre|arme|couteau|ne me tue pas|ne me fais pas de mal|piégés|tremble|cache-toi)\b/i;

const FRUSTRATION_REGEX = /\b(again\?|seriously\?|tired of this|fed up|give me a break|ridiculous|why do you always|whatever|impossible|ugh|sigh|you never listen|not this again|excuses|annoying|unbelievable|pointless|rolling eyes|waste of time|exhausted from|مرة أخرى|هل أنت جاد|سئمت|طفح الكيل|سخيف|لماذا دائما|مستحيل|أفف|تنهد|أعذار|لا تستمع|لا يصدق|مضيعة للوقت|encore\?|sérieusement\?|marre|ras-le-bol|ridicule|pourquoi tu fais toujours|n'importe quoi|pff|soupir|tu n'écoutes jamais|excuses)\b/i;

const CONFUSION_REGEX = /\b(what do you mean|i don't understand|wait, what|wait\.\.\.|huh\?|are you crazy|what is going on|who\?|why would you think that|stammer|hesitat|makes no sense|what are you talking about|are you serious\?|wh-what|i-i\b|b-but|don't get it|what does that mean|ماذا تعني|لا أفهم|لحظة ماذا|هل جننت|ما الذي يحدث|من\؟|لماذا تظن ذلك|تردد|مرتبك|حائر|لا أفهمك|عن ماذا تتحدث|أنت جاد\؟|comment ça|je ne comprends pas|attends, quoi|tu es fou|qu'est-ce qui se passe|qui\?|pourquoi tu penses ça|bégaye|hésite|confus|de quoi tu parles)\b/i;

const DRAMA_REGEX = /\b(it's over|we're done|never forgive|leave me alone|destroyed everything|irreversible|truth hurts|grave mistake|final chance|our family|tears|goodbye|breakup|crying|heartbroken|deep regret|unforgivable|farewell|broke my heart|انتهى كل شيء|لن أسامحك|دمرت كل شيء|اغرب عن وجهي|وداعا|خطأ فادح|الفرصة الأخيرة|عائلتنا|دموع|بكاء|قلبي مكسور|لا يغتفر|c'est fini|je ne te pardonnerai jamais|tout détruit|laisse-moi|adieu|grave erreur|dernière chance|larmes|cœur brisé)\b/i;

const HAPPY_REGEX = /\b(happy|love you|celebrate|congratulations|we did it|so excited|amazing|wonderful|laughter|laughing|grateful|smiling|yes!|incredible|joy|proud of you|best day|blessed|fantastic|thank goodness|relief|hurray|we won|مبروك|سعيد|فرحان|أحبك|نجحنا|رائع|متحمس|ضحك|ابتسم|فرح|فخور بك|أجمل يوم|الحمد لله|عظيم|ممتاز|heureux|je t'aime|bravo|félicitations|on a réussi|génial|merveilleux|joie|formidable|fier de toi|magnifique)\b/i;

/**
 * Detect language from text content (EN, AR, FR)
 */
export function detectLanguage(text: string): "en" | "ar" | "fr" {
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  if (arabicChars > 5) return "ar";

  const frenchMatches = (text.match(/\b(le|la|les|un|une|des|est|sont|dans|pour|avec|vous|nous|qui|que|mais|cette|mon|ton|son|il|elle)\b|[éèêëàâîïôûùç]/gi) || []).length;
  if (frenchMatches > 6) return "fr";

  return "en";
}

/**
 * Clean spoken text: strip all stage directions, brackets, asterisks, and quotation marks.
 * Stage directions are strictly for acting cues, NEVER spoken aloud by TTS.
 */
export function cleanSpokenDialogue(text: string): string {
  return text
    // Strip *(acting directions)* like *(angry)*, *(silence)*, *(quietly)*, *(softening)*
    .replace(/\*\((.*?)\)\*/g, "")
    // Strip (acting directions) in parentheses
    .replace(/\((.*?)\)/g, "")
    // Strip [acting directions] in square brackets
    .replace(/\[(.*?)\]/g, "")
    // Strip *acting directions* in asterisks
    .replace(/\*([^*]+)\*/g, "")
    // Strip any remaining markdown formatting markers (bold, italics, tildes)
    .replace(/[*_~`]{1,3}/g, "")
    // Strip surrounding quotation marks
    .replace(/^["'«»“”]+|["'«»“”]+$/g, "")
    // Normalize spaces
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Detect the overall conversational theme & emotional arc across an entire dialogue exchange
 */
export function detectDialogueContext(fullText: string): {
  overallEmotion: DialogueEmotionType;
  confidence: number;
  label: string;
  description: string;
} {
  const scores: Record<DialogueEmotionType, number> = {
    cheating: 0,
    scream: 0,
    fear: 0,
    frustration: 0,
    confusion: 0,
    drama: 0,
    happy: 0,
  };

  const lower = fullText.toLowerCase();

  // Cheating cues
  const cheatingMatches = (lower.match(new RegExp(CHEATING_REGEX.source, "gi")) || []).length;
  scores.cheating += cheatingMatches * 4;

  // Scream cues: all caps words and exclamation marks
  const upperWords = (fullText.match(/\b[A-Z]{3,}\b/g) || []).length;
  const multipleExcls = (fullText.match(/!{2,}/g) || []).length;
  const screamMatches = (lower.match(new RegExp(SCREAM_REGEX.source, "gi")) || []).length;
  scores.scream += screamMatches * 3 + upperWords * 2 + multipleExcls * 2;

  // Fear cues
  const fearMatches = (lower.match(new RegExp(FEAR_REGEX.source, "gi")) || []).length;
  scores.fear += fearMatches * 3;

  // Frustration cues
  const frustMatches = (lower.match(new RegExp(FRUSTRATION_REGEX.source, "gi")) || []).length;
  scores.frustration += frustMatches * 2.5;

  // Confusion cues
  const confMatches = (lower.match(new RegExp(CONFUSION_REGEX.source, "gi")) || []).length;
  const ellipsisCount = (fullText.match(/\.{3,}|…/g) || []).length;
  scores.confusion += confMatches * 2.5 + ellipsisCount;

  // Drama cues
  const dramaMatches = (lower.match(new RegExp(DRAMA_REGEX.source, "gi")) || []).length;
  scores.drama += dramaMatches * 2.5;

  // Happy cues
  const happyMatches = (lower.match(new RegExp(HAPPY_REGEX.source, "gi")) || []).length;
  scores.happy += happyMatches * 3.5;

  // Sort by highest score
  const sorted = (Object.keys(scores) as DialogueEmotionType[]).sort(
    (a, b) => scores[b] - scores[a]
  );
  const bestEmotion = sorted[0];
  const maxScore = scores[bestEmotion];

  // Default to drama if scores are negligible
  const finalEmotion = maxScore >= 2 ? bestEmotion : "drama";
  const profile = DIALOGUE_EMOTION_PROFILES[finalEmotion];

  return {
    overallEmotion: finalEmotion,
    confidence: Math.min(100, Math.max(40, Math.round(maxScore * 12))),
    label: profile.label,
    description: profile.description,
  };
}

/**
 * Detect fine-grained emotion for an individual line of dialogue, factoring in stage cues & conversation theme
 */
export function detectLineEmotion(
  rawText: string,
  stageCue?: string,
  globalTheme?: DialogueEmotionType
): { emotion: DialogueEmotionType; profile: EmotionProfile } {
  const combined = `${stageCue ? stageCue + " " : ""}${rawText}`;
  const lower = combined.toLowerCase();

  // Check stage directions first (e.g. *(angry)*, *(quietly)*, *(softening)*, *(silence)*, [screaming], (crying))
  if (stageCue) {
    const cueLower = stageCue.toLowerCase();
    if (cueLower.includes("angry") || cueLower.includes("furious") || cueLower.includes("mad") || cueLower.includes("scream") || cueLower.includes("yell") || cueLower.includes("shout") || cueLower.includes("غضب") || cueLower.includes("صرخ")) {
      return { emotion: "scream", profile: DIALOGUE_EMOTION_PROFILES.scream };
    }
    if (cueLower.includes("quietly") || cueLower.includes("softly") || cueLower.includes("whisper") || cueLower.includes("terrifi") || cueLower.includes("scared") || cueLower.includes("trembl") || cueLower.includes("همس") || cueLower.includes("بهدوء") || cueLower.includes("خائف")) {
      return { emotion: "fear", profile: DIALOGUE_EMOTION_PROFILES.fear };
    }
    if (cueLower.includes("soften") || cueLower.includes("gentle") || cueLower.includes("tender") || cueLower.includes("warmly") || cueLower.includes("laugh") || cueLower.includes("smil") || cueLower.includes("chuckle") || cueLower.includes("joy") || cueLower.includes("ابتسم") || cueLower.includes("بحنان")) {
      return { emotion: "happy", profile: DIALOGUE_EMOTION_PROFILES.happy };
    }
    if (cueLower.includes("silence") || cueLower.includes("pause") || cueLower.includes("stammer") || cueLower.includes("hesitat") || cueLower.includes("stutter") || cueLower.includes("confus") || cueLower.includes("صمت") || cueLower.includes("تردد") || cueLower.includes("ارتباك")) {
      return { emotion: "confusion", profile: DIALOGUE_EMOTION_PROFILES.confusion };
    }
    if (cueLower.includes("sigh") || cueLower.includes("eye-roll") || cueLower.includes("roll eyes") || cueLower.includes("exasperat") || cueLower.includes("annoy") || cueLower.includes("تنهد") || cueLower.includes("سئم")) {
      return { emotion: "frustration", profile: DIALOGUE_EMOTION_PROFILES.frustration };
    }
    if (cueLower.includes("cry") || cueLower.includes("sob") || cueLower.includes("tear") || cueLower.includes("heartbreak") || cueLower.includes("guilt") || cueLower.includes("بكاء") || cueLower.includes("دموع") || cueLower.includes("ندم")) {
      return { emotion: "drama", profile: DIALOGUE_EMOTION_PROFILES.drama };
    }
  }

  // 1. Scream detection: ALL CAPS words or multi-exclamation
  const lettersOnly = rawText.replace(/[^A-Za-z\u0600-\u06FF]/g, "");
  const upperLetters = rawText.replace(/[^A-Z]/g, "");
  const isAllCaps = lettersOnly.length >= 6 && upperLetters.length / lettersOnly.length >= 0.65;
  const hasExtremeExclamation = /!{2,}|\?!|!\?/.test(rawText);

  if (isAllCaps || hasExtremeExclamation || SCREAM_REGEX.test(lower)) {
    // If fear words are present, fear takes precedence over raw scream
    if (FEAR_REGEX.test(lower) && !lower.includes("shut up") && !lower.includes("get out")) {
      return { emotion: "fear", profile: DIALOGUE_EMOTION_PROFILES.fear };
    }
    return { emotion: "scream", profile: DIALOGUE_EMOTION_PROFILES.scream };
  }

  // 2. Cheating detection
  if (CHEATING_REGEX.test(lower)) {
    return { emotion: "cheating", profile: DIALOGUE_EMOTION_PROFILES.cheating };
  }

  // If conversation is already about cheating, accusations or defensive answers get mapped
  if (globalTheme === "cheating") {
    if (lower.includes("just a friend") || lower.includes("coworker") || lower.includes("explain") || lower.includes("not what it looks") || lower.includes("i swear") || lower.includes("أقسم") || lower.includes("مجرد صديق") || lower.includes("سوء فهم")) {
      return { emotion: "confusion", profile: DIALOGUE_EMOTION_PROFILES.confusion };
    }
    if (lower.includes("who") || lower.includes("why") || lower.includes("truth") || lower.includes("hiding") || lower.includes("من") || lower.includes("لماذا") || lower.includes("الحقيقة")) {
      return { emotion: "cheating", profile: DIALOGUE_EMOTION_PROFILES.cheating };
    }
  }

  // 3. Fear detection
  if (FEAR_REGEX.test(lower)) {
    return { emotion: "fear", profile: DIALOGUE_EMOTION_PROFILES.fear };
  }

  // 4. Frustration detection
  if (FRUSTRATION_REGEX.test(lower)) {
    return { emotion: "frustration", profile: DIALOGUE_EMOTION_PROFILES.frustration };
  }

  // 5. Confusion & Stammering detection
  const hasStammering = /\b(wh-what|i-i|b-but|w-wait)\b/i.test(rawText) || (rawText.includes("...") && rawText.includes("?"));
  if (hasStammering || CONFUSION_REGEX.test(lower)) {
    return { emotion: "confusion", profile: DIALOGUE_EMOTION_PROFILES.confusion };
  }

  // 6. Happy detection
  if (HAPPY_REGEX.test(lower)) {
    return { emotion: "happy", profile: DIALOGUE_EMOTION_PROFILES.happy };
  }

  // 7. Drama detection
  if (DRAMA_REGEX.test(lower)) {
    return { emotion: "drama", profile: DIALOGUE_EMOTION_PROFILES.drama };
  }

  // Fallback to global theme or subtle drama
  const fallback = globalTheme || "drama";
  return { emotion: fallback, profile: DIALOGUE_EMOTION_PROFILES[fallback] };
}

/**
 * Parses raw text into Two-Person Dialogue structure with deep contextual emotion detection
 */
export function analyzeTwoPersonDialogue(
  rawInput: string,
  forcedLang?: "en" | "ar" | "fr"
): ParsedScriptResult {
  const trimmed = rawInput.trim();
  const detectedLang = forcedLang || detectLanguage(trimmed);

  // Match dialogue patterns:
  // 1. "**Name:** Text", "*Name:* Text", "Name: Text", "[Name]: Text", "- **Name:** Text"
  const standardDialogueRegex =
    /^[-—•\s]*(\*\*|\*|__|_|\[|\()?([A-Za-z0-9_\u0600-\u06FF\s]{1,35})(\]|\))?(\*\*|\*|__|_)?\s*[:–—-]\s*(.+)$/;

  // 2. Quoted with attribution: "Text" said Name / Name said, "Text"
  const quotedWithSaidRegex = /^["'«“](.+?)["'»”]\s*(?:,|--|-)?\s*(?:said|replied|screamed|whispered|asked|shouted|cried|قال|قالت|أجاب|صرخ)\s+([A-Za-z0-9_\u0600-\u06FF\s]+)$/i;
  const nameSaidQuotedRegex = /^([A-Za-z0-9_\u0600-\u06FF\s]+)\s+(?:said|replied|screamed|whispered|asked|shouted|cried|قال|قالت|أجاب|صرخ)\s*[:,\s]+["'«“](.+?)["'»”]$/i;

  const rawLines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  interface RawTurn {
    speaker: string;
    rawText: string;
    cleanText: string;
    stageCue?: string;
  }

  const extractedTurns: RawTurn[] = [];
  let pendingCue = "";
  let alternatingToggle = 0;

  for (const lineStr of rawLines) {
    // Pure stage direction (e.g. *(silence)*, *(angry)*, (crying))
    if (/^(\*?\(|\*?\[|\*).+(\)\*?|\]\*?|\*)$/.test(lineStr)) {
      const cue = lineStr.replace(/^[\*\(\[\s]+|[\*\)\]\s]+$/g, "").trim();
      if (cue) {
        pendingCue = pendingCue ? `${pendingCue}; ${cue}` : cue;
      }
      continue;
    }

    // Check standard "Speaker: dialogue" or "**Speaker:** dialogue"
    const stdMatch = lineStr.match(standardDialogueRegex);
    if (stdMatch) {
      const rawName = stdMatch[2].trim();
      const speaker = rawName.replace(/^[*_#\[\(\s]+|[*_#\]\)\s:]+$/g, "").trim() || "Speaker";
      const content = stdMatch[5].trim();

      // Extract inline cues: *(angry)*, (angry), [angry], *angry*
      let inlineCue = "";
      const actionMatches = content.match(/\*\((.*?)\)\*|\((.*?)\)|\[(.*?)\]|\*(.*?)\*/g);
      if (actionMatches) {
        inlineCue = actionMatches
          .map((m) => m.replace(/^[\*\(\[\s]+|[\*\)\]\s]+$/g, "").trim())
          .filter(Boolean)
          .join("; ");
      }

      const clean = cleanSpokenDialogue(content);
      const combinedCue = [pendingCue, inlineCue].filter(Boolean).join("; ");
      pendingCue = "";

      if (clean) {
        extractedTurns.push({
          speaker,
          rawText: content,
          cleanText: clean,
          stageCue: combinedCue || undefined,
        });
      }
      continue;
    }

    // Check "Dialogue" said Speaker
    const quoteMatch1 = lineStr.match(quotedWithSaidRegex);
    if (quoteMatch1) {
      const content = quoteMatch1[1].trim();
      const speaker = quoteMatch1[2].trim();
      const clean = cleanSpokenDialogue(content);
      if (clean) {
        extractedTurns.push({
          speaker,
          rawText: content,
          cleanText: clean,
          stageCue: pendingCue || undefined,
        });
        pendingCue = "";
      }
      continue;
    }

    // Check Speaker said, "Dialogue"
    const quoteMatch2 = lineStr.match(nameSaidQuotedRegex);
    if (quoteMatch2) {
      const speaker = quoteMatch2[1].trim();
      const content = quoteMatch2[2].trim();
      const clean = cleanSpokenDialogue(content);
      if (clean) {
        extractedTurns.push({
          speaker,
          rawText: content,
          cleanText: clean,
          stageCue: pendingCue || undefined,
        });
        pendingCue = "";
      }
      continue;
    }

    // Check dashed or bulleted alternating dialogue: "- Line 1\n- Line 2"
    if (lineStr.startsWith("-") || lineStr.startsWith("—") || lineStr.startsWith("•")) {
      const cleanLine = lineStr.replace(/^[-—•\s]+/, "");
      const clean = cleanSpokenDialogue(cleanLine);
      if (clean) {
        const speaker = alternatingToggle % 2 === 0 ? "Person 1" : "Person 2";
        alternatingToggle++;
        extractedTurns.push({
          speaker,
          rawText: cleanLine,
          cleanText: clean,
          stageCue: pendingCue || undefined,
        });
        pendingCue = "";
      }
      continue;
    }

    // Continuation of previous turn or alternating turn
    if (extractedTurns.length > 0 && !lineStr.startsWith("#")) {
      const clean = cleanSpokenDialogue(lineStr);
      if (clean) {
        extractedTurns[extractedTurns.length - 1].cleanText += ` ${clean}`;
        extractedTurns[extractedTurns.length - 1].rawText += ` ${lineStr}`;
      }
    } else {
      // New line treated as alternating turn if non-empty
      const clean = cleanSpokenDialogue(lineStr);
      if (clean) {
        const speaker = alternatingToggle % 2 === 0 ? "Person 1" : "Person 2";
        alternatingToggle++;
        extractedTurns.push({
          speaker,
          rawText: lineStr,
          cleanText: clean,
          stageCue: pendingCue || undefined,
        });
        pendingCue = "";
      }
    }
  }

  // If no turns extracted, fallback with clean default
  if (extractedTurns.length === 0) {
    return parseStoryNarration(trimmed, detectedLang);
  }

  // 1. Contextual Scene Analysis (Detect overall discussion theme across the entire text)
  const context = detectDialogueContext(trimmed);

  // 2. Discover Unique Speakers (focus on 2 leads)
  const uniqueSpeakers = Array.from(new Set(extractedTurns.map((t) => t.speaker)));

  // Available Studio Voices for language (excluding cartoon/meme characters for realistic dialogue)
  const langVoices = CATALOG_VOICES.filter((v) => v.lang === detectedLang && v.category !== "Iconic & Meme");
  const maleVoices = langVoices.filter((v) => v.gender === "Male");
  const femaleVoices = langVoices.filter((v) => v.gender === "Female");

  const fallbackMale = maleVoices[0]?.id || "local-en-narrator";
  const fallbackFemale = femaleVoices[0]?.id || "local-en-narrator";

  // Intelligently assign complementary contrasting voices for Speaker 1 & Speaker 2
  const characterMap = new Map<
    string,
    {
      id: string;
      name: string;
      role: string;
      voice: string;
      language: "en" | "ar" | "fr";
      pitch: number;
      speed: number;
      style: string;
    }
  >();

  let mIdx = 0;
  let fIdx = 0;

  for (let idx = 0; idx < uniqueSpeakers.length; idx++) {
    const name = uniqueSpeakers[idx];
    const isMale = MALE_NAME_REGEX.test(name);
    const isFemale = FEMALE_NAME_REGEX.test(name);

    let assignedVoice = "";
    let role = "Lead Character";

    if (isMale) {
      assignedVoice = maleVoices[mIdx % Math.max(1, maleVoices.length)]?.id || fallbackMale;
      mIdx++;
      role = mIdx === 1 ? "Male Lead" : "Male Supporting";
    } else if (isFemale) {
      assignedVoice = femaleVoices[fIdx % Math.max(1, femaleVoices.length)]?.id || fallbackFemale;
      fIdx++;
      role = fIdx === 1 ? "Female Lead" : "Female Supporting";
    } else {
      // Alternate male & female for clean dual-actor contrast
      if (idx % 2 === 0) {
        assignedVoice = maleVoices[mIdx % Math.max(1, maleVoices.length)]?.id || fallbackMale;
        mIdx++;
        role = "Character A";
      } else {
        assignedVoice = femaleVoices[fIdx % Math.max(1, femaleVoices.length)]?.id || fallbackFemale;
        fIdx++;
        role = "Character B";
      }
    }

    characterMap.set(name, {
      id: `c-dialogue-${Date.now()}-${idx + 1}`,
      name,
      role,
      voice: assignedVoice,
      language: detectedLang,
      pitch: 1.0,
      speed: 1.0,
      style: context.overallEmotion === "scream" ? "HeatedArgument" : "Cinematic",
    });
  }

  const characters = Array.from(characterMap.values());

  // 3. Annotate each line with fine-grained emotion, acoustic prosody, and camera angle
  const lines = extractedTurns.map((turn, idx) => {
    const char = characterMap.get(turn.speaker) || characters[0];
    const { emotion, profile } = detectLineEmotion(turn.rawText, turn.stageCue, context.overallEmotion);

    // Camera shot logic based on intensity & emotion
    let cameraShot: "close-up" | "medium" | "over-the-shoulder" | "two-shot" | "reaction" = "medium";
    if (emotion === "scream" || emotion === "cheating" || emotion === "fear") {
      cameraShot = "close-up";
    } else if (emotion === "confusion" || emotion === "frustration") {
      cameraShot = idx % 2 === 0 ? "close-up" : "over-the-shoulder";
    } else {
      cameraShot = idx === 0 ? "two-shot" : idx === extractedTurns.length - 1 ? "two-shot" : "medium";
    }

    return {
      id: `line-${Date.now()}-${idx + 1}`,
      speaker: turn.speaker,
      voice: char.voice,
      language: detectedLang,
      text: turn.cleanText,
      mood: profile.style,
      cameraShot,
      visualCue: turn.stageCue,
      emotion,
      emotionLabel: profile.badge,
      style: profile.style,
      pitchOffset: profile.pitchOffset,
      rateOffset: profile.rateOffset,
      volumeOffset: profile.volumeOffset,
    };
  });

  const title =
    detectedLang === "ar"
      ? `حوار: ${context.label}`
      : detectedLang === "fr"
      ? `Dialogue: ${context.label}`
      : `Dialogue: ${context.label}`;

  const summary = `Two-Person Dialogue AI: Detected discussion theme "${context.label}" (${context.confidence}% confidence). Cast ${characters.length} characters (${characters.map((c) => `${c.name} → ${c.voice.split("-")[2] || c.voice}`).join(", ")}) across ${lines.length} emotionally parsed dialogue lines.`;

  return {
    title,
    language: detectedLang,
    storyMode: "dialogue",
    overallEmotion: {
      emotion: context.overallEmotion,
      label: context.label,
      description: context.description,
      badge: DIALOGUE_EMOTION_PROFILES[context.overallEmotion].badge,
      confidence: context.confidence,
    },
    characters,
    lines,
    summary,
  };
}

/**
 * Parse a continuous long-form story (Solo Narrator / Audiobook Mode)
 */
export function parseStoryNarration(
  rawInput: string,
  detectedLang: "en" | "ar" | "fr",
  density: "cinematic" | "sentence" | "paragraph" = "cinematic"
): ParsedScriptResult {
  const trimmed = rawInput.trim();
  const rawParagraphs = trimmed.split(/\r?\n\r?\n+/).map((p) => p.trim()).filter(Boolean);

  let title = detectedLang === "ar" ? "قصة بدون عنوان" : detectedLang === "fr" ? "Histoire Sans Titre" : "Untitled Story";
  let contentParagraphs = [...rawParagraphs];

  if (rawParagraphs.length > 0) {
    const firstP = rawParagraphs[0];
    const isTitleLike =
      firstP.startsWith("#") ||
      /^title\s*:/i.test(firstP) ||
      /^عنوان\s*:/i.test(firstP);

    if (isTitleLike) {
      title = firstP.replace(/^[#*\s]+|[#*\s]+$/g, "").replace(/^(title|titre|عنوان)\s*:\s*/i, "").trim();
      contentParagraphs = rawParagraphs.slice(1);
    }
  }

  if (contentParagraphs.length === 0 && rawParagraphs.length > 0) {
    contentParagraphs = rawParagraphs;
  }

  const beats: { text: string; visualCue?: string }[] = [];

  for (const para of contentParagraphs) {
    let inlineCue = "";
    const actionMatches = para.match(/\[[^\]]+\]|\*\([^)]*\)\*/g);
    if (actionMatches) {
      inlineCue = actionMatches.map((m) => m.replace(/^[\(\[\*\s]+|[\)\]\*\s]+$/g, "")).join("; ");
    }

    // Keep quoted speech and ordinary parenthetical prose in the narration.
    const cleanP = para
      .replace(/\[[^\]]+\]|\*\([^)]*\)\*/g, "")
      .replace(/[*_`]{1,2}/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleanP) continue;

    if (density === "paragraph") {
      beats.push({ text: cleanP, visualCue: inlineCue || undefined });
      continue;
    }

    const rawSentences = cleanP.split(/(?<=[.!?؟])\s+(?=["“«(\p{L}\p{N}])/u);

    for (const rawSent of rawSentences) {
      const sTrim = rawSent.trim();
      if (!sTrim) continue;

      const words = sTrim.split(/\s+/).filter(Boolean);
      if (density === "sentence" || words.length <= 28) {
        beats.push({ text: sTrim, visualCue: inlineCue || undefined });
      } else {
        // Long sentences may breathe at commas; never split a hyphenated word.
        const clauses = sTrim.match(/[^,،;]+[,،;]?/g) || [sTrim];
        let clauseBuffer = "";
        for (const cl of clauses) {
          const clTrim = cl.trim();
          if (!clTrim) continue;
          if (!clauseBuffer) {
            clauseBuffer = clTrim;
          } else if ((clauseBuffer + " " + clTrim).split(/\s+/).length <= 24) {
            clauseBuffer = clauseBuffer + " " + clTrim;
          } else {
            beats.push({ text: clauseBuffer, visualCue: inlineCue || undefined });
            clauseBuffer = clTrim;
          }
        }
        if (clauseBuffer) {
          beats.push({ text: clauseBuffer, visualCue: inlineCue || undefined });
        }
      }
    }
  }

  if (beats.length === 0) {
    beats.push({
      text: cleanSpokenDialogue(trimmed) || (detectedLang === "ar" ? "تبدأ القصة هنا في ليلة هادئة..." : "The story begins here in the quiet of the night..."),
    });
  }

  const narratorVoice =
    detectedLang === "ar"
      ? "local-ar-narrator"
      : detectedLang === "fr"
      ? "kokoro-ff_siwis"
      : "local-en-narrator";

  const narratorName =
    detectedLang === "ar"
      ? "الراوي (Narrator)"
      : detectedLang === "fr"
      ? "Narrateur"
      : "Story Narrator";

  const soloCharacter = {
    id: `c-narrator-${Date.now()}`,
    name: narratorName,
    role: "Lead Story Narrator",
    voice: narratorVoice,
    language: detectedLang,
    pitch: 1.0,
    speed: 1.0,
    style: "Cinematic",
  };

  const cameraShotSequence: ("two-shot" | "medium" | "close-up" | "over-the-shoulder" | "reaction")[] = [
    "medium",
    "two-shot",
    "close-up",
    "over-the-shoulder",
    "reaction",
  ];

  const lines = beats.map((beat, idx) => {
    const prose = beat.text.toLowerCase();
    const fearful = /\b(afraid|fear|terrified|danger|footsteps|shadow|shadows|frightened|peur|effrayé|terreur|ombre|ombres|danger)\b|خوف|خائف|مرعوب|رعب|ظل|خطر/u.test(prose);
    const grieving = /\b(grief|died|death|tears|wept|alone|goodbye|sorrow|deuil|mort|larmes|pleura|adieu|triste)\b|حزن|دموع|بكى|مات|وداع/u.test(prose);
    const joyful = /\b(laughed|smiled|joy|happy|delighted|relief|rit|sourit|joie|heureux|soulagement)\b|ضحك|ابتسم|فرح|سعيد/u.test(prose);
    const mood = fearful ? "Suspense" : grieving ? "Emotional" : joyful ? "Storybook" : "NaturalNarration";
    const rateOffset = fearful ? "-5%" : grieving ? "-6%" : joyful ? "+2%" : "-2%";
    const pitchOffset = fearful ? "-2Hz" : grieving ? "-2Hz" : joyful ? "+2Hz" : "+0Hz";
    return {
    id: `line-${Date.now()}-${idx + 1}`,
    speaker: narratorName,
    voice: narratorVoice,
    language: detectedLang,
    text: beat.text,
    mood,
    style: mood,
    rateOffset,
    pitchOffset,
    cameraShot: cameraShotSequence[idx % cameraShotSequence.length],
    visualCue: beat.visualCue,
    };
  });

  return {
    title,
    language: detectedLang,
    storyMode: "story",
    characters: [soloCharacter],
    lines,
    summary: `Story Narration Mode: 1 Lead Narrator (${soloCharacter.name} → ${soloCharacter.voice.split("-")[2] || soloCharacter.voice}), ${lines.length} storytelling scene beats.`,
  };
}

/**
 * Universal Script Parser: Routes seamlessly to Two-Person Dialogue AI or Solo Story Narration
 */
export function parseScriptText(
  rawInput: string,
  forcedMode?: "dialogue" | "story",
  storyDensity?: "cinematic" | "sentence" | "paragraph"
): ParsedScriptResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      title: "Untitled Story",
      language: "en",
      storyMode: forcedMode || "dialogue",
      characters: [
        {
          id: `c-${Date.now()}-1`,
          name: "Narrator",
          role: "Main Narrator",
          voice: "local-en-narrator",
          language: "en",
          pitch: 1.0,
          speed: 1.0,
          style: "Cinematic",
        },
      ],
      lines: [
        {
          id: `line-${Date.now()}-1`,
          speaker: "Narrator",
          voice: "local-en-narrator",
          language: "en",
          text: "",
          mood: "Cinematic",
        },
      ],
      summary: "Empty script initialized.",
    };
  }

  const detectedLang = detectLanguage(trimmed);

  // Check if text has dialogue characteristics:
  // 1. Colon turns: "Name: Text"
  // 2. Dash turns: "- Line 1\n- Line 2"
  // 3. Attribution quotes: '"..." said Name'
  const dialogueRegex =
    /^[-—•\s]*(\*\*|\*|__|_|\[|\()?([A-Za-z0-9_\u0600-\u06FF\s]{1,35})(\]|\))?(\*\*|\*|__|_)?\s*[:–—-]\s*(.+)$/;
  const rawLines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const dialogueMatchCount = rawLines.filter((l) => dialogueRegex.test(l) || /^[-—•]/.test(l)).length;

  const isDialogue = forcedMode ? forcedMode === "dialogue" : dialogueMatchCount >= 2;

  if (isDialogue) {
    return analyzeTwoPersonDialogue(trimmed, detectedLang);
  }

  return parseStoryNarration(trimmed, detectedLang, storyDensity || "cinematic");
}

// =========================================================================
// CURATED TWO-PERSON DIALOGUE SCENARIOS (Instant 1-Click Samples)
// =========================================================================

export interface CuratedScenario {
  id: string;
  title: string;
  emotion: DialogueEmotionType;
  badge: string;
  description: string;
  speakerA: string;
  speakerB: string;
  dialogueText: string;
}

export const CURATED_DIALOGUE_SCENARIOS: CuratedScenario[] = [
  {
    id: "cheating-confrontation",
    title: "Cheating & Betrayal Confrontation",
    emotion: "cheating",
    badge: "💔 Cheating / Betrayal",
    description: "Suspicion, secret midnight texts, hotel receipts, and the agonizing confrontation.",
    speakerA: "Sarah",
    speakerB: "Mark",
    dialogueText: `Sarah: Who is that woman you were texting at midnight?
Mark: (hesitating) She is just someone from the office, Sarah. Stop overreacting.
Sarah: Don't you lie to me! I saw the messages, Mark! "I miss you, can't wait for our hotel weekend"?!
Mark: ...Look, it's not what it looks like... please just let me explain!
Sarah: (voice trembling) How could you do this to our family?! We are completely finished!`,
  },
  {
    id: "scream-rage-fight",
    title: "Explosive Screaming Match & Rage",
    emotion: "scream",
    badge: "😡 Scream & Rage",
    description: "Raw fury, full vocal projection, slamming doors, and screaming out loud.",
    speakerA: "Alex",
    speakerB: "Jordan",
    dialogueText: `Alex: SHUT UP! Just shut your mouth and listen to me!
Jordan: Don't you DARE scream at me in my own house! You destroyed everything we built!
Alex: GET OUT! I NEVER WANT TO SEE YOUR FACE EVER AGAIN!
Jordan: I'M LEAVING, AND YOU WILL REGRET THIS FOR THE REST OF YOUR MISERABLE LIFE!`,
  },
  {
    id: "fear-panic-terror",
    title: "Fear & Panic: Trapped in the Dark",
    emotion: "fear",
    badge: "😰 Fear & Panic",
    description: "Hushed trembling whispers, footsteps outside, and breathless survival panic.",
    speakerA: "Maya",
    speakerB: "Leo",
    dialogueText: `Maya: (whispering, shaking) Did you hear that? Something is moving right outside the door...
Leo: (terrified) Stay behind me... don't make a single sound.
Maya: Leo, it's scratching at the lock! We're completely trapped in here!
Leo: Run! Through the back window, RUN NOW!`,
  },
  {
    id: "frustration-annoyance",
    title: "Frustration & Eye-Rolling Annoyance",
    emotion: "frustration",
    badge: "😤 Frustration",
    description: "Exasperated sighs, repeated excuses, and being fed up with the exact same story.",
    speakerA: "Daniel",
    speakerB: "Emma",
    dialogueText: `Daniel: You forgot our anniversary dinner... again?!
Emma: (sighs, rolling eyes) Seriously, Daniel? I was stuck in standstill traffic for three hours!
Daniel: There is always an excuse with you! Every single time, it is the exact same story!
Emma: Oh please, give me a break! You act like I personally planned the entire highway collapse!`,
  },
  {
    id: "confusion-disbelief",
    title: "Confusion & Hesitant Stammer",
    emotion: "confusion",
    badge: "🤔 Confusion",
    description: "Puzzled disbelief, stammering hesitation, and trying to make sense of the impossible.",
    speakerA: "Liam",
    speakerB: "Chloe",
    dialogueText: `Liam: Wait... what are you talking about? Who told you that?
Chloe: Your brother told everyone at the party last night!
Liam: (stammering) Wh-what? But that makes no sense... I wasn't even in the city!
Chloe: Are you serious right now? Then who was the person standing on the balcony with Amanda?
Liam: ...I don't understand. Why would he say something like that?!`,
  },
  {
    id: "happy-celebration",
    title: "Happy Celebration & Joyful Victory",
    emotion: "happy",
    badge: "✨ Happy & Joy",
    description: "Uncontrollable smiles, laughter, triumphant celebration, and pure elation.",
    speakerA: "Lucas",
    speakerB: "Sophie",
    dialogueText: `Lucas: WE DID IT! Look at this email, our application was officially approved!
Sophie: (laughing with joy) Oh my goodness, Lucas! Are you serious?! We actually won!
Lucas: Pack your bags, we are finally flying to Tokyo!
Sophie: This is the happiest day of my entire life!`,
  },
  {
    id: "cheating-arabic",
    title: "مواجهة الخيانة (Arabic Betrayal Scene)",
    emotion: "cheating",
    badge: "💔 مواجهة خيانة",
    description: "حوار عربي حاد ومؤثر يكشف رسائل سرية وخيانة مؤلمة بين شريكين.",
    speakerA: "مريم",
    speakerB: "طارق",
    dialogueText: `مريم: من هي هذه المرأة التي كنت تراسلها في منتصف الليل؟
طارق: (يتردد بارتباك) إنها مجرد زميلة في العمل يا مريم، لا تضخمي الأمور.
مريم: لا تكذب علي! لقد رأيت الرسائل بعيني! "اشتقت إليك ولا أطيق الانتظار حتى نلتقي في الفندق"؟!
طارق: ...أرجوكِ اسمعيني، الأمر ليس كما تظنين، دعيني أشرح لكِ!
مريم: (بحرقة وانكسار) كيف استطعت أن تخون ثقتنا بهذه السهولة؟! كل شيء بيننا انتهى!`,
  },
];
