import { useEffect, useRef, useState, type FormEvent } from "react";
import { AudioLines, BookOpen, Clapperboard, Download, Film, FolderOpen, ImagePlus, LogOut, Play, Plus, Save, Square, WandSparkles } from "lucide-react";
import artwork from "./storyforge-portal.webp";
import { CATALOG_VOICES } from "./services/voiceCatalog";
import "./hosted.css";

type Language = "en" | "ar" | "fr";
type Account = { id: string; username: string };
type Summary = { id: string; title: string; word_count: number; language: Language };
type Story = { id: string; title: string; language: Language; lines: Array<{ text: string; voice: string }> };
type Job = { id: string; title: string; status: "queued" | "rendering" | "ready" | "failed" | "cancelled"; error: string | null };
type Draft = { id?: string; title: string; text: string; language: Language; voice: string };
type InstallEvent = Event & { prompt: () => Promise<unknown> };
const defaults = { en: "kokoro-af_heart", ar: "local-ar-narrator", fr: "kokoro-ff_siwis" };
const blank: Draft = { title: "", text: "", language: "en", voice: defaults.en };
const jobLabels = { queued: "Queued", rendering: "Rendering", ready: "Ready", failed: "Failed", cancelled: "Cancelled" };

class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  const response = await fetch(path, {
    method, headers: body === undefined || form ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new ApiError(typeof result?.detail === "string" ? result.detail : "Check your entries and try again.", response.status);
  }
  return response.status === 204 ? undefined as T : response.json();
}

function message(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

function Brand() {
  return <div className="sf-brand"><div className="sf-mark"><Clapperboard size={21} /></div><span>StoryForge<span className="sf-brand-studio"> Studio</span></span></div>;
}

function Welcome({ onSignIn }: { onSignIn: (account: Account) => void }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      onSignIn(await api<Account>(`/api/account/${register ? "register" : "login"}`, "POST", Object.fromEntries(form)));
    } catch (error) { setError(message(error)); }
    finally { setBusy(false); }
  }

  return <main className="sf-welcome">
    <section className="sf-welcome-panel">
      <Brand />
      <div className="sf-auth">
        <p className="sf-kicker">Private beta</p>
        <h1>{register ? "Create an account" : "Welcome to the studio."}</h1>
        <p className="sf-muted">{register ? "Enter your invite code to open your workspace." : "Sign in to write, narrate, and export your stories."}</p>
        <form onSubmit={submit} key={String(register)} className="sf-auth-form">
          {register ? <>
            <label>Email<input name="email" type="email" autoComplete="email" required maxLength={120} /></label>
            <label>Username<input name="username" autoComplete="username" required minLength={2} maxLength={50} /></label>
          </> : <label>Email or username<input name="login" autoComplete="username" required maxLength={120} /></label>}
          <label>Password<input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 12 : 1} maxLength={128} /></label>
          {register && <label>Beta invite code<input name="invite" type="password" autoComplete="off" required maxLength={128} /></label>}
          {error && <p className="sf-error" role="alert">{error}</p>}
          <button className="sf-primary" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
        </form>
        <button className="sf-text-button" type="button" onClick={() => { setRegister(!register); setError(""); }}>
          {register ? "Already have an account? Sign in" : "Have an invite? Create an account"}
        </button>
      </div>
    </section>
    <div className="sf-welcome-art" aria-hidden="true" style={{ backgroundImage: `url(${artwork})` }} />
  </main>;
}

function Workspace({ account, onSignOut, install }: { account: Account; onSignOut: () => void; install: InstallEvent | null }) {
  const [draft, setDraft] = useState<Draft>(blank);
  const [dirty, setDirty] = useState(false);
  const [stories, setStories] = useState<Summary[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [aspect, setAspect] = useState("9:16");
  const [scene, setScene] = useState<File | null>(null);
  const [scenePreview, setScenePreview] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [audition, setAudition] = useState<"idle" | "loading" | "playing">("idle");
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioRequest = useRef<AbortController | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!scene) return;
    const url = URL.createObjectURL(scene);
    setScenePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [scene]);

  function stopAudio() {
    audioRequest.current?.abort();
    audioRequest.current = null;
    audio.current?.pause();
    audio.current = null;
  }

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const rows = await api<Job[]>("/api/exports");
        if (active) setJobs(rows);
      } catch (error) {
        if (active && error instanceof ApiError && error.status === 401) onSignOut();
      }
    };
    void api<Summary[]>("/api/stories").then((rows) => { if (active) setStories(rows); }).catch((error: unknown) => { if (active) setError(message(error)); });
    void refresh();
    const timer = window.setInterval(refresh, 3000);
    return () => { active = false; window.clearInterval(timer); stopAudio(); };
  }, [onSignOut]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setStatus("");
    try { await action(); }
    catch (error) { setError(message(error)); }
    finally { setBusy(false); }
  }

  async function save() {
    const { id, ...story } = draft;
    const saved = await api<Story>(id ? `/api/stories/${id}` : "/api/stories", id ? "PUT" : "POST", story);
    setDraft({ ...draft, id: saved.id });
    setDirty(false);
    setStories(await api<Summary[]>("/api/stories"));
    return saved.id;
  }

  function change(next: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...next }));
    setDirty(true);
  }

  function newStory() {
    if (dirty && !window.confirm("Leave this story without saving your changes?")) return;
    setDraft({ ...blank });
    setScene(null);
    stopAudio();
    setAudition("idle");
    setDirty(false);
    setError("");
    setStatus("");
    editor.current?.focus();
  }

  function openStory(id: string) {
    if (dirty && !window.confirm("Leave this story without saving your changes?")) return;
    void run(async () => {
      const story = await api<Story>(`/api/stories/${id}`);
      setDraft({ id: story.id, title: story.title, text: story.lines.map((line) => line.text).join("\n"), language: story.language, voice: story.lines[0]?.voice ?? defaults[story.language] });
      setScene(null);
      stopAudio();
      setAudition("idle");
      setDirty(false);
      editor.current?.focus();
    });
  }

  async function toggleAudition() {
    if (audition !== "idle") {
      stopAudio();
      setAudition("idle");
      return;
    }
    const request = new AbortController();
    audioRequest.current = request;
    setError("");
    setAudition("loading");
    const player = new Audio(`/api/audition/${encodeURIComponent(draft.voice)}`);
    audio.current = player;
    request.signal.addEventListener("abort", () => { player.removeAttribute("src"); player.load(); }, { once: true });
    player.onended = () => { if (!request.signal.aborted) setAudition("idle"); };
    try {
      await player.play();
      if (!request.signal.aborted) setAudition("playing");
    } catch {
      if (!request.signal.aborted) {
        setAudition("idle");
        setError("Could not play this voice sample. Try again in a moment.");
      }
    }
  }

  const hasText = Boolean(draft.title.trim() && draft.text.trim());
  const activeJob = jobs.some((job) => job.status === "queued" || job.status === "rendering");
  const wordCount = draft.text.trim() ? draft.text.trim().split(/\s+/u).length : 0;

  return <div className="sf-shell">
    <header className="sf-top"><div className="sf-top-inner"><Brand /><div className="sf-account">
      {install && <button className="sf-secondary" onClick={() => void install.prompt()}><Download size={16} /> Install</button>}
      <span className="sf-avatar" aria-hidden="true">{account.username.slice(0, 1).toUpperCase()}</span>
      <span className="sf-account-name">{account.username}</span>
      <button className="sf-icon-button" type="button" aria-label="Sign out" title="Sign out" disabled={busy}
        onClick={() => { if (!dirty || window.confirm("Sign out without saving your changes?")) void run(async () => { await api("/api/account/logout", "POST"); onSignOut(); }); }}><LogOut size={18} /></button>
    </div></div></header>
    <main className="sf-content">
      <section className="sf-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(15,11,26,.84), rgba(17,10,29,.18) 78%), url(${artwork})` }}>
        <div><p className="sf-kicker">Creator workspace</p><h1>Bring your story<br />to the screen.</h1>
          <p>Write a story, cast a narrator, and render a film.</p>
          <button type="button" className="sf-primary" disabled={busy} onClick={newStory}><Plus size={19} /> New story</button>
        </div>
      </section>
      <div className="sf-grid">
        <section className="sf-panel sf-editor" aria-labelledby="sf-editor">
          <header className="sf-panel-heading"><span className="sf-section-icon"><BookOpen size={19} /></span><div><h2 id="sf-editor">Story editor</h2><p className="sf-muted">{draft.id ? (dirty ? "Unsaved changes" : "Saved to your workspace") : "New draft"}</p></div></header>
          <fieldset disabled={busy}>
            <label htmlFor="sf-title">Title</label><input id="sf-title" value={draft.title} maxLength={100} placeholder="Give your story a title" onChange={(event) => change({ title: event.target.value })} />
            <label htmlFor="sf-script">Script</label><textarea id="sf-script" ref={editor} value={draft.text} maxLength={3000} dir={draft.language === "ar" ? "rtl" : "auto"} placeholder="The first line is yours." onChange={(event) => change({ text: event.target.value })} />
            <div className="sf-script-meta">{wordCount} {wordCount === 1 ? "word" : "words"}<span>{draft.text.length} / 3,000 characters</span></div>
          </fieldset>
          <div className="sf-editor-actions"><button type="button" className="sf-secondary" disabled={!hasText || busy} onClick={() => void run(async () => { await save(); setStatus("Story saved."); })}><Save size={17} /> Save story</button></div>
        </section>
        <div className="sf-controls">
          <section className="sf-panel" aria-labelledby="sf-voice">
            <header className="sf-panel-heading"><span className="sf-section-icon"><AudioLines size={20} /></span><div><h2 id="sf-voice">Narration</h2><p className="sf-muted">Choose a voice for your script.</p></div></header>
            <div className="sf-fields">
              <label><span id="sf-language-label">Language</span><select aria-labelledby="sf-language-label" value={draft.language} disabled={busy} onChange={(event) => { const language = event.target.value as Language; stopAudio(); setAudition("idle"); change({ language, voice: defaults[language] }); }}><option value="en">English</option><option value="ar">Arabic</option><option value="fr">French</option></select></label>
              <label><span id="sf-voice-label">Voice</span><select aria-labelledby="sf-voice-label" value={draft.voice} disabled={busy} onChange={(event) => { stopAudio(); setAudition("idle"); change({ voice: event.target.value }); }}>
                {CATALOG_VOICES.filter((voice) => voice.lang === draft.language && (voice.lang !== "ar" || voice.id === "local-ar-narrator")).map((voice) => <option key={voice.id} value={voice.id}>{voice.name}</option>)}
              </select></label>
            </div>
            <button type="button" className="sf-secondary" onClick={() => void toggleAudition()}>{audition === "idle" ? <Play size={16} /> : <Square size={16} />}{audition === "loading" ? "Cancel preview" : audition === "playing" ? "Stop preview" : "Preview voice"}</button>
          </section>
          <section className="sf-panel" aria-labelledby="sf-render">
            <header className="sf-panel-heading"><span className="sf-section-icon sf-section-icon-warm"><Film size={19} /></span><div><h2 id="sf-render">Film export</h2><p className="sf-muted">720p MP4 with narration and captions.</p></div></header>
            <figure className="sf-scene"><img src={scene ? scenePreview || artwork : artwork} alt={scene ? "Your selected artwork" : "A glowing stone arch in misty mountains"} /><figcaption>{scene?.name ?? "The Mountain Gate"}</figcaption></figure>
            <div className="sf-scene-actions">
              <label className="sf-secondary sf-file"><ImagePlus size={17} /> {scene ? "Replace image" : "Use your own image"}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  if (file.size > 8 * 1024 * 1024) { setError("Choose an image up to 8 MB."); return; }
                  setError("");
                  setScene(file);
                }} />
              </label>
              {scene && <button type="button" className="sf-text-button" disabled={busy} onClick={() => setScene(null)}>Use Mountain Gate</button>}
            </div>
            <label><span id="sf-frame-label">Frame</span><select aria-labelledby="sf-frame-label" value={aspect} onChange={(event) => setAspect(event.target.value)} disabled={busy}><option value="9:16">Vertical · 9:16</option><option value="16:9">Landscape · 16:9</option></select></label>
            <button type="button" className="sf-primary sf-render" disabled={!hasText || busy || activeJob} onClick={() => void run(async () => {
              const id = dirty || !draft.id ? await save() : draft.id;
              const endpoint = `/api/stories/${id}/exports`;
              if (scene) {
                const form = new FormData();
                form.set("aspect_ratio", aspect);
                form.set("image", scene);
                await api(`${endpoint}/with-image`, "POST", form);
              } else {
                await api(endpoint, "POST", { aspect_ratio: aspect });
              }
              setJobs(await api<Job[]>("/api/exports"));
              setStatus("Export queued. You can return later to download it.");
            })}><WandSparkles size={18} /> {activeJob ? "Export in progress" : "Render video"}</button>
          </section>
        </div>
      </div>
      {status && <p className="sf-feedback" role="status">{status}</p>}
      {error && <p className="sf-error sf-feedback" role="alert">{error}</p>}
      <div className="sf-library">
        <section className="sf-panel" aria-labelledby="sf-stories">
          <header className="sf-panel-heading"><span className="sf-section-icon"><FolderOpen size={19} /></span><h2 id="sf-stories">Saved stories</h2></header>
          {stories.length ? <ul>{stories.map((story) => <li key={story.id}><button className="sf-list-button" type="button" disabled={busy} onClick={() => openStory(story.id)}><strong>{story.title}</strong><span>{story.word_count} words</span></button></li>)}</ul> : <p className="sf-muted">Your saved stories will appear here.</p>}
        </section>
        <section className="sf-panel" aria-labelledby="sf-exports">
          <header className="sf-panel-heading"><span className="sf-section-icon sf-section-icon-warm"><Download size={19} /></span><h2 id="sf-exports">Exports</h2></header>
          {jobs.length ? <ul>{jobs.map((job) => <li className="sf-job" key={job.id}><div><strong>{job.title}</strong><p className={job.error ? "sf-error" : "sf-muted"}>{job.error ?? jobLabels[job.status]}</p></div>
            {job.status === "ready" && <a className="sf-secondary" href={`/api/exports/${job.id}/download`} download><Download size={16} /> MP4</a>}
            {job.status === "queued" && <button className="sf-secondary" type="button" disabled={busy} onClick={() => void run(async () => {
              await api(`/api/exports/${job.id}`, "DELETE");
              setJobs(await api<Job[]>("/api/exports"));
            })}>Cancel</button>}</li>)}</ul> : <p className="sf-muted">Your video renders will appear here.</p>}
        </section>
      </div>
    </main>
  </div>;
}

export default function HostedStudio() {
  const [account, setAccount] = useState<Account | null>(null);
  const [checking, setChecking] = useState(true);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const signOut = useRef(() => setAccount(null));

  useEffect(() => {
    let active = true;
    void api<Account>("/api/account").then((user) => { if (active) setAccount(user); }).catch(() => {}).finally(() => { if (active) setChecking(false); });
    const offerInstall = (event: Event) => { event.preventDefault(); setInstall(event as InstallEvent); };
    const installed = () => setInstall(null);
    window.addEventListener("beforeinstallprompt", offerInstall);
    window.addEventListener("appinstalled", installed);
    return () => {
      active = false;
      window.removeEventListener("beforeinstallprompt", offerInstall);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  if (checking) return <main className="sf-loading"><Brand /><p role="status">Opening the studio…</p></main>;
  return account ? <Workspace key={account.id} account={account} onSignOut={signOut.current} install={install} /> : <Welcome onSignIn={setAccount} />;
}
