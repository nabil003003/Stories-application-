"""Persistent offline Kokoro worker in its own dependency environment."""
import json
import sys
from pathlib import Path

import onnxruntime as ort
import soundfile as sf
from kokoro_onnx import Kokoro

root = Path(__file__).resolve().parents[2]
directory = root / "storage/models/kokoro"
options = ort.SessionOptions()
options.intra_op_num_threads = 4
options.inter_op_num_threads = 1
session = ort.InferenceSession(str(directory / "kokoro-v1.0.onnx"), sess_options=options,
                              providers=["CPUExecutionProvider"])
model = Kokoro.from_session(session, str(directory / "voices-v1.0.bin"))
print("STORYFORGE_READY", flush=True)
for raw in sys.stdin:
    try:
        job = json.loads(raw)
        samples, sample_rate = model.create(job["text"], voice=job["speaker"],
                                            lang=job["locale"], speed=1.0)
        sf.write(job["output"], samples, sample_rate, subtype="PCM_16")
        result = {"ok": True}
    except Exception as exc:
        result = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
    print("STORYFORGE_RESULT " + json.dumps(result), flush=True)
