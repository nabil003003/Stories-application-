import React, { useState, useMemo } from "react";
import { Plus, ChevronRight, Play, Loader2, Search, Sparkles, UserCheck } from "lucide-react";
import { useStudioStore, CharacterDef } from "../store/useStudioStore";
import { CharacterCard } from "./CharacterCard";
import { CATALOG_VOICES } from "../services/voiceCatalog";
import { audioEngine } from "../services/audioEngine";

export function StepCast(): React.JSX.Element {
  const primaryLang = useStudioStore((s) => s.primaryLang);
  const storyMode = useStudioStore((s) => s.storyMode);
  const lines = useStudioStore((s) => s.lines);
  const selectNarratorVoice = useStudioStore((s) => s.selectNarratorVoice);
  const setSaveStatusMessage = useStudioStore((s) => s.setSaveStatusMessage);
  const characters = useStudioStore((s) => s.characters);
  const updateCharacter = useStudioStore((s) => s.updateCharacter);
  const addCharacter = useStudioStore((s) => s.addCharacter);
  const deleteCharacter = useStudioStore((s) => s.deleteCharacter);
  const previewingVoiceId = useStudioStore((s) => s.previewingVoiceId);
  const setPreviewingVoiceId = useStudioStore((s) => s.setPreviewingVoiceId);
  const setStudioStep = useStudioStore((s) => s.setStudioStep);

  const [activeVoiceCategory, setActiveVoiceCategory] = useState<"all" | "iconic" | "recommended" | "ar" | "en" | "fr">("recommended");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const handleAuditionVoice = async (voiceId: string, lang: "en" | "ar" | "fr") => {
    if (previewingVoiceId === voiceId) {
      audioEngine.stopSpeech();
      setPreviewingVoiceId(null);
      setPlayingVoiceId(null);
      return;
    }

    setPreviewingVoiceId(voiceId);
    setPlayingVoiceId(null);
    setPreviewError(null);
    const vObj = CATALOG_VOICES.find((v) => v.id === voiceId);
    const phrase =
      vObj?.samplePhrase ||
      (lang === "ar"
        ? "في أعماق الليل الساكن، حيث تتلألأ النجوم، تبدأ حكايتنا الملحمية."
        : lang === "fr"
        ? "Sous le ciel étoilé où résonne le murmure des vagues, commence notre histoire."
        : "Across the quiet horizon where ancient starlight meets the sea, our story begins.");

    const clearPreview = () => {
      if (useStudioStore.getState().previewingVoiceId === voiceId) {
        setPreviewingVoiceId(null);
        setPlayingVoiceId(null);
      }
    };
    try {
      const started = await audioEngine.speak({
        text: phrase,
        voice: voiceId,
        language: lang,
        onPlaying: () => setPlayingVoiceId(voiceId),
        onEnd: clearPreview,
        onError: (message) => {
          clearPreview();
          setSaveStatusMessage(message);
          setPreviewError(message);
        },
      });
      if (!started) clearPreview();
    } catch (err) {
      console.warn("Audition error:", err);
      clearPreview();
      setSaveStatusMessage("Voice preview failed. Check the backend and try again.");
      setPreviewError("Voice preview failed. Check the backend and try again.");
    }
  };

  const handleAddCharacter = () => {
    const count = characters.length + 1;
    const langVoices = CATALOG_VOICES.filter((v) => v.lang === primaryLang);
    const nextVoice =
      langVoices[(count - 1) % Math.max(1, langVoices.length)]?.id ||
      (primaryLang === "ar" ? "local-ar-narrator" : primaryLang === "fr" ? "kokoro-ff_siwis" : "local-en-narrator");

    const newChar: CharacterDef = {
      id: `c-${Date.now()}`,
      name: primaryLang === "ar" ? `شخصية ${count}` : primaryLang === "fr" ? `Personnage ${count}` : `Character ${count}`,
      role: primaryLang === "ar" ? "دور مساند" : primaryLang === "fr" ? "Rôle Secondaire" : "Supporting Cast",
      voice: nextVoice,
      language: primaryLang,
      pitch: 1.0,
      speed: 1.0,
      style: "Cinematic",
    };
    addCharacter(newChar);
  };

  const narrator = characters[0] || {
    id: "c-narrator",
    name: "Narrator",
    role: "Lead Narrator",
    voice: primaryLang === "ar" ? "local-ar-narrator" : "local-en-narrator",
    language: primaryLang,
    pitch: 1.0,
    speed: 1.15,
    style: "Cinematic",
  };

  const filteredVoices = useMemo(() => {
    return CATALOG_VOICES.filter((v) => {
      // Category filter
      let matchesCat = true;
      if (activeVoiceCategory === "recommended") {
        matchesCat = v.lang === primaryLang || v.category === "Iconic & Meme";
      } else if (activeVoiceCategory === "iconic") {
        matchesCat = v.category === "Iconic & Meme";
      } else if (activeVoiceCategory === "ar") {
        matchesCat = v.lang === "ar";
      } else if (activeVoiceCategory === "en") {
        matchesCat = v.lang === "en";
      } else if (activeVoiceCategory === "fr") {
        matchesCat = v.lang === "fr";
      }

      // Search filter
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.style.toLowerCase().includes(q) ||
        v.region.toLowerCase().includes(q) ||
        (v.badge && v.badge.toLowerCase().includes(q));

      return matchesCat && matchesSearch;
    });
  }, [activeVoiceCategory, primaryLang, searchQuery]);

  const activeNarratorVoiceObj = CATALOG_VOICES.find((v) => v.id === narrator.voice);

  const handleSelectNarratorVoice = (voiceId: string, language: "en" | "ar" | "fr", name: string) => {
    selectNarratorVoice(voiceId, language);
    setSaveStatusMessage(`Narrator voice set to ${name}`);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Category Tabs & Quick Search */}
      <div
        className="p-3.5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-3"
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
          boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
        }}
      >
        <div className="flex items-center space-x-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 text-[12px]">
          <button
            type="button"
            onClick={() => setActiveVoiceCategory("recommended")}
            className="px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap flex items-center space-x-1"
            style={{
              background: activeVoiceCategory === "recommended" ? "var(--gold)" : "var(--bg-elevated)",
              color: activeVoiceCategory === "recommended" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>⭐ {primaryLang === "ar" ? "الموصى بها" : "Recommended"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveVoiceCategory("ar")}
            className="px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
            style={{
              background: activeVoiceCategory === "ar" ? "var(--gold)" : "var(--bg-elevated)",
              color: activeVoiceCategory === "ar" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            العربية ({CATALOG_VOICES.filter((v) => v.lang === "ar").length})
          </button>
          <button
            type="button"
            onClick={() => setActiveVoiceCategory("en")}
            className="px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
            style={{
              background: activeVoiceCategory === "en" ? "var(--gold)" : "var(--bg-elevated)",
              color: activeVoiceCategory === "en" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            English ({CATALOG_VOICES.filter((v) => v.lang === "en").length})
          </button>

          <button
            type="button"
            onClick={() => setActiveVoiceCategory("all")}
            className="px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap"
            style={{
              background: activeVoiceCategory === "all" ? "var(--gold)" : "var(--bg-elevated)",
              color: activeVoiceCategory === "all" ? "#ffffff" : "var(--fg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            🌐 All ({CATALOG_VOICES.length})
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-56">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder={primaryLang === "ar" ? "ابحث عن صوت أو لهجة..." : "Search voice by name..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl text-[12px] bg-transparent transition-all outline-none"
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border-subtle)",
              color: "var(--fg-primary)",
            }}
          />
        </div>
      </div>

      {previewError && <p role="alert" className="text-sm text-red-600">{previewError}</p>}
      {previewingVoiceId && playingVoiceId !== previewingVoiceId && (
        <p role="status" className="text-sm" style={{ color: "var(--fg-secondary)" }}>
          Preparing voice audio. First-time local generation may take a few minutes; repeat previews are cached.
        </p>
      )}
      {storyMode === "story" ? (
        /* Solo Narrator Studio */
        <div
          className="p-6 rounded-2xl space-y-6 animate-slide-up"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid rgba(212,168,50,0.3)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.06)",
          }}
        >
          {/* Active Narrator Header Card */}
          <div
            className="p-4 rounded-xl flex items-center justify-between"
            style={{
              background: "var(--gold-soft)",
              border: "1px solid rgba(212,168,50,0.3)",
            }}
          >
            <div className="flex items-center space-x-3.5">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-[20px] shadow-sm"
                style={{ background: "#ffffff", border: "1px solid rgba(212,168,50,0.3)" }}
              >
                {activeNarratorVoiceObj?.flagEmoji || "🎙️"}
              </div>
              <div>
                <div className="font-bold text-[16px] flex items-center space-x-2" style={{ color: "var(--fg-primary)" }}>
                  <span>{activeNarratorVoiceObj?.name || narrator.name}</span>
                  {activeNarratorVoiceObj?.badge && (
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full font-mono text-white"
                      style={{ background: activeNarratorVoiceObj.accentColor || "var(--gold)" }}
                    >
                      {activeNarratorVoiceObj.badge}
                    </span>
                  )}
                  <span
                    className="text-[10px] font-mono px-2 py-0.5 rounded border"
                    style={{ background: "var(--bg-elevated)", borderColor: "var(--border-subtle)", color: "var(--fg-secondary)" }}
                  >
                    {activeNarratorVoiceObj?.lang?.toUpperCase() || narrator.language.toUpperCase()}
                  </span>
                </div>
                <div className="text-[12px] mt-0.5 font-medium" style={{ color: "var(--fg-muted)" }}>
                  {activeNarratorVoiceObj?.style} • Solo Narrator for all {lines.length} story beats
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleAuditionVoice(narrator.voice, narrator.language)}
              className="px-4 py-2 rounded-xl text-[12px] font-bold flex items-center space-x-2 transition-all duration-200 active:scale-95 cursor-pointer"
              style={{
                background: "var(--gold)",
                color: "#ffffff",
                boxShadow: "0 4px 14px rgba(212,168,50,0.3)",
              }}
            >
              {previewingVoiceId === narrator.voice ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>{previewingVoiceId === narrator.voice ? (playingVoiceId === narrator.voice ? "Speaking..." : "Preparing...") : primaryLang === "ar" ? "تجربة صوت الراوي" : "Audition Voice"}</span>
            </button>
          </div>

          {/* Quick Audition & Selection Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-[12px] font-bold flex items-center space-x-1.5" style={{ color: "var(--fg-primary)" }}>
                <UserCheck className="w-4 h-4" style={{ color: "var(--gold)" }} />
                <span>{primaryLang === "ar" ? "اختر الصوت المفضل للقصة:" : "Choose a narrator voice:"}</span>
              </label>
              <span className="text-[11px] font-mono font-bold" style={{ color: "var(--gold-dark)" }}>
                {filteredVoices.length} Voices Available
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
              {filteredVoices.map((v) => {
                const isSelected = narrator.voice === v.id;
                const isThisAuditioning = previewingVoiceId === v.id;

                return (
                  <div
                    key={v.id}
                    onClick={() => handleSelectNarratorVoice(v.id, v.lang, v.name)}
                    className="p-3 rounded-xl flex items-center justify-between transition-all duration-200 cursor-pointer border hover:border-amber-400/50"
                    style={{
                      background: isSelected ? "var(--gold-soft)" : "var(--bg-elevated)",
                      borderColor: isSelected ? "var(--gold)" : "var(--border-subtle)",
                      boxShadow: isSelected ? "0 4px 16px rgba(212,168,50,0.15)" : "none",
                    }}
                  >
                    <div className="flex items-center space-x-2.5 flex-1 min-w-0">
                      <span className="text-xl shrink-0">{v.flagEmoji}</span>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-[12px] flex items-center space-x-1.5 truncate" style={{ color: "var(--fg-primary)" }}>
                          <span className="truncate">{v.name}</span>
                          {v.badge && (
                            <span
                              className="text-[9px] font-bold px-1.5 py-0.2 rounded font-mono text-white shrink-0"
                              style={{ background: v.accentColor || "var(--gold)" }}
                            >
                              {v.badge}
                            </span>
                          )}
                          {isSelected && (
                            <span
                              className="text-[8px] font-bold px-1 py-0.2 rounded bg-amber-500 text-white shrink-0"
                            >
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] truncate" style={{ color: "var(--fg-muted)" }}>
                          {v.style} • {v.region}
                        </div>
                      </div>
                    </div>

                    <div className="ml-2 flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectNarratorVoice(v.id, v.lang, v.name);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                      style={{
                        background: isSelected ? "var(--gold)" : "var(--gold-soft)",
                        color: isSelected ? "#ffffff" : "var(--gold-dark)",
                      }}
                    >
                      {isSelected ? "Selected" : "Select"}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAuditionVoice(v.id, v.lang);
                      }}
                      aria-label={`Listen to ${v.name}`}
                      data-testid={`voice-preview-${v.id}`}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition-all cursor-pointer"
                      style={{
                        background: isThisAuditioning ? "var(--gold)" : "var(--bg-surface)",
                        color: isThisAuditioning ? "#ffffff" : "var(--gold-dark)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      {isThisAuditioning ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>{playingVoiceId === v.id ? "Playing" : "Preparing"}</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 fill-current" />
                          <span>Listen</span>
                        </>
                      )}
                    </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Speed & Pitch Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
            <div className="p-3 rounded-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
              <div className="flex justify-between items-center text-[12px]" style={{ color: "var(--fg-secondary)" }}>
                <span className="font-semibold">{primaryLang === "ar" ? "سرعة السرد" : "Narration Pace / Speed"}</span>
                <span className="font-mono font-bold" style={{ color: "var(--fg-primary)" }}>{narrator.speed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.75"
                max="1.35"
                step="0.05"
                value={narrator.speed}
                onChange={(e) => updateCharacter(narrator.id, { speed: parseFloat(e.target.value) })}
                className="w-full mt-2 accent-amber-500"
              />
            </div>

            <div className="p-3 rounded-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
              <div className="flex justify-between items-center text-[12px]" style={{ color: "var(--fg-secondary)" }}>
                <span className="font-semibold">{primaryLang === "ar" ? "نبرة الصوت" : "Vocal Pitch Offset"}</span>
                <span className="font-mono font-bold" style={{ color: "var(--fg-primary)" }}>{narrator.pitch.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.75"
                max="1.25"
                step="0.05"
                value={narrator.pitch}
                onChange={(e) => updateCharacter(narrator.id, { pitch: parseFloat(e.target.value) })}
                className="w-full mt-2 accent-amber-500"
              />
            </div>
          </div>
        </div>
      ) : (
        /* Multi-Character Dialogue Cast Grid */
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              id="add-character"
              onClick={handleAddCharacter}
              className="px-4 py-2 rounded-xl text-[13px] font-bold flex items-center space-x-1.5 transition-all duration-200 active:scale-[0.98] cursor-pointer"
              style={{
                background: "var(--gold)",
                color: "#ffffff",
                boxShadow: "0 4px 14px rgba(212,168,50,0.25)",
              }}
            >
              <Plus className="w-4 h-4" />
              <span>{primaryLang === "ar" ? "إضافة شخصية" : "Add Character"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
            {characters.map((char) => (
              <CharacterCard
                key={char.id}
                char={char}
                charactersCount={characters.length}
                primaryLang={primaryLang}
                previewingVoiceId={previewingVoiceId}
                onPreview={() => handleAuditionVoice(char.voice, char.language)}
                onUpdate={(updates) => updateCharacter(char.id, updates)}
                onDelete={() => deleteCharacter(char.id)}
              />
            ))}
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
          {primaryLang === "ar" ? "العودة: النص" : "Back: Script"}
        </button>

        <button
          type="button"
          id="next-to-soundtrack"
          onClick={() => setStudioStep("audio")}
          className="px-5 py-2.5 rounded-lg font-bold text-[13px] flex items-center space-x-2 transition-all duration-200 active:scale-[0.98] cursor-pointer"
          style={{
            background: "var(--gold)",
            color: "#ffffff",
            boxShadow: "0 2px 12px rgba(212,168,50,0.25)",
          }}
        >
          <span>
            {primaryLang === "ar" ? "التالي: اختيار الموسيقى والصوت" : "Next: Soundtrack & Audio Studio"}
          </span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
