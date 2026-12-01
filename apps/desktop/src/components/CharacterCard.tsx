import React from "react";
import { Play, Loader2, Trash2 } from "lucide-react";
import { CharacterDef } from "../store/useStudioStore";
import { CATALOG_VOICES } from "../services/voiceCatalog";

interface CharacterCardProps {
  char: CharacterDef;
  charactersCount: number;
  primaryLang: "en" | "ar" | "fr";
  previewingVoiceId: string | null;
  onPreview: () => void;
  onUpdate: (updates: Partial<CharacterDef>) => void;
  onDelete: () => void;
}

export function CharacterCard({
  char,
  charactersCount,
  primaryLang,
  previewingVoiceId,
  onPreview,
  onUpdate,
  onDelete,
}: CharacterCardProps): React.JSX.Element {
  const isPreviewing = previewingVoiceId === char.voice;
  const currentVoiceObj = CATALOG_VOICES.find((v) => v.id === char.voice);

  return (
    <div
      className="p-4 rounded-2xl space-y-3.5 transition-all duration-200 animate-slide-up"
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border-subtle)",
        boxShadow: "0 4px 18px rgba(0,0,0,0.04)",
      }}
    >
      {/* Name, Badge & Language */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 flex-1 mr-2">
          <span className="text-xl">{currentVoiceObj?.flagEmoji || "🎭"}</span>
          <input
            type="text"
            value={char.name}
            onChange={(e) => onUpdate({ name: e.target.value })}
            className="font-bold text-[13px] bg-transparent w-full outline-none"
            style={{
              color: "var(--fg-primary)",
              borderBottom: "1px dashed var(--border-subtle)",
            }}
            placeholder="Character Name..."
          />
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          {currentVoiceObj?.badge && (
            <span
              className="text-[9px] font-bold px-2 py-0.5 rounded-full font-mono text-white"
              style={{ background: currentVoiceObj.accentColor || "var(--gold)" }}
            >
              {currentVoiceObj.badge}
            </span>
          )}
          <span
            className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
            style={{
              background: "var(--gold-soft)",
              color: "var(--gold)",
              border: "1px solid rgba(143,105,27,0.2)",
            }}
          >
            {char.language}
          </span>
          {charactersCount > 1 && (
            <button
              type="button"
              onClick={onDelete}
              className="p-1 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
              title="Delete character"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Voice Model Selector with Organized Groupings */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-medium" style={{ color: "var(--fg-muted)" }}>
          <span>{primaryLang === "ar" ? "صوت الشخصية" : "Voice Model"}</span>
          <span className="text-[10px] font-mono" style={{ color: "var(--fg-secondary)" }}>
            {currentVoiceObj?.style || "Neural Voice"}
          </span>
        </div>
        <select
          value={char.voice}
          onChange={(e) => {
            const newVoice = e.target.value;
            const vObj = CATALOG_VOICES.find((v) => v.id === newVoice);
            onUpdate({ voice: newVoice, language: vObj?.lang || char.language });
          }}
          className="w-full rounded-xl p-2.5 text-[12px] font-medium cursor-pointer"
          style={{
            background: "var(--bg-elevated)",
            color: "var(--fg-primary)",
            border: "1px solid var(--border-subtle)",
          }}
        >

          <optgroup label="🇸🇦 🇪🇬 Arabic Neural Dialects (العربية)">
            {CATALOG_VOICES.filter((v) => v.lang === "ar").map((v) => (
              <option key={v.id} value={v.id}>
                {v.flagEmoji} {v.name} — {v.gender} • {v.style} ({v.region})
              </option>
            ))}
          </optgroup>

          <optgroup label="🇺🇸 🇬🇧 English Studio Readers">
            {CATALOG_VOICES.filter((v) => v.lang === "en" && v.category !== "Iconic & Meme").map((v) => (
              <option key={v.id} value={v.id}>
                {v.flagEmoji} {v.name} — {v.gender} • {v.style} ({v.region})
              </option>
            ))}
          </optgroup>

        </select>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-2 gap-3 text-[11px]">
        <div
          className="p-2.5 rounded-xl"
          style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
        >
          <div className="flex justify-between items-center" style={{ color: "var(--fg-secondary)" }}>
            <span>{primaryLang === "ar" ? "السرعة" : "Speed"}</span>
            <span className="font-mono font-bold" style={{ color: "var(--fg-primary)" }}>
              {char.speed.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min="0.75"
            max="1.35"
            step="0.05"
            value={char.speed}
            onChange={(e) => onUpdate({ speed: parseFloat(e.target.value) })}
            className="w-full mt-1.5 accent-amber-500"
          />
        </div>

        <div
          className="p-2.5 rounded-xl"
          style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
        >
          <div className="flex justify-between items-center" style={{ color: "var(--fg-secondary)" }}>
            <span>{primaryLang === "ar" ? "النبرة" : "Pitch"}</span>
            <span className="font-mono font-bold" style={{ color: "var(--fg-primary)" }}>
              {char.pitch.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min="0.75"
            max="1.25"
            step="0.05"
            value={char.pitch}
            onChange={(e) => onUpdate({ pitch: parseFloat(e.target.value) })}
            className="w-full mt-1.5 accent-amber-500"
          />
        </div>
      </div>

      {/* Audition Button */}
      <div className="pt-0.5">
        <button
          type="button"
          onClick={onPreview}
          disabled={isPreviewing}
          className="w-full py-2 rounded-xl text-[12px] font-bold flex items-center justify-center space-x-1.5 transition-all duration-200 active:scale-[0.98] cursor-pointer"
          style={{
            background: "var(--bg-elevated)",
            color: "var(--gold)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {isPreviewing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{primaryLang === "ar" ? "جار تشغيل الصوت..." : "Playing voice..."}</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{primaryLang === "ar" ? "تجربة الصوت" : "Audition Voice"}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
