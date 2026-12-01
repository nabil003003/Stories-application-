"""Generate every new voice through the backend, check audio, and warm auditions."""
import asyncio
import hashlib
import io
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "apps/backend"))

import imageio_ffmpeg
from app.services.local_speech import shutdown_voice_worker, synthesize_local
from app.services.voice_registry import VOICES
from pydub import AudioSegment

AudioSegment.converter = imageio_ffmpeg.get_ffmpeg_exe()


async def main() -> None:
    destination = ROOT / "apps/backend/storage/voice-previews"
    destination.mkdir(parents=True, exist_ok=True)
    results = []
    try:
        for voice in VOICES:
            selected_ids = sys.argv[1:]
            if selected_ids and voice["id"] not in selected_ids:
                continue
            if not selected_ids and voice["engine"] != "kokoro":
                continue
            data = await synthesize_local(voice["samplePhrase"], voice["lang"], voice=voice["id"])
            decoded = await asyncio.to_thread(subprocess.run,
                [imageio_ffmpeg.get_ffmpeg_exe(), "-i", "pipe:0", "-f", "wav", "pipe:1"],
                input=data, capture_output=True, check=True,
            )
            clip = AudioSegment.from_wav(io.BytesIO(decoded.stdout))
            assert len(clip) > 1500, f"Short audio: {voice['name']}"
            assert clip.rms > 50, f"Silent audio: {voice['name']}"
            (destination / f"{voice['id']}.mp3").write_bytes(data)
            result = {"id": voice["id"], "name": voice["name"], "duration_ms": len(clip),
                      "rms": clip.rms, "sha256": hashlib.sha256(data).hexdigest()}
            results.append(result)
            print(json.dumps(result), flush=True)
        assert len({item["sha256"] for item in results}) == len(results)
        report = destination / "verification.json"
        previous = json.loads(report.read_text(encoding="utf-8")) if report.exists() else []
        by_id = {item["id"]: item for item in previous + results}
        report.write_text(json.dumps(list(by_id.values()), indent=2), encoding="utf-8")
    finally:
        await shutdown_voice_worker()


if __name__ == "__main__":
    asyncio.run(main())
