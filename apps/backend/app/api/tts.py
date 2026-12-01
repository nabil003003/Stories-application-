import contextlib
from typing import Annotated, Any

from app.services.local_speech import synthesize_local
from app.services.voice_registry import DEFAULT_VOICES, VOICES
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel

from app.core.security import verify_bearer_token

router = APIRouter(prefix="/tts", tags=["TTS"])

# Genuine installed local models; no celebrity aliases or pitch-shifted fake voices.
AVAILABLE_VOICES = VOICES
DEFAULT_VOICE_MAP = DEFAULT_VOICES
CHARACTER_VOICE_PROFILES: dict[str, dict[str, Any]] = {}


# Reading Style Profiles: Adapts prosody, pacing, pitch, and acoustic volume delivery
AVAILABLE_STYLES: list[dict[str, str]] = [
    {
        "id": "NaturalNarration",
        "name": "Natural Storytelling",
        "nameAr": "سرد طبيعي",
        "nameFr": "Narration naturelle",
        "icon": "",
        "description": "Close, natural reading with a light pause at punctuation.",
        "rate": "-2%",
        "pitch": "+0Hz",
        "volume": "+0%",
    },
    {
        "id": "Cinematic",
        "name": "Cinematic Narration",
        "nameAr": "ملحمي سينمائي",
        "nameFr": "Narration Cinématographique",
        "icon": "",
        "description": "Deep chest resonance, measured epic pacing, dramatic movie trailer atmosphere.",
        "rate": "-8%",
        "pitch": "-5Hz",
        "volume": "+5%",
    },
    {
        "id": "Suspense",
        "name": "Suspense & Thriller",
        "nameAr": "تشويق وغموض",
        "nameFr": "Suspense & Mystère",
        "icon": "",
        "description": "Slow, calculated cadence, hushed tone, lingering dramatic tension.",
        "rate": "-14%",
        "pitch": "-8Hz",
        "volume": "-10%",
    },
    {
        "id": "Urgent",
        "name": "Urgent & Action",
        "nameAr": "حماسي وحركي",
        "nameFr": "Action & Urgence",
        "icon": "",
        "description": "Rapid tempo, punchy inflections, high-energy forward drive.",
        "rate": "+16%",
        "pitch": "+6Hz",
        "volume": "+15%",
    },
    {
        "id": "Whisper",
        "name": "Whisper & Secret",
        "nameAr": "همس وسري",
        "nameFr": "Murmure & Confidences",
        "icon": "",
        "description": "Soft muted delivery, intimate close-mic confidential delivery.",
        "rate": "-18%",
        "pitch": "-6Hz",
        "volume": "-30%",
    },
    {
        "id": "Documentary",
        "name": "Documentary & History",
        "nameAr": "وثائقي تاريخي",
        "nameFr": "Documentaire Historique",
        "icon": "",
        "description": "Steady, articulate, authoritative gravitas with crisp punctuation.",
        "rate": "-2%",
        "pitch": "+0Hz",
        "volume": "+5%",
    },
    {
        "id": "Storybook",
        "name": "Storybook & Fairy Tale",
        "nameAr": "حكايات وأساطير",
        "nameFr": "Conte & Merveilleux",
        "icon": "",
        "description": "Playful, melodic pitch modulation, warm bedtime tale cadence.",
        "rate": "-5%",
        "pitch": "+5Hz",
        "volume": "+0%",
    },
    {
        "id": "Emotional",
        "name": "Emotional & Melancholy",
        "nameAr": "مؤثر وحزين",
        "nameFr": "Émotionnel & Tristesse",
        "icon": "",
        "description": "Slow, sorrowful lingering pacing, gentle lowered pitch.",
        "rate": "-12%",
        "pitch": "-4Hz",
        "volume": "-15%",
    },
    {
        "id": "Dramatic",
        "name": "Dramatic & Theatrical",
        "nameAr": "مسرحي وتعبيري",
        "nameFr": "Théâtral & Expressif",
        "icon": "",
        "description": "Expressive theatrical delivery with broad dynamics and emotional presence.",
        "rate": "-6%",
        "pitch": "-3Hz",
        "volume": "+10%",
    },
    {
        "id": "Radio",
        "name": "Radio & Energetic",
        "nameAr": "إذاعي وحيوي",
        "nameFr": "Dynamique & Radio",
        "icon": "",
        "description": "Crisp, fast, projected radio broadcast enthusiasm.",
        "rate": "+12%",
        "pitch": "+7Hz",
        "volume": "+12%",
    },
    {
        "id": "Calm",
        "name": "Calm & Meditative",
        "nameAr": "هادئ ومريح",
        "nameFr": "Calme & Apaisant",
        "icon": "",
        "description": "Gentle, soothing flow, peaceful cadence for reflective narration.",
        "rate": "-8%",
        "pitch": "-2Hz",
        "volume": "-5%",
    },
    {
        "id": "HeatedArgument",
        "name": "Heated Argument & Confrontation",
        "nameAr": "مواجهة حادة وتصعيد",
        "nameFr": "Confrontation & Colère",
        "icon": "",
        "description": "Fast tempo, sharp vocal projection, aggressive confrontational spikes.",
        "rate": "+18%",
        "pitch": "+10Hz",
        "volume": "+25%",
    },
    {
        "id": "DefensiveStammer",
        "name": "Defensive & Hesitant Stammer",
        "nameAr": "دفاع مرتبك وتردد",
        "nameFr": "Défense Hésitante",
        "icon": "",
        "description": "Uneven cadence, emotional hesitation, strained defensive pitch.",
        "rate": "-4%",
        "pitch": "+5Hz",
        "volume": "-2%",
    },
    {
        "id": "VulnerableHeartbreak",
        "name": "Vulnerable Heartbreak & Whisper",
        "nameAr": "انكسار عاطفي وهمس",
        "nameFr": "Vulnérabilité Émouvante",
        "icon": "",
        "description": "Quiet, suppressed grief, slow emotional admission with intimate breath.",
        "rate": "-14%",
        "pitch": "-8Hz",
        "volume": "-22%",
    },
    {
        "id": "BitterSarcasm",
        "name": "Bitter Sarcasm & Mockery",
        "nameAr": "سخرية مريرة ولاذعة",
        "nameFr": "Sarcasme Amer",
        "icon": "",
        "description": "Biting irony, elongated emphasis, cool condescending cadence.",
        "rate": "+4%",
        "pitch": "-3Hz",
        "volume": "+12%",
    },
]

STYLE_LOOKUP = {s["id"]: s for s in AVAILABLE_STYLES}


class SynthesisRequest(BaseModel):
    text: str
    language: str = "en"
    voice: str | None = None
    style: str | None = None
    rate: str | None = None
    pitch: str | None = None
    volume: str | None = None


def compute_acoustic_params(
    style_id: str | None,
    custom_rate: str | None,
    custom_pitch: str | None,
    custom_volume: str | None,
) -> tuple[str, str, str]:
    """Combines style profile with custom fine-tuning offsets."""
    _, r, p, v = resolve_voice_and_acoustics(
        None, style_id, custom_rate, custom_pitch, custom_volume
    )
    return r, p, v


def resolve_voice_and_acoustics(
    requested_voice: str | None,
    style_id: str | None,
    custom_rate: str | None = None,
    custom_pitch: str | None = None,
    custom_volume: str | None = None,
    language: str = "en",
) -> tuple[str, str, str, str]:
    """Resolves character presets and computes final acoustic parameters."""
    rate_val = 0
    pitch_val = 0
    volume_val = 0

    actual_voice = requested_voice or DEFAULT_VOICE_MAP.get(
        language.lower(),
        "ar-SA-HamedNeural" if language.lower() == "ar" else "en-US-ChristopherNeural",
    )

    # 1. Apply Character Preset if selected
    if requested_voice and requested_voice in CHARACTER_VOICE_PROFILES:
        c_prof = CHARACTER_VOICE_PROFILES[requested_voice]
        actual_voice = c_prof["base_voice"]
        rate_val += c_prof["rate_offset"]
        pitch_val += c_prof["pitch_offset"]
        volume_val += c_prof["volume_offset"]

    # 2. Apply Style Profile or Custom Offsets (avoiding double counting identical values)
    style_rate_val = 0
    style_pitch_val = 0
    style_volume_val = 0

    if style_id and style_id in STYLE_LOOKUP:
        profile = STYLE_LOOKUP[style_id]
        r_str = profile.get("rate", "0%").replace("%", "")
        style_rate_val = int(r_str) if r_str else 0
        p_str = profile.get("pitch", "0Hz").replace("Hz", "")
        style_pitch_val = int(p_str) if p_str else 0
        v_str = profile.get("volume", "0%").replace("%", "")
        style_volume_val = int(v_str) if v_str else 0

    # 3. Apply custom fine-tuning offsets (if custom offset differs from style profile, use custom)
    if custom_rate:
        with contextlib.suppress(ValueError):
            c_rate = int(custom_rate.replace("%", ""))
            rate_val += c_rate
    else:
        rate_val += style_rate_val

    if custom_pitch:
        with contextlib.suppress(ValueError):
            c_pitch = int(custom_pitch.replace("Hz", ""))
            pitch_val += c_pitch
    else:
        pitch_val += style_pitch_val

    if custom_volume:
        with contextlib.suppress(ValueError):
            c_vol = int(custom_volume.replace("%", ""))
            volume_val += c_vol
    else:
        volume_val += style_volume_val

    # Clamp ranges for natural human dialogue acting:
    # Pitch is strictly clamped between -8Hz and +8Hz so character vocal identity never distorts
    rate_val = max(-25, min(35, rate_val))
    pitch_val = max(-8, min(8, pitch_val))
    volume_val = max(-25, min(25, volume_val))

    final_rate = f"{'+' if rate_val >= 0 else ''}{rate_val}%"
    final_pitch = f"{'+' if pitch_val >= 0 else ''}{pitch_val}Hz"
    final_volume = f"{'+' if volume_val >= 0 else ''}{volume_val}%"

    return actual_voice, final_rate, final_pitch, final_volume


def preprocess_emotional_text(raw_text: str, language: str = "en") -> str:
    """Normalize text and add natural pauses for emotional drama."""
    import re
    if not raw_text:
        return ""
    # Convert ellipses into speech pause spacing
    t = re.sub(r"\.{3,}", " ... ", raw_text)
    # Add spacing around exclamation marks and question marks to induce emotional release
    t = re.sub(r"([!?]+)", r" \1 ", t)
    # Convert consecutive newlines to periods for natural speech pauses
    t = re.sub(r"[\r\n]+", " . ", t)
    # Collapse multiple consecutive spaces or tabs into a single space
    t = re.sub(r"[ \t]+", " ", t).strip()
    return t


@router.get("/voices")
async def get_voices(_token: Annotated[str, Depends(verify_bearer_token)]) -> list[dict[str, str]]:
    """Return all available studio-grade multilingual neural voices."""
    return AVAILABLE_VOICES


@router.get("/styles")
async def get_styles(_token: Annotated[str, Depends(verify_bearer_token)]) -> list[dict[str, str]]:
    """Return all available reading delivery styles with acoustic presets."""
    return AVAILABLE_STYLES


@router.post("/synthesize")
async def synthesize_speech(
    req: SynthesisRequest,
    _token: Annotated[str, Depends(verify_bearer_token)],
) -> Response:
    audio = await synthesize_local(req.text, req.language, req.style, req.rate, voice=req.voice)
    return Response(content=audio, media_type="audio/mpeg")


class WordTiming(BaseModel):
    word: str
    start_ms: int
    duration_ms: int


class TimedSynthesisResponse(BaseModel):
    audio_base64: str
    words: list[WordTiming]


@router.post("/synthesize-with-timing", response_model=TimedSynthesisResponse)
async def synthesize_speech_with_timing(
    req: SynthesisRequest,
    _token: Annotated[str, Depends(verify_bearer_token)],
) -> TimedSynthesisResponse:
    import base64
    audio = await synthesize_local(req.text, req.language, req.style, req.rate, voice=req.voice)
    # Chatterbox does not emit word alignment. Never invent exact word timestamps.
    return TimedSynthesisResponse(audio_base64=base64.b64encode(audio).decode(), words=[])


@router.get("/stream")
async def stream_speech(
    text: str = Query(...), language: str = Query("en"),
    voice: str | None = Query(None), style: str | None = Query(None),
    token: str = Query(...),
) -> Response:
    import secrets
    from app.core.config import settings
    if not secrets.compare_digest(token, settings.SESSION_TOKEN):
        raise HTTPException(401, "Unauthorized")
    audio = await synthesize_local(text, language, style, voice=voice)
    return Response(content=audio, media_type="audio/mpeg")
