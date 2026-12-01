"""Download the pinned, free Chatterbox multilingual model into project storage."""
import json
import os
from pathlib import Path

from huggingface_hub import HfApi, snapshot_download

root = Path(__file__).resolve().parents[1]
destination = root / "apps/backend/storage/models/chatterbox"
os.environ["PKUSEG_HOME"] = str(destination / "pkuseg")
# Chatterbox initializes this tokenizer even for English and Arabic.
from spacy_pkuseg import pkuseg
from perth.perth_net.perth_net_implicit.perth_watermarker import PerthImplicitWatermarker

if not callable(PerthImplicitWatermarker):
    raise RuntimeError("Install scripts/requirements-chatterbox-repair.txt in the voice environment.")
pkuseg()
files = ["ve.pt", "t3_mtl23ls_v2.safetensors", "s3gen.pt",
         "grapheme_mtl_merged_expanded_v1.json", "conds.pt", "Cangjie5_TC.json"]
revision = HfApi().model_info("ResembleAI/chatterbox").sha
print(f"Downloading Chatterbox multilingual ({revision})", flush=True)
snapshot_download("ResembleAI/chatterbox", revision=revision, local_dir=destination,
                  allow_patterns=files, max_workers=3)
(destination / "manifest.json").write_text(json.dumps({
    "repository": "ResembleAI/chatterbox", "revision": revision,
    "files": files, "engine": "chatterbox-tts==0.1.7",
}, indent=2), encoding="utf-8")
print("Local English and Arabic voice model downloaded.", flush=True)
