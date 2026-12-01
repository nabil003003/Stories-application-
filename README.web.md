# StoryForge Studio

## Additional offline voices

The casting library includes 12 separate Kokoro speakers: Heart, Bella, Nicole,
Sarah, Fenrir, Michael, Puck, Emma, Isabella, George, Fable, and French Siwis.
Choose a voice in **Cast** and use its play button to audition it. These are
synthetic speaker identities, not verified celebrity or cartoon impersonations.
The existing English and Arabic Chatterbox narrators remain available.

Install from the repository root on Windows (approximately 354 MB of model assets):

```powershell
apps/backend/.venv/Scripts/python.exe -m venv apps/backend/.venv-kokoro
apps/backend/.venv-kokoro/Scripts/python.exe -m pip install -r scripts/requirements-kokoro.txt
apps/backend/.venv-kokoro/Scripts/python.exe scripts/setup_distinct_voices.py
apps/backend/.venv/Scripts/python.exe scripts/verify_distinct_voices.py
```

The separate environment avoids changing Chatterbox's NumPy dependencies.
Model files, checksums, and license notices live in
`apps/backend/storage/models/kokoro`. Playback and export run locally after setup.
Verified audition clips live in `apps/backend/storage/voice-previews`.

**StoryForge Studio** is a professional, local-first desktop application for Windows that converts long-form written text (up to 100k+ words, multi-character, multilingual in Arabic, English, and French) into production-grade narrated audio and vertical (9:16) video with synchronized subtitles.

---

## The Spine
```
Project → Story → Scenes → Characters → Voices → Timeline → Master → Media
```

---

## Key Features
- **Local-First & Offline:** Zero cloud dependency for core workflows. No subscription accounts required.
- **Dual Audio Engines:** Fast, interactive Web Audio preview in React + authoritative 48kHz float32 master rendering via Python/FFmpeg.
- **Envelope-Based Sidechain Ducking:** Precomputed RMS narration envelope replayed identically in frontend preview and backend master render.
- **Arabic First-Class Support:** Text diacritization (tashkīl), bidi UI, and HarfBuzz/FriBidi/libass subtitle video burn-in.
- **Multi-character TTS:** Chatterbox Multilingual (zero-shot cloning from licensed reference clips) with Piper ONNX fallback.
- **Crash Recovery:** SQLite project database with write-ahead journal and resumable chunk queues.

---

## Development Prerequisites
- **Node.js**: v20+
- **pnpm**: v10+ (`npm i -g pnpm`)
- **Python**: 3.11 managed via `uv` (`pip install uv`)
- **Rust & Cargo**: Latest stable (`rustup`)
- **Visual Studio C++ Build Tools**

---

## Quick Start (Dev Mode)
```bash
# 1. Install dependencies
pnpm install

# 2. Setup backend sidecar
cd apps/backend
uv sync

# 3. Launch application
cd ../..
pnpm tauri dev
```

---

## Android phone edition

StoryForge’s phone edition installs from Chrome and shares the PC’s project library, voice models, and render engine. The phone keeps its current draft on the device and can reopen the editor offline after its first visit. To audition voices, open saved projects, or export media, keep StoryForge running on your PC. Tap **Save project** after reconnecting to sync offline edits.

1. Start StoryForge Studio on Windows. From the repository root, build the phone edition and start its local gateway.

   ```powershell
   pnpm build:phone
   Push-Location apps/backend
   .\.venv\Scripts\python.exe -m app.phone_gateway
   Pop-Location
   ```

2. Give the phone private access to the gateway. If both devices use Tailscale, run `tailscale serve http://127.0.0.1:8765` on the PC from an Administrator terminal and open the printed HTTPS address in Chrome on the phone. An existing trusted HTTPS reverse proxy can also forward the site root to `127.0.0.1:8765`. The gateway listens on loopback by default. [Tailscale Serve documentation](https://tailscale.com/docs/reference/tailscale-cli/serve)
3. Tap **Pair** and enter the code printed by the gateway on the PC. In Chrome, open the menu and choose **Add to Home screen**, then **Install**. Pair again after restarting the gateway or when your session expires. [Chrome installation guide](https://developer.chrome.com/docs/modern-web-guidance/guides/pwa/install-web-app)

For a preview on the PC, open `http://127.0.0.1:8765` in Chrome and use a phone-sized window. For a private LAN deployment with a certificate the phone already trusts, start the gateway with `--host <PC-LAN-IP> --cert <certificate.pem> --key <private-key.pem>`.

For USB testing with Android Platform Tools, connect a phone with USB debugging enabled, run `adb reverse tcp:8765 tcp:8765`, then open `http://127.0.0.1:8765` in Chrome on the phone. [Android port forwarding guide](https://developer.android.com/develop/ui/views/layout/webapps/access-local-server)

## Hosted Android beta

The hosted beta has its own sign-in, private story library, voice auditions, and background MP4 renders. It uses the existing StoryForge database and renderer on the server. The beta supports short narrated stories up to 3,000 characters and 720p video in vertical or landscape format. For each export, choose the built-in Mountain Gate scene or add your own JPEG, PNG, or WebP up to 8 MB.

**Run on Windows for free.** Double-click `Start StoryForge.cmd` in the project folder, open the address shown in the window, and use the invite code shown there to create your account. Keep the window open while using StoryForge. Existing accounts, stories, and exports are saved on this PC.

For a manual launch with the existing local voice environments, run from the repository root:

```powershell
pnpm build:hosted
Push-Location apps/backend
$env:STORYFORGE_HOSTED = "1"
$env:STORYFORGE_PUBLIC_ORIGIN = "http://127.0.0.1:8873"
$env:STORYFORGE_INVITE_CODE = "local-preview-invite-only"
$env:STORYFORGE_DATA_DIR = "storage/hosted-preview"
$env:STORYFORGE_EXPORTS_DIR = "storage/hosted-preview/exports"
.\.venv\Scripts\python.exe -m uvicorn app.hosted:app_factory --factory --host 127.0.0.1 --port 8873
Pop-Location
```

Open `http://127.0.0.1:8873`, choose **Have an invite?**, and use the local preview invite from the example to create an account. Use a new, random invite for each hosted beta.

**Deploy to Render.** Import this checkout's branch as a [Render Blueprint](https://render.com/docs/infrastructure-as-code). The Blueprint provisions one paid Linux web service, an invite code, and a persistent disk. The Docker build installs FFmpeg and downloads the two voice models. Use Render's assigned HTTPS address, or set `STORYFORGE_PUBLIC_ORIGIN` to the exact origin when using a custom domain. Get the generated invite code from the service's Environment settings and share it privately with testers. The database and completed MP4s live on `/data`. Run one instance per volume.

**Verify on Android.** Visit the hosted address on mobile data, install through Chrome, sign in, create a short story, preview a voice, and download the rendered video from **Exports**. Repeat for English and Arabic, then use a second account to confirm that it has its own library.

## Operational Contract & Quality Invariant
Every commit must satisfy:
```bash
pnpm install && pnpm tauri dev          # app launches, no console errors
pnpm -r typecheck && pnpm -r lint       # clean
uv run pytest                           # green
uv run ruff check . && uv run mypy app  # clean
```


### Arabic voices and playback repair

Arabic now offers the original narrator plus **Heart - Arabic**, **Bella - Arabic**,
and **Michael - Arabic**. The added choices use distinct, locally synthesized Kokoro
references with Chatterbox's Arabic generation; they are synthetic voices, not native
actor recordings or guaranteed regional dialects. All four have cached audition clips.

If restoring this setup on another machine:

```powershell
apps/backend/.venv-kokoro/Scripts/python.exe -m pip --python apps/backend/.venv-voices/Scripts/python.exe install -r scripts/requirements-chatterbox-repair.txt
apps/backend/.venv-voices/Scripts/python.exe scripts/setup_local_voices.py
apps/backend/.venv/Scripts/python.exe scripts/setup_arabic_voices.py
apps/backend/.venv/Scripts/python.exe scripts/verify_distinct_voices.py local-en-narrator local-ar-narrator chatterbox-ar-af_heart chatterbox-ar-af_bella chatterbox-ar-am_michael
```

The repair installs the `pkg_resources` dependency required by Perth watermarking;
watermarking remains enabled. Tokenizer data lives inside project storage. New Arabic
text can take a few minutes on CPU; the preview shows **Preparing** until audio plays.
Both voice screens reuse the same cached audition phrase and show failures visibly.
