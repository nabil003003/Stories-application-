"""Prepare licensed synthetic speaker references for Chatterbox Arabic speech."""
import asyncio
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "apps/backend"))

import imageio_ffmpeg
from app.services.local_speech import shutdown_voice_worker, synthesize_local


async def main() -> None:
    destination = ROOT / "apps/backend/storage/voice-references"
    destination.mkdir(parents=True, exist_ok=True)
    manifest = []
    try:
        for speaker in ("af_heart", "af_bella", "am_michael"):
            text = ("At the edge of the quiet forest, a new journey was about to begin. "
                    "The morning light filled the valley, and every traveller had a different story to tell.")
            data = await synthesize_local(text, "en", voice=f"kokoro-{speaker}")
            path = destination / f"{speaker}.wav"
            temporary = path.with_suffix(".tmp.wav")
            await asyncio.to_thread(subprocess.run,
                [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-i", "pipe:0", "-ar", "24000",
                 "-ac", "1", str(temporary)], input=data, capture_output=True, check=True)
            temporary.replace(path)
            manifest.append({"file": path.name, "speaker": speaker,
                "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                "source_url": "https://huggingface.co/hexgrad/Kokoro-82M",
                "author": "hexgrad; reference synthesized locally with Kokoro v1.0",
                "license": "Apache-2.0", "commercial_ok": True,
                "description": "Synthetic reference used for cross-language Arabic synthesis; not a human recording."})
            print(f"Prepared Arabic speaker reference: {speaker}", flush=True)
        (destination / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    finally:
        await shutdown_voice_worker()


if __name__ == "__main__":
    asyncio.run(main())
