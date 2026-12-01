"""Prevent selected speakers being lost between casting, preview, and export."""
import asyncio
import base64

import pytest
from fastapi import HTTPException

from app.api import exporter, tts
from app.core.config import settings
from app.services.voice_registry import VOICES, resolve_voice


@pytest.mark.parametrize("endpoint", [tts.synthesize_speech, tts.synthesize_speech_with_timing])
def test_preview_preserves_selected_voice(monkeypatch, endpoint):
    captured = {}

    async def synthesize(text, language, style=None, rate=None, voice=None):
        captured.update(voice=voice, language=language)
        return b"selected-speaker-audio"

    monkeypatch.setattr(tts, "synthesize_local", synthesize)
    result = asyncio.run(endpoint(tts.SynthesisRequest(
        text="The new speaker reads this passage.", voice="kokoro-bm_george", language="en"
    ), settings.SESSION_TOKEN))
    assert captured == {"voice": "kokoro-bm_george", "language": "en"}
    if isinstance(result, tts.TimedSynthesisResponse):
        assert base64.b64decode(result.audio_base64) == b"selected-speaker-audio"
    else:
        assert result.body == b"selected-speaker-audio"


def test_stream_preserves_selected_voice(monkeypatch):
    captured = {}

    async def synthesize(text, language, style=None, rate=None, voice=None):
        captured["voice"] = voice
        return b"stream-audio"

    monkeypatch.setattr(tts, "synthesize_local", synthesize)
    result = asyncio.run(tts.stream_speech(
        "A passage to read.", "en", "kokoro-af_heart", None, settings.SESSION_TOKEN
    ))
    assert captured["voice"] == "kokoro-af_heart"
    assert result.body == b"stream-audio"


@pytest.mark.parametrize("is_story", [False, True])
def test_export_preserves_selected_voice_and_language(monkeypatch, is_story):
    captured = {}

    async def synthesize(text, language, style=None, rate=None, voice=None):
        captured.update(voice=voice, language=language, rate=rate)
        raise RuntimeError("Deliberately stop before encoding")

    monkeypatch.setattr(exporter, "synthesize_local", synthesize)
    with pytest.raises(HTTPException) as error:
        asyncio.run(exporter._synthesize_single_line({
            "text": "Une nouvelle aventure commence.", "language": "fr",
            "voice": "kokoro-ff_siwis", "rateOffset": "-7%",
        }, "en", is_story=is_story))
    assert error.value.status_code == 502
    assert captured == {"voice": "kokoro-ff_siwis", "language": "fr", "rate": "-7%"}


@pytest.mark.parametrize("voice,language", [
    ("nonexistent", "en"), ("kokoro-af_heart", "ar"), (None, "de"),
])
def test_unavailable_voice_is_rejected_instead_of_using_same_narrator(voice, language):
    with pytest.raises(HTTPException) as error:
        resolve_voice(voice, language)
    assert error.value.status_code == 422


def test_catalog_has_distinct_speaker_ids_and_french_default():
    speakers = [v["speaker"] for v in VOICES if v["engine"] == "kokoro"]
    assert len(speakers) == len(set(speakers)) == 12
    assert resolve_voice(None, "fr")["speaker"] == "ff_siwis"
