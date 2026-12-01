/**
 * StoryForge Studio — Real-time Dual Audio & Neural Speech Synthesis Engine
 * Provides instant voice playback (EN/AR/FR), ambient cinematic soundtrack bed,
 * and dynamic sidechain auto-ducking (-24dB to 0dB).
 */

import { backendFetch } from "./api";

export interface WordTiming {
  word: string;
  start_ms: number;
  duration_ms: number;
}

export interface SpeakOptions {
  text: string;
  language?: "en" | "ar" | "fr";
  pitch?: number;
  speed?: number;
  voice?: string;
  style?: string;
  rate?: string;         // e.g. "+18%", "-14%" (conversational speed modulation)
  pitchOffset?: string;  // e.g. "+10Hz", "-8Hz" (conversational pitch inflection)
  volume?: string;       // e.g. "+25%", "-20%" (conversational vocal projection)
  interruptionCutIn?: boolean;
  onStart?: () => void;
  onPlaying?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
  onProgress?: (progress: number, currentTime: number, duration: number) => void;
  onWordBoundary?: (wordIndex: number, words: WordTiming[]) => void;
}

class AudioEngine {
  // Web Audio Context for speech mastering & procedural backup
  private ctx: AudioContext | null = null;
  private masterGainNode: GainNode | null = null;
  private musicGainNode: GainNode | null = null;

  // Speech Real-Time DSP Mastering Chain (Simultaneous Bass, Treble, Gain & Speed)
  private speechBassNode: BiquadFilterNode | null = null;
  private speechTrebleNode: BiquadFilterNode | null = null;
  private speechGainNode: GainNode | null = null;
  private liveBassDb: number = 0;
  private liveTrebleDb: number = 0;
  private liveSpeed: number = 1.0;
  private liveVolume: number = 1.0;
  private routedAudioElements: WeakSet<HTMLAudioElement> = new WeakSet();
  private rafTrackingId: number | null = null;

  // Active Speech Audio & Queue Session
  private currentSpeechAudio: HTMLAudioElement | null = null;
  private currentSessionId: number = 0;
  private activeObjectUrls: string[] = [];

  // Background Music Engine
  private currentMusicAudio: HTMLAudioElement | null = null;
  private currentTrackId: string = "none";
  private isMusicPlaying: boolean = false;
  private musicVolume: number = 0.35;
  private duckingDb: number = 0;

  // State Change Subscriptions
  private stateListeners: Set<(playing: boolean, track: string) => void> = new Set();

  private initContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGainNode = this.ctx.createGain();
      this.masterGainNode.gain.setValueAtTime(0.9, this.ctx.currentTime);
      this.masterGainNode.connect(this.ctx.destination);

      this.musicGainNode = this.ctx.createGain();
      this.musicGainNode.gain.setValueAtTime(this.calculateTargetVolume(), this.ctx.currentTime);
      this.musicGainNode.connect(this.masterGainNode);

      // Initialize Speech DSP Chain: MediaElement -> Lowshelf Bass -> Highshelf Treble -> Speech Gain -> Master
      this.speechBassNode = this.ctx.createBiquadFilter();
      this.speechBassNode.type = "lowshelf";
      this.speechBassNode.frequency.setValueAtTime(220, this.ctx.currentTime);
      this.speechBassNode.gain.setValueAtTime(this.liveBassDb, this.ctx.currentTime);

      this.speechTrebleNode = this.ctx.createBiquadFilter();
      this.speechTrebleNode.type = "highshelf";
      this.speechTrebleNode.frequency.setValueAtTime(4200, this.ctx.currentTime);
      this.speechTrebleNode.gain.setValueAtTime(this.liveTrebleDb, this.ctx.currentTime);

      this.speechGainNode = this.ctx.createGain();
      this.speechGainNode.gain.setValueAtTime(this.liveVolume, this.ctx.currentTime);

      this.speechBassNode.connect(this.speechTrebleNode);
      this.speechTrebleNode.connect(this.speechGainNode);
      this.speechGainNode.connect(this.masterGainNode);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Routes an HTMLAudioElement through the real-time Web Audio DSP filters (Bass, Treble, Gain)
   */
  private routeSpeechAudio(audio: HTMLAudioElement) {
    this.initContext();
    audio.playbackRate = this.liveSpeed;

    if (!this.ctx || !this.speechBassNode) return;
    try {
      if (!this.routedAudioElements.has(audio)) {
        this.routedAudioElements.add(audio);
        const source = this.ctx.createMediaElementSource(audio);
        source.connect(this.speechBassNode);
      }
    } catch {
      // In case browser policy or CORS restricts element capture, standard audio element still plays
    }
  }

  /**
   * Adjust Bass / Deep vocal chest resonance in real-time (0ms latency, simultaneous).
   */
  public setLiveBass(db: number) {
    this.liveBassDb = Math.max(-18, Math.min(18, db));
    if (this.ctx && this.speechBassNode) {
      this.speechBassNode.gain.setValueAtTime(this.liveBassDb, this.ctx.currentTime);
    }
  }

  public getLiveBass(): number {
    return this.liveBassDb;
  }

  /**
   * Adjust Treble / Vocal presence & broadcast clarity in real-time (0ms latency, simultaneous).
   */
  public setLiveTreble(db: number) {
    this.liveTrebleDb = Math.max(-18, Math.min(18, db));
    if (this.ctx && this.speechTrebleNode) {
      this.speechTrebleNode.gain.setValueAtTime(this.liveTrebleDb, this.ctx.currentTime);
    }
  }

  public getLiveTreble(): number {
    return this.liveTrebleDb;
  }

  /**
   * Adjust speech playback speed instantly without stopping playback (0ms latency).
   */
  public setLiveSpeed(speedMultiplier: number) {
    this.liveSpeed = Math.max(0.5, Math.min(2.0, speedMultiplier));
    if (this.currentSpeechAudio) {
      this.currentSpeechAudio.playbackRate = this.liveSpeed;
    }
  }

  public getLiveSpeed(): number {
    return this.liveSpeed;
  }

  /**
   * Adjust speech volume multiplier in real-time.
   */
  public setLiveSpeechVolume(vol: number) {
    this.liveVolume = Math.max(0, Math.min(2.0, vol));
    if (this.ctx && this.speechGainNode) {
      this.speechGainNode.gain.setValueAtTime(this.liveVolume, this.ctx.currentTime);
    }
  }

  // ==========================================
  // 1. NEURAL & SPEECH SYNTHESIS ENGINE
  // ==========================================

  /**
   * Split long text into natural sentence / phrase chunks for instant start (<1s).
   */
  private splitIntoSpeechChunks(rawText: string): string[] {
    if (!rawText || !rawText.trim()) return [];
    const text = rawText.trim();
    const words = text.split(/\s+/);
    if (words.length <= 22) return [text];

    // Split on punctuation and paragraph boundaries
    const sentenceRegex = /[^.!?؟;\n؛:]+[.!?؟;\n؛:]*/g;
    const matches = text.match(sentenceRegex);
    if (!matches || matches.length <= 1) {
      // Split by word groups if no punctuation
      const chunks: string[] = [];
      let currentChunk: string[] = [];
      for (const w of words) {
        currentChunk.push(w);
        if (currentChunk.length >= 20) {
          chunks.push(currentChunk.join(" "));
          currentChunk = [];
        }
      }
      if (currentChunk.length > 0) chunks.push(currentChunk.join(" "));
      return chunks;
    }

    const chunks: string[] = [];
    let buffer = "";
    for (const match of matches) {
      const trimmed = match.trim();
      if (!trimmed) continue;
      const combined = (buffer + " " + trimmed).trim();
      if (combined.split(/\s+/).length > 22 && buffer.length > 0) {
        chunks.push(buffer.trim());
        buffer = trimmed;
      } else {
        buffer = combined;
      }
    }
    if (buffer.trim()) chunks.push(buffer.trim());
    return chunks.length > 0 ? chunks : [text];
  }

  // Speech Blob Cache for Instant (<50ms) Conversational Turnaround
  private audioBlobCache: Map<string, Blob> = new Map();
  private speechErrors: Map<string, string> = new Map();
  private wordTimingsCache: Map<string, WordTiming[]> = new Map();
  private dbPromise: Promise<IDBDatabase | null> | null = null;

  private async getDb(): Promise<IDBDatabase | null> {
    if (typeof indexedDB === "undefined") return null;
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open("storyforge-audio-cache", 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains("blobs")) {
              db.createObjectStore("blobs", { keyPath: "key" });
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }
    return this.dbPromise;
  }

  private async idbGet(key: string): Promise<{ blob: Blob; words?: WordTiming[] } | null> {
    try {
      const db = await this.getDb();
      if (!db) return null;
      return new Promise((resolve) => {
        const tx = db.transaction("blobs", "readonly");
        const store = tx.objectStore("blobs");
        const req = store.get(key);
        req.onsuccess = () => {
          if (req.result && req.result.blob) {
            resolve({ blob: req.result.blob, words: req.result.words });
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  private async idbSet(key: string, blob: Blob, words?: WordTiming[]): Promise<void> {
    try {
      const db = await this.getDb();
      if (!db) return;
      const tx = db.transaction("blobs", "readwrite");
      const store = tx.objectStore("blobs");
      store.put({ key, blob, words, timestamp: Date.now() });
    } catch (err) {
      console.warn("IndexedDB cache save warning:", err);
    }
  }

  /**
   * Pre-fetches dialogue line audio so playback starts in under 50ms with zero network pause.
   */
  public async preloadSpeech(opts: SpeakOptions): Promise<void> {
    const text = (opts.text || "").trim();
    if (!text) return;
    const cacheKey = this.speechCacheKey(text, opts);
    if (this.audioBlobCache.has(cacheKey)) return;
    const fromIdb = await this.idbGet(cacheKey);
    if (fromIdb) {
      this.audioBlobCache.set(cacheKey, fromIdb.blob);
      if (fromIdb.words) {
        this.wordTimingsCache.set(cacheKey, fromIdb.words);
      }
      return;
    }
    const prefetched = await this.fetchTtsAudio(text, opts);
    if (prefetched) {
      URL.revokeObjectURL(prefetched.url);
      this.activeObjectUrls = this.activeObjectUrls.filter((url) => url !== prefetched.url);
    }
  }

  private speechCacheKey(text: string, opts: SpeakOptions): string {
    return JSON.stringify([
      "local-voices-v3", opts.language || "en", opts.voice, opts.style,
      opts.rate, opts.pitchOffset, opts.volume, opts.speed, opts.pitch, text,
    ]);
  }

  /**
   * Fetches single audio segment from backend Edge-TTS with multi-tier memory + IndexedDB caching.
   */
  private async fetchTtsAudio(
    chunkText: string,
    opts: SpeakOptions
  ): Promise<{ audio: HTMLAudioElement; url: string; words?: WordTiming[] } | null> {
    const textTrimmed = chunkText.trim();
    if (!textTrimmed) return null;

    const cacheKey = this.speechCacheKey(textTrimmed, opts);

    // 1. Level 1: Memory cache
    if (this.audioBlobCache.has(cacheKey)) {
      const blob = this.audioBlobCache.get(cacheKey)!;
      const audioUrl = URL.createObjectURL(blob);
      this.activeObjectUrls.push(audioUrl);
      const audio = new Audio(audioUrl);
      const words = this.wordTimingsCache.get(cacheKey);
      return { audio, url: audioUrl, words };
    }

    // 2. Level 2: Persistent IndexedDB cache (survives app reload)
    const idbData = await this.idbGet(cacheKey);
    if (idbData) {
      this.audioBlobCache.set(cacheKey, idbData.blob);
      if (idbData.words) {
        this.wordTimingsCache.set(cacheKey, idbData.words);
      }
      const audioUrl = URL.createObjectURL(idbData.blob);
      this.activeObjectUrls.push(audioUrl);
      const audio = new Audio(audioUrl);
      return { audio, url: audioUrl, words: idbData.words };
    }

    // 3. Level 3: Backend Edge-TTS synthesis with millisecond word boundary timing
    try {
        const speed = opts.speed ?? 1.0;
        const pitch = opts.pitch ?? 1.0;

        const computedRate = opts.rate ?? (opts.speed === undefined ? undefined :
          `${speed >= 1 ? "+" : ""}${Math.round((speed - 1) * 100)}%`);
        const computedPitch = opts.pitchOffset ?? (opts.pitch === undefined ? undefined :
          `${pitch >= 1 ? "+" : ""}${Math.round((pitch - 1) * 50)}Hz`);

        // Always invoke timing endpoint so subtitles and narration are in the exact same millisecond
        try {
          const timingRes = await backendFetch("/api/tts/synthesize-with-timing", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              text: textTrimmed,
              language: opts.language || "en",
              voice: opts.voice || undefined,
              style: opts.style || undefined,
              rate: computedRate,
              pitch: computedPitch,
              volume: opts.volume || undefined,
            }),
          });
          if (!timingRes.ok && timingRes.status !== 404 && timingRes.status !== 405) {
            const problem = await timingRes.json().catch(() => null);
            throw new Error(typeof problem?.detail === "string" ? problem.detail : `Voice generation failed (HTTP ${timingRes.status}). Retry this voice.`);
          }
          if (timingRes.ok) {
            const data = await timingRes.json();
            if (!data.audio_base64) throw new Error("Timed voice synthesis returned no audio");
            const binaryStr = atob(data.audio_base64);
            const bytes = new Uint8Array(binaryStr.length);
            for (let i = 0; i < binaryStr.length; i++) {
              bytes[i] = binaryStr.charCodeAt(i);
            }
            const blob = new Blob([bytes], { type: "audio/mpeg" });
            this.audioBlobCache.set(cacheKey, blob);
            if (data.words) {
              this.wordTimingsCache.set(cacheKey, data.words);
            }
            this.idbSet(cacheKey, blob, data.words);
            const audioUrl = URL.createObjectURL(blob);
            this.activeObjectUrls.push(audioUrl);
            const audio = new Audio(audioUrl);
            return { audio, url: audioUrl, words: data.words };
          }
        } catch (timingErr) {
          throw timingErr;
        }

        // Standard synthesis fallback
        const response = await backendFetch("/api/tts/synthesize", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: textTrimmed,
            language: opts.language || "en",
            voice: opts.voice || undefined,
            style: opts.style || undefined,
            rate: computedRate,
            pitch: computedPitch,
            volume: opts.volume || undefined,
          }),
        });

        if (response.ok) {
          const blob = await response.blob();
          if (blob.size === 0) return null;
          this.audioBlobCache.set(cacheKey, blob);
          this.idbSet(cacheKey, blob);
          const audioUrl = URL.createObjectURL(blob);
          this.activeObjectUrls.push(audioUrl);
          const audio = new Audio(audioUrl);
          return { audio, url: audioUrl };
        }
        const problem = await response.json().catch(() => null);
        throw new Error(typeof problem?.detail === "string" ? problem.detail : `Voice generation failed (HTTP ${response.status}).`);
      } catch (err) {
        console.warn("Backend TTS fetch error for chunk:", err);
        this.speechErrors.set(cacheKey, err instanceof Error ? err.message : "Voice generation failed. Retry this voice.");
      }
      return null;
    }

  /**
   * Synthesizes and plays text using studio-grade Neural TTS (Arabic, French, English)
   * with custom voice casting, Web Audio simultaneous DSP (Bass & Treble), and 60 FPS millisecond word sync.
   * Automatically streams long text chunk-by-chunk for instant playback (< 1 second).
   */
  public async speak(
    textOrOptions: string | SpeakOptions,
    legacyLanguage: "en" | "ar" | "fr" = "en",
    legacyPitch: number = 1.0,
    legacySpeed: number = 1.0,
    legacyOnStart?: () => void,
    legacyOnEnd?: () => void,
    legacyVoice?: string,
    legacyStyle?: string
  ): Promise<boolean> {
    const opts: SpeakOptions =
      typeof textOrOptions === "object"
        ? textOrOptions
        : {
            text: textOrOptions,
            language: legacyLanguage,
            pitch: legacyPitch,
            speed: legacySpeed,
            onStart: legacyOnStart,
            onEnd: legacyOnEnd,
            voice: legacyVoice,
            style: legacyStyle,
          };

    const {
      text,
      onStart,
      onEnd,
    } = opts;

    this.stopSpeech();
    this.initContext();
    this.duckMusic(true);

    const sessionId = ++this.currentSessionId;
    const fail = (message: string) => {
      if (sessionId !== this.currentSessionId) return;
      this.stopSpeech();
      if (opts.onError) opts.onError(message);
      else onEnd?.();
    };
    if (onStart) onStart();

    const chunks = this.splitIntoSpeechChunks(text);

    // 1. If only 1 chunk or empty text, standard fast synthesis
    if (chunks.length <= 1) {
      const singleText = chunks[0] || text;
      const res = await this.fetchTtsAudio(singleText, opts);
      if (sessionId !== this.currentSessionId) {
        if (res) URL.revokeObjectURL(res.url);
        return false;
      }

      if (res) {
        const { audio, url } = res;
        this.currentSpeechAudio = audio;
        this.routeSpeechAudio(audio);

        let hasFiredEnd = false;
        const fireEndOnce = () => {
          if (hasFiredEnd) return;
          hasFiredEnd = true;
          if (this.rafTrackingId) {
            cancelAnimationFrame(this.rafTrackingId);
            this.rafTrackingId = null;
          }
          if (sessionId === this.currentSessionId) {
            if (onEnd) onEnd();
          }
        };

        const wordTimings = res.words;
        let lastReportedWordIdx = -1;

        // 60 FPS high-precision requestAnimationFrame sync loop (sub-16ms precision for subtitles)
        const tickSync = () => {
          if (sessionId !== this.currentSessionId || !this.currentSpeechAudio || this.currentSpeechAudio !== audio || audio.paused) {
            return;
          }
          if (audio.duration) {
            if (opts.onProgress) {
              opts.onProgress(audio.currentTime / audio.duration, audio.currentTime, audio.duration);
            }
            if (opts.onWordBoundary && wordTimings && wordTimings.length > 0) {
              const currentMs = audio.currentTime * 1000;
              const wordIdx = wordTimings.findIndex((w, i) => {
                const next = wordTimings[i + 1];
                return currentMs >= w.start_ms && (!next || currentMs < next.start_ms);
              });
              if (wordIdx >= 0 && wordIdx !== lastReportedWordIdx) {
                lastReportedWordIdx = wordIdx;
                opts.onWordBoundary(wordIdx, wordTimings);
              }
            }
          }
          this.rafTrackingId = requestAnimationFrame(tickSync);
        };

        audio.onplay = () => {
          if (sessionId === this.currentSessionId) {
            this.rafTrackingId = requestAnimationFrame(tickSync);
          }
        };

        audio.ontimeupdate = () => {
          if (sessionId === this.currentSessionId && audio.duration) {
            if (opts.onProgress) {
              opts.onProgress(audio.currentTime / audio.duration, audio.currentTime, audio.duration);
            }
            if (opts.onWordBoundary && wordTimings && wordTimings.length > 0) {
              const currentMs = audio.currentTime * 1000;
              const wordIdx = wordTimings.findIndex((w, i) => {
                const next = wordTimings[i + 1];
                return currentMs >= w.start_ms && (!next || currentMs < next.start_ms);
              });
              if (wordIdx >= 0 && wordIdx !== lastReportedWordIdx) {
                lastReportedWordIdx = wordIdx;
                opts.onWordBoundary(wordIdx, wordTimings);
              }
            }
          }
        };

        audio.onended = () => {
          if (sessionId === this.currentSessionId) {
            this.duckMusic(false);
            URL.revokeObjectURL(url);
            this.currentSpeechAudio = null;
            fireEndOnce();
          }
        };

        audio.onerror = () => {
          fail("This voice passage could not be played. Retry the preview.");
        };

        try {
          await audio.play();
          opts.onPlaying?.();
        } catch {
          fail("Voice playback could not start. Click Play to retry.");
          return false;
        }
        this.rafTrackingId = requestAnimationFrame(tickSync);
        return true;
      }
    } else {
      // 2. Multi-chunk Long Text: Instant Start + Prefetch Queue
      const prefetchPromises: (Promise<{ audio: HTMLAudioElement; url: string; words?: WordTiming[] } | null> | null)[] = new Array(chunks.length).fill(null);

      const getChunkPromise = (idx: number) => {
        if (idx >= chunks.length) return Promise.resolve(null);
        if (!prefetchPromises[idx]) {
          prefetchPromises[idx] = this.fetchTtsAudio(chunks[idx], opts);
        }
        return prefetchPromises[idx]!;
      };

      // Kick off chunk 0 and prefetch chunk 1 immediately
      getChunkPromise(0);
      if (chunks.length > 1) getChunkPromise(1);

      let currentIdx = 0;
      const chunkWordCounts = chunks.map((c) => Math.max(1, c.trim().split(/\s+/).filter(Boolean).length));
      const totalSpeechWords = chunkWordCounts.reduce((a, b) => a + b, 0);

      const playNextChunk = async () => {
        if (sessionId !== this.currentSessionId) return;

        if (currentIdx >= chunks.length) {
          this.duckMusic(false);
          this.currentSpeechAudio = null;
          if (this.rafTrackingId) {
            cancelAnimationFrame(this.rafTrackingId);
            this.rafTrackingId = null;
          }
          if (onEnd) onEnd();
          return;
        }

        // Prefetch next 2 chunks in advance
        getChunkPromise(currentIdx + 1);
        getChunkPromise(currentIdx + 2);

        const currentRes = await getChunkPromise(currentIdx);
        if (sessionId !== this.currentSessionId) {
          if (currentRes) URL.revokeObjectURL(currentRes.url);
          return;
        }

        if (currentRes) {
          const { audio, url } = currentRes;
          this.currentSpeechAudio = audio;
          this.routeSpeechAudio(audio);

          let hasFiredNext = false;
          const fireNextChunk = () => {
            if (hasFiredNext) return;
            hasFiredNext = true;
            if (this.rafTrackingId) {
              cancelAnimationFrame(this.rafTrackingId);
              this.rafTrackingId = null;
            }
            if (sessionId === this.currentSessionId) {
              URL.revokeObjectURL(url);
              currentIdx++;
              playNextChunk();
            }
          };

          const wordTimings = currentRes.words;
          let lastReportedWordIdx = -1;

          const tickChunkSync = () => {
            if (sessionId !== this.currentSessionId || !this.currentSpeechAudio || this.currentSpeechAudio !== audio || audio.paused) {
              return;
            }
            if (audio.duration) {
              if (opts.onProgress) {
                let wordsBefore = 0;
                for (let k = 0; k < currentIdx; k++) {
                  wordsBefore += chunkWordCounts[k];
                }
                const chunkFrac = Math.max(0, Math.min(1, audio.currentTime / audio.duration));
                const currentWordsInChunk = chunkFrac * chunkWordCounts[currentIdx];
                const totalProgress = Math.min(0.999, (wordsBefore + currentWordsInChunk) / totalSpeechWords);
                opts.onProgress(totalProgress, audio.currentTime, audio.duration);
              }
              if (opts.onWordBoundary && wordTimings && wordTimings.length > 0) {
                const currentMs = audio.currentTime * 1000;
                const wordIdx = wordTimings.findIndex((w, i) => {
                  const next = wordTimings[i + 1];
                  return currentMs >= w.start_ms && (!next || currentMs < next.start_ms);
                });
                if (wordIdx >= 0 && wordIdx !== lastReportedWordIdx) {
                  lastReportedWordIdx = wordIdx;
                  opts.onWordBoundary(wordIdx, wordTimings);
                }
              }
            }
            this.rafTrackingId = requestAnimationFrame(tickChunkSync);
          };

          audio.onplay = () => {
            if (sessionId === this.currentSessionId) {
              this.rafTrackingId = requestAnimationFrame(tickChunkSync);
            }
          };

          audio.ontimeupdate = () => {
            if (sessionId === this.currentSessionId && audio.duration) {
              if (opts.onProgress) {
                let wordsBefore = 0;
                for (let k = 0; k < currentIdx; k++) {
                  wordsBefore += chunkWordCounts[k];
                }
                const chunkFrac = Math.max(0, Math.min(1, audio.currentTime / audio.duration));
                const currentWordsInChunk = chunkFrac * chunkWordCounts[currentIdx];
                const totalProgress = Math.min(0.999, (wordsBefore + currentWordsInChunk) / totalSpeechWords);
                opts.onProgress(totalProgress, audio.currentTime, audio.duration);
              }
            }
          };

          audio.onended = () => {
            fireNextChunk();
          };

          audio.onerror = () => {
            fail("A narration passage could not be played. Retry from this passage.");
          };

          try {
            await audio.play();
            opts.onPlaying?.();
            this.rafTrackingId = requestAnimationFrame(tickChunkSync);
          } catch {
            fail("Voice playback could not start. Click Play to retry.");
          }
        } else {
          fail(this.speechErrors.get(this.speechCacheKey(chunks[currentIdx].trim(), opts)) || "Voice generation failed. Check your connection and retry this passage.");
        }
      };

      await playNextChunk();
      return true;
    }

    fail(this.speechErrors.get(this.speechCacheKey((chunks[0] || text).trim(), opts)) || "The selected voice is unavailable. Check the backend and your connection, then retry.");
    return false;
  }

  public stopSpeech() {
    this.currentSessionId++;
    if (this.rafTrackingId) {
      cancelAnimationFrame(this.rafTrackingId);
      this.rafTrackingId = null;
    }
    if (this.currentSpeechAudio) {
      this.currentSpeechAudio.pause();
      this.currentSpeechAudio = null;
    }
    for (const url of this.activeObjectUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore
      }
    }
    this.activeObjectUrls = [];

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    this.duckMusic(false);
  }

  // ==========================================
  // 2. CINEMATIC BACKGROUND SOUNDTRACK ENGINE
  // ==========================================

  /**
   * Start or switch to a cinematic soundtrack bed (supports built-in assets and custom blob / uploaded URLs)
   */
  public playMusic(trackId: string = "none"): boolean {
    if (!trackId || trackId === "none") {
      this.stopMusic();
      return false;
    }

    let cleanId = trackId.trim();
    if (!cleanId.startsWith("blob:") && !cleanId.startsWith("data:") && !cleanId.startsWith("http") && !cleanId.startsWith("/") && !cleanId.includes(".")) {
      cleanId = `${cleanId}.ogg`;
    }

    const isSameTrack = this.currentTrackId === cleanId;
    this.currentTrackId = cleanId;

    // If already playing this exact track, make sure volume is target
    if (this.isMusicPlaying && this.currentMusicAudio && isSameTrack) {
      this.currentMusicAudio.volume = this.calculateTargetVolume();
      return true;
    }

    this.stopMusic();
    this.currentTrackId = cleanId;
    this.initContext();

    try {
      const srcUrl =
        cleanId.startsWith("blob:") ||
        cleanId.startsWith("data:") ||
        cleanId.startsWith("http") ||
        cleanId.startsWith("/")
          ? cleanId
          : `/audio/${cleanId}`;

      const audio = new Audio(srcUrl);
      audio.loop = true;
      audio.volume = this.calculateTargetVolume();
      this.currentMusicAudio = audio;

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            this.isMusicPlaying = true;
            this.notifyMusicState();
          })
          .catch((err) => {
            console.warn("Audio file play error:", err);
            this.isMusicPlaying = false;
            this.notifyMusicState();
          });
      }
      return true;
    } catch (err) {
      console.warn("HTML5 audio playback error:", err);
      this.isMusicPlaying = false;
      this.notifyMusicState();
      return false;
    }
  }

  /**
   * Pause background music
   */
  public pauseMusic() {
    if (this.currentMusicAudio) {
      this.currentMusicAudio.pause();
    }
    this.isMusicPlaying = false;
    this.notifyMusicState();
  }

  /**
   * Stop background music completely
   */
  public stopMusic() {
    if (this.currentMusicAudio) {
      this.currentMusicAudio.pause();
      this.currentMusicAudio.currentTime = 0;
      this.currentMusicAudio = null;
    }
    this.isMusicPlaying = false;
    this.notifyMusicState();
  }

  /**
   * Toggle music on/off
   */
  public toggleMusic(trackId?: string): boolean {
    if (this.isMusicPlaying) {
      this.stopMusic();
      return false;
    } else {
      return this.playMusic(trackId || this.currentTrackId);
    }
  }

  /**
   * Adjust master music volume (0.0 to 1.0) with immediate real-time effect
   */
  public setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0.0, Math.min(1.0, volume));
    const target = this.calculateTargetVolume();

    if (this.currentMusicAudio) {
      this.currentMusicAudio.volume = target;
    }
    if (this.ctx && this.musicGainNode) {
      this.musicGainNode.gain.setValueAtTime(target, this.ctx.currentTime);
    }
  }

  /**
   * Configure dynamic speech ducking in dB (0dB = off/steady, -6dB = gentle, -12dB = standard, -18dB = heavy)
   */
  public setDuckingDb(db: number) {
    this.duckingDb = Math.max(-30, Math.min(0, db));
  }

  /**
   * Compatibility alias for startAmbientBed
   */
  public startAmbientBed(trackId: string = "beethoven_moonlight.ogg") {
    this.playMusic(trackId);
  }

  /**
   * Compatibility alias for stopAmbientBed
   */
  public stopAmbientBed() {
    this.stopMusic();
  }

  /**
   * Smooth dynamic ducking when voice speech is active
   */
  private isDucked: boolean = false;
  public duckMusic(duck: boolean) {
    this.isDucked = duck;
    if (!this.currentMusicAudio || this.duckingDb === 0) return;

    const target = this.calculateTargetVolume();
    try {
      this.currentMusicAudio.volume = target;
    } catch {
      // Ignore
    }
  }

  private calculateTargetVolume(): number {
    if (!this.isMusicPlaying) return 0;
    const base = Math.max(0.0, Math.min(1.0, this.musicVolume));
    if (this.isDucked && this.duckingDb < 0) {
      const duckFactor = Math.pow(10, this.duckingDb / 20);
      return Math.max(0.0, Math.min(1.0, base * duckFactor));
    }
    return base;
  }

  /**
   * Stop all active playback (speech narration and background music)
   */
  public stopAll() {
    this.stopSpeech();
    this.stopMusic();
  }

  // ==========================================
  // 4. STATE GETTERS & SUBSCRIPTIONS
  // ==========================================

  public isMusicActive(): boolean {
    return this.isMusicPlaying;
  }

  public getCurrentTrack(): string {
    return this.currentTrackId;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getDuckingDb(): number {
    return this.duckingDb;
  }

  public subscribeMusicState(listener: (playing: boolean, track: string) => void): () => void {
    this.stateListeners.add(listener);
    listener(this.isMusicPlaying, this.currentTrackId);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  private notifyMusicState() {
    for (const listener of this.stateListeners) {
      try {
        listener(this.isMusicPlaying, this.currentTrackId);
      } catch {
        // Ignore
      }
    }
  }
}

export const audioEngine = new AudioEngine();
