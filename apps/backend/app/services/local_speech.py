"""One local speech worker, shared by audition, narration and exported audio."""
import asyncio
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path

import imageio_ffmpeg
from fastapi import HTTPException
from app.services.voice_registry import require_installed, resolve_voice, worker_python

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "storage/voice-cache"
_lock = asyncio.Lock()
_worker: subprocess.Popen[bytes] | None = None
_log = None
_worker_engine: str | None = None


def clean_spoken_text(text: str) -> str:
    # Instructions belong to the visual track, never to spoken narration.
    text = re.sub(r"\([^)]*\)|\[[^\]]*\]", "", text)
    return re.sub(r"\s+", " ", text).strip()


async def _read_marker(marker: str, timeout: float = 900) -> str:
    assert _worker and _worker.stdout
    worker = _worker
    def read() -> str:
        assert worker.stdout
        while True:
            raw = worker.stdout.readline()
            if not raw:
                raise RuntimeError("The local narration worker exited. See storage/voice-worker.log.")
            line: str = raw.decode("utf-8", errors="replace").strip()
            if line.startswith(marker):
                return line[len(marker):]
    return await asyncio.wait_for(asyncio.to_thread(read), timeout=timeout)


async def _start_worker(engine: str = "chatterbox") -> None:
    global _worker, _log, _worker_engine
    if _worker and _worker.poll() is None and _worker_engine == engine:
        return
    await shutdown_voice_worker()
    script = "kokoro_voice_worker.py" if engine == "kokoro" else "local_voice_worker.py"
    python = worker_python(engine)
    CACHE.mkdir(parents=True, exist_ok=True)
    _log = (ROOT / "storage/voice-worker.log").open("a", encoding="utf-8")
    _worker = subprocess.Popen(
        [str(python), "-u", str(Path(__file__).with_name(script))],
        cwd=str(ROOT), stdin=subprocess.PIPE, stdout=subprocess.PIPE,
        stderr=_log, env={**os.environ, "PYTHONIOENCODING": "utf-8"},
        creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
    )
    _worker_engine = engine
    await _read_marker("STORYFORGE_READY", 180)


async def synthesize_local(text: str, language: str, style: str | None = None,
                           rate: str | None = None, voice: str | None = None) -> bytes:
    text = clean_spoken_text(text)
    if not text:
        raise HTTPException(400, "Add spoken text before generating a voice.")
    selected_voice = resolve_voice(voice, language)
    require_installed(selected_voice)
    exaggeration = 0.5 if style in {"Dramatic", "Urgent", "HeatedArgument"} else 0.35
    speed = 1.0
    if rate:
        try:
            speed = max(0.85, min(1.15, 1 + float(rate.rstrip("%")) / 100))
        except ValueError:
            pass
    key = hashlib.sha256(json.dumps(["local-voices-v3", selected_voice["id"], language, text,
                                     exaggeration, speed], ensure_ascii=False).encode()).hexdigest()
    CACHE.mkdir(parents=True, exist_ok=True)
    output = CACHE / f"{key}.mp3"
    if output.exists():
        return output.read_bytes()
    async with _lock:
        if output.exists():
            return output.read_bytes()
        try:
            await _start_worker(selected_voice["engine"])
            assert _worker and _worker.stdin
            # Keep passages short enough to prevent model repetition on long prose.
            chunks = []
            buffer = ""
            for sentence in re.split(r"(?<=[.!?؟؛])\s+", text):
                for word in sentence.split():
                    if len(buffer) + len(word) > 220:
                        chunks.append(buffer.strip())
                        buffer = ""
                    buffer += word + " "
                if len(buffer) > 100:
                    chunks.append(buffer.strip())
                    buffer = ""
            if buffer.strip():
                chunks.append(buffer.strip())
            paths = []
            for index, chunk in enumerate(chunks):
                wav = CACHE / f"{key}-{index}.wav"
                job = {"text": chunk, "language": language, "exaggeration": exaggeration,
                       "output": str(wav), "speaker": selected_voice["speaker"],
                       "locale": selected_voice["locale"], "reference": selected_voice.get("reference")}
                _worker.stdin.write((json.dumps(job, ensure_ascii=False) + "\n").encode())
                _worker.stdin.flush()
                result = json.loads(await _read_marker("STORYFORGE_RESULT "))
                if not result["ok"]:
                    raise RuntimeError(result["error"])
                paths.append(wav)
            import io
            from pydub import AudioSegment
            audio = AudioSegment.empty()
            for index, wav in enumerate(paths):
                if index:
                    audio += AudioSegment.silent(duration=150)
                audio += AudioSegment.from_wav(wav)
            wav_bytes = io.BytesIO()
            audio.export(wav_bytes, format="wav")
            temporary = output.with_suffix(".tmp.mp3")
            command = [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-i", "pipe:0",
                       "-af", f"atempo={speed},alimiter=limit=0.95", "-ar", "48000",
                       "-b:a", "192k", str(temporary)]
            converted = await asyncio.to_thread(subprocess.run, command, input=wav_bytes.getvalue(), capture_output=True)
            if converted.returncode:
                raise RuntimeError("Could not encode local narration audio.")
            temporary.replace(output)
            for wav in paths:
                wav.unlink(missing_ok=True)
            return output.read_bytes()
        except HTTPException:
            raise
        except Exception as exc:
            await shutdown_voice_worker()
            raise HTTPException(503, "Local voice generation failed. See storage/voice-worker.log and retry.") from exc


async def shutdown_voice_worker() -> None:
    global _worker, _log, _worker_engine
    if _worker and _worker.poll() is None:
        _worker.kill()
        await asyncio.to_thread(_worker.wait)
    _worker = None
    _worker_engine = None
    if _log:
        _log.close()
        _log = None
