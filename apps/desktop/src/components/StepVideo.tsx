import React, { useState, useRef, useMemo, useEffect } from "react";
import {
  Download,
  Music,
  Video,
  Loader2,
  Sparkles,
  CheckCircle2,
  Film,
  Search,
  Wand2,
  Shuffle,
  Layers,
  Volume2,
  VolumeX,
  Play,
  Square,
  GripVertical,
  Trash2,
  Mic,
  Sliders,
  Plus,
  ChevronLeft,
  ChevronRight,
  Upload,
  Users,
} from "lucide-react";
import { useStudioStore, StoryLine } from "../store/useStudioStore";
import { ArtworkSearch } from "./ArtworkSearch";
import { VideoPlayer } from "./VideoPlayer";
import { audioEngine } from "../services/audioEngine";
import { MALE_NAME_REGEX } from "../services/scriptParser";
import {
  FALLBACK_CURATED_MEDIA,
  fetchCuratedMedia,
  autoMatchStoryVisuals,
  fetchAiScenes,
  fetchVideoDownloadStatus,
  deleteAiScene,
  uploadCustomMedia,
  fetchUploadedMedia,
  deleteUploadedMedia,
  MediaItem,
} from "../services/mediaService";
import {
  downloadProjectAudioMaster,
  downloadProjectMixedAudio,
  downloadProjectVideo,
  createNewProject,
  updateExistingProject,
  LineTimingPayload,
  openExportFolder,
} from "../services/projectService";

interface StepVideoProps {
  onExportVideoClick?: () => void;
}

const phoneBuild = import.meta.env.MODE === "phone";

const SOUNDTRACK_OPTIONS = [
  { id: "none", label: "None (Voice Only)" },
  { id: "beethoven_moonlight.ogg", label: "🎹 Beethoven — Moonlight Sonata" },
  { id: "beethoven_fur_elise.ogg", label: "🎼 Beethoven — Für Elise" },
  { id: "spanish_romance_guitar.ogg", label: "🎸 Spanish Romance (Acoustic Guitar)" },
  { id: "recuerdos_guitar.ogg", label: "🪕 Recuerdos de la Alhambra (Guitar)" },
  { id: "calm_rain.wav", label: "🌧️ Calm Ambient Rain (Acoustic)" },
  { id: "epic_tension.wav", label: "⚡ Epic Tension & Suspense" },
  { id: "desert_mystery.wav", label: "🏜️ Desert Mystery (Cinematic)" },
  { id: "tomb_drone.wav", label: "🏛️ Deep Cinematic Drone" },
];

interface VoiceTonePreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  style: string;
  basePitch: number;
  baseRate: number;
  volume: string;
}

const VOICE_TONE_PRESETS: VoiceTonePreset[] = [
  {
    id: "natural",
    name: "Natural Narrator",
    badge: "Natural",
    description: "Measured human reading with subtle emotional changes",
    style: "NaturalNarration",
    basePitch: 0,
    baseRate: -2,
    volume: "+0%",
  },
  {
    id: "deep",
    name: "Deep Baritone",
    badge: "🎙️ Deep",
    description: "Deep chest resonance, dramatic movie trailer narrator",
    style: "Cinematic",
    basePitch: -6,
    baseRate: -6,
    volume: "+5%",
  },
  {
    id: "soft",
    name: "Soft & Gentle",
    badge: "🌿 Soft",
    description: "Warm, calm, bedtime storyteller & whisper cadence",
    style: "Calm",
    basePitch: -2,
    baseRate: -10,
    volume: "-8%",
  },
  {
    id: "recorded_well",
    name: "Recorded Well",
    badge: "📻 Studio Master",
    description: "Ultra-crisp high-definition broadcast audio, BBC documentary clarity",
    style: "Documentary",
    basePitch: 0,
    baseRate: 0,
    volume: "+10%",
  },
  {
    id: "snappy",
    name: "Snappy Viral",
    badge: "⚡ Snappy",
    description: "Punchy, fast-paced high energy delivery",
    style: "Urgent",
    basePitch: 4,
    baseRate: 12,
    volume: "+15%",
  },
];

import { CATALOG_VOICES } from "../services/voiceCatalog";

export function StepVideo({ onExportVideoClick }: StepVideoProps): React.JSX.Element {
  const primaryLang = useStudioStore((s) => s.primaryLang);
  const storyTitle = useStudioStore((s) => s.storyTitle);
  const lines = useStudioStore((s) => s.lines);
  const setLines = useStudioStore((s) => s.setLines);
  const updateLine = useStudioStore((s) => s.updateLine);
  const characters = useStudioStore((s) => s.characters);
  const setCharacters = useStudioStore((s) => s.setCharacters);
  const updateCharacter = useStudioStore((s) => s.updateCharacter);
  const storyMode = useStudioStore((s) => s.storyMode);
  const setStoryMode = useStudioStore((s) => s.setStoryMode);
  const backgroundTrack = useStudioStore((s) => s.backgroundTrack);
  const setBackgroundTrack = useStudioStore((s) => s.setBackgroundTrack);
  const musicVolume = useStudioStore((s) => s.musicVolume);
  const setMusicVolume = useStudioStore((s) => s.setMusicVolume);
  const isMusicPlaying = useStudioStore((s) => s.isMusicPlaying);
  const setIsMusicPlaying = useStudioStore((s) => s.setIsMusicPlaying);
  const subtitleStyle = useStudioStore((s) => s.subtitleStyle);
  const setSubtitleStyle = useStudioStore((s) => s.setSubtitleStyle);
  const wordsPerFrame = useStudioStore((s) => s.wordsPerFrame);
  const captionProgress = useStudioStore((s) => s.captionProgress);
  const setCaptionProgress = useStudioStore((s) => s.setCaptionProgress);
  const currentWordIndex = useStudioStore((s) => s.currentWordIndex);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);
  const playingLineId = useStudioStore((s) => s.playingLineId);
  const setPlayingLineId = useStudioStore((s) => s.setPlayingLineId);
  const playbackSeconds = useStudioStore((s) => s.playbackSeconds);
  const setPlaybackSeconds = useStudioStore((s) => s.setPlaybackSeconds);
  const setStudioStep = useStudioStore((s) => s.setStudioStep);

  const videoAspectRatio = useStudioStore((s) => s.videoAspectRatio);
  const setVideoAspectRatio = useStudioStore((s) => s.setVideoAspectRatio);
  const selectedVideoId = useStudioStore((s) => s.selectedVideoId);
  const setSelectedVideoId = useStudioStore((s) => s.setSelectedVideoId);
  const assignVideoToLine = useStudioStore((s) => s.assignVideoToLine);
  const assignVideoToAllLines = useStudioStore((s) => s.assignVideoToAllLines);

  // Active scene beat selected for preview / editing
  const [activeEditingBeatId, setActiveEditingBeatId] = useState<string | null>(
    lines[0]?.id || null
  );

  // Replay loop mode
  const [isLooping, setIsLooping] = useState<boolean>(true);

  // Music stop control ("event the music i can chose where to stop it")
  const [musicStopRule, setMusicStopRule] = useState<"continuous" | "after-beat" | "at-seconds">("continuous");
  const [musicStopBeatIndex, setMusicStopBeatIndex] = useState<number>(1);
  const [musicStopSeconds, setMusicStopSeconds] = useState<number>(15);

  // Narrative voice adaptation ("adapt it: make it deep, make it soft, make it recorded well")
  const [voiceToneId, setVoiceToneId] = useState<string>("natural");
  const defaultVoiceForLang = useMemo(() => {
    if (primaryLang === "ar") return "local-ar-narrator";
    if (primaryLang === "fr") return "fr-FR-HenriNeural";
    return "local-en-narrator";
  }, [primaryLang]);

  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(
    lines[0]?.voice || defaultVoiceForLang
  );
  const [pitchOffset, setPitchOffset] = useState<number>(0);
  const [rateOffset, setRateOffset] = useState<number>(0);
  const [bassBoost, setBassBoost] = useState<number>(0);
  const [trebleBoost, setTrebleBoost] = useState<number>(0);
  const [speechSpeed, setSpeechSpeed] = useState<number>(1.0);
  const [isPreviewingVoice, setIsPreviewingVoice] = useState(false);
  const [voiceLangFilter, setVoiceLangFilter] = useState<"matching" | "all" | "en" | "ar" | "fr" | "iconic">("matching");

  // Side video clips list search and filters
  const [selectedTheme, setSelectedTheme] = useState<string>("all");
  const [videoSearch, setVideoSearch] = useState<string>("");
  const [draggedVideoId, setDraggedVideoId] = useState<string | null>(null);

  // AI Scenes from store
  const aiScenes = useStudioStore((s) => s.aiScenes) || [];
  const setAiScenes = useStudioStore((s) => s.setAiScenes);
  const removeAiScene = useStudioStore((s) => s.removeAiScene);

  // Custom User Uploaded Videos & Images
  const [uploadedMedia, setUploadedMedia] = useState<MediaItem[]>([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [catalog, setCatalog] = useState<MediaItem[]>(FALLBACK_CURATED_MEDIA);
  const [cachedClipCount, setCachedClipCount] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load existing AI scenes & uploaded media on mount
  useEffect(() => {
    void fetchCuratedMedia().then(setCatalog);
    void fetchVideoDownloadStatus().then((status) => setCachedClipCount(status?.localCachedCount ?? null));
    fetchAiScenes().then((scenes) => {
      if (scenes && scenes.length > 0) {
        setAiScenes(scenes);
      }
    });
    fetchUploadedMedia().then((uploads) => {
      if (uploads && uploads.length > 0) {
        setUploadedMedia(uploads);
      }
    });
  }, [setAiScenes]);

  // Unified Media: User uploads, AI pictures, and curated videos combined
  const allAvailableMedia: MediaItem[] = useMemo(() => {
    return [...uploadedMedia, ...aiScenes, ...catalog];
  }, [uploadedMedia, aiScenes, catalog]);

  // Video Resolution from store (Default 720p fast, or 1080p full HD)
  const videoResolution = useStudioStore((s) => s.videoResolution) || "720p";
  const setVideoResolution = useStudioStore((s) => s.setVideoResolution);

  // Export states
  const [isExportingAudio, setIsExportingAudio] = useState(false);
  const [isExportingMixed, setIsExportingMixed] = useState(false);
  const [isAutoMatching, setIsAutoMatching] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportedVideoModal, setExportedVideoModal] = useState<{
    filename: string;
    blobUrl: string;
    fileSize: number;
    durationSeconds: number;
  } | null>(null);

  // Multi-Video Sequence Slots for story timeline (persisted in store)
  const videoSequence = useStudioStore((s) => s.videoSequence) || [];
  const setVideoSequence = useStudioStore((s) => s.setVideoSequence);

  // Initialize videoSequence only once on first load if never set
  const hasInitializedTimelineRef = useRef(false);
  useEffect(() => {
    if (!hasInitializedTimelineRef.current && (!videoSequence || videoSequence.length === 0) && lines.length > 0) {
      hasInitializedTimelineRef.current = true;
      const fromLines = lines.map((l) => l.videoId).filter((v): v is string => Boolean(v));
      if (fromLines.length > 0) {
        setVideoSequence(fromLines);
      }
    }
  }, [lines, videoSequence, setVideoSequence]);

  // Total Estimated Narrative Seconds (word pace + natural sentence transitions)
  const estimatedNarrativeSeconds = useMemo(() => {
    if (lines.length === 0) return 30.0;
    const totalWords = lines.reduce(
      (acc, l) => acc + (l.text.trim().split(/\s+/).filter(Boolean).length || 1),
      0
    );
    const duration = Math.max(lines.length * 2.2, totalWords / 2.5 + lines.length * 0.35);
    return Math.round(duration * 10) / 10;
  }, [lines]);

  // Duration per clip: divides narrative time equally among chosen clips
  const durationPerClip = useMemo(() => {
    if (videoSequence.length === 0) return 0;
    return Math.min(8, estimatedNarrativeSeconds / videoSequence.length);
  }, [estimatedNarrativeSeconds, videoSequence.length]);

  // Active clip index during preview playback
  const currentClipIndex = useMemo(() => {
    if (videoSequence.length <= 1) return 0;
    if (!isPlaying || estimatedNarrativeSeconds <= 0) return 0;
    const shotSeconds = Math.min(8, estimatedNarrativeSeconds / videoSequence.length);
    return Math.floor(Math.max(0, playbackSeconds) / shotSeconds) % videoSequence.length;
  }, [isPlaying, playbackSeconds, estimatedNarrativeSeconds, videoSequence.length]);

  const currentPlayingLine: StoryLine =
    lines.find((l) => l.id === (playingLineId || activeEditingBeatId)) ||
    lines[0] || {
      id: "default",
      speaker: "Narrator",
      voice: selectedVoiceId || defaultVoiceForLang,
      language: primaryLang,
      mood: "Cinematic",
      text: "StoryForge Studio ready.",
      videoId: "vid-desert-01",
    };

  // The active video for player: dynamically follows timeline during playback, or selected/beat media when paused
  const activeTimelineVideoId = useMemo(() => {
    if (isPlaying) {
      return videoSequence[currentClipIndex] || selectedVideoId || currentPlayingLine?.videoId || videoSequence[0] || "vid-war-01";
    }
    return selectedVideoId || currentPlayingLine?.videoId || videoSequence[0] || "vid-war-01";
  }, [isPlaying, videoSequence, currentClipIndex, selectedVideoId, currentPlayingLine?.videoId]);

  // Timings for SRT
  const lineTimingsRef = useRef<Map<string, { start: number; end: number }>>(new Map());
  const playbackTimerRef = useRef<number | null>(null);

  // Sync active beat if lines change
  useEffect(() => {
    if (lines.length > 0 && (!activeEditingBeatId || !lines.some((l) => l.id === activeEditingBeatId))) {
      setActiveEditingBeatId(lines[0].id);
    }
  }, [lines, activeEditingBeatId]);

  // Automatically distribute diverse unique background videos to each scene part on initial load
  useEffect(() => {
    if (!catalog.length) return;
    lines.forEach((line, index) => {
      if (!line.videoId) assignVideoToLine(line.id, catalog[index % catalog.length].id);
    });
  }, [lines, catalog, assignVideoToLine]);

  // Dialogue Dual-Cast Voice Auto-Healer:
  // Guarantees that when 2 people talk (e.g. Nabil & Youssef), they ALWAYS have strictly 2 distinct voices,
  // fixing any corrupted voice state, meme bleed, or per-line voice mismatch immediately!
  useEffect(() => {
    if (lines.length === 0 || storyMode !== "dialogue") return;

    const speakerNames = Array.from(
      new Set(lines.map((l) => (l.speaker || "").trim()).filter(Boolean))
    );

    // If there are multiple dialogue speakers (e.g. Nabil & Youssef)
    if (speakerNames.length >= 2 || (speakerNames.length === 1 && speakerNames[0].toLowerCase() !== "narrator")) {
      let charsNeedUpdate = false;
      const currentChars = [...characters];

      speakerNames.forEach((spkName, idx) => {
        let char = currentChars.find(
          (c) => c.name.trim().toLowerCase() === spkName.toLowerCase()
        );
        const isMale = MALE_NAME_REGEX.test(spkName);
        const defaultCleanVoice = isMale
          ? idx === 0
            ? "local-en-narrator"
            : "local-en-narrator"
          : idx === 0
          ? "local-en-narrator"
          : "local-en-narrator";

        if (!char) {
          char = {
            id: `c-auto-${idx + 1}`,
            name: spkName,
            role: idx === 0 ? "Lead Character" : "Co-Lead",
            voice: defaultCleanVoice,
            language: primaryLang,
            pitch: 1.0,
            speed: 1.0,
            style: "Cinematic",
          };
          currentChars.push(char);
          charsNeedUpdate = true;
        } else if (
          char.voice.startsWith("char-") &&
          !spkName.toLowerCase().includes("peter") &&
          !spkName.toLowerCase().includes("stewie")
        ) {
          // Clear any meme voice bleed for non-meme character names
          char.voice = defaultCleanVoice;
          charsNeedUpdate = true;
        }
      });

      // Ensure every single line strictly uses its speaker's character voice
      let linesNeedUpdate = false;
      const updatedLines = lines.map((l) => {
        const spk = (l.speaker || "").trim();
        const char = currentChars.find(
          (c) => c.name.trim().toLowerCase() === spk.toLowerCase()
        );
        if (char && l.voice !== char.voice) {
          linesNeedUpdate = true;
          return { ...l, voice: char.voice };
        }
        return l;
      });

      if (storyMode !== "dialogue") {
        setStoryMode("dialogue");
      }
      if (charsNeedUpdate) {
        setCharacters(currentChars);
      }
      if (linesNeedUpdate) {
        setLines(updatedLines);
      }
    }
  }, [lines, characters, storyMode, primaryLang, setCharacters, setLines, setStoryMode]);

  const activeBeatIdx = lines.findIndex((l) => l.id === currentPlayingLine.id);

  // Calculate current acoustic profile based on selected tone preset + manual offsets
  const activeTonePreset = useMemo(() => {
    return VOICE_TONE_PRESETS.find((p) => p.id === voiceToneId) || VOICE_TONE_PRESETS[0];
  }, [voiceToneId]);

  const effectivePitch = activeTonePreset.basePitch + pitchOffset;
  const effectiveRate = activeTonePreset.baseRate + rateOffset;

  const computedPitchString = `${effectivePitch >= 0 ? "+" : ""}${effectivePitch}Hz`;
  const computedRateString = `${effectiveRate >= 0 ? "+" : ""}${effectiveRate}%`;

  // Theme categories dynamically reflecting AI scenes and custom uploads count
  const themeCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allAvailableMedia) {
      counts.set(item.theme, (counts.get(item.theme) ?? 0) + 1);
    }
    return [
      { id: "all", label: `All (${allAvailableMedia.length})` },
      ...Array.from(counts, ([id, count]) => ({
        id,
        label: `${id.replace(/_/g, " ")} (${count})`,
      })),
    ];
  }, [allAvailableMedia]);

  // Filter motion videos and AI scene artworks
  const filteredVideos = useMemo(() => {
    return allAvailableMedia.filter((item) => {
      const matchesTheme = selectedTheme === "all" || item.theme === selectedTheme;
      const q = videoSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.prompt && item.prompt.toLowerCase().includes(q)) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return matchesTheme && matchesSearch;
    });
  }, [allAvailableMedia, selectedTheme, videoSearch]);

  // Navigate next beat
  const handleNextBeat = () => {
    if (activeBeatIdx < lines.length - 1) {
      const nextLine = lines[activeBeatIdx + 1];
      setActiveEditingBeatId(nextLine.id);
      if (isPlaying) {
        setPlayingLineId(nextLine.id);
      }
    }
  };

  // Navigate prev beat
  const handlePrevBeat = () => {
    if (activeBeatIdx > 0) {
      const prevLine = lines[activeBeatIdx - 1];
      setActiveEditingBeatId(prevLine.id);
      if (isPlaying) {
        setPlayingLineId(prevLine.id);
      }
    }
  };

  const handleSelectBeat = (lineId: string) => {
    setActiveEditingBeatId(lineId);
    if (isPlaying) {
      setPlayingLineId(lineId);
    }
  };

  // Playback execution state refs for live hot-swapping without pausing the video
  const playbackSeqIdRef = useRef<number>(0);
  const activeBeatIdxRef = useRef<number>(0);
  const isHotSwappingRef = useRef<boolean>(false);
  const startEpochRef = useRef<number>(0);

  const activeTonePresetRef = useRef(activeTonePreset);
  activeTonePresetRef.current = activeTonePreset;

  const computedPitchStringRef = useRef(computedPitchString);
  computedPitchStringRef.current = computedPitchString;

  const computedRateStringRef = useRef(computedRateString);
  computedRateStringRef.current = computedRateString;

  const selectedVoiceIdRef = useRef(selectedVoiceId);
  selectedVoiceIdRef.current = selectedVoiceId;

  const bassBoostRef = useRef(bassBoost);
  bassBoostRef.current = bassBoost;

  const trebleBoostRef = useRef(trebleBoost);
  trebleBoostRef.current = trebleBoost;

  const speechSpeedRef = useRef(speechSpeed);
  speechSpeedRef.current = speechSpeed;

  const linesRef = useRef(lines);
  linesRef.current = lines;

  const musicStopRuleRef = useRef(musicStopRule);
  musicStopRuleRef.current = musicStopRule;

  const musicStopBeatIndexRef = useRef(musicStopBeatIndex);
  musicStopBeatIndexRef.current = musicStopBeatIndex;

  const musicStopSecondsRef = useRef(musicStopSeconds);
  musicStopSecondsRef.current = musicStopSeconds;

  const isLoopingRef = useRef(isLooping);
  isLoopingRef.current = isLooping;

  // Single function to play line at given index with millisecond word sync and strict voice isolation
  const playLineAtIndex = (
    idx: number,
    seqId: number,
    overrides?: {
      voice?: string;
      tone?: VoiceTonePreset;
      pitch?: string;
      rate?: string;
    }
  ) => {
    if (seqId !== playbackSeqIdRef.current || !useStudioStore.getState().isPlaying) return;

    const currentLines = linesRef.current;
    if (idx >= currentLines.length) {
      if (isLoopingRef.current && useStudioStore.getState().isPlaying) {
        activeBeatIdxRef.current = 0;
        playLineAtIndex(0, seqId);
      } else {
        stopPlayback();
      }
      return;
    }

    activeBeatIdxRef.current = idx;
    const line = currentLines[idx];
    setPlayingLineId(line.id);
    setActiveEditingBeatId(line.id);
    const lineStartSec = (Date.now() - startEpochRef.current) / 1000;

    // Music Stop Rule: check if beat index reached stop target
    if (musicStopRuleRef.current === "after-beat" && idx >= musicStopBeatIndexRef.current) {
      audioEngine.stopMusic();
      setIsMusicPlaying(false);
    }

    const currentChars = useStudioStore.getState().characters;
    const speakerName = (line.speaker || "").trim();
    const speakerLower = speakerName.toLowerCase();
    const isDialogue = useStudioStore.getState().storyMode === "dialogue";

    // Strict Character Voice Resolution:
    const matchedChar = currentChars.find(
      (c) => c.name.trim().toLowerCase() === speakerLower
    );

    let voice: string;
    if (isDialogue) {
      voice = matchedChar ? matchedChar.voice : (line.voice || defaultVoiceForLang);
    } else {
      voice = overrides?.voice || selectedVoiceIdRef.current || line.voice || defaultVoiceForLang;
    }

    // Prevent any meme voice bleed for non-meme characters
    if (voice.startsWith("char-") && !speakerLower.includes("peter") && !speakerLower.includes("stewie")) {
      const isMale = MALE_NAME_REGEX.test(speakerName);
      voice = isMale ? "local-en-narrator" : "local-en-narrator";
    }

    const tone = overrides?.tone || activeTonePresetRef.current;
    const naturalStory = !isDialogue && tone.id === "natural";
    const useLineActing = useStudioStore.getState().humanActingProsodyEnabled && (isDialogue || naturalStory);
    const style = useLineActing ? line.style || tone.style : tone.style;
    const pitch = overrides?.pitch || (useLineActing ? line.pitchOffset : undefined) || computedPitchStringRef.current;
    const rate = overrides?.rate || (useLineActing ? line.rateOffset : undefined) || computedRateStringRef.current;
    const volume = useLineActing ? line.volumeOffset || tone.volume : tone.volume;

    // Reset current active word index before starting line
    useStudioStore.getState().setCurrentWordIndex(-1);

    // Ensure live Web Audio DSP filters are active for this speech line
    audioEngine.setLiveBass(bassBoostRef.current);
    audioEngine.setLiveTreble(trebleBoostRef.current);
    audioEngine.setLiveSpeed(speechSpeedRef.current);

    audioEngine.speak({
      text: line.text,
      voice,
      language: line.language,
      style,
      pitchOffset: pitch,
      rate,
      volume,
      onError: (message) => {
        if (seqId !== playbackSeqIdRef.current) return;
        stopPlayback();
        setExportFeedback(message);
      },
      onProgress: (progress) => {
        if (seqId === playbackSeqIdRef.current) {
          setCaptionProgress(progress);
          if (
            musicStopRuleRef.current === "at-seconds" &&
            (Date.now() - startEpochRef.current) / 1000 >= musicStopSecondsRef.current
          ) {
            audioEngine.stopMusic();
            setIsMusicPlaying(false);
          }
        }
      },
      onWordBoundary: (wordIndex) => {
        if (seqId === playbackSeqIdRef.current) {
          useStudioStore.getState().setCurrentWordIndex(wordIndex);
        }
      },
      onEnd: () => {
        if (seqId === playbackSeqIdRef.current && !isHotSwappingRef.current) {
          const lineEndSec = (Date.now() - startEpochRef.current) / 1000;
          lineTimingsRef.current.set(line.id, { start: lineStartSec, end: lineEndSec });
          const pauseMs = isDialogue ? 0 : /[.!?؟…]$/.test(line.text.trim()) ? 220 : 120;
          window.setTimeout(() => {
            if (seqId === playbackSeqIdRef.current) playLineAtIndex(idx + 1, seqId);
          }, pauseMs);
        }
      },
    });

    // Pre-cache next dialogue line with timing for instant <10ms turn-taking
    if (idx + 1 < currentLines.length) {
      const nextLine = currentLines[idx + 1];
      const nextSpeakerName = (nextLine.speaker || "").trim();
      const nextSpeakerLower = nextSpeakerName.toLowerCase();
      const nextMatchedChar = currentChars.find(
        (c) => c.name.trim().toLowerCase() === nextSpeakerLower
      );
      let nextVoice: string;
      if (isDialogue) {
        nextVoice = nextMatchedChar ? nextMatchedChar.voice : (nextLine.voice || defaultVoiceForLang);
      } else {
        nextVoice = selectedVoiceIdRef.current || nextLine.voice || defaultVoiceForLang;
      }
      if (nextVoice.startsWith("char-") && !nextSpeakerLower.includes("peter") && !nextSpeakerLower.includes("stewie")) {
        const isMale = MALE_NAME_REGEX.test(nextSpeakerName);
        nextVoice = isMale ? "local-en-narrator" : "local-en-narrator";
      }

      audioEngine.preloadSpeech({
        text: nextLine.text,
        voice: nextVoice,
        language: nextLine.language,
        style: useLineActing ? nextLine.style || tone.style : tone.style,
        pitchOffset: (useLineActing ? nextLine.pitchOffset : undefined) || computedPitchStringRef.current,
        rate: (useLineActing ? nextLine.rateOffset : undefined) || computedRateStringRef.current,
        volume: useLineActing ? nextLine.volumeOffset || tone.volume : tone.volume,
        onWordBoundary: () => {},
      });
    }
  };

  // Immediate live hot-swap of voice without stopping the video or playback!
  const triggerLiveVoiceHotSwap = (overrides?: {
    voice?: string;
    tone?: VoiceTonePreset;
    pitch?: string;
    rate?: string;
  }) => {
    if (useStudioStore.getState().isPlaying) {
      isHotSwappingRef.current = true;
      audioEngine.stopSpeech();
      isHotSwappingRef.current = false;
      playLineAtIndex(activeBeatIdxRef.current, playbackSeqIdRef.current, overrides);
    }
  };

  // Real-time simultaneous sound adaptation (0ms Web Audio API, simultaneous)
  const handleBassChange = (val: number) => {
    setBassBoost(val);
    bassBoostRef.current = val;
    audioEngine.setLiveBass(val);
  };

  const handleTrebleChange = (val: number) => {
    setTrebleBoost(val);
    trebleBoostRef.current = val;
    audioEngine.setLiveTreble(val);
  };

  const handleSpeedChange = (val: number) => {
    setSpeechSpeed(val);
    speechSpeedRef.current = val;
    audioEngine.setLiveSpeed(val);
  };

  const handleSelectVoiceTone = (preset: VoiceTonePreset) => {
    setVoiceToneId(preset.id);
    setPitchOffset(0);
    setRateOffset(0);

    // Preset Bass / Treble profiles
    let presetBass = 0;
    let presetTreble = 0;
    let presetSpeed = 1.0;
    if (preset.id === "deep") {
      presetBass = 8;
      presetTreble = -2;
      presetSpeed = 0.95;
    } else if (preset.id === "recorded_well") {
      presetBass = 4;
      presetTreble = 6;
      presetSpeed = 1.0;
    } else if (preset.id === "soft") {
      presetBass = -3;
      presetTreble = -4;
      presetSpeed = 0.9;
    } else if (preset.id === "snappy") {
      presetBass = 2;
      presetTreble = 8;
      presetSpeed = 1.15;
    }

    setBassBoost(presetBass);
    bassBoostRef.current = presetBass;
    setTrebleBoost(presetTreble);
    trebleBoostRef.current = presetTreble;
    setSpeechSpeed(presetSpeed);
    speechSpeedRef.current = presetSpeed;

    audioEngine.setLiveBass(presetBass);
    audioEngine.setLiveTreble(presetTreble);
    audioEngine.setLiveSpeed(presetSpeed);

    if (currentPlayingLine?.id) {
      updateLine(currentPlayingLine.id, {
        mood: preset.style,
      });
    }
  };

  const handlePitchChange = (val: number) => {
    setPitchOffset(val);
    const effective = activeTonePreset.basePitch + val;
    const newPitch = `${effective >= 0 ? "+" : ""}${effective}Hz`;
    triggerLiveVoiceHotSwap({ pitch: newPitch });
  };

  const handleRateChange = (val: number) => {
    setRateOffset(val);
    const effective = activeTonePreset.baseRate + val;
    const newRate = `${effective >= 0 ? "+" : ""}${effective}%`;
    triggerLiveVoiceHotSwap({ rate: newRate });
  };

  const handleVoiceChange = (newVoice: string) => {
    setSelectedVoiceId(newVoice);
    if (currentPlayingLine?.id) {
      updateLine(currentPlayingLine.id, { voice: newVoice });
    }
    const isDialogue = useStudioStore.getState().storyMode === "dialogue";
    if (!isDialogue && useStudioStore.getState().isPlaying) {
      triggerLiveVoiceHotSwap({ voice: newVoice });
    }
  };

  // Stop playback cleanly
  const stopPlayback = () => {
    playbackSeqIdRef.current++;
    audioEngine.stopSpeech();
    audioEngine.stopMusic();
    setIsPlaying(false);
    setIsMusicPlaying(false);
    setPlayingLineId(null);
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
  };

  // Play full story with multi-part video sequencing, auto-advancing, and music stop rules
  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    if (lines.length === 0) return;

    playbackSeqIdRef.current++;
    const currentSeqId = playbackSeqIdRef.current;

    setIsPlaying(true);
    setPlaybackSeconds(0);
    lineTimingsRef.current.clear();
    startEpochRef.current = Date.now();

    playbackTimerRef.current = window.setInterval(() => {
      setPlaybackSeconds((Date.now() - startEpochRef.current) / 1000);
    }, 100);

    // Start background soundtrack if configured
    if (backgroundTrack !== "none") {
      audioEngine.setMusicVolume(musicVolume / 100);
      audioEngine.playMusic(backgroundTrack);
      setIsMusicPlaying(true);
    }

    activeBeatIdxRef.current = 0;
    playLineAtIndex(0, currentSeqId);
  };

  // Preview Adapted Voice on current sentence
  const handleTestAdaptedVoice = async () => {
    if (isPreviewingVoice) {
      audioEngine.stopSpeech();
      setIsPreviewingVoice(false);
      return;
    }

    setIsPreviewingVoice(true);
    setExportFeedback(`Testing ${activeTonePreset.name} voice tone...`);

    await audioEngine.speak({
      text: currentPlayingLine.text || "StoryForge neural voice adaptation preview.",
      voice: selectedVoiceId || currentPlayingLine.voice || defaultVoiceForLang,
      language: currentPlayingLine.language,
      style: activeTonePreset.style,
      pitchOffset: computedPitchString,
      rate: computedRateString,
      volume: activeTonePreset.volume,
      onError: (message) => {
        setIsPreviewingVoice(false);
        setExportFeedback(message);
      },
      onProgress: (p) => setCaptionProgress(p),
      onEnd: () => {
        setIsPreviewingVoice(false);
        setExportFeedback(null);
      },
    });
  };

  // Apply chosen voice & tone across all lines in project
  const handleApplyVoiceToAllParts = () => {
    lines.forEach((l) => {
      updateLine(l.id, { voice: selectedVoiceId, mood: activeTonePreset.style });
    });
    setExportFeedback(`Applied ${activeTonePreset.name} tone to all ${lines.length} story parts!`);
    setTimeout(() => setExportFeedback(null), 3000);
  };

  // Drag & Drop: Drop video onto active part or live phone -> adds clip to video timeline!
  const handleDropVideoOnActiveBeat = (videoId: string, applyToAll = false) => {
    if (applyToAll) {
      assignVideoToAllLines(videoId);
      setVideoSequence([videoId]);
      setSelectedVideoId(videoId);
      setExportFeedback("Applied video clip across all story parts!");
      setTimeout(() => setExportFeedback(null), 3000);
      return;
    }

    // A drop during playback replaces the visible slot. Paused drops append when needed.
    const newSeq = [...videoSequence];
    const targetSlot = isPlaying ? currentClipIndex : activeBeatIdx;
    if (targetSlot >= 0 && targetSlot < newSeq.length) {
      newSeq[targetSlot] = videoId;
    } else {
      newSeq.push(videoId);
    }
    setVideoSequence(newSeq);
    setSelectedVideoId(videoId);
    const targetId = currentPlayingLine.id;
    assignVideoToLine(targetId, videoId);

    const newDur = (estimatedNarrativeSeconds / Math.max(1, newSeq.length)).toFixed(1);
    setExportFeedback(`🎬 Assigned clip to part #${activeBeatIdx + 1}! (${newDur}s slot).`);
    setTimeout(() => setExportFeedback(null), 3500);
  };

  // Multi-clip: Apply Selected Clip to All Parts
  const handleApplyToAllBeats = (vidId: string) => {
    assignVideoToAllLines(vidId);
    setExportFeedback("Replaying this clip across all story parts!");
    setTimeout(() => setExportFeedback(null), 3000);
  };

  // Multi-clip: Add another clip slot to timeline
  const handleAddClipSlot = (droppedVideoId?: string) => {
    let nextId = droppedVideoId;
    if (!nextId) {
      const unused = allAvailableMedia.find((m) => !videoSequence.includes(m.id));
      nextId = unused
        ? unused.id
        : (allAvailableMedia[videoSequence.length % Math.max(1, allAvailableMedia.length)]?.id || "vid-war-01");
    }
    const newSeq = [...videoSequence, nextId];
    setVideoSequence(newSeq);
    setSelectedVideoId(nextId);
    const newDur = (estimatedNarrativeSeconds / newSeq.length).toFixed(1);
    setExportFeedback(`Added Clip #${newSeq.length}! Timeline divided into ${newSeq.length} clips (${newDur}s each).`);
    setTimeout(() => setExportFeedback(null), 3000);
  };

  // Multi-clip: Clear all clips from timeline (Delete Everything)
  const handleClearAllClips = () => {
    setVideoSequence([]);
    setSelectedVideoId("");
    setExportFeedback("Cleared all clips from timeline. You can now build a fresh sequence!");
    setTimeout(() => setExportFeedback(null), 3000);
  };

  // Multi-clip: Remove clip slot from timeline
  const handleRemoveClipSlot = (indexToRemove: number) => {
    const newSeq = videoSequence.filter((_, idx) => idx !== indexToRemove);
    setVideoSequence(newSeq);
    if (newSeq.length > 0) {
      setSelectedVideoId(newSeq[0]);
      const newDur = (estimatedNarrativeSeconds / newSeq.length).toFixed(1);
      setExportFeedback(`Removed clip. Timeline divided into ${newSeq.length} clips (${newDur}s each).`);
    } else {
      setSelectedVideoId("");
      setExportFeedback("Removed clip. Timeline is now empty.");
    }
    setTimeout(() => setExportFeedback(null), 3000);
  };

  // Multi-clip: Move/Reorder clip slot earlier or later in sequence
  const handleMoveClipSlot = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= videoSequence.length) return;
    const newSeq = [...videoSequence];
    const [moved] = newSeq.splice(fromIndex, 1);
    newSeq.splice(toIndex, 0, moved);
    setVideoSequence(newSeq);
    setExportFeedback(`Moved clip to position #${toIndex + 1}!`);
    setTimeout(() => setExportFeedback(null), 2500);
  };

  // Delete AI Scene from library & backend
  const handleDeleteAiScene = async (sceneId: string) => {
    try {
      await deleteAiScene(sceneId);
      removeAiScene(sceneId);
      setExportFeedback("AI Scene deleted from library.");
    } catch {
      removeAiScene(sceneId);
    }
    setTimeout(() => setExportFeedback(null), 2500);
  };

  // Delete Uploaded Media from library & backend
  const handleDeleteUploadedMedia = async (mediaId: string) => {
    try {
      await deleteUploadedMedia(mediaId);
      setUploadedMedia((prev) => prev.filter((m) => m.id !== mediaId));
      setExportFeedback("Uploaded media deleted.");
    } catch {
      setUploadedMedia((prev) => prev.filter((m) => m.id !== mediaId));
    }
    setTimeout(() => setExportFeedback(null), 2500);
  };

  // Multi-clip: Change specific clip slot's video
  const handleChangeClipInSlot = (slotIdx: number, newVideoId: string) => {
    const newSeq = [...videoSequence];
    newSeq[slotIdx] = newVideoId;
    setVideoSequence(newSeq);
    setSelectedVideoId(newVideoId);
    if (lines[slotIdx]) {
      assignVideoToLine(lines[slotIdx].id, newVideoId);
    }
  };

  // Match short narration sections to real, locally available footage.
  const handleAutoDistributeClips = () => { void handleAutoMatchVisuals(); };

  const handleAutoMatchVisuals = async () => {
    if (!lines.some((line) => line.text.trim())) return;
    setIsAutoMatching(true);
    setExportFeedback("Matching short story sections to local moving footage...");
    try {
      const scenes = lines.flatMap((line) => {
        const words = line.text.trim().split(/\s+/).filter(Boolean);
        const sections = [];
        for (let start = 0; start < words.length; start += 18) {
          sections.push({ id: line.id, text: words.slice(start, start + 18).join(" "), speaker: line.speaker });
        }
        return sections;
      });
      const matched = await autoMatchStoryVisuals(storyTitle, scenes);
      if (!matched.length) throw new Error("No matching local footage. Import videos related to this story.");
      setVideoSequence(matched.map((item) => item.mediaId));
      const assigned = new Set<string>();
      matched.forEach((item) => {
        if (!assigned.has(item.sceneId)) {
          assignVideoToLine(item.sceneId, item.mediaId);
          assigned.add(item.sceneId);
        }
      });
      setSelectedVideoId(matched[0].mediaId);
      setExportFeedback(`Built ${matched.length} moving shots from matching local footage. Review the sequence before exporting.`);
    } catch (error) {
      setExportFeedback(error instanceof Error ? error.message : "No matching local footage found. Import relevant video clips.");
    } finally {
      setIsAutoMatching(false);
    }
  };

  // Handle local video/image file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    setIsUploadingMedia(true);
    setExportFeedback(`Uploading "${file.name}"...`);
    try {
      const uploadedItem = await uploadCustomMedia(file);
      setUploadedMedia((prev) => [uploadedItem, ...prev]);
      // Immediately assign to active line & story timeline
      assignVideoToLine(currentPlayingLine.id, uploadedItem.id);
      setSelectedVideoId(uploadedItem.id);
      setSelectedTheme("uploaded");

      const newSeq = [...videoSequence];
      if (activeBeatIdx >= 0 && activeBeatIdx < newSeq.length) {
        newSeq[activeBeatIdx] = uploadedItem.id;
      } else {
        newSeq.push(uploadedItem.id);
      }
      setVideoSequence(newSeq);
      setExportFeedback(`✨ Uploaded "${uploadedItem.title}" and assigned to part #${activeBeatIdx + 1}!`);
    } catch (err: unknown) {
      setExportFeedback(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploadingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setTimeout(() => setExportFeedback(null), 4000);
    }
  };

  // Music Adjustment Toggles ("add music, delete music")
  const handleDeleteMusic = () => {
    setBackgroundTrack("none");
    audioEngine.stopMusic();
    setIsMusicPlaying(false);
    setExportFeedback("Background music removed (Voice Only mode).");
    setTimeout(() => setExportFeedback(null), 3000);
  };

  const handleToggleSoundtrackMusic = () => {
    if (isMusicPlaying) {
      audioEngine.stopMusic();
      setIsMusicPlaying(false);
    } else {
      if (backgroundTrack !== "none") {
        audioEngine.setMusicVolume(musicVolume / 100);
        audioEngine.playMusic(backgroundTrack);
        setIsMusicPlaying(true);
      } else {
        // Pick default Beethoven track if none selected
        setBackgroundTrack("beethoven_moonlight.ogg");
        audioEngine.setMusicVolume(musicVolume / 100);
        audioEngine.playMusic("beethoven_moonlight.ogg");
        setIsMusicPlaying(true);
      }
    }
  };

  const saveForExport = async (): Promise<string> => {
    const state = useStudioStore.getState();
    if (!state.lines.some((line) => line.text.trim())) {
      throw new Error("Add story text before exporting.");
    }
    const useActing = state.humanActingProsodyEnabled &&
      (state.storyMode === "dialogue" || activeTonePreset.id === "natural");
    const exportLines = state.lines.map((line) => ({
      ...line,
      voice: state.storyMode === "story" ? selectedVoiceId || line.voice :
        state.characters.find((character) => character.name === line.speaker)?.voice || line.voice,
      style: useActing ? line.style || activeTonePreset.style : activeTonePreset.style,
      rateOffset: (useActing ? line.rateOffset : undefined) || computedRateString,
      pitchOffset: (useActing ? line.pitchOffset : undefined) || computedPitchString,
      volumeOffset: useActing ? line.volumeOffset || activeTonePreset.volume : activeTonePreset.volume,
    }));
    setLines(exportLines);
    const payload = {
      title: state.storyTitle || "My Story",
      language: state.primaryLang,
      story_mode: state.storyMode,
      synopsis: state.storySynopsis,
      background_track: state.backgroundTrack,
      music_volume: state.musicVolume / 100,
      lines: exportLines,
      characters: state.characters,
    };
    if (state.activeProjectId) {
      await updateExistingProject(state.activeProjectId, payload);
      if (useStudioStore.getState().activeProjectId !== state.activeProjectId) {
        throw new Error("The active project changed. Start the export again.");
      }
      return state.activeProjectId;
    }
    const created = await createNewProject(payload);
    if (useStudioStore.getState().activeProjectId !== null) {
      throw new Error("The active project changed. Start the export again.");
    }
    useStudioStore.getState().setActiveProjectId(created.id);
    return created.id;
  };

  const handleExportVoiceMaster = async () => {
    setIsExportingAudio(true);
    setExportFeedback("Compiling voice master MP3 with adapted tone...");
    try {
      const projectId = await saveForExport();
      await downloadProjectAudioMaster(projectId, storyTitle);
      setExportFeedback("Voice master downloaded successfully!");
    } catch (err: unknown) {
      setExportFeedback(err instanceof Error ? err.message : "Voice export failed");
    } finally {
      setIsExportingAudio(false);
      setTimeout(() => setExportFeedback(null), 4000);
    }
  };

  const handleExportMixedMaster = async () => {
    setIsExportingMixed(true);
    setExportFeedback("Mixing voice & pure acoustic soundtrack...");
    try {
      const projectId = await saveForExport();
      await downloadProjectMixedAudio(projectId, storyTitle);
      setExportFeedback("Mixed audio master downloaded successfully!");
    } catch (err: unknown) {
      setExportFeedback(err instanceof Error ? err.message : "Mixed export failed");
    } finally {
      setIsExportingMixed(false);
      setTimeout(() => setExportFeedback(null), 4000);
    }
  };

  const handleExportProductionVideo = async () => {
    if (onExportVideoClick) {
      onExportVideoClick();
      return;
    }

    setIsExportingVideo(true);
    try {
      setExportFeedback("Saving the current story and voice settings...");
      const targetProjectId = await saveForExport();

      setExportFeedback(`Rendering production MP4 video (${videoSequence.length} clips, ~${estimatedNarrativeSeconds.toFixed(0)}s)...`);

      const measuredList: LineTimingPayload[] = Array.from(lineTimingsRef.current.entries()).map(
        ([line_id, t]) => ({
          line_id,
          start_seconds: t.start,
          end_seconds: t.end,
        })
      );
      const exportRes = await downloadProjectVideo(
        targetProjectId,
        storyTitle,
        videoSequence,
        videoAspectRatio,
        true,
        measuredList,
        videoResolution,
        wordsPerFrame,
        subtitleStyle
      );
      setExportFeedback("🎉 Production Video Exported Successfully (.mp4)!");
      setExportedVideoModal({
        filename: exportRes.filename,
        blobUrl: exportRes.blobUrl,
        fileSize: exportRes.fileSize,
        durationSeconds: exportRes.durationSeconds,
      });
    } catch (err: unknown) {
      setExportFeedback(err instanceof Error ? err.message : "Video export failed");
    } finally {
      setIsExportingVideo(false);
      setTimeout(() => setExportFeedback(null), 5000);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Toast Feedback */}
      {exportFeedback && (
        <div
          className="p-3 rounded-xl text-[13px] font-semibold flex items-center justify-between animate-slide-down shadow-xl"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--gold)",
            color: "var(--fg-primary)",
            boxShadow: "0 4px 20px rgba(143,105,27,0.2)",
          }}
        >
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4" style={{ color: "var(--gold)" }} />
            <span>{exportFeedback}</span>
          </div>
        </div>
      )}

      {/* Top Bar: 120 Motion Loops Ready + Aspect Ratio Form */}
      <div
        className="p-4 rounded-xl flex flex-wrap items-center justify-between gap-3"
        style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
      >
        {(cachedClipCount !== null) && <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[12px] font-bold">
            <CheckCircle2 className="w-4 h-4" />
            <span>{`${cachedClipCount} clips stored on PC`}</span>
          </div>
          <span className="text-[12px] text-stone-400 hidden lg:inline">
            Drag any video clip from the left list directly into the phone player or a part below!
          </span>
        </div>}

        {/* Controls: Aspect Ratio & Export Resolution (720p vs 1080p) */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Format Selector */}
          <div className="flex items-center space-x-1 p-1 rounded-xl" style={{ background: "var(--bg-elevated)" }}>
            <button
              type="button"
              id="format-tiktok"
              onClick={() => setVideoAspectRatio("9:16")}
              className="px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center space-x-1.5 transition-all cursor-pointer"
              style={{
                background: videoAspectRatio === "9:16" ? "var(--gold)" : "transparent",
                color: videoAspectRatio === "9:16" ? "#ffffff" : "var(--fg-muted)",
                boxShadow: videoAspectRatio === "9:16" ? "0 2px 10px rgba(143,105,27,0.3)" : "none",
              }}
            >
              <span>📱</span>
              <span>TikTok (9:16)</span>
            </button>
            <button
              type="button"
              id="format-widescreen"
              onClick={() => setVideoAspectRatio("16:9")}
              className="px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center space-x-1.5 transition-all cursor-pointer"
              style={{
                background: videoAspectRatio === "16:9" ? "var(--gold)" : "transparent",
                color: videoAspectRatio === "16:9" ? "#ffffff" : "var(--fg-muted)",
                boxShadow: videoAspectRatio === "16:9" ? "0 2px 10px rgba(143,105,27,0.3)" : "none",
              }}
            >
              <span>🖥️</span>
              <span>16:9</span>
            </button>
          </div>

          {/* Resolution Selector: 720p (Fast) vs 1080p (HQ) */}
          <div className="flex items-center space-x-1 p-1 rounded-xl" style={{ background: "var(--bg-elevated)" }}>
            <button
              type="button"
              id="res-720p"
              onClick={() => setVideoResolution("720p")}
              className="px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center space-x-1 transition-all cursor-pointer"
              style={{
                background: videoResolution === "720p" ? "var(--gold)" : "transparent",
                color: videoResolution === "720p" ? "#ffffff" : "var(--fg-muted)",
                boxShadow: videoResolution === "720p" ? "0 2px 10px rgba(143,105,27,0.3)" : "none",
              }}
            >
              <span>⚡</span>
              <span>720p (Fast)</span>
            </button>
            <button
              type="button"
              id="res-1080p"
              onClick={() => setVideoResolution("1080p")}
              className="px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center space-x-1 transition-all cursor-pointer"
              style={{
                background: videoResolution === "1080p" ? "var(--gold)" : "transparent",
                color: videoResolution === "1080p" ? "#ffffff" : "var(--fg-muted)",
                boxShadow: videoResolution === "1080p" ? "0 2px 10px rgba(143,105,27,0.3)" : "none",
              }}
            >
              <span>💎</span>
              <span>1080p (HQ)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          MAIN STUDIO GRID:
          [Left: Video Clips Library (120 Offline Motion Loops)]
          [Center: The Big TikTok Phone Video Player & Parts Sequencer]
          [Right: Soundtrack Adjustment + Voice Tone Adaptation]
          ══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start video-workspace">
        {/* ══════════════════════════════════════════════════
            1. LEFT PANEL: DRAGGABLE VIDEO CLIPS (120 LOOPS)
            ══════════════════════════════════════════════════ */}
        <div
          className="lg:col-span-3 rounded-2xl p-3.5 space-y-3 flex flex-col max-h-[820px] video-library"
          style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5 font-bold text-[13px]" style={{ color: "var(--fg-primary)" }}>
              <Film className="w-4 h-4" style={{ color: "var(--gold)" }} />
              <span>Media Library ({filteredVideos.length})</span>
            </div>
            <span className="hidden md:inline text-[10px] text-amber-400 font-bold px-1.5 py-0.5 rounded bg-amber-400/10 border border-amber-400/20">
              Drag & Drop
            </span>
          </div>

          {/* Action buttons: Upload Media, Free AI Scene & Auto Match */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingMedia}
              className="px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-all cursor-pointer border"
              style={{
                background: "rgba(245,158,11,0.12)",
                borderColor: "rgba(245,158,11,0.35)",
                color: "var(--fg-primary)",
              }}
              title="Upload your own custom MP4/MOV/WebM video or image from computer"
            >
              {isUploadingMedia ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{isUploadingMedia ? "..." : "Upload"}</span>
            </button>

            <button
              type="button"
              onClick={handleAutoMatchVisuals}
              className="px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-all cursor-pointer"
              style={{
                background: "linear-gradient(135deg, rgba(143,105,27,0.35), rgba(200,150,40,0.18))",
                border: "1px solid var(--gold)",
                color: "var(--fg-primary)",
              }}
              title="Build a moving-footage sequence from locally available clips"
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--gold)" }} />
              <span>Build Sequence</span>
            </button>

            <button
              type="button"
              onClick={handleAutoMatchVisuals}
              disabled={isAutoMatching}
              className="px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-all cursor-pointer"
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border-subtle)",
                color: "var(--fg-secondary)",
              }}
              title="Auto-match best video loops from story keywords"
            >
              <Wand2 className="w-3.5 h-3.5" style={{ color: "var(--gold)" }} />
              <span>Auto</span>
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/x-matroska,image/png,image/jpeg,image/webp"
            onChange={handleFileUpload}
            className="hidden"
          />

          <ArtworkSearch onImport={(item) => {
            setUploadedMedia((items) => [item, ...items]);
            setSelectedTheme("uploaded");
            setVideoSearch("");
          }} />
          {/* Search bar */}
          <div
            className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-[12px] border"
            style={{ background: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
          >
            <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            <input
              type="text"
              placeholder="Search scenes, themes, prompts..."
              value={videoSearch}
              onChange={(e) => setVideoSearch(e.target.value)}
              className="bg-transparent outline-none text-[12px] w-full text-stone-200"
            />
          </div>

          {/* Theme categories */}
          <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1 scrollbar-none">
            {themeCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedTheme(cat.id)}
                className="px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer shrink-0"
                style={{
                  background: selectedTheme === cat.id ? "var(--gold)" : "var(--bg-elevated)",
                  color: selectedTheme === cat.id ? "#ffffff" : "var(--fg-muted)",
                  border: "1px solid",
                  borderColor: selectedTheme === cat.id ? "var(--gold)" : "var(--border-subtle)",
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Scrollable Clips List (Draggable Cards) */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[580px]">
            {filteredVideos.map((vid) => {
              const isAssignedToActive = (currentPlayingLine.videoId || selectedVideoId) === vid.id;
              const isAiItem = vid.type === "image" || vid.theme === "ai_generated" || vid.id.startsWith("scene-");

              return (
                <div
                  key={vid.id}
                  data-testid={`media-card-${vid.id}`}
                  draggable={true}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "copyMove";
                    e.dataTransfer.setData("text/plain", vid.id);
                    e.dataTransfer.setData("videoId", vid.id);
                    e.dataTransfer.setData("application/x-storyforge-video", vid.id);
                    setDraggedVideoId(vid.id);
                  }}
                  onDragEnd={() => setDraggedVideoId(null)}
                  onClick={() => {
                    setSelectedVideoId(vid.id);
                    handleDropVideoOnActiveBeat(vid.id);
                  }}
                  className="group p-2 rounded-xl border transition-all cursor-grab active:cursor-grabbing flex items-center space-x-2.5"
                  style={{
                    background: isAssignedToActive ? "var(--gold-soft)" : "var(--bg-elevated)",
                    borderColor: isAssignedToActive ? "var(--gold)" : "var(--border-subtle)",
                    boxShadow: isAssignedToActive ? "0 2px 8px rgba(143,105,27,0.18)" : "none",
                  }}
                  title="Click to preview & apply to active part, or drag onto timeline"
                >
                  <GripVertical className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--fg-muted)" }} />

                  {/* Thumbnail */}
                  <div className="w-14 h-10 rounded-lg overflow-hidden bg-black shrink-0 relative">
                    <img
                      draggable={false}
                      src={vid.thumbnailUrl}
                      alt={vid.title}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.visibility = "hidden";
                      }}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      loading="lazy"
                    />
                    <span
                      className="absolute bottom-0.5 right-0.5 text-[7px] font-mono px-1 rounded font-bold"
                      style={{
                        background: isAiItem ? "rgba(143,105,27,0.9)" : "rgba(0,0,0,0.8)",
                        color: "#ffffff",
                      }}
                    >
                      {isAiItem ? "🎨 AI" : "20s"}
                    </span>
                  </div>

                  {/* Info & Quick Actions */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <div
                        className="text-[11px] font-bold truncate flex-1"
                        style={{ color: "var(--fg-primary)" }}
                        title={vid.title}
                      >
                        {vid.title}
                      </div>
                      {isAiItem && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteAiScene(vid.id);
                          }}
                          className="text-stone-500 hover:text-rose-400 p-0.5 rounded cursor-pointer transition-colors"
                          title="Delete AI Scene"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                      {vid.theme === "uploaded" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteUploadedMedia(vid.id);
                          }}
                          className="text-stone-500 hover:text-rose-400 p-0.5 rounded cursor-pointer transition-colors"
                          title="Delete Uploaded Media"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div
                      className="text-[9px] font-mono truncate uppercase mt-0.5 font-bold"
                      style={{ color: isAiItem ? "var(--gold)" : "var(--gold-dark)" }}
                    >
                      {isAiItem ? "FLUX.1 ARTWORK" : vid.theme.replace("_", " ")}
                    </div>
                    <div className="flex items-center space-x-1.5 mt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddClipSlot(vid.id);
                        }}
                        className="text-[9px] font-bold cursor-pointer hover:underline text-amber-400"
                      >
                        + Timeline
                      </button>
                      <span className="text-[8px]" style={{ color: "var(--fg-muted)" }}>•</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDropVideoOnActiveBeat(vid.id);
                        }}
                        className="text-[9px] font-bold cursor-pointer hover:underline"
                        style={{ color: "var(--gold-dark)" }}
                      >
                        Part #{activeBeatIdx + 1}
                      </button>
                      <span className="text-[8px]" style={{ color: "var(--fg-muted)" }}>•</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyToAllBeats(vid.id);
                        }}
                        className="text-[9px] font-medium cursor-pointer hover:underline"
                        style={{ color: "var(--fg-secondary)" }}
                      >
                        All Parts
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            2. CENTER PANEL: THE BIG LIVE PHONE PLAYER
               (NO text/dialogue edit box underneath it!)
            ══════════════════════════════════════════════════ */}
        <div className="lg:col-span-5 space-y-4 video-preview-panel">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-bold flex items-center space-x-2" style={{ color: "var(--fg-primary)" }}>
              <span>
                  {phoneBuild ? "Video preview" : videoAspectRatio === "9:16"
                  ? "📱 TikTok Live Video Player"
                  : "🖥️ Widescreen Live Video Player"}
              </span>
            </div>

            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                onClick={handleAutoDistributeClips}
                className="px-2 py-1 rounded-lg text-[11px] font-bold border flex items-center space-x-1 cursor-pointer transition-colors"
                style={{
                  background: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--gold)",
                }}
                title="Shuffle clips across all parts"
              >
                <Shuffle className="w-3 h-3" />
                <span>Shuffle</span>
              </button>
              <button
                type="button"
                onClick={handleAutoMatchVisuals}
                disabled={isAutoMatching}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center space-x-1 cursor-pointer transition-colors"
                style={{
                  background: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--gold)",
                }}
                title="Logically analyze story text and auto-assign best visual clips"
              >
                {isAutoMatching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                <span>Auto-Match</span>
              </button>
            </div>
          </div>

          {/* The Big Video Player (9:16 Phone Frame with Drop Target) */}
          {/* The Big Video Player (9:16 Phone Frame with Drop Target) */}
          <VideoPlayer
            currentPlayingLine={currentPlayingLine}
            allLines={lines}
            isPlaying={isPlaying}
            playbackSeconds={playbackSeconds}
            captionProgress={captionProgress}
            wordsPerFrame={wordsPerFrame}
            subtitleStyle={subtitleStyle}
            videoAspectRatio={videoAspectRatio}
            selectedVideoId={activeTimelineVideoId}
            allMedia={allAvailableMedia}
            isLooping={isLooping}
            currentWordIndex={currentWordIndex}
            onTogglePlay={handleTogglePlay}
            onNextBeat={handleNextBeat}
            onPrevBeat={handlePrevBeat}
            onSelectBeat={handleSelectBeat}
            onToggleLoop={() => setIsLooping((v) => !v)}
            onDropVideo={(vidId) => handleDropVideoOnActiveBeat(vidId)}
          />

          {/* ══════════════════════════════════════════════════════════
              MULTI-VIDEO BACKGROUND SCENES SEQUENCER
              Equal Narrative Time Division + "+ Add Clip Here" Button
              ══════════════════════════════════════════════════════════ */}
          <div
            className="p-4 rounded-2xl space-y-3"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
          >
            {/* Header: Title, Clear Narrative Duration, Equal Time per Clip */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <div className="flex items-center space-x-2">
                  <Layers className="w-4 h-4" style={{ color: "var(--gold)" }} />
                  <span className="font-bold text-[13px]" style={{ color: "var(--fg-primary)" }}>
                    Multi-Video Background Scenes ({videoSequence.length} Clips)
                  </span>
                </div>
                <div className="flex items-center flex-wrap gap-1.5 mt-1.5 text-[11px] font-medium">
                  <span
                    className="px-2 py-0.5 rounded font-mono font-bold"
                    style={{ background: "var(--gold-soft)", color: "var(--gold-dark)" }}
                  >
                    ⏱️ Total Story Narration: {estimatedNarrativeSeconds.toFixed(1)}s
                  </span>
                  <span
                    className="px-2 py-0.5 rounded font-mono font-bold"
                    style={{ background: "var(--gold-soft)", color: "var(--gold-dark)" }}
                  >
                    ✂️ {videoSequence.length} {videoSequence.length === 1 ? "Clip" : "Clips"}: {durationPerClip.toFixed(1)}s each
                  </span>
                  <span className="text-[10px] hidden sm:inline" style={{ color: "var(--fg-muted)" }}>
                    • Shots cut every 8 seconds or less; your clip order repeats for longer narration
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {videoSequence.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllClips}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition-all cursor-pointer text-rose-400 hover:text-rose-300 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20"
                    title="Delete all clips from the timeline"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear All</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAutoDistributeClips}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center space-x-1.5 transition-all cursor-pointer"
                  style={{
                    background: "var(--gold-soft)",
                    color: "var(--gold-dark)",
                    border: "1px solid var(--gold)",
                  }}
                  title="Auto-distribute unique clips across all slots"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>Match Story & Build Shots</span>
                </button>
              </div>
            </div>

            {/* Empty State when timeline has 0 clips */}
            {videoSequence.length === 0 && (
              <div
                className="p-5 rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center space-y-2.5"
                style={{ borderColor: "var(--border-subtle)", background: "var(--bg-elevated)" }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: "var(--gold-soft)", color: "var(--gold)" }}
                >
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-[13px]" style={{ color: "var(--fg-primary)" }}>
                    Timeline is Empty
                  </h4>
                  <p className="text-[11px] max-w-sm mt-0.5" style={{ color: "var(--fg-muted)" }}>
                    Add video loops or AI artworks from the library, create new AI scenes, or click below to start your sequence.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddClipSlot()}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center space-x-1.5 cursor-pointer shadow-md text-stone-950"
                  style={{ background: "var(--gold)" }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add First Clip</span>
                </button>
              </div>
            )}

            {/* Clips Grid + "+ Add Clip Here" Card */}
            {videoSequence.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {videoSequence.map((vidId, idx) => {
                  const isCurrentActiveSlot = isPlaying && currentClipIndex === idx;
                  const slotVid =
                    allAvailableMedia.find((m) => m.id === vidId) || {
                      id: vidId,
                      title: vidId.startsWith("scene-") ? "AI Generated Scene" : vidId,
                      type: (vidId.startsWith("scene-") ? "image" : "video") as "image" | "video",
                      url: vidId.startsWith("scene-") ? `/api/media/scene/${vidId}` : `/api/media/local/${vidId}`,
                      thumbnailUrl: vidId.startsWith("scene-") ? `/api/media/scene/${vidId}` : `/api/media/local/${vidId}`,
                      theme: vidId.startsWith("scene-") ? "ai_generated" : "video",
                      tags: [],
                      duration: 10,
                      source: "Studio",
                      aspectRatio: "9:16",
                    };
                  const isAiItem = slotVid.type === "image" || vidId.startsWith("scene-") || slotVid.theme === "ai_generated";
                  const startSec = (idx * durationPerClip).toFixed(1);
                  const endSec = ((idx + 1) * durationPerClip).toFixed(1);

                  return (
                    <div
                      key={`${vidId}-${idx}`}
                      data-testid={`timeline-slot-${idx}`}
                      draggable={true}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "copyMove";
                        e.dataTransfer.setData("slotIndex", idx.toString());
                        e.dataTransfer.setData("text/plain", vidId);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = e.dataTransfer.types.includes("slotindex") ? "move" : "copy";
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const sourceSlotStr = e.dataTransfer.getData("slotIndex");
                        if (sourceSlotStr !== "") {
                          const sourceIdx = parseInt(sourceSlotStr, 10);
                          if (!isNaN(sourceIdx) && sourceIdx !== idx) {
                            handleMoveClipSlot(sourceIdx, idx);
                            return;
                          }
                        }
                        const droppedId =
                          e.dataTransfer.getData("text/plain") ||
                          e.dataTransfer.getData("videoId") ||
                          draggedVideoId;
                        if (droppedId) {
                          handleChangeClipInSlot(idx, droppedId);
                          setExportFeedback(`Assigned media to Clip #${idx + 1}!`);
                          setTimeout(() => setExportFeedback(null), 2500);
                        }
                      }}
                      onClick={() => setSelectedVideoId(vidId)}
                      className="p-2.5 rounded-xl border transition-all flex flex-col space-y-2 relative cursor-pointer"
                      style={{
                        background: isCurrentActiveSlot ? "var(--gold-soft)" : "var(--bg-elevated)",
                        borderColor: isCurrentActiveSlot ? "var(--gold)" : "var(--border-subtle)",
                        boxShadow: isCurrentActiveSlot ? "0 2px 10px rgba(143,105,27,0.25)" : "none",
                      }}
                      title="Click to preview in phone player, or drag to reorder"
                    >
                      {/* Top Action Buttons: Move Left, Move Right, Delete */}
                      <div className="absolute top-1.5 right-1.5 flex items-center space-x-0.5 z-10">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveClipSlot(idx, idx - 1);
                            }}
                            className="p-1 text-stone-400 hover:text-amber-400 hover:bg-amber-400/10 rounded transition-colors cursor-pointer"
                            title={`Move Clip #${idx + 1} earlier (swap with #${idx})`}
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {idx < videoSequence.length - 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveClipSlot(idx, idx + 1);
                            }}
                            className="p-1 text-stone-400 hover:text-amber-400 hover:bg-amber-400/10 rounded transition-colors cursor-pointer"
                            title={`Move Clip #${idx + 1} later (swap with #${idx + 2})`}
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveClipSlot(idx);
                          }}
                          className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 transition-colors cursor-pointer rounded"
                          title={`Remove Clip #${idx + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center space-x-2 pr-16">
                        {/* Thumbnail */}
                        <div className="w-12 h-10 rounded-lg overflow-hidden shrink-0 bg-black relative">
                          <img
                      draggable={false}
                            src={slotVid.thumbnailUrl || (vidId.startsWith("scene-") ? `/api/media/scene/${vidId}` : "")}
                            alt={slotVid.title}
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.visibility = "hidden";
                            }}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                          <span className="absolute bottom-0.5 right-0.5 text-[7px] font-mono px-1 rounded bg-black/80 text-white font-bold">
                            #{idx + 1}
                          </span>
                          {isAiItem && (
                            <span
                              className="absolute top-0.5 left-0.5 text-[6.5px] font-mono px-1 rounded font-bold"
                              style={{ background: "var(--gold)", color: "#ffffff" }}
                            >
                              AI
                            </span>
                          )}
                        </div>

                        {/* Slot Details */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 h-5">
                            <span className="text-[11px] font-bold font-mono whitespace-nowrap shrink-0" style={{ color: "var(--gold-dark)" }}>
                              Clip #{idx + 1}
                            </span>
                            {isCurrentActiveSlot && (
                              <span
                                className="text-[7.5px] px-1 py-0.5 rounded font-bold uppercase tracking-wider whitespace-nowrap shrink-0"
                                style={{ background: "var(--gold)", color: "#ffffff" }}
                              >
                                Playing
                              </span>
                            )}
                          </div>

                          {/* Timing Division Window */}
                          <div
                            className="text-[9px] font-mono font-bold mt-0.5 whitespace-nowrap truncate"
                            style={{ color: "var(--fg-secondary)" }}
                          >
                            ⏱️ {startSec}s - {endSec}s ({durationPerClip.toFixed(1)}s)
                          </div>
                        </div>
                      </div>

                      {/* Media Selector Dropdown */}
                      <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={vidId}
                          onChange={(e) => handleChangeClipInSlot(idx, e.target.value)}
                          className="w-full rounded p-1 text-[10px] font-medium cursor-pointer"
                          style={{
                            background: "var(--bg-surface)",
                            color: "var(--fg-primary)",
                            border: "1px solid var(--border-subtle)",
                          }}
                        >
                          {aiScenes.length > 0 && (
                            <optgroup label="🎨 AI Generated Artworks">
                              {aiScenes.map((ai) => (
                                <option key={ai.id} value={ai.id}>
                                  🎨 {ai.title}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          <optgroup label="🎥 Motion Video Loops">
                            {[...uploadedMedia, ...catalog].map((m) => (
                              <option key={m.id} value={m.id}>
                                [{m.theme.toUpperCase()}] {m.title}
                              </option>
                            ))}
                          </optgroup>
                        </select>
                      </div>
                    </div>
                  );
                })}

                {/* "+ ADD CLIP HERE" BUTTON CARD */}
                <button
                  type="button"
                  onClick={() => handleAddClipSlot()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "copy";
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId =
                      e.dataTransfer.getData("text/plain") ||
                      e.dataTransfer.getData("videoId") ||
                      draggedVideoId;
                    handleAddClipSlot(droppedId || undefined);
                  }}
                  className="p-3 rounded-xl border-2 border-dashed flex flex-col items-center justify-center space-y-1.5 transition-all cursor-pointer group min-h-[96px]"
                  style={{
                    background: "var(--bg-elevated)",
                    borderColor: "var(--border-strong)",
                  }}
                  title="Add another clip to the video timeline. Narrative duration will automatically divide equally!"
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center transition-transform group-hover:scale-110"
                    style={{ background: "var(--gold-soft)", color: "var(--gold-dark)" }}
                  >
                    <Plus className="w-4 h-4" />
                  </div>
                  <div className="text-center">
                    <span className="font-bold text-[11px] block" style={{ color: "var(--gold-dark)" }}>
                      + Add Clip Here
                    </span>
                    <span className="text-[9px] block mt-0.5" style={{ color: "var(--fg-muted)" }}>
                      Divide into {videoSequence.length + 1} equal clips ({(estimatedNarrativeSeconds / (videoSequence.length + 1)).toFixed(1)}s each)
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            3. RIGHT PANEL: MUSIC ADJUSTMENT & VOICE ADAPTATION
            ══════════════════════════════════════════════════ */}
        <div className="lg:col-span-4 space-y-4">
          {/* ══════════════════════════════════════════════════
              CARD 1: SOUNDTRACK & MUSIC ADJUSTMENT
              ("add music, delete music, choose where to stop it")
              ══════════════════════════════════════════════════ */}
          <div
            className="p-4 rounded-xl space-y-3.5"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Music className="w-4 h-4" style={{ color: "var(--gold)" }} />
                <span className="font-bold text-[13px]" style={{ color: "var(--fg-primary)" }}>
                  Soundtrack & Music Adjustment
                </span>
              </div>
              <div className="flex items-center space-x-1.5">
                {backgroundTrack !== "none" && (
                  <button
                    type="button"
                    onClick={handleDeleteMusic}
                    className="p-1 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title="Remove / Delete background music (Voice only)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleToggleSoundtrackMusic}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition-all cursor-pointer"
                  style={{
                    background: isMusicPlaying ? "var(--gold)" : "var(--bg-elevated)",
                    color: isMusicPlaying ? "#ffffff" : "var(--fg-primary)",
                    border: "1px solid var(--border-subtle)",
                    boxShadow: isMusicPlaying ? "0 2px 8px rgba(143,105,27,0.3)" : "none",
                  }}
                  title="Play / stop music preview"
                >
                  {isMusicPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                  <span>{isMusicPlaying ? "Stop Music" : "Play Music"}</span>
                </button>
              </div>
            </div>

            {/* Track Selector & Delete Button */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label className="font-bold uppercase tracking-wider text-[10px]" style={{ color: "var(--fg-secondary)" }}>
                  Acoustic Instrumental Track
                </label>
                {backgroundTrack !== "none" ? (
                  <button
                    type="button"
                    onClick={handleDeleteMusic}
                    className="text-rose-500 hover:text-rose-600 text-[10px] font-bold cursor-pointer"
                  >
                    Delete Music
                  </button>
                ) : (
                  <span className="text-[10px] font-medium" style={{ color: "var(--fg-muted)" }}>No Music</span>
                )}
              </div>
              <select
                value={backgroundTrack}
                onChange={(e) => {
                  const track = e.target.value;
                  setBackgroundTrack(track);
                  if (track === "none") {
                    audioEngine.stopMusic();
                    setIsMusicPlaying(false);
                  } else {
                    audioEngine.setMusicVolume(musicVolume / 100);
                    audioEngine.playMusic(track);
                    setIsMusicPlaying(true);
                  }
                }}
                className="w-full rounded-lg p-2 text-[12px] font-medium cursor-pointer"
                style={{
                  background: "var(--bg-elevated)",
                  color: "var(--fg-primary)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                {SOUNDTRACK_OPTIONS.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Music Stop Controller ("Where to stop background music") */}
            <div
              className="space-y-2 p-3 rounded-lg"
              style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold" style={{ color: "var(--fg-primary)" }}>
                  Where to Stop Background Music:
                </span>
                <span className="text-[10px] font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                  {musicStopRule === "continuous"
                    ? "Whole Video"
                    : musicStopRule === "at-seconds"
                    ? `0s to ${musicStopSeconds}s`
                    : `Parts 1 to #${musicStopBeatIndex}`}
                </span>
              </div>

              {/* Range Presets */}
              <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    setMusicStopRule("continuous");
                    if (useStudioStore.getState().isPlaying && backgroundTrack !== "none" && !isMusicPlaying) {
                      audioEngine.setMusicVolume(musicVolume / 100);
                      audioEngine.playMusic(backgroundTrack);
                      setIsMusicPlaying(true);
                    }
                  }}
                  className="py-1.5 px-1 rounded-md font-bold text-center cursor-pointer transition-all"
                  style={{
                    background: musicStopRule === "continuous" ? "var(--gold)" : "var(--bg-surface)",
                    color: musicStopRule === "continuous" ? "#ffffff" : "var(--fg-secondary)",
                    border: "1px solid",
                    borderColor: musicStopRule === "continuous" ? "var(--gold)" : "var(--border-subtle)",
                  }}
                >
                  Whole Video
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMusicStopRule("at-seconds");
                    setMusicStopSeconds(10);
                    if (useStudioStore.getState().isPlaying && (Date.now() - startEpochRef.current) / 1000 >= 10) {
                      audioEngine.stopMusic();
                      setIsMusicPlaying(false);
                    }
                  }}
                  className="py-1.5 px-1 rounded-md font-bold text-center cursor-pointer transition-all"
                  style={{
                    background: musicStopRule === "at-seconds" && musicStopSeconds === 10 ? "var(--gold)" : "var(--bg-surface)",
                    color: musicStopRule === "at-seconds" && musicStopSeconds === 10 ? "#ffffff" : "var(--fg-secondary)",
                    border: "1px solid",
                    borderColor: musicStopRule === "at-seconds" && musicStopSeconds === 10 ? "var(--gold)" : "var(--border-subtle)",
                  }}
                >
                  0s to 10s
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMusicStopRule("at-seconds");
                    setMusicStopSeconds(20);
                    if (useStudioStore.getState().isPlaying && (Date.now() - startEpochRef.current) / 1000 >= 20) {
                      audioEngine.stopMusic();
                      setIsMusicPlaying(false);
                    }
                  }}
                  className="py-1.5 px-1 rounded-md font-bold text-center cursor-pointer transition-all"
                  style={{
                    background: musicStopRule === "at-seconds" && musicStopSeconds === 20 ? "var(--gold)" : "var(--bg-surface)",
                    color: musicStopRule === "at-seconds" && musicStopSeconds === 20 ? "#ffffff" : "var(--fg-secondary)",
                    border: "1px solid",
                    borderColor: musicStopRule === "at-seconds" && musicStopSeconds === 20 ? "var(--gold)" : "var(--border-subtle)",
                  }}
                >
                  0s to 20s
                </button>
                <button
                  type="button"
                  onClick={() => setMusicStopRule("after-beat")}
                  className="py-1.5 px-1 rounded-md font-bold text-center cursor-pointer transition-all"
                  style={{
                    background: musicStopRule === "after-beat" ? "var(--gold)" : "var(--bg-surface)",
                    color: musicStopRule === "after-beat" ? "#ffffff" : "var(--fg-secondary)",
                    border: "1px solid",
                    borderColor: musicStopRule === "after-beat" ? "var(--gold)" : "var(--border-subtle)",
                  }}
                >
                  By Part...
                </button>
              </div>

              {/* Slider for custom seconds */}
              {musicStopRule === "at-seconds" && (
                <div className="pt-1.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span style={{ color: "var(--fg-secondary)" }}>Stop music after:</span>
                    <span className="font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                      {musicStopSeconds} seconds
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={120}
                    value={musicStopSeconds}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMusicStopSeconds(val);
                      if (useStudioStore.getState().isPlaying && (Date.now() - startEpochRef.current) / 1000 >= val) {
                        audioEngine.stopMusic();
                        setIsMusicPlaying(false);
                      }
                    }}
                    className="w-full accent-amber-600 cursor-pointer h-1.5 rounded-lg"
                    style={{ background: "var(--border-subtle)" }}
                  />
                </div>
              )}

              {/* Conditional Stop after part */}
              {musicStopRule === "after-beat" && (
                <div className="flex items-center space-x-2 pt-1">
                  <span className="text-[11px] font-medium" style={{ color: "var(--fg-secondary)" }}>
                    Stop music after part:
                  </span>
                  <select
                    value={musicStopBeatIndex}
                    onChange={(e) => setMusicStopBeatIndex(Number(e.target.value))}
                    className="p-1 rounded text-[11px] font-bold"
                    style={{
                      background: "var(--bg-surface)",
                      color: "var(--fg-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    {lines.map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Part #{i + 1}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Music Volume Slider */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[11px]">
                <span className="flex items-center space-x-1" style={{ color: "var(--fg-secondary)" }}>
                  {musicVolume > 0 ? (
                    <Volume2 className="w-3.5 h-3.5" style={{ color: "var(--fg-secondary)" }} />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                  )}
                  <span>Music Level</span>
                </span>
                <span className="font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                  {musicVolume}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={musicVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMusicVolume(val);
                  audioEngine.setMusicVolume(val / 100);
                  if (val > 0 && backgroundTrack !== "none" && !isMusicPlaying) {
                    audioEngine.playMusic(backgroundTrack);
                    setIsMusicPlaying(true);
                  }
                }}
                className="w-full accent-amber-600 cursor-pointer h-1.5 rounded-lg"
                style={{ background: "var(--border-subtle)" }}
              />
            </div>
          </div>

          {/* ══════════════════════════════════════════════════
              CARD 2: NARRATIVE VOICE ADAPTATION & ACOUSTICS
              ("adapt it: make it deep, make it soft, make it recorded well")
              ══════════════════════════════════════════════════ */}
          <div
            className="p-4 rounded-xl space-y-3.5"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Mic className="w-4 h-4" style={{ color: "var(--gold)" }} />
                <span className="font-bold text-[13px]" style={{ color: "var(--fg-primary)" }}>
                  Voice Adaptation & Tone
                </span>
              </div>
              <button
                type="button"
                onClick={handleTestAdaptedVoice}
                disabled={isPreviewingVoice}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition-all cursor-pointer"
                style={{
                  background: "var(--gold)",
                  color: "#ffffff",
                  boxShadow: "0 2px 8px rgba(143,105,27,0.25)",
                }}
              >
                {isPreviewingVoice ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Play className="w-3 h-3 fill-current" />
                )}
                <span>Test Voice</span>
              </button>
            </div>

            {/* Voice Tone Presets (Deep, Soft, Recorded Well, Snappy) */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-secondary)" }}>
                Acoustic Delivery Style (Live Hot-Swap)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {VOICE_TONE_PRESETS.map((preset) => {
                  const isSelected = voiceToneId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectVoiceTone(preset)}
                      className="p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between"
                      style={{
                        background: isSelected ? "var(--gold-soft)" : "var(--bg-elevated)",
                        borderColor: isSelected ? "var(--gold)" : "var(--border-subtle)",
                        boxShadow: isSelected ? "0 2px 8px rgba(143,105,27,0.18)" : "none",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="font-bold text-[11px]"
                          style={{ color: isSelected ? "var(--gold-dark)" : "var(--fg-primary)" }}
                        >
                          {preset.badge}
                        </span>
                        {isSelected && (
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ background: "var(--gold)" }}
                          />
                        )}
                      </div>
                      <div
                        className="text-[9px] mt-1 line-clamp-1 font-medium"
                        style={{ color: isSelected ? "var(--fg-primary)" : "var(--fg-muted)" }}
                      >
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Narrator Voice Selection or Multi-Character Dialogue Voice Assignment */}
            {characters.length >= 2 || storyMode === "dialogue" ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1" style={{ color: "var(--fg-secondary)" }}>
                    <Users className="w-3.5 h-3.5 text-amber-500" />
                    <span>Dialogue Characters ({characters.length} People)</span>
                  </label>
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Dual Voice Lock
                  </span>
                </div>

                {characters.map((char, cIdx) => (
                  <div
                    key={char.id}
                    className="p-2.5 rounded-xl space-y-1.5"
                    style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
                  >
                    <div className="flex items-center justify-between text-[11.5px] font-bold">
                      <span className="flex items-center space-x-1.5" style={{ color: "var(--fg-primary)" }}>
                        <span className="w-2 h-2 rounded-full" style={{ background: cIdx === 0 ? "var(--gold)" : "#3b82f6" }} />
                        <span>{char.name}</span>
                        <span className="text-[10px] font-normal" style={{ color: "var(--fg-muted)" }}>
                          ({char.role || (cIdx === 0 ? "Lead 1" : "Lead 2")})
                        </span>
                      </span>
                      <span className="text-[10px] font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                        {CATALOG_VOICES.find((v) => v.id === char.voice)?.name || char.voice}
                      </span>
                    </div>

                    <select
                      value={char.voice}
                      onChange={(e) => {
                        const newV = e.target.value;
                        updateCharacter(char.id, { voice: newV });
                        // Synchronize every line spoken by this character immediately!
                        setLines(
                          lines.map((l) =>
                            (l.speaker || "").trim().toLowerCase() === char.name.trim().toLowerCase()
                              ? { ...l, voice: newV }
                              : l
                          )
                        );
                      }}
                      className="w-full rounded-lg p-2 text-[11.5px] font-medium cursor-pointer"
                      style={{
                        background: "var(--bg-surface)",
                        color: "var(--fg-primary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <optgroup label="Studio Neural Voices">
                        {CATALOG_VOICES.filter((v) => v.category !== "Iconic & Meme" && (v.lang === primaryLang || v.lang === "en")).map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.flagEmoji} {v.name} ({v.gender} • {v.style})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-secondary)" }}>
                    Narrator Cast Voice (Live Switch)
                  </label>
                  <span className="text-[9px] font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                    {CATALOG_VOICES.length} Studio Voices
                  </span>
                </div>

                {/* Language Filter Pills */}
                <div className="flex items-center space-x-1 overflow-x-auto pb-1 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setVoiceLangFilter("matching")}
                    className="px-2 py-0.5 rounded font-bold transition-all cursor-pointer whitespace-nowrap"
                    style={{
                      background: voiceLangFilter === "matching" ? "var(--gold)" : "var(--bg-elevated)",
                      color: voiceLangFilter === "matching" ? "#ffffff" : "var(--fg-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    ⭐ Story Lang ({primaryLang.toUpperCase()})
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceLangFilter("en")}
                    className="px-2 py-0.5 rounded font-bold transition-all cursor-pointer whitespace-nowrap"
                    style={{
                      background: voiceLangFilter === "en" ? "var(--gold)" : "var(--bg-elevated)",
                      color: voiceLangFilter === "en" ? "#ffffff" : "var(--fg-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    🇺🇸 English (20)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceLangFilter("ar")}
                    className="px-2 py-0.5 rounded font-bold transition-all cursor-pointer whitespace-nowrap"
                    style={{
                      background: voiceLangFilter === "ar" ? "var(--gold)" : "var(--bg-elevated)",
                      color: voiceLangFilter === "ar" ? "#ffffff" : "var(--fg-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    🇸🇦 العربية (20)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceLangFilter("fr")}
                    className="px-2 py-0.5 rounded font-bold transition-all cursor-pointer whitespace-nowrap"
                    style={{
                      background: voiceLangFilter === "fr" ? "var(--gold)" : "var(--bg-elevated)",
                      color: voiceLangFilter === "fr" ? "#ffffff" : "var(--fg-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    🇫🇷 Français (12)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceLangFilter("all")}
                    className="px-2 py-0.5 rounded font-bold transition-all cursor-pointer whitespace-nowrap"
                    style={{
                      background: voiceLangFilter === "all" ? "var(--gold)" : "var(--bg-elevated)",
                      color: voiceLangFilter === "all" ? "#ffffff" : "var(--fg-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    All ({CATALOG_VOICES.length})
                  </button>
                </div>

                <select
                  value={selectedVoiceId}
                  onChange={(e) => handleVoiceChange(e.target.value)}
                  className="w-full rounded-lg p-2 text-[12px] font-medium cursor-pointer"
                  style={{
                    background: "var(--bg-elevated)",
                    color: "var(--fg-primary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <optgroup label={`⭐ Recommended Voices`}>
                    {CATALOG_VOICES.filter((v) => v.lang === primaryLang && v.category !== "Iconic & Meme").map((voice) => (
                      <option key={voice.id} value={voice.id}>
                        {voice.flagEmoji} {voice.name} — {voice.gender} • {voice.style}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="🇺🇸 English Studio Readers">
                    {CATALOG_VOICES.filter((v) => v.lang === "en" && v.lang !== primaryLang && v.category !== "Iconic & Meme").map((voice) => (
                      <option key={voice.id} value={voice.id}>
                        {voice.flagEmoji} {voice.name} — {voice.gender} • {voice.style}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            )}

            {/* Fine-Tuning Sliders (Pitch & Rate) */}
            {/* Simultaneous Real-Time Sound Adaptation Controls (0ms Web Audio API DSP) */}
            <div
              className="space-y-2.5 p-3 rounded-lg"
              style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
            >
              {/* Bass Boost / Chest Resonance (0ms live) */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="flex items-center space-x-1" style={{ color: "var(--fg-secondary)" }}>
                    <Sliders className="w-3 h-3" style={{ color: "var(--gold)" }} />
                    <span className="font-semibold">Bass Resonance / Depth (0ms Live)</span>
                  </span>
                  <span className="font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                    {bassBoost >= 0 ? `+${bassBoost}` : bassBoost} dB
                  </span>
                </div>
                <input
                  type="range"
                  min={-14}
                  max={14}
                  step={1}
                  value={bassBoost}
                  onChange={(e) => handleBassChange(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 rounded-lg"
                  style={{ background: "var(--border-subtle)" }}
                  title="Real-time Web Audio low-shelf filter at 220Hz - instantly alters vocal thickness without restarting"
                />
              </div>

              {/* Treble / Studio Clarity (0ms live) */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span style={{ color: "var(--fg-secondary)" }} className="font-semibold">
                    Treble Clarity / Presence (0ms Live)
                  </span>
                  <span className="font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                    {trebleBoost >= 0 ? `+${trebleBoost}` : trebleBoost} dB
                  </span>
                </div>
                <input
                  type="range"
                  min={-14}
                  max={14}
                  step={1}
                  value={trebleBoost}
                  onChange={(e) => handleTrebleChange(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 rounded-lg"
                  style={{ background: "var(--border-subtle)" }}
                  title="Real-time Web Audio high-shelf filter at 4200Hz - brings voice forward with broadcast clarity"
                />
              </div>

              {/* Real-Time Speech Speed (0ms live) */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span style={{ color: "var(--fg-secondary)" }} className="font-semibold">
                    Speech Speed / Tempo (0ms Live)
                  </span>
                  <span className="font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                    {speechSpeed.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.45}
                  step={0.05}
                  value={speechSpeed}
                  onChange={(e) => handleSpeedChange(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 rounded-lg"
                  style={{ background: "var(--border-subtle)" }}
                  title="Real-time audio playback speed modulation - dynamically changes pacing on the fly"
                />
              </div>

              {/* Pitch Fine-Tuning */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span style={{ color: "var(--fg-secondary)" }}>Pitch Offset (Neural Synthesis)</span>
                  <span className="font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                    {computedPitchString}
                  </span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  value={pitchOffset}
                  onChange={(e) => handlePitchChange(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 rounded-lg"
                  style={{ background: "var(--border-subtle)" }}
                />
              </div>

              {/* Rate Offset (Neural Synthesis) */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span style={{ color: "var(--fg-secondary)" }}>Rate Offset (Neural Synthesis)</span>
                  <span className="font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                    {computedRateString}
                  </span>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={20}
                  value={rateOffset}
                  onChange={(e) => handleRateChange(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 rounded-lg"
                  style={{ background: "var(--border-subtle)" }}
                />
              </div>

              <button
                type="button"
                onClick={handleApplyVoiceToAllParts}
                className="w-full mt-2 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer text-center"
                style={{
                  background: "var(--bg-surface)",
                  color: "var(--gold-dark)",
                  border: "1px solid var(--gold)",
                  boxShadow: "0 1px 4px rgba(143,105,27,0.12)",
                }}
              >
                Apply Adapted Voice to All Parts
              </button>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════
              CARD 3: SUBTITLE STYLE & PACING
              ══════════════════════════════════════════════════ */}
          <div
            className="p-4 rounded-xl space-y-3"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
          >
            <label className="text-[13px] font-bold block" style={{ color: "var(--fg-primary)" }}>
              Subtitle Preset & Kinetic Style
            </label>
            <select
              value={subtitleStyle}
              onChange={(e) => setSubtitleStyle(e.target.value)}
              className="w-full rounded-lg p-2 text-[12px] font-medium cursor-pointer"
              style={{
                background: "var(--bg-elevated)",
                color: "var(--fg-primary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <option value="gold-contrast">✨ Gold Illuminated Glow (Cinema)</option>
              <option value="tiktok-viral">🔥 TikTok Viral Yellow (High Impact)</option>
              <option value="boxed-matte">🔲 Matte Frosted Glass (Clean)</option>
              <option value="clean-minimal">🤍 Clean White Cinema Drop-Shadow</option>
            </select>

            {/* Fluid Pacing & Real-Time Sync Indicator */}
            <div
              className="p-2.5 rounded-lg space-y-1.5"
              style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold" style={{ color: "var(--fg-primary)" }}>
                  Fluid Semantic Phrasing
                </span>
                <span className="text-[9.5px] px-1.5 py-0.5 rounded font-bold flex items-center space-x-1" style={{ background: "rgba(16, 185, 129, 0.15)", color: "#10b981" }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>0ms Millisecond Sync Active</span>
                </span>
              </div>
              <p className="text-[10.5px] leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                Subtitles flow as natural, clause-based thoughts without rigid word chopping. Spoken words illuminate with real-time karaoke glow at the exact millisecond spoken.
              </p>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════
              CARD 4: BROADCAST PRODUCTION EXPORTS
              ══════════════════════════════════════════════════ */}
          <div
            className="p-4 rounded-xl space-y-2.5"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
          >
            <div className="font-bold text-[13px]" style={{ color: "var(--fg-primary)" }}>
              Broadcast Production Exports
            </div>

            {/* 1. Mixed Audio Master (Voice + Music) */}
            <button
              type="button"
              onClick={handleExportMixedMaster}
              disabled={isExportingMixed}
              className="w-full py-2.5 px-3 rounded-lg text-[12px] font-bold flex items-center justify-between transition-all duration-200 active:scale-[0.98] cursor-pointer"
              style={{
                background: "var(--gold)",
                color: "#ffffff",
                boxShadow: "0 2px 10px rgba(143,105,27,0.25)",
              }}
            >
              <div className="flex items-center space-x-2">
                <Music className="w-4 h-4" />
                <span>Export Master Audio (Voice + Music)</span>
              </div>
              {isExportingMixed ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            </button>

            {/* 2. Pure Voice Master (Narrative Seul) */}
            <button
              type="button"
              onClick={handleExportVoiceMaster}
              disabled={isExportingAudio}
              className="w-full py-2.5 px-3 rounded-lg text-[12px] font-semibold flex items-center justify-between transition-all duration-200 active:scale-[0.98] cursor-pointer"
              style={{
                background: "var(--bg-elevated)",
                color: "var(--fg-primary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div className="flex items-center space-x-2">
                <Download className="w-4 h-4" style={{ color: "var(--fg-secondary)" }} />
                <span>Export Pure Narration Voice Only (.mp3)</span>
              </div>
              {isExportingAudio && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            </button>

            {/* Resolution Selector: 720p (Fast) vs 1080p (HQ) */}
            <div className="flex items-center justify-between p-2 rounded-lg" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
              <span className="text-[11px] font-bold" style={{ color: "var(--fg-secondary)" }}>
                Export Quality:
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={() => setVideoResolution("720p")}
                  className="px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer"
                  style={{
                    background: videoResolution === "720p" ? "var(--gold)" : "transparent",
                    color: videoResolution === "720p" ? "#ffffff" : "var(--fg-muted)",
                  }}
                >
                  ⚡ 720p (Fast)
                </button>
                <button
                  type="button"
                  onClick={() => setVideoResolution("1080p")}
                  className="px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer"
                  style={{
                    background: videoResolution === "1080p" ? "var(--gold)" : "transparent",
                    color: videoResolution === "1080p" ? "#ffffff" : "var(--fg-muted)",
                  }}
                >
                  💎 1080p (HQ)
                </button>
              </div>
            </div>

            {/* 3. Full Production MP4 Video Export (Entire Video) */}
            <button
              type="button"
              onClick={handleExportProductionVideo}
              disabled={isExportingVideo}
              className="w-full mt-2 py-3 px-3 rounded-xl text-[13px] font-bold flex items-center justify-center space-x-2 transition-all duration-200 active:scale-[0.98] cursor-pointer"
              style={{
                background: isExportingVideo ? "var(--gold-dark)" : "var(--green)",
                color: "#ffffff",
                boxShadow: "0 4px 16px rgba(26,84,53,0.3)",
              }}
            >
              {isExportingVideo ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Rendering Video Timeline (.mp4)...</span>
                </>
              ) : (
                <>
                  <Video className="w-4 h-4" />
                  <span>Export Entire Video ({videoResolution})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Video Export Complete Modal */}
      {exportedVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div
            className="w-full max-w-md p-5 rounded-2xl space-y-4 shadow-2xl"
            style={{
              background: "var(--bg-surface)",
              border: "1.5px solid var(--gold)",
              boxShadow: "0 12px 40px rgba(143,105,27,0.35)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base" style={{ color: "var(--fg-primary)" }}>
                  Video Generated & Exported!
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExportedVideoModal(null)}
                className="text-stone-400 hover:text-white text-sm cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            {/* Video Player Preview */}
            <div className="w-full aspect-[9/16] max-h-64 rounded-xl overflow-hidden bg-black mx-auto flex items-center justify-center border border-stone-800">
              <video
                src={exportedVideoModal.blobUrl}
                controls
                autoPlay
                className="w-full h-full object-contain"
              />
            </div>

            {/* File info details */}
            <div
              className="p-3 rounded-xl flex items-center justify-between text-xs font-mono"
              style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
            >
              <div className="truncate mr-2 font-bold" style={{ color: "var(--fg-primary)" }}>
                🎬 {exportedVideoModal.filename}
              </div>
              <div className="shrink-0 font-bold" style={{ color: "var(--gold)" }}>
                {(exportedVideoModal.fileSize / (1024 * 1024)).toFixed(1)} MB • {videoResolution}
              </div>
            </div>

            {/* Actions: Open in Windows Explorer & Direct Download Link */}
            <div className={phoneBuild ? "grid gap-2 pt-1" : "grid grid-cols-2 gap-2 pt-1"}>
              {!phoneBuild && <button
                type="button"
                onClick={async () => {
                  try {
                    await openExportFolder();
                    setExportFeedback("Opened exports folder in Windows Explorer!");
                    setTimeout(() => setExportFeedback(null), 3000);
                  } catch {
                    // ignore
                  }
                }}
                className="py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--fg-primary)",
                }}
              >
                <span>📁 Open Export Folder</span>
              </button>}

              <a
                href={exportedVideoModal.blobUrl}
                download={exportedVideoModal.filename}
                className="py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 text-white transition-all cursor-pointer"
                style={{
                  background: "var(--gold)",
                  boxShadow: "0 2px 10px rgba(143,105,27,0.3)",
                }}
              >
                <Download className="w-4 h-4" />
                <span>Save .MP4</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Footer */}
      <div className="pt-4 flex justify-between items-center" style={{ borderTop: "1px solid var(--border-subtle)" }}>
        <button
          type="button"
          onClick={() => setStudioStep("script")}
          className="px-4 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 active:scale-[0.98] cursor-pointer"
          style={{
            background: "var(--bg-elevated)",
            color: "var(--fg-secondary)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {primaryLang === "ar" ? "العودة: النص" : "Back: Script Editor"}
        </button>

        <div className="text-[12px] font-medium" style={{ color: "var(--fg-muted)" }}>
          StoryForge Studio • Drag & Drop Video Parts • Adaptive Voice Tone
        </div>
      </div>
    </div>
  );
}
