"""Shared voice identities used by the UI and offline synthesis workers."""
import json
import os
from pathlib import Path

from fastapi import HTTPException

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT.parents[1] / "packages/shared-types/voice-catalog.json"
VOICES: list[dict[str, str]] = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
VOICE_BY_ID = {voice["id"]: voice for voice in VOICES}
DEFAULT_VOICES = {"en": "local-en-narrator", "ar": "local-ar-narrator", "fr": "kokoro-ff_siwis"}


def worker_python(engine: str) -> Path:
    environment = ".venv-kokoro" if engine == "kokoro" else ".venv-voices"
    executable = "Scripts/python.exe" if os.name == "nt" else "bin/python"
    return ROOT / environment / executable


def resolve_voice(voice_id: str | None, language: str) -> dict[str, str]:
    if language not in DEFAULT_VOICES:
        raise HTTPException(422, "Choose English, Arabic, or French for local speech.")
    voice_id = voice_id or DEFAULT_VOICES[language]
    voice = VOICE_BY_ID.get(voice_id)
    if voice is None:
        raise HTTPException(422, "This voice is not installed. Select a voice from the voice library.")
    if voice["lang"] != language:
        raise HTTPException(422, f"{voice['name']} supports {voice['lang']}. Select a matching voice or language.")
    return voice


def require_installed(voice: dict[str, str]) -> None:
    engine = voice["engine"]
    filenames = ("kokoro-v1.0.onnx", "voices-v1.0.bin") if engine == "kokoro" else ("manifest.json",)
    if not worker_python(engine).is_file() or not all(
        (ROOT / "storage/models" / engine / name).is_file() for name in filenames
    ):
        raise HTTPException(503, f"{voice['name']} is not installed. Run the voice setup instructions in README.md.")
    if voice.get("reference") and not (ROOT / "storage/voice-references" / voice["reference"]).is_file():
        raise HTTPException(503, "Arabic speaker references are missing. Run scripts/setup_arabic_voices.py.")
