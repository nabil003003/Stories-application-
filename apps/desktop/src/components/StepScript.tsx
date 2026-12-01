import React, { useState } from "react";
import {
  Sparkles,
  Plus,
  ChevronRight,
  Activity,
  Trash2,
  Users,
  FileText,
  X,
} from "lucide-react";
import { useStudioStore, StoryLine } from "../store/useStudioStore";
import { LineCard } from "./LineCard";
import { audioEngine } from "../services/audioEngine";
import {
  analyzeTwoPersonDialogue,
  parseStoryNarration,
  DIALOGUE_EMOTION_PROFILES,
  DialogueEmotionType,
} from "../services/scriptParser";

export function StepScript(): React.JSX.Element {
  const primaryLang = useStudioStore((s) => s.primaryLang);
  const setPrimaryLang = useStudioStore((s) => s.setPrimaryLang);
  const storyMode = useStudioStore((s) => s.storyMode);
  const setStoryMode = useStudioStore((s) => s.setStoryMode);
  const storyBeatDensity = useStudioStore((s) => s.storyBeatDensity);
  const lines = useStudioStore((s) => s.lines);
  const setLines = useStudioStore((s) => s.setLines);
  const updateLine = useStudioStore((s) => s.updateLine);
  const deleteLine = useStudioStore((s) => s.deleteLine);
  const splitLine = useStudioStore((s) => s.splitLine);
  const mergeLine = useStudioStore((s) => s.mergeLine);
  const addLine = useStudioStore((s) => s.addLine);
  const clearAllLines = useStudioStore((s) => s.clearAllLines);
  const characters = useStudioStore((s) => s.characters);
  const setCharacters = useStudioStore((s) => s.setCharacters);
  const expandedLineId = useStudioStore((s) => s.expandedLineId);
  const setExpandedLineId = useStudioStore((s) => s.setExpandedLineId);
  const humanActingProsodyEnabled = useStudioStore((s) => s.humanActingProsodyEnabled);
  const setHumanActingProsodyEnabled = useStudioStore((s) => s.setHumanActingProsodyEnabled);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);
  const playingLineId = useStudioStore((s) => s.playingLineId);
  const setPlayingLineId = useStudioStore((s) => s.setPlayingLineId);
  const setStudioStep = useStudioStore((s) => s.setStudioStep);

  // Status Notification Toast
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Direct In-Page Paste Dialogue Panel (Clean, no annoying modal)
  const [showPasteBox, setShowPasteBox] = useState(lines.length === 0);
  const [pastedDialogue, setPastedDialogue] = useState("");

  // Live preview line audio with full emotional prosody
  const handlePreviewLine = async (line: StoryLine) => {
    if (isPlaying && playingLineId === line.id) {
      audioEngine.stopSpeech();
      setIsPlaying(false);
      setPlayingLineId(null);
      return;
    }

    setIsPlaying(true);
    setPlayingLineId(line.id);

    await audioEngine.speak({
      text: line.text,
      voice: line.voice,
      language: line.language,
      style: humanActingProsodyEnabled ? line.style || line.mood : storyMode === "story" ? "NaturalNarration" : "Documentary",
      rate: humanActingProsodyEnabled ? line.rateOffset : undefined,
      pitchOffset: humanActingProsodyEnabled ? line.pitchOffset : undefined,
      volume: humanActingProsodyEnabled ? line.volumeOffset : undefined,
      onEnd: () => {
        setIsPlaying(false);
        setPlayingLineId(null);
      },
      onError: (message) => {
        setIsPlaying(false);
        setPlayingLineId(null);
        setStatusNotice(message);
      },
    });
  };

  const handleAddLine = () => {
    const speakerChar = characters[lines.length % Math.max(1, characters.length)] || characters[0];
    const defaultEmotion: DialogueEmotionType = "drama";
    const prof = DIALOGUE_EMOTION_PROFILES[defaultEmotion];

    const newLine: StoryLine = {
      id: `line-${Date.now()}`,
      speaker: storyMode === "story" ? "Narrator" : speakerChar ? speakerChar.name : "Speaker 1",
      voice: speakerChar ? speakerChar.voice : primaryLang === "ar" ? "local-ar-narrator" : "local-en-narrator",
      language: primaryLang,
      mood: storyMode === "story" ? "NaturalNarration" : prof.style,
      text: "",
      cameraShot: "close-up",
      emotion: storyMode === "story" ? undefined : defaultEmotion,
      emotionLabel: storyMode === "story" ? undefined : prof.badge,
      style: storyMode === "story" ? "NaturalNarration" : prof.style,
      pitchOffset: storyMode === "story" ? "+0Hz" : prof.pitchOffset,
      rateOffset: storyMode === "story" ? "-2%" : prof.rateOffset,
      volumeOffset: storyMode === "story" ? "+0%" : prof.volumeOffset,
    };
    addLine(newLine);
  };

  // Instant 1-click execution: Turn raw text into complete dialogue with emotion and cast
  const handleCreateDialogue = () => {
    const raw = pastedDialogue.trim();
    if (!raw) return;

    if (storyMode === "story") {
      const result = parseStoryNarration(raw, primaryLang, storyBeatDensity);
      const currentNarrator = characters[0];
      if (currentNarrator?.language === result.language) {
        result.characters[0].voice = currentNarrator.voice;
        result.lines = result.lines.map((line) => ({
          ...line,
          voice: currentNarrator.voice,
        }));
      }
      setCharacters(result.characters);
      setLines(result.lines);
      setShowPasteBox(false);
      setPastedDialogue("");
      setStatusNotice(`Story ready: ${result.lines.length} narrated passages.`);
      setTimeout(() => setStatusNotice(null), 4000);
      return;
    }

    // Use intelligent Two-Person Dialogue AI analyzer
    const result = analyzeTwoPersonDialogue(raw, primaryLang);
    if (!result || result.lines.length === 0) return;

    setStoryMode("dialogue");
    setCharacters(result.characters);
    setLines(
      result.lines.map((l, i) => ({
        id: `line-${Date.now()}-${i}`,
        speaker: l.speaker,
        voice: l.voice,
        language: l.language,
        mood: l.mood || "Cinematic",
        text: l.text,
        cameraShot: l.cameraShot,
        visualCue: l.visualCue,
        emotion: l.emotion,
        emotionLabel: l.emotionLabel,
        style: l.style,
        pitchOffset: l.pitchOffset,
        rateOffset: l.rateOffset,
        volumeOffset: l.volumeOffset,
      }))
    );

    setShowPasteBox(false);
    setPastedDialogue("");
    setStatusNotice(
      `✨ Created dialogue with ${result.characters.map((c) => c.name).join(" & ")} (${result.lines.length} lines, emotions auto-detected)!`
    );
    setTimeout(() => setStatusNotice(null), 4000);
  };

  const totalWords = lines.reduce(
    (acc, cur) => acc + (cur.text ? cur.text.trim().split(/\s+/).length : 0),
    0
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <header className="manuscript-heading">
        <h2>{primaryLang === "ar" ? "المخطوط" : "Manuscript"}</h2>
        <div><strong>{totalWords.toLocaleString()}</strong> {primaryLang === "ar" ? "كلمة" : "words"} · <strong>{lines.length}</strong> {primaryLang === "ar" ? "مقاطع" : "passages"}</div>
      </header>
      {/* Notification Toast */}
      {statusNotice && (
        <div
          className="p-3.5 rounded-xl text-[13px] font-semibold flex items-center space-x-2 animate-slide-down"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--gold)",
            color: "var(--fg-primary)",
            boxShadow: "0 4px 20px rgba(143,105,27,0.15)",
          }}
        >
          <Sparkles className="w-4 h-4" style={{ color: "var(--gold)" }} />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Toolbar: Language + Mode + Paste Dialogue + Smart Acting + Clear */}
      <div
        className="p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-sm"
        style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Language Selector */}
          <div
            className="flex rounded-lg p-0.5 border"
            style={{ borderColor: "var(--border-subtle)", background: "var(--bg-elevated)" }}
          >
            {(["en", "ar", "fr"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setPrimaryLang(lang)}
                className="px-2.5 py-1 rounded text-[11px] font-bold uppercase transition-all cursor-pointer"
                style={{
                  background: primaryLang === lang ? "var(--gold)" : "transparent",
                  color: primaryLang === lang ? "#ffffff" : "var(--fg-secondary)",
                }}
              >
                {lang}
              </button>
            ))}
          </div>

          {/* Mode Selector */}
          <div
            className="flex rounded-lg p-0.5 border"
            style={{ borderColor: "var(--border-subtle)", background: "var(--bg-elevated)" }}
          >
            <button
              type="button"
              onClick={() => setStoryMode("dialogue")}
              className="px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer flex items-center space-x-1"
              style={{
                background: storyMode === "dialogue" ? "var(--gold)" : "transparent",
                color: storyMode === "dialogue" ? "#ffffff" : "var(--fg-secondary)",
              }}
            >
              <Users className="w-3 h-3" />
              <span>Dialogue Cast</span>
            </button>
            <button
              type="button"
              onClick={() => setStoryMode("story")}
              className="px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer"
              style={{
                background: storyMode === "story" ? "var(--green)" : "transparent",
                color: storyMode === "story" ? "#ffffff" : "var(--fg-secondary)",
              }}
            >
              Solo Story
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Paste Dialogue Quick Toggle */}
          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className="px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center space-x-1.5 transition-all cursor-pointer border hover:border-amber-500"
            style={{
              background: showPasteBox ? "var(--gold-soft)" : "var(--bg-elevated)",
              borderColor: showPasteBox ? "var(--gold)" : "var(--border-subtle)",
              color: showPasteBox ? "var(--gold)" : "var(--fg-primary)",
            }}
            title={storyMode === "story" ? "Paste a story for natural narration" : "Paste dialogue to assign speakers and emotions"}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{showPasteBox ? "Hide Paste Box" : storyMode === "story" ? "Paste Story" : "Paste Dialogue"}</span>
          </button>

          {/* Smart Acting Prosody Switch */}
          <button
            type="button"
            onClick={() => setHumanActingProsodyEnabled((v) => !v)}
            className="px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center space-x-1.5 transition-all cursor-pointer border"
            style={{
              background: humanActingProsodyEnabled ? "var(--gold-soft)" : "var(--bg-elevated)",
              borderColor: humanActingProsodyEnabled ? "var(--gold)" : "var(--border-subtle)",
              color: humanActingProsodyEnabled ? "var(--gold)" : "var(--fg-muted)",
            }}
            title="Toggle dynamic conversational voice pitch, breathing pauses, and speed inflections"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{humanActingProsodyEnabled ? "Smart Acting: ON" : "Smart Acting: OFF"}</span>
          </button>

          {/* Clear Script Button */}
          <button
            type="button"
            onClick={() => {
              if (lines.length === 0 || confirm("Clear all script lines to start fresh?")) {
                clearAllLines();
                setShowPasteBox(true);
                setStatusNotice("Script cleared! Paste your dialogue below.");
                setTimeout(() => setStatusNotice(null), 3000);
              }
            }}
            className="px-2.5 py-1.5 rounded-lg text-[12px] font-medium border text-red-500 hover:text-red-700 hover:bg-red-500/10 transition-colors flex items-center space-x-1 cursor-pointer"
            style={{ borderColor: "var(--border-subtle)", background: "var(--bg-elevated)" }}
            title="Wipe lines and start fresh"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* DIRECT IN-PAGE DIALOGUE PASTE CARD (CLEAN, NO POPUP MODAL)     */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {showPasteBox && (
        <div
          className="p-5 rounded-2xl border space-y-4 shadow-lg animate-slide-down"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--gold)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <span className="text-xl">✍️</span>
              <div>
                <h3 className="font-bold text-[14px] text-stone-100">
                  {storyMode === "story" ? "Paste your story" : "Paste Dialogue or Screenplay"}
                </h3>
                <p className="text-[12px] text-stone-400">
                  {storyMode === "story"
                    ? "Paste prose in paragraphs. The narrator follows the meaning and punctuation with gentle changes in pace and tone."
                    : <>Paste lines such as <code className="text-amber-300 font-mono text-[11px]">**Nabil:** ...</code> and <code className="text-amber-300 font-mono text-[11px]">**Youssef:** *(angry)* ...</code>. Speakers and emotions are detected automatically.</>}
                </p>
              </div>
            </div>
            {lines.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <textarea
            value={pastedDialogue}
            onChange={(e) => setPastedDialogue(e.target.value)}
            rows={8}
            placeholder={storyMode === "story" ? "On a quiet evening, Maya found a letter beneath the old clock. She paused before opening it..." : `**Nabil:** Youssef... wait. Please. Just listen to me for a second.

**Youssef:** Listen to you? After everything that happened?

**Nabil:** I know... I know I messed up. I shouldn't have lied to you.

**Youssef:** *(angry)* You didn't just lie, Nabil. You looked me in the eyes and told me everything was fine.

**Nabil:** Because I was scared, okay?! I didn't know what to do.`}
            className="w-full p-3.5 rounded-xl text-[13px] font-mono leading-relaxed outline-none border focus:border-amber-500 transition-colors"
            style={{
              background: "var(--bg-elevated)",
              color: "var(--fg-primary)",
              borderColor: "var(--border-subtle)",
            }}
          />

          <div className="flex items-center justify-between pt-1">
            <div className="text-[11px] text-stone-400">
              {storyMode === "story" ? "Your words stay intact; only explicit stage directions are removed from speech." : "Supports named speakers and acting directions such as *(quietly)*."}
            </div>

            <div className="flex items-center space-x-2">
              {lines.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPasteBox(false)}
                  className="px-3.5 py-2 rounded-lg text-[12px] font-medium text-stone-400 hover:text-stone-200 cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={handleCreateDialogue}
                disabled={!pastedDialogue.trim()}
                className="px-5 py-2.5 rounded-lg text-[13px] font-bold text-white flex items-center space-x-2 shadow-md disabled:opacity-50 cursor-pointer transition-transform active:scale-[0.98]"
                style={{
                  background: "var(--gold)",
                  boxShadow: "0 2px 14px rgba(143,105,27,0.3)",
                }}
              >
                <Sparkles className="w-4 h-4" />
                <span>{storyMode === "story" ? "Create narrated story" : "Create dialogue & detect emotions"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* SCRIPT LINES LIST                                              */}
      {/* ══════════════════════════════════════════════════════════════ */}
      <div className="space-y-3 stagger-children">
        {lines.length === 0 && !showPasteBox ? (
          <div
            className="p-12 rounded-2xl text-center space-y-4 border-2 border-dashed"
            style={{ borderColor: "var(--border-subtle)", background: "var(--bg-surface)" }}
          >
            <div
              className="w-12 h-12 rounded-full mx-auto flex items-center justify-center font-bold text-lg"
              style={{ background: "var(--gold-soft)", color: "var(--gold)" }}
            >
              🎭
            </div>
            <div className="space-y-1">
              <div className="font-bold text-[15px]" style={{ color: "var(--fg-primary)" }}>
                {primaryLang === "ar" ? "ابدأ كتابة الحوار أو القصة" : "Script Studio Ready"}
              </div>
              <div className="text-[12px] text-stone-400">
                {primaryLang === "ar"
                  ? "الصق حواراً بين شخصين للكشف التلقائي عن المشاعر (خيانة، صراخ، خوف، ارتباك) أو أضف سطراً جديداً."
                  : "Paste dialogue between two people for automatic emotion detection (Cheating, Scream, Fear, Frustration, Confusion), or add lines."}
              </div>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPasteBox(true)}
                className="px-4 py-2 rounded-lg font-bold text-[13px] text-white flex items-center space-x-1.5 cursor-pointer shadow-md"
                style={{ background: "var(--gold)" }}
              >
                <FileText className="w-4 h-4" />
                <span>✍️ Paste Dialogue Script</span>
              </button>
              <button
                type="button"
                onClick={handleAddLine}
                className="px-4 py-2 rounded-lg font-medium text-[13px] border cursor-pointer text-stone-300"
                style={{ background: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <Plus className="w-4 h-4 inline mr-1" />
                <span>Add Blank Line</span>
              </button>
            </div>
          </div>
        ) : (
          lines.map((line, idx) => (
            <LineCard
              key={line.id}
              line={line}
              idx={idx}
              linesCount={lines.length}
              storyMode={storyMode}
              characters={characters}
              isLinePlaying={isPlaying && playingLineId === line.id}
              isExpanded={expandedLineId === line.id}
              onToggleExpand={() => setExpandedLineId(expandedLineId === line.id ? null : line.id)}
              onPreview={() => handlePreviewLine(line)}
              onUpdate={(updates) => updateLine(line.id, updates)}
              onDelete={() => deleteLine(line.id)}
              onSplit={() => splitLine(line.id)}
              onMerge={() => mergeLine(line.id)}
            />
          ))
        )}
      </div>

      {/* Add Line Button */}
      {lines.length > 0 && (
        <button
          type="button"
          id="add-line"
          onClick={handleAddLine}
          className="w-full py-3.5 rounded-xl text-[13px] font-semibold flex items-center justify-center space-x-2 transition-all duration-200 active:scale-[0.99] cursor-pointer"
          style={{
            border: "1px dashed var(--border-subtle)",
            background: "var(--bg-surface)",
            color: storyMode === "story" ? "var(--green)" : "var(--gold)",
          }}
        >
          <Plus className="w-4 h-4" />
          <span>
            {storyMode === "story"
              ? primaryLang === "ar"
                ? "أضف مشهداً سردياً جديداً"
                : "Add Story Scene Beat"
              : primaryLang === "ar"
              ? "أضف سطر حوار جديد"
              : "Add Dialogue Line"}
          </span>
        </button>
      )}

      {/* Footer Navigation */}
      <div className="pt-4 flex justify-between items-center" style={{ borderTop: "1px solid var(--border-subtle)" }}>
        <span className="text-[13px]" style={{ color: "var(--fg-muted)" }}>
          {primaryLang === "ar"
            ? storyMode === "story"
              ? `${lines.length} مشهد سردي • ${totalWords} كلمة`
              : `${lines.length} سطر • ${totalWords} كلمة`
            : storyMode === "story"
            ? `${lines.length} story scene ${lines.length === 1 ? "beat" : "beats"} • ${totalWords} words`
            : `${lines.length} ${lines.length === 1 ? "line" : "lines"} • ${totalWords} words`}
        </span>

        <button
          type="button"
          id="next-to-characters"
          onClick={() => setStudioStep("characters")}
          className="px-5 py-2.5 rounded-lg font-bold text-[13px] flex items-center space-x-2 transition-all duration-200 active:scale-[0.98] cursor-pointer"
          style={{
            background: storyMode === "story" ? "var(--green)" : "var(--gold)",
            color: "#ffffff",
            boxShadow:
              storyMode === "story"
                ? "0 2px 12px rgba(26,84,53,0.25)"
                : "0 2px 12px rgba(143,105,27,0.2)",
          }}
        >
          <span>
            {storyMode === "story"
              ? primaryLang === "ar"
                ? "التالي: استوديو الراوي"
                : "Next: Solo Narrator Studio"
              : primaryLang === "ar"
              ? "التالي: اختيار الأصوات"
              : "Next: Voice Casting"}
          </span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
