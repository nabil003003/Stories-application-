# StoryForge Studio — Current State (`STATE.md`)

**Current Milestone:** Milestone 0 — Plan & Skeleton  
**Status:** Verification Ready (Golden Invariant Passed)  
**Last Updated:** 2026-09-18

---

## 1. What Works
- [x] Agent contract specification established (`AGENT.md`, `storyforge-agent-prompt.md`)
- [x] High-level architectural specification defined (`ARCHITECTURE.md`)
- [x] Architecture Decision Records pre-seeded with ADR-001 through ADR-010 (`DECISIONS.md`)
- [x] Technical risk register pre-seeded (`RISKS.md`)
- [x] Root licenses and model watermark disclosures documented (`LICENSES.md`)
- [x] Local toolchains verified & operational:
  - Node.js `v20.20.0`
  - pnpm `v12.4.2`
  - Rust & Cargo `v1.98.1`
  - Python `v3.11.16` isolated hermetically via `uv` `v0.12.16`
- [x] Monorepo workspace skeleton operational:
  - `apps/desktop` (React 18 + Vite + Tailwind CSS + Lucide + Zustand)
  - `apps/backend` (FastAPI + Python 3.11 sidecar with full module architecture)
  - `packages/shared-types` (Strict TypeScript interfaces synchronized with backend Pydantic models)
  - `packages/story-schema` (Core story & project schema types)
  - `src-tauri` (Tauri 2 Rust shell with sidecar lifecycle supervisor & token IPC bridge)
- [x] Backend sidecar security & diagnostics:
  - Dynamic localhost port binding
  - Cryptographic 32-byte Bearer token authentication middleware
  - `GET /api/health` endpoint returning live host telemetry: OS, CPU model & cores, RAM total/available, GPU/VRAM/CUDA, and Disk space
  - 100% passing unit tests (`test_health.py`)
- [x] Complete Golden Invariant Passing:
  - `pnpm -r typecheck` -> Clean
  - `pnpm -r lint` -> Clean
  - `uv run pytest` -> Green (3 passed)
  - `uv run ruff check .` -> Clean (All checks passed)
  - `uv run mypy app` -> Clean (0 errors across 18 source files)
  - `pnpm --filter desktop build` -> Clean (Built in 18.1s)
  - `cargo check` in `src-tauri` -> Clean (Built in 1.17s)

---

## 2. What's Stubbed
- [ ] Milestone 1: Project CRUD & `.storyforge` directory bundle
- [ ] Milestone 1: SQLite with Alembic migrations
- [ ] Milestone 1: Undo/redo command stack with journal recovery

---

## 3. What's Broken / Blocked
- None. All Milestone 0 requirements satisfied.

---

## 4. Next 3 Tasks (Milestone 1 — Project Foundation)
1. Implement `.storyforge` directory bundle layout and project manifest schema (`project.json`).
2. Initialize SQLite project database with Alembic migration pipeline.
3. Build the Undo/Redo command stack and crash recovery journal.

---

## 5. Verification Recipe (Milestone 0)
1. Ensure toolchain in PATH (Node, pnpm, uv, cargo).
2. Run backend test suite:
   ```powershell
   cd apps/backend; uv run pytest; uv run ruff check .; uv run mypy app
   ```
3. Run workspace typecheck:
   ```powershell
   pnpm -r typecheck
   ```
4. Launch the application:
   ```powershell
   pnpm tauri dev
   ```
5. Observe desktop window titled **StoryForge Studio** displaying the high-contrast DAW UI shell, header with `LOCAL` badge, and live hardware diagnostics matching the host machine.


## Offline voice expansion - 2026-10-05

- Installed 12 distinct Kokoro speakers (11 English, 1 French), alongside the two existing Chatterbox entries; 14 voices reported by the running API.
- Fixed ignored voice selection in standard preview, timed preview, streaming and export; cache keys include speaker identity. Fixed project restoration resetting valid voices to the default narrator.
- Generated 12 distinct, non-silent MP3 auditions. Samples and measured durations/hashes: `apps/backend/storage/voice-previews/verification.json`.
- Validation: 9 targeted backend tests pass; voice-selection store regression passes; frontend TypeScript check passes.
- Full existing backend suite: 17 passed, 10 failed, 1 sandbox temp-directory error. Failures involve media expectations and obsolete Edge-TTS mocks; not a clean full-suite result.
- Manual check: open Cast, audition Heart, Michael, George, and Siwis; assign two English characters different voices, reopen the project, preview and export to confirm their selected voices persist.


## Voice playback repair and Arabic expansion - 2026-10-05

- Fixed missing Perth dependency while preserving audio watermarking. Prepared local tokenizer cache.
- Voices library previously hid synthesis failures, disabled cancellation, and used different uncached phrases. It now shares cached catalog auditions, distinguishes preparation/playback, allows stopping, and displays errors.
- Added Heart - Arabic, Bella - Arabic, and Michael - Arabic. Four Arabic choices, seventeen total; all generated non-silent samples with different output hashes.
- Added real-browser coverage for Listen and Audition buttons, advancing audio, stop, and visible error behavior. Targeted backend voice tests, frontend type check and voice persistence regression pass.
- Verify manually: refresh, open Voice Audition, filter Arabic, and audition all four choices. Existing broader media/legacy-test issues recorded above remain outside this repair.

## Android phone edition

- The phone build shares the React editor and uses a separate, paired gateway to the Windows backend. Chrome can install the phone build, and the editor and current draft are available offline after the first successful load.
- The phone layout includes bottom navigation, touch controls, a compact video preview, and a PC connection indicator. Voice generation, project storage, and rendering run on the paired PC.
- Verification covered the production build, TypeScript, gateway tests, and a Chromium Pixel 7 profile. The browser check covered pairing, project creation and saves, cached voice playback, video range requests, offline edits, and saving after reconnecting.
- Follow the Android setup in `README.web.md` to verify installation and downloads on a physical device.

## Hosted Android beta

- Added a responsive studio with original Mountain Gate artwork, invite-only accounts, private saved stories, English, Arabic and French narration, and download history.
- Short stories can render to 720p vertical or landscape MP4 on the server. Renders use the built-in scene or an optional private image and can finish while the browser is closed.
- Targeted tests cover session protection, account isolation, image validation, background processing, and restricted MP4 downloads. The local browser preview exercises the actual voice and FFmpeg engines.
- The repository includes a Linux Dockerfile and a Render Blueprint. A live service and a physical Android install require verification after deployment.
- Open the hosted beta preview from the instructions in `README.web.md`, create an invited account, save a story, and render it. A ready export should download as an MP4.
