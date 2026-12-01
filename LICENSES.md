# StoryForge Studio — Licenses & Model Disclosures

This document lists licenses, authors, sources, and usage terms for all third-party models, libraries, audio assets, and fonts bundled with StoryForge Studio.

---

## 1. AI Models

| Model | Provider / Author | Code License | Weights License | Commercial Use | Notes |
|---|---|---|---|---|---|
| **Chatterbox Multilingual** | Resemble AI | MIT | Check repository | Yes (with disclosure) | Audio carries Resemble AI's **PerTh neural watermark**. This watermark is preserved intact. |
| **Piper TTS** | Rhasspy / Michael Hansen | MIT | MIT / Open Data | Yes | ONNX runtime inference. Arabic voice `ar_JO-kareem`. |

---

## 2. Core Dependencies & Runtimes

| Component | License | Purpose |
|---|---|---|
| **Tauri 2** | MIT / Apache 2.0 | Native desktop application shell and sidecar supervisor |
| **React 18** | MIT | UI rendering engine |
| **FastAPI** | MIT | High-performance backend sidecar |
| **FFmpeg** | LGPL 2.1+ / GPL (with libx264) | Authoritative audio/video transcoding & libass burn-in |
| **SQLite** | Public Domain | Structured project metadata and job queue persistence |
| **uv** | Apache 2.0 / MIT | Hermetic Python runtime and dependency isolation |

---

## 3. Fonts

| Font Family | License | Coverage |
|---|---|---|
| **Noto Sans / Naskh Arabic** | SIL Open Font License (OFL) | Arabic, Latin, French diacritics for video subtitle burn-in |
| **Inter / System Sans** | SIL OFL | Application UI |

---

## 4. Audio Asset Library Policy
Every bundled reference audio clip, music bed, ambience track, and SFX item must include documented `license`, `source_url`, `author`, and `commercial_ok` fields in its manifest. No assets with ambiguous or unverified provenance are permitted in StoryForge Studio.


## Additional offline speaker library (2026-10-05)

- **Kokoro v1.0 model and speaker embeddings**: hexgrad, Apache-2.0.
  Source: https://huggingface.co/hexgrad/Kokoro-82M
  ONNX export: https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  Commercial use and redistribution are permitted under Apache-2.0 with required notices.
- **kokoro-onnx 0.4.9**: thewh1teagle, MIT. Runtime license copied from its installed package.
- **eSpeak NG** (phonemizer dependency): GPL-3.0-or-later; preserve its license and source obligations when distributing binaries.
- Download provenance, exact sizes, SHA-256 hashes, model license and runtime license are stored
  in `apps/backend/storage/models/kokoro/manifest.json` and adjacent license files.
- Exposed speaker IDs: af_heart, af_bella, af_nicole, af_sarah, am_fenrir, am_michael,
  am_puck, bf_emma, bf_isabella, bm_george, bm_fable, ff_siwis.
  These are synthetic model speakers, not claims of a particular actor or character's identity.


## Arabic synthetic speaker references (2026-10-05)

Heart, Bella, and Michael Arabic variants condition Chatterbox on locally generated
Kokoro speech, using its Apache-2.0 speaker assets. No person's recording was downloaded
or cloned. Per-reference provenance and SHA-256 hashes are stored at
`apps/backend/storage/voice-references/manifest.json`. Chatterbox's existing Perth
audio watermark remains enabled; missing `pkg_resources` was repaired with setuptools 80.9.0.
