import React, { useState, useRef, useMemo } from "react";
import {
  Play,
  Pause,
  ChevronRight,
  Volume2,
  VolumeX,
  Upload,
  Sliders,
} from "lucide-react";
import { useStudioStore } from "../store/useStudioStore";
import { audioEngine } from "../services/audioEngine";

export interface SoundtrackItem {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  category: "piano" | "guitar" | "ambient" | "tension" | "mystery" | "mute" | "custom";
  categoryLabel: string;
  icon: string;
  bpm?: number;
  moodTag?: string;
  isCustom?: boolean;
}

export const SOUNDTRACK_TRACKS: SoundtrackItem[] = [
  {
    id: "beethoven_moonlight.ogg",
    title: "Beethoven — Moonlight Sonata (Op. 27)",
    subtitle: "Pure Classical Acoustic Piano • Adagio Sostenuto (Clean Master)",
    duration: "05:15",
    category: "piano",
    categoryLabel: "🎹 Classical Piano",
    icon: "🎹",
    moodTag: "Emotional & Deep",
  },
  {
    id: "beethoven_fur_elise.ogg",
    title: "Beethoven — Für Elise (WoO 59)",
    subtitle: "Pure Acoustic Piano • Bagatelle in A Minor (Clean Master)",
    duration: "03:10",
    category: "piano",
    categoryLabel: "🎹 Classical Piano",
    icon: "🎼",
    moodTag: "Melodic & Elegant",
  },
  {
    id: "spanish_romance_guitar.ogg",
    title: "Spanish Romance (Romance Anónimo)",
    subtitle: "Pure Classical Fingerstyle Acoustic Guitar (Clean Master)",
    duration: "02:40",
    category: "guitar",
    categoryLabel: "🎸 Acoustic Guitar",
    icon: "🎸",
    moodTag: "Nostalgic & Warm",
  },
  {
    id: "recuerdos_guitar.ogg",
    title: "Tárrega — Recuerdos de la Alhambra",
    subtitle: "Pure Classical Spanish Guitar • Tremolo Mastery",
    duration: "04:15",
    category: "guitar",
    categoryLabel: "🎸 Acoustic Guitar",
    icon: "🪕",
    moodTag: "Virtuosic & Poetic",
  },
  {
    id: "calm_rain.wav",
    title: "Calm Reflection & Soft Rain",
    subtitle: "Acoustic Piano with Gentle Ambient Rainfall Atmosphere",
    duration: "05:30",
    category: "ambient",
    categoryLabel: "🌧️ Ambient Rain",
    icon: "🌧️",
    moodTag: "Relaxing & Serene",
  },
  {
    id: "epic_tension.wav",
    title: "Epic Tension & Suspense Pulse",
    subtitle: "Cinematic Low End Strings & Pulsing Dramatic Build",
    duration: "04:20",
    category: "tension",
    categoryLabel: "⚡ Tension & Suspense",
    icon: "⚡",
    moodTag: "Intense & Thrilling",
  },
  {
    id: "desert_mystery.wav",
    title: "Desert Mystery & Ancient Winds",
    subtitle: "Mystic Middle Eastern Acoustic Oud & Atmospheric Drone",
    duration: "03:45",
    category: "mystery",
    categoryLabel: "🏜️ Desert Mystery",
    icon: "🏜️",
    moodTag: "Mystical & Exotic",
  },
  {
    id: "tomb_drone.wav",
    title: "Deep Cinematic Resonance Drone",
    subtitle: "Sub-bass Dark Drone for Sacred & Monumental Scenes",
    duration: "04:50",
    category: "mystery",
    categoryLabel: "🏛️ Cinematic Drone",
    icon: "🏛️",
    moodTag: "Monumental & Heavy",
  },
  {
    id: "none",
    title: "No Background Music (Voice Only)",
    subtitle: "Dry speech narration only • 100% Pure Dialogue",
    duration: "--:--",
    category: "mute",
    categoryLabel: "🔇 Voice Only",
    icon: "🔇",
    moodTag: "Pure Narration",
  },
];

export function StepSoundtrack(): React.JSX.Element {
  const primaryLang = useStudioStore((s) => s.primaryLang);
  const backgroundTrack = useStudioStore((s) => s.backgroundTrack);
  const setBackgroundTrack = useStudioStore((s) => s.setBackgroundTrack);
  const musicVolume = useStudioStore((s) => s.musicVolume);
  const setMusicVolume = useStudioStore((s) => s.setMusicVolume);
  const isMusicPlaying = useStudioStore((s) => s.isMusicPlaying);
  const setIsMusicPlaying = useStudioStore((s) => s.setIsMusicPlaying);
  const setStudioStep = useStudioStore((s) => s.setStudioStep);

  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [customTracks, setCustomTracks] = useState<SoundtrackItem[]>([]);
  const [duckingDb, setDuckingDb] = useState<number>(-12);
  const [previewingTrackId, setPreviewingTrackId] = useState<string | null>(
    isMusicPlaying ? backgroundTrack : null
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Combine curated and custom tracks
  const allTracks = useMemo(() => {
    return [...customTracks, ...SOUNDTRACK_TRACKS];
  }, [customTracks]);

  const filteredTracks = useMemo(() => {
    if (activeCategory === "all") return allTracks;
    if (activeCategory === "custom") return customTracks;
    return allTracks.filter((t) => t.category === activeCategory);
  }, [allTracks, customTracks, activeCategory]);

  const activeTrackObj = useMemo(() => {
    return allTracks.find((t) => t.id === backgroundTrack) || SOUNDTRACK_TRACKS[0];
  }, [allTracks, backgroundTrack]);

  // Instant real-time toggle
  const handleToggleTrackPreview = (trackId: string) => {
    if (trackId === "none") {
      audioEngine.stopMusic();
      setIsMusicPlaying(false);
      setPreviewingTrackId(null);
      setBackgroundTrack("none");
      return;
    }

    if (isMusicPlaying && previewingTrackId === trackId) {
      audioEngine.stopMusic();
      setIsMusicPlaying(false);
      setPreviewingTrackId(null);
    } else {
      setBackgroundTrack(trackId);
      audioEngine.setMusicVolume(musicVolume / 100);
      audioEngine.setDuckingDb(duckingDb);
      audioEngine.playMusic(trackId);
      setIsMusicPlaying(true);
      setPreviewingTrackId(trackId);
    }
  };

  // Instant volume change
  const handleVolumeChange = (newVal: number) => {
    setMusicVolume(newVal);
    audioEngine.setMusicVolume(newVal / 100);
  };

  // Instant ducking change
  const handleDuckingChange = (db: number) => {
    setDuckingDb(db);
    audioEngine.setDuckingDb(db);
  };

  // Upload Custom Music File (MP3, WAV, OGG)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileUrl = URL.createObjectURL(file);
    const newTrack: SoundtrackItem = {
      id: fileUrl,
      title: file.name.replace(/\.[^/.]+$/, ""),
      subtitle: `Custom uploaded audio (${(file.size / (1024 * 1024)).toFixed(2)} MB)`,
      duration: "Custom",
      category: "custom",
      categoryLabel: "📤 Custom Audio",
      icon: "🎵",
      moodTag: "User Soundtrack",
      isCustom: true,
    };

    setCustomTracks((prev) => [newTrack, ...prev]);
    setBackgroundTrack(newTrack.id);
    audioEngine.setMusicVolume(musicVolume / 100);
    audioEngine.playMusic(newTrack.id);
    setIsMusicPlaying(true);
    setPreviewingTrackId(newTrack.id);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* ══════════════════════════════════════════════════════════
          1. MASTER STUDIO SOUND CONTROL BAR
          ══════════════════════════════════════════════════════════ */}
      <div
        className="p-5 md:p-6 rounded-3xl space-y-5 animate-slide-up relative overflow-hidden"
        style={{
          background: "linear-gradient(145deg, var(--bg-surface), var(--bg-elevated))",
          border: "1px solid rgba(212,168,50,0.35)",
          boxShadow: "0 10px 40px rgba(0,0,0,0.08), 0 0 20px rgba(212,168,50,0.05)",
        }}
      >
        {/* Glowing Ambient Backdrop Accent */}
        <div
          className="absolute -right-16 -top-16 w-48 h-48 rounded-full pointer-events-none opacity-20 blur-3xl"
          style={{ background: "var(--gold)" }}
        />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <button
              id="music-play-toggle"
              type="button"
              onClick={() => handleToggleTrackPreview(backgroundTrack)}
              className="w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer shrink-0 shadow-lg"
              style={{
                background: isMusicPlaying
                  ? "linear-gradient(135deg, #F59E0B, #D97706)"
                  : "var(--bg-elevated)",
                color: isMusicPlaying ? "#ffffff" : "var(--gold)",
                border: isMusicPlaying ? "none" : "2px solid var(--gold)",
                boxShadow: isMusicPlaying ? "0 4px 20px rgba(245,158,11,0.4)" : "none",
              }}
              title={isMusicPlaying ? "Stop preview" : "Play selected track"}
            >
              {isMusicPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-1" />
              )}
            </button>

            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl">{activeTrackObj.icon}</span>
                <span className="text-[16px] font-extrabold" style={{ color: "var(--fg-primary)" }}>
                  {activeTrackObj.title}
                </span>
                {isMusicPlaying && (
                  <span
                    className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold animate-pulse text-white"
                    style={{ background: "var(--gold)" }}
                  >
                    LIVE PREVIEW
                  </span>
                )}
              </div>
              <div className="text-[12px] mt-0.5 font-medium flex items-center space-x-2" style={{ color: "var(--fg-muted)" }}>
                <span>{activeTrackObj.subtitle}</span>
                {activeTrackObj.moodTag && (
                  <span className="text-[10px] px-2 py-0.2 rounded-full border border-amber-500/30 text-amber-500 font-bold">
                    {activeTrackObj.moodTag}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Equalizer Live Waveform Meter */}
          <div className="flex items-center space-x-3 self-end md:self-auto">
            {isMusicPlaying ? (
              <div className="flex items-end space-x-1 h-8 px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <span className="w-1 bg-amber-500 rounded-full animate-pulse h-4" />
                <span className="w-1 bg-amber-400 rounded-full animate-bounce h-7" />
                <span className="w-1 bg-amber-500 rounded-full animate-pulse h-5" />
                <span className="w-1 bg-amber-400 rounded-full animate-bounce h-8" />
                <span className="w-1 bg-amber-500 rounded-full animate-pulse h-3" />
                <span className="w-1 bg-amber-400 rounded-full animate-bounce h-6" />
              </div>
            ) : (
              <div className="text-[11px] font-mono font-medium px-3 py-1.5 rounded-xl border border-dashed border-stone-400/40 text-stone-400">
                Ready to play
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl text-[12px] font-bold flex items-center space-x-1.5 transition-all cursor-pointer border"
              style={{
                background: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--fg-primary)",
              }}
            >
              <Upload className="w-3.5 h-3.5 text-amber-500" />
              <span>{primaryLang === "ar" ? "رفع موسيقى خاصة" : "Upload Track"}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={handleFileUpload}
            />
          </div>
        </div>

        {/* Real-time Volume & Ducking Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3" style={{ borderTop: "1px solid var(--border-subtle)" }}>
          {/* Master Music Volume Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-[12px]">
              <span className="font-bold flex items-center space-x-1.5" style={{ color: "var(--fg-secondary)" }}>
                {musicVolume > 0 ? (
                  <Volume2 className="w-4 h-4 text-amber-500" />
                ) : (
                  <VolumeX className="w-4 h-4 text-rose-500" />
                )}
                <span>{primaryLang === "ar" ? "مستوى صوت الآلة (مباشر)" : "Master Instrument Volume"}</span>
              </span>
              <span className="font-mono font-extrabold text-[13px]" style={{ color: "var(--gold)" }}>
                {musicVolume}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="100"
              value={musicVolume}
              onChange={(e) => handleVolumeChange(parseInt(e.target.value))}
              className="w-full h-2 rounded-lg accent-amber-500 cursor-pointer"
            />

            {/* Quick Volume Preset Pills */}
            <div className="flex justify-between text-[10px] font-bold">
              <button
                type="button"
                onClick={() => handleVolumeChange(0)}
                className={`px-2 py-0.5 rounded cursor-pointer transition-all ${musicVolume === 0 ? "bg-rose-500 text-white" : "bg-stone-500/10 text-stone-400"}`}
              >
                0% Mute
              </button>
              <button
                type="button"
                onClick={() => handleVolumeChange(25)}
                className={`px-2 py-0.5 rounded cursor-pointer transition-all ${musicVolume === 25 ? "bg-amber-500 text-white" : "bg-stone-500/10 text-stone-400"}`}
              >
                25% Soft
              </button>
              <button
                type="button"
                onClick={() => handleVolumeChange(45)}
                className={`px-2 py-0.5 rounded cursor-pointer transition-all ${musicVolume === 45 ? "bg-amber-500 text-white" : "bg-stone-500/10 text-stone-400"}`}
              >
                45% Standard
              </button>
              <button
                type="button"
                onClick={() => handleVolumeChange(75)}
                className={`px-2 py-0.5 rounded cursor-pointer transition-all ${musicVolume === 75 ? "bg-amber-500 text-white" : "bg-stone-500/10 text-stone-400"}`}
              >
                75% Prominent
              </button>
              <button
                type="button"
                onClick={() => handleVolumeChange(100)}
                className={`px-2 py-0.5 rounded cursor-pointer transition-all ${musicVolume === 100 ? "bg-amber-500 text-white" : "bg-stone-500/10 text-stone-400"}`}
              >
                100% Max
              </button>
            </div>
          </div>

          {/* Dynamic Speech Auto-Ducking */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-[12px]">
              <span className="font-bold flex items-center space-x-1.5" style={{ color: "var(--fg-secondary)" }}>
                <Sliders className="w-4 h-4 text-amber-500" />
                <span>{primaryLang === "ar" ? "خفض الموسيقى التلقائي أثناء الكلام" : "Dynamic Speech Auto-Ducking"}</span>
              </span>
              <span className="font-mono font-extrabold text-[12px]" style={{ color: "var(--gold)" }}>
                {duckingDb === 0 ? "Off (Steady)" : `${duckingDb} dB`}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-1 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => handleDuckingChange(0)}
                className="py-1.5 rounded-lg border transition-all cursor-pointer text-center"
                style={{
                  background: duckingDb === 0 ? "var(--gold)" : "var(--bg-elevated)",
                  color: duckingDb === 0 ? "#ffffff" : "var(--fg-secondary)",
                  borderColor: duckingDb === 0 ? "var(--gold)" : "var(--border-subtle)",
                }}
              >
                Steady (0dB)
              </button>
              <button
                type="button"
                onClick={() => handleDuckingChange(-6)}
                className="py-1.5 rounded-lg border transition-all cursor-pointer text-center"
                style={{
                  background: duckingDb === -6 ? "var(--gold)" : "var(--bg-elevated)",
                  color: duckingDb === -6 ? "#ffffff" : "var(--fg-secondary)",
                  borderColor: duckingDb === -6 ? "var(--gold)" : "var(--border-subtle)",
                }}
              >
                Gentle (-6dB)
              </button>
              <button
                type="button"
                onClick={() => handleDuckingChange(-12)}
                className="py-1.5 rounded-lg border transition-all cursor-pointer text-center"
                style={{
                  background: duckingDb === -12 ? "var(--gold)" : "var(--bg-elevated)",
                  color: duckingDb === -12 ? "#ffffff" : "var(--fg-secondary)",
                  borderColor: duckingDb === -12 ? "var(--gold)" : "var(--border-subtle)",
                }}
              >
                Cinema (-12dB)
              </button>
              <button
                type="button"
                onClick={() => handleDuckingChange(-18)}
                className="py-1.5 rounded-lg border transition-all cursor-pointer text-center"
                style={{
                  background: duckingDb === -18 ? "var(--gold)" : "var(--bg-elevated)",
                  color: duckingDb === -18 ? "#ffffff" : "var(--fg-secondary)",
                  borderColor: duckingDb === -18 ? "var(--gold)" : "var(--border-subtle)",
                }}
              >
                Deep (-18dB)
              </button>
            </div>
            <div className="text-[10px]" style={{ color: "var(--fg-muted)" }}>
              {duckingDb === 0
                ? "Music volume stays completely constant without any modulation."
                : "Smoothly lowers background music level when voice dialogue speaks."}
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          2. SOUNDTRACK LIBRARY WITH GENRE TABS
          ══════════════════════════════════════════════════════════ */}
      <div className="space-y-4">
        {/* Category Filters */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-[12px]">
          <button
            type="button"
            onClick={() => setActiveCategory("all")}
            className="px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap flex items-center space-x-1"
            style={{
              background: activeCategory === "all" ? "var(--gold)" : "var(--bg-surface)",
              color: activeCategory === "all" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <span>🌟 {primaryLang === "ar" ? "كل المقطوعات" : "All Soundtracks"}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory("piano")}
            className="px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
            style={{
              background: activeCategory === "piano" ? "var(--gold)" : "var(--bg-surface)",
              color: activeCategory === "piano" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            🎹 Piano (Classical)
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory("guitar")}
            className="px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
            style={{
              background: activeCategory === "guitar" ? "var(--gold)" : "var(--bg-surface)",
              color: activeCategory === "guitar" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            🎸 Spanish Guitar
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory("ambient")}
            className="px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
            style={{
              background: activeCategory === "ambient" ? "var(--gold)" : "var(--bg-surface)",
              color: activeCategory === "ambient" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            🌧️ Ambient & Rain
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory("tension")}
            className="px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
            style={{
              background: activeCategory === "tension" ? "var(--gold)" : "var(--bg-surface)",
              color: activeCategory === "tension" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            ⚡ Suspense Pulse
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory("mystery")}
            className="px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
            style={{
              background: activeCategory === "mystery" ? "var(--gold)" : "var(--bg-surface)",
              color: activeCategory === "mystery" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            🏜️ Desert & Drone
          </button>
          {customTracks.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveCategory("custom")}
              className="px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
              style={{
                background: activeCategory === "custom" ? "var(--gold)" : "var(--bg-surface)",
                color: activeCategory === "custom" ? "#ffffff" : "var(--fg-secondary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              📤 Custom ({customTracks.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveCategory("mute")}
            className="px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
            style={{
              background: activeCategory === "mute" ? "var(--gold)" : "var(--bg-surface)",
              color: activeCategory === "mute" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            🔇 Voice Only
          </button>
        </div>

        {/* Track Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 stagger-children">
          {filteredTracks.map((trk) => {
            const isSelected = backgroundTrack === trk.id;
            const isThisPlaying = isMusicPlaying && previewingTrackId === trk.id;

            return (
              <div
                key={trk.id}
                onClick={() => {
                  setBackgroundTrack(trk.id);
                  if (trk.id !== "none") {
                    audioEngine.setMusicVolume(musicVolume / 100);
                    audioEngine.setDuckingDb(duckingDb);
                    audioEngine.playMusic(trk.id);
                    setIsMusicPlaying(true);
                    setPreviewingTrackId(trk.id);
                  } else {
                    audioEngine.stopMusic();
                    setIsMusicPlaying(false);
                    setPreviewingTrackId(null);
                  }
                }}
                className="p-4 rounded-2xl transition-all duration-200 flex items-center justify-between text-[13px] cursor-pointer border hover:border-amber-400/50 relative overflow-hidden group"
                style={{
                  background: isSelected ? "var(--gold-soft)" : "var(--bg-surface)",
                  borderColor: isSelected ? "var(--gold)" : "var(--border-subtle)",
                  boxShadow: isSelected ? "0 4px 20px rgba(212,168,50,0.18)" : "0 2px 8px rgba(0,0,0,0.03)",
                }}
              >
                <div className="flex items-center space-x-3.5 flex-1 min-w-0">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 transition-transform group-hover:scale-105"
                    style={{
                      background: isSelected ? "#ffffff" : "var(--bg-elevated)",
                      border: isSelected ? "1px solid var(--gold)" : "1px solid var(--border-subtle)",
                      boxShadow: isSelected ? "0 2px 8px rgba(212,168,50,0.2)" : "none",
                    }}
                  >
                    {trk.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold flex items-center space-x-2 truncate" style={{ color: "var(--fg-primary)" }}>
                      <span className="truncate">{trk.title}</span>
                      {isSelected && (
                        <span
                          className="text-[9px] font-extrabold px-1.5 py-0.2 rounded font-mono text-white shrink-0"
                          style={{ background: "var(--gold)" }}
                        >
                          SELECTED
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] mt-0.5 truncate font-medium" style={{ color: "var(--fg-muted)" }}>
                      {trk.subtitle}
                    </div>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className="text-[10px] font-mono text-stone-400">{trk.duration}</span>
                      {trk.moodTag && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-stone-500/10 text-stone-400 font-medium">
                          {trk.moodTag}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {trk.id !== "none" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleTrackPreview(trk.id);
                    }}
                    className="ml-3 px-3.5 py-2 rounded-xl text-[12px] font-bold flex items-center space-x-1.5 transition-all duration-200 cursor-pointer shrink-0 shadow-sm"
                    style={{
                      background: isThisPlaying ? "var(--gold)" : "var(--bg-elevated)",
                      color: isThisPlaying ? "#ffffff" : "var(--gold)",
                      border: isThisPlaying ? "none" : "1px solid var(--border-subtle)",
                      boxShadow: isThisPlaying ? "0 2px 10px rgba(212,168,50,0.3)" : "none",
                    }}
                  >
                    {isThisPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" />
                        <span>Playing</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Listen</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="pt-4 flex justify-between items-center" style={{ borderTop: "1px solid var(--border-subtle)" }}>
        <button
          type="button"
          onClick={() => setStudioStep("characters")}
          className="px-4 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 active:scale-[0.98] cursor-pointer"
          style={{
            background: "var(--bg-elevated)",
            color: "var(--fg-secondary)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {primaryLang === "ar" ? "العودة: الشخصيات والأصوات" : "Back: Characters & Cast"}
        </button>

        <button
          type="button"
          id="next-to-video"
          onClick={() => setStudioStep("video")}
          className="px-5 py-2.5 rounded-lg font-bold text-[13px] flex items-center space-x-2 transition-all duration-200 active:scale-[0.98] cursor-pointer"
          style={{
            background: "var(--gold)",
            color: "#ffffff",
            boxShadow: "0 2px 12px rgba(143,105,27,0.25)",
          }}
        >
          <span>{primaryLang === "ar" ? "التالي: استوديو الفيديو والتصدير" : "Next: Video Studio & Export"}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
