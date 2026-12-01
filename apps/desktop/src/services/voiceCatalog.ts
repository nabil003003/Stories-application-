import voiceCatalog from "../../../../packages/shared-types/voice-catalog.json";

/**
 * StoryForge Studio — Multilingual Voice & Reading Style Catalog
 * Installed offline English and Arabic Chatterbox narration models.
 */

export interface VoiceInfo {
  id: string;
  name: string;
  lang: "ar" | "en" | "fr";
  gender: "Male" | "Female";
  style: string;
  flag: string;
  flagEmoji: string;
  region: string;
  category: "Iconic & Meme" | "Narrator" | "Dramatic" | "Warm" | "Documentary" | "Elder" | "Youth";
  samplePhrase: string;
  badge: string;
  accentColor?: string;
}

export interface ReadingStyleInfo {
  id: string;
  name: string;
  nameAr: string;
  nameFr: string;
  icon: string;
  description: string;
  rate: string;
  pitch: string;
  volume: string;
}

export const CATALOG_VOICES: VoiceInfo[] = voiceCatalog as VoiceInfo[];

export const CATALOG_STYLES: ReadingStyleInfo[] = [
  {
    id: "Cinematic",
    name: "Cinematic Narration",
    nameAr: "ملحمي سينمائي",
    nameFr: "Narration Cinématographique",
    icon: "🎬",
    description: "Deep chest resonance, measured epic pacing, dramatic movie trailer atmosphere.",
    rate: "-8%",
    pitch: "-5Hz",
    volume: "+5%",
  },
  {
    id: "Suspense",
    name: "Suspense & Thriller",
    nameAr: "تشويق وغموض",
    nameFr: "Suspense & Mystère",
    icon: "⚡",
    description: "Slow, calculated cadence, hushed tone, lingering dramatic tension.",
    rate: "-14%",
    pitch: "-8Hz",
    volume: "-10%",
  },
  {
    id: "Urgent",
    name: "Urgent & Action",
    nameAr: "حماسي وحركي",
    nameFr: "Action & Urgence",
    icon: "🔥",
    description: "Rapid tempo, punchy inflections, high-energy forward drive.",
    rate: "+16%",
    pitch: "+6Hz",
    volume: "+15%",
  },
  {
    id: "Whisper",
    name: "Whisper & Secret",
    nameAr: "همس وسري",
    nameFr: "Murmure & Confidences",
    icon: "🤫",
    description: "Soft muted delivery, intimate close-mic confidential delivery.",
    rate: "-18%",
    pitch: "-6Hz",
    volume: "-30%",
  },
  {
    id: "Documentary",
    name: "Documentary & History",
    nameAr: "وثائقي تاريخي",
    nameFr: "Documentaire Historique",
    icon: "📜",
    description: "Steady, articulate, authoritative gravitas with crisp punctuation.",
    rate: "-2%",
    pitch: "+0Hz",
    volume: "+5%",
  },
  {
    id: "Storybook",
    name: "Storybook & Fairy Tale",
    nameAr: "حكايات وأساطير",
    nameFr: "Conte & Merveilleux",
    icon: "✨",
    description: "Playful, melodic pitch modulation, warm bedtime tale cadence.",
    rate: "-5%",
    pitch: "+5Hz",
    volume: "+0%",
  },
  {
    id: "Emotional",
    name: "Emotional & Melancholy",
    nameAr: "مؤثر وحزين",
    nameFr: "Émotionnel & Tristesse",
    icon: "💧",
    description: "Slow, sorrowful lingering pacing, gentle lowered pitch.",
    rate: "-12%",
    pitch: "-4Hz",
    volume: "-15%",
  },
  {
    id: "Dramatic",
    name: "Dramatic & Theatrical",
    nameAr: "مسرحي وتعبيري",
    nameFr: "Théâtral & Expressif",
    icon: "🎭",
    description: "Expressive theatrical delivery with broad dynamics and emotional presence.",
    rate: "-6%",
    pitch: "-3Hz",
    volume: "+10%",
  },
  {
    id: "Radio",
    name: "Radio & Energetic",
    nameAr: "إذاعي وحيوي",
    nameFr: "Dynamique & Radio",
    icon: "📻",
    description: "Crisp, fast, projected radio broadcast enthusiasm.",
    rate: "+12%",
    pitch: "+7Hz",
    volume: "+12%",
  },
  {
    id: "Calm",
    name: "Calm & Meditative",
    nameAr: "هادئ ومريح",
    nameFr: "Calme & Apaisant",
    icon: "🌿",
    description: "Gentle, soothing flow, peaceful cadence for reflective narration.",
    rate: "-8%",
    pitch: "-2Hz",
    volume: "-5%",
  },
  {
    id: "HeatedArgument",
    name: "Heated Argument & Confrontation",
    nameAr: "مواجهة حادة وتصعيد",
    nameFr: "Confrontation & Colère",
    icon: "💢",
    description: "Fast tempo, sharp vocal projection, aggressive confrontational spikes.",
    rate: "+18%",
    pitch: "+10Hz",
    volume: "+25%",
  },
  {
    id: "DefensiveStammer",
    name: "Defensive & Hesitant Stammer",
    nameAr: "دفاع مرتبك وتردد",
    nameFr: "Défense Hésitante",
    icon: "😰",
    description: "Uneven cadence, emotional hesitation, strained defensive pitch.",
    rate: "-4%",
    pitch: "+5Hz",
    volume: "-2%",
  },
  {
    id: "VulnerableHeartbreak",
    name: "Vulnerable Heartbreak & Whisper",
    nameAr: "انكسار عاطفي وهمس",
    nameFr: "Vulnérabilité Émouvante",
    icon: "💔",
    description: "Quiet, suppressed grief, slow emotional admission with intimate breath.",
    rate: "-14%",
    pitch: "-8Hz",
    volume: "-22%",
  },
  {
    id: "BitterSarcasm",
    name: "Bitter Sarcasm & Mockery",
    nameAr: "سخرية مريرة ولاذعة",
    nameFr: "Sarcasme Amer",
    icon: "😏",
    description: "Biting irony, elongated emphasis, cool condescending cadence.",
    rate: "+4%",
    pitch: "-3Hz",
    volume: "+12%",
  },
];

export function getVoicesByLanguage(lang: "ar" | "en" | "fr"): VoiceInfo[] {
  return CATALOG_VOICES.filter((v) => v.lang === lang);
}

export function getVoiceById(id: string): VoiceInfo | undefined {
  return CATALOG_VOICES.find((v) => v.id === id);
}

export function getStyleById(id: string): ReadingStyleInfo | undefined {
  return CATALOG_STYLES.find((s) => s.id === id);
}
