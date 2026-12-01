"""Persistent offline model worker. Only JSON jobs on stdin, JSON results on stdout."""
import json
import os
import sys
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["TOKENIZERS_PARALLELISM"] = "false"
root = Path(__file__).resolve().parents[2]
os.environ["PKUSEG_HOME"] = str(root / "storage/models/chatterbox/pkuseg")

import soundfile as sf
import torch
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

torch.set_num_threads(min(8, os.cpu_count() or 4))
model = ChatterboxMultilingualTTS.from_local(root / "storage/models/chatterbox", device="cpu")
default_conditions = model.conds
conditions = {}
print("STORYFORGE_READY", flush=True)
for raw in sys.stdin:
    try:
        job = json.loads(raw)
        reference = job.get("reference")
        if reference:
            reference_path = (root / "storage/voice-references" / reference).resolve()
            if reference_path.parent != (root / "storage/voice-references").resolve():
                raise ValueError("Invalid voice reference")
            condition_key = (reference, job.get("exaggeration", 0.35))
            if condition_key not in conditions:
                model.prepare_conditionals(str(reference_path), exaggeration=condition_key[1])
                conditions[condition_key] = model.conds
            model.conds = conditions[condition_key]
        else:
            model.conds = default_conditions
        torch.manual_seed(42)
        wav = model.generate(
            job["text"], language_id=job["language"],
            exaggeration=job.get("exaggeration", 0.35), cfg_weight=0.4,
        )
        sf.write(job["output"], wav.squeeze(0).numpy(), model.sr, subtype="PCM_16")
        result = {"ok": True}
    except Exception as exc:
        result = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
    print("STORYFORGE_RESULT " + json.dumps(result), flush=True)
