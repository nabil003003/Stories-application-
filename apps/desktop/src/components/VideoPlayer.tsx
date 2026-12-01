import React, { useRef, useEffect, useState } from "react";
import {
  Play,
  Pause,
  ImageIcon,
  Film,
  SkipBack,
  SkipForward,
  Repeat,
} from "lucide-react";
import { StoryLine } from "../store/useStudioStore";
import { MediaItem } from "../services/mediaService";

interface VideoPlayerProps {
  currentPlayingLine: StoryLine;
  allLines: StoryLine[];
  isPlaying: boolean;
  playbackSeconds: number;
  captionProgress: number;
  wordsPerFrame: number;
  subtitleStyle: string;
  videoAspectRatio: "16:9" | "9:16";
  selectedVideoId?: string;
  customVideoUrl?: string;
  allMedia?: MediaItem[];
  isLooping?: boolean;
  currentWordIndex?: number;
  onTogglePlay: () => void;
  onNextBeat?: () => void;
  onPrevBeat?: () => void;
  onSelectBeat?: (lineId: string) => void;
  onToggleLoop?: () => void;
  onDropVideo?: (videoId: string, applyToAll?: boolean) => void;
  onOpenMediaExplorer?: (lineId: string) => void;
}

export interface FluidCaptionPhrase {
  text: string;
  words: {
    word: string;
    globalIndex: number;
  }[];
  startWordIndex: number;
  endWordIndex: number;
}

export function buildFluidPhrases(fullText: string): FluidCaptionPhrase[] {
  if (!fullText || !fullText.trim()) {
    return [{ text: "...", words: [{ word: "...", globalIndex: 0 }], startWordIndex: 0, endWordIndex: 0 }];
  }

  const rawWords = fullText.trim().split(/\s+/).filter(Boolean);
  if (rawWords.length <= 6) {
    return [
      {
        text: fullText.trim(),
        words: rawWords.map((w, idx) => ({ word: w, globalIndex: idx })),
        startWordIndex: 0,
        endWordIndex: rawWords.length - 1,
      },
    ];
  }

  // Split into natural, fluid semantic clauses based on punctuation, breath marks and syntax
  const phrases: FluidCaptionPhrase[] = [];
  let currentWordList: { word: string; globalIndex: number }[] = [];

  for (let i = 0; i < rawWords.length; i++) {
    const word = rawWords[i];
    currentWordList.push({ word, globalIndex: i });

    const hasPunctuationBreak = /[.!?؟،,;؛:…—]/.test(word) || word.endsWith("...") || word.endsWith("..");
    const isAtNaturalLength = currentWordList.length >= 3;
    const isMaxBreath = currentWordList.length >= 7;

    if ((hasPunctuationBreak && isAtNaturalLength) || isMaxBreath || i === rawWords.length - 1) {
      // Don't leave an orphaned 1-2 word clause right at the end if we can group it
      if (i === rawWords.length - 2 && rawWords[i + 1].length <= 8 && !hasPunctuationBreak) {
        continue;
      }
      const phraseText = currentWordList.map((w) => w.word).join(" ");
      phrases.push({
        text: phraseText,
        words: [...currentWordList],
        startWordIndex: currentWordList[0].globalIndex,
        endWordIndex: currentWordList[currentWordList.length - 1].globalIndex,
      });
      currentWordList = [];
    }
  }

  if (currentWordList.length > 0) {
    const phraseText = currentWordList.map((w) => w.word).join(" ");
    phrases.push({
      text: phraseText,
      words: currentWordList,
      startWordIndex: currentWordList[0].globalIndex,
      endWordIndex: currentWordList[currentWordList.length - 1].globalIndex,
    });
  }

  return phrases.length > 0 ? phrases : [
    {
      text: fullText.trim(),
      words: rawWords.map((w, idx) => ({ word: w, globalIndex: idx })),
      startWordIndex: 0,
      endWordIndex: rawWords.length - 1,
    },
  ];
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function VideoPlayer({
  currentPlayingLine,
  allLines,
  isPlaying,
  playbackSeconds,
  captionProgress,
  wordsPerFrame: _wordsPerFrame,
  subtitleStyle,
  videoAspectRatio,
  selectedVideoId = "vid-desert-01",
  customVideoUrl,
  allMedia = [],
  isLooping = false,
  currentWordIndex = -1,
  onTogglePlay,
  onNextBeat,
  onPrevBeat,
  onSelectBeat,
  onToggleLoop,
  onDropVideo,
  onOpenMediaExplorer,
}: VideoPlayerProps): React.JSX.Element {
  const [isDragOver, setIsDragOver] = useState(false);
  const isArabic = currentPlayingLine.language === "ar";

  // Build fluid, natural semantic clauses (no rigid word slicing)
  const fluidPhrases = React.useMemo(
    () => buildFluidPhrases(currentPlayingLine.text),
    [currentPlayingLine.text]
  );

  const activePhraseIndex = React.useMemo(() => {
    if (fluidPhrases.length <= 1) return 0;

    // Use millisecond-exact word boundary index from Neural TTS if active
    if (currentWordIndex >= 0) {
      const foundIdx = fluidPhrases.findIndex(
        (p) => currentWordIndex >= p.startWordIndex && currentWordIndex <= p.endWordIndex
      );
      if (foundIdx >= 0) return foundIdx;
      if (currentWordIndex > fluidPhrases[fluidPhrases.length - 1].endWordIndex) {
        return fluidPhrases.length - 1;
      }
    }

    // Fallback: use linear progress to determine phrase
    const progress = Math.max(0, Math.min(0.999, captionProgress));
    return Math.min(fluidPhrases.length - 1, Math.floor(progress * fluidPhrases.length));
  }, [fluidPhrases, currentWordIndex, captionProgress]);

  const activePhrase = fluidPhrases[activePhraseIndex] || fluidPhrases[0];

  // Compute subtitle styling based on active preset
  let subtitleClasses = "";
  let subtitleStyles: React.CSSProperties = {
    fontFamily: isArabic ? "'Noto Sans Arabic', 'Inter', sans-serif" : "'Inter', sans-serif",
  };

  switch (subtitleStyle) {
    case "tiktok-viral":
      subtitleClasses =
        "px-5 py-2.5 rounded-2xl bg-black/85 backdrop-blur-md font-black uppercase tracking-wider border-2 border-yellow-400";
      subtitleStyles = {
        ...subtitleStyles,
        color: "#FFE500",
        textShadow:
          "-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000, 0 4px 14px rgba(0,0,0,1)",
        WebkitTextStroke: "1.2px #000",
        boxShadow: "0 8px 30px rgba(255, 229, 0, 0.4), 0 4px 12px rgba(0,0,0,0.8)",
      };
      break;

    case "gold-contrast":
      subtitleClasses =
        "px-6 py-3 rounded-2xl bg-black/80 backdrop-blur-md font-black tracking-wide border border-amber-400/90";
      subtitleStyles = {
        ...subtitleStyles,
        color: "#FBBF24",
        textShadow:
          "-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000, 0 4px 14px rgba(0,0,0,0.95)",
        WebkitTextStroke: "1px rgba(0,0,0,0.9)",
        boxShadow: "0 10px 35px rgba(245, 158, 11, 0.38), 0 4px 16px rgba(0,0,0,0.85)",
      };
      break;

    case "boxed-matte":
      subtitleClasses =
        "px-6 py-3 rounded-xl bg-stone-950/85 backdrop-blur-lg font-black tracking-wide border border-white/25";
      subtitleStyles = {
        ...subtitleStyles,
        color: "#FFFFFF",
        textShadow:
          "-1.5px -1.5px 0 #000, 1.5px -1.5px 0 #000, -1.5px 1.5px 0 #000, 1.5px 1.5px 0 #000, 0 4px 12px rgba(0,0,0,0.9)",
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.85)",
      };
      break;

    case "clean-minimal":
    default:
      subtitleClasses = "font-black tracking-wide inline-block";
      subtitleStyles = {
        ...subtitleStyles,
        color: "#FFFFFF",
        textShadow:
          "-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000, 0 3px 6px #000, 0 6px 20px rgba(0,0,0,0.95), 0 10px 30px rgba(0,0,0,0.9)",
        WebkitTextStroke: "1px #000",
      };
      break;
  }

  const currentIdx = allLines.findIndex((l) => l.id === currentPlayingLine.id);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Resolved media stream URL: Prioritize selected timeline clip (for dynamic timeline synchronization), fallback to line clip
  const activeVideoId = selectedVideoId || currentPlayingLine.videoId || "vid-war-01";
  const matchedMedia = allMedia.find((m) => m.id === activeVideoId);
  const isImageMedia =
    matchedMedia?.type === "image" ||
    activeVideoId.startsWith("scene-") ||
    activeVideoId.startsWith("custom-img-") ||
    activeVideoId.endsWith(".jpg") ||
    activeVideoId.endsWith(".jpeg") ||
    activeVideoId.endsWith(".png") ||
    activeVideoId.endsWith(".webp");

  // Use relative URL so request stays same-origin in both dev and Tauri production
  const mediaSrc =
    customVideoUrl ||
    (matchedMedia?.url) ||
    (isImageMedia ? `/api/media/scene/${activeVideoId}` : `/api/media/local/${activeVideoId}`);

  // Keep video playing smoothly
  useEffect(() => {
    if (!isImageMedia && videoRef.current) {
      videoRef.current.play().catch(() => {
        // Autoplay policy fallback
      });
    }
  }, [mediaSrc, isImageMedia]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    // Only deactivate if leaving the container
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const videoId =
      e.dataTransfer.getData("application/x-storyforge-video") ||
      e.dataTransfer.getData("videoId") ||
      e.dataTransfer.getData("text/plain");
    if (videoId && allMedia?.some((item) => item.id === videoId) && onDropVideo) {
      onDropVideo(videoId);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      data-testid="video-preview"
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative w-full overflow-hidden bg-black shadow-2xl flex flex-col justify-between select-none ${
        videoAspectRatio === "16:9"
          ? "aspect-video rounded-2xl border-2 border-stone-800"
          : "video-preview-portrait aspect-[9/16] max-h-[710px] max-w-[395px] mx-auto rounded-[36px] border-[5px] border-stone-800 shadow-[0_25px_80px_rgba(0,0,0,0.9)]"
      }`}
      style={{
        boxShadow: isDragOver
          ? "0 0 35px rgba(245,158,11,0.6)"
          : "0 25px 70px rgba(0,0,0,0.85)",
        borderColor: isDragOver ? "var(--gold)" : undefined,
      }}
    >
      {/* Phone Dynamic Island / Camera Punch-Hole for 9:16 */}
      {videoAspectRatio === "9:16" && (
        <div className="hidden md:flex absolute top-2.5 left-1/2 -translate-x-1/2 w-24 h-4.5 rounded-full bg-black/90 border border-white/10 z-30 items-center justify-end px-2 space-x-1 pointer-events-none">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/90 animate-pulse" />
        </div>
      )}
      {/* Drag & Drop Visual Target Overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-40 bg-amber-500/20 backdrop-blur-sm border-4 border-dashed border-amber-400 rounded-2xl flex flex-col items-center justify-center space-y-3 animate-pulse pointer-events-none">
          <div className="w-16 h-16 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center shadow-2xl">
            <Film className="w-8 h-8" />
          </div>
          <div className="text-center px-4">
            <div className="font-black text-base md:text-lg text-white drop-shadow-md">
              Drop Clip to Add to Video
            </div>
            <div className="text-xs font-bold text-amber-200 mt-0.5">
              Applies this clip to the active shot
            </div>
          </div>
        </div>
      )}

      {/* 1. Real Downloaded Background Video Loop or AI Generated Scene Artwork */}
      {isImageMedia ? (
        <img
          key={mediaSrc}
          src={mediaSrc}
          alt="Scene Artwork"
          className="absolute inset-0 w-full h-full object-cover transition-all duration-1000 pointer-events-none ken-burns-zoom-in"

        />
      ) : (
        <video
          ref={videoRef}
          key={mediaSrc}
          src={mediaSrc}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover transition-all duration-700 pointer-events-none"

        />
      )}

      {/* Fallback subtle dark gradient in case video is buffering */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/25 pointer-events-none" />



      {/* Top Header Badge */}
      <div className="relative z-20 p-3 flex items-center justify-between pointer-events-none">
        <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-bold text-white tracking-wide">
          <Film className="w-3 h-3 text-amber-400" />
          <span>
            {videoAspectRatio === "9:16" ? "TikTok / Shorts 9:16" : "Widescreen 16:9"}
          </span>
          <span className="text-stone-400">•</span>
          <span className="text-emerald-400">Local Preview</span>
        </div>
      </div>

      {/* Dynamic Subtitles: Fluid Semantic Phrasing with Millisecond Real-Time Karaoke Glow */}
      <div
        className={`relative z-20 px-4 my-auto text-center flex flex-col items-center justify-center pointer-events-none min-h-[110px] ${
          videoAspectRatio === "9:16" ? "max-w-[340px] mx-auto" : "max-w-xl mx-auto"
        }`}
      >
        <div
          key={`${currentPlayingLine.id}-${activePhraseIndex}-${subtitleStyle}`}
          dir={isArabic ? "rtl" : "ltr"}
          className={`leading-relaxed select-none transition-all duration-150 flex flex-wrap items-center justify-center ${
            videoAspectRatio === "9:16" ? "text-xl sm:text-2xl" : "text-xl sm:text-2xl md:text-3xl"
          } ${subtitleClasses}`}
          style={subtitleStyles}
        >
          {activePhrase.words.map((wObj, idx) => {
            const isCurrentSpokenWord = currentWordIndex === wObj.globalIndex;
            const isPastSpokenWord = currentWordIndex > wObj.globalIndex;

            return (
              <span
                key={`${wObj.globalIndex}-${idx}`}
                className={`inline-block mx-1 transition-all duration-75 ${
                  isCurrentSpokenWord ? "scale-110 font-black" : "font-bold"
                }`}
                style={{
                  color: isCurrentSpokenWord
                    ? "#FFE500"
                    : isPastSpokenWord
                    ? "#FFFFFF"
                    : "rgba(255, 255, 255, 0.78)",
                  textShadow: isCurrentSpokenWord
                    ? "0 0 16px rgba(255, 229, 0, 0.95), 0 0 30px rgba(245, 158, 11, 0.9), -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000"
                    : undefined,
                  transform: isCurrentSpokenWord ? "scale(1.09)" : "scale(1)",
                  WebkitTextStroke: isCurrentSpokenWord ? "1.2px #000" : undefined,
                }}
              >
                {wObj.word}
              </span>
            );
          })}
        </div>

        {/* Fluid Clause Progression Bar */}
        {fluidPhrases.length > 1 && (
          <div className="mt-3 flex items-center justify-center space-x-1.5 opacity-90">
            {fluidPhrases.map((_, i) => (
              <div
                key={i}
                className="h-1 rounded-full transition-all duration-150"
                style={{
                  width: i === activePhraseIndex ? "20px" : "6px",
                  background: i === activePhraseIndex ? "var(--gold)" : "rgba(255,255,255,0.35)",
                  boxShadow: i === activePhraseIndex ? "0 0 8px var(--gold)" : "none",
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Player Bottom Control Bar */}
      <div className="relative z-20 p-3 bg-gradient-to-t from-black/95 via-black/80 to-transparent flex flex-col space-y-2">
        {/* Sentence Navigation Scrubber (Jump to any sentence) */}
        {allLines.length > 1 && (
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center space-x-1 overflow-x-auto py-0.5 max-w-[280px] scrollbar-none">
              {allLines.map((line, idx) => (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => onSelectBeat && onSelectBeat(line.id)}
                  className={`h-5 px-2 rounded-full text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                    idx === currentIdx
                      ? "bg-amber-400 text-stone-950 font-black shadow-md"
                      : "bg-white/15 text-stone-300 hover:bg-white/30"
                  }`}
                  title={`Jump to Scene Beat #${idx + 1}`}
                >
                  #{idx + 1}
                </button>
              ))}
            </div>

            {onToggleLoop && (
              <button
                type="button"
                onClick={onToggleLoop}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center space-x-1 transition-all cursor-pointer ${
                  isLooping
                    ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                    : "text-stone-400 hover:text-white"
                }`}
                title="Loop replay all sentences continuously"
              >
                <Repeat className="w-3 h-3" />
                <span>{isLooping ? "Replay: ON" : "Replay: OFF"}</span>
              </button>
            )}
          </div>
        )}

        {/* Main Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {/* Previous Beat */}
            {onPrevBeat && (
              <button
                type="button"
                onClick={onPrevBeat}
                disabled={currentIdx <= 0}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-all disabled:opacity-25 disabled:cursor-not-allowed hover:bg-white/20 text-white cursor-pointer"
                title="Previous Scene Beat"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>
            )}

            {/* Play/Pause Button */}
            <button
              type="button"
              onClick={onTogglePlay}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 shrink-0 cursor-pointer shadow-lg"
              style={{ background: "var(--gold)", color: "#ffffff" }}
              title={isPlaying ? "Pause playback" : "Play entire story video with narration"}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            {/* Next Beat */}
            {onNextBeat && (
              <button
                type="button"
                onClick={onNextBeat}
                disabled={currentIdx >= allLines.length - 1}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-all disabled:opacity-25 disabled:cursor-not-allowed hover:bg-white/20 text-white cursor-pointer"
                title="Next Scene Beat"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            )}

            <div className="pl-1">
              <div className="text-[11px] font-bold text-white flex items-center space-x-1.5">
                <span>{isPlaying ? "Playing Story..." : "Preview Video"}</span>
              </div>
              <div className="text-[9px] text-stone-400 flex items-center space-x-1.5 font-mono">
                <span>{formatTime(playbackSeconds)}</span>
                <span>•</span>
                <span className="text-amber-300 font-bold">
                  Sentence {currentIdx >= 0 ? currentIdx + 1 : 1} of {allLines.length}
                </span>
              </div>
            </div>
          </div>

          {onOpenMediaExplorer && (
            <button
              type="button"
              onClick={() => onOpenMediaExplorer(currentPlayingLine.id)}
              className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition-colors cursor-pointer"
              style={{ background: "rgba(255,255,255,0.15)", color: "#fff" }}
              title="Browse video library"
            >
              <ImageIcon className="w-3 h-3" />
              <span>Clips</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
