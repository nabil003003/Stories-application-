"""Install versioned Kokoro model assets; run using the isolated Kokoro environment."""
import hashlib
import importlib.metadata
import json
import os
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DESTINATION = ROOT / "apps/backend/storage/models/kokoro"
RELEASE = "https://api.github.com/repos/thewh1teagle/kokoro-onnx/releases/tags/model-files-v1.0"


def fetch(url: str):
    return urllib.request.urlopen(
        urllib.request.Request(url, headers={"User-Agent": "StoryForge-Voice-Installer"}),
        timeout=120,
    )


def main() -> None:
    DESTINATION.mkdir(parents=True, exist_ok=True)
    with fetch(RELEASE) as response:
        release = json.load(response)
    assets = {asset["name"]: asset for asset in release["assets"]}
    files = []
    for name in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
        asset = assets[name]
        destination = DESTINATION / name
        expected_digest = asset.get("digest")
        if not destination.exists() or destination.stat().st_size != asset["size"]:
            temporary = destination.with_suffix(destination.suffix + ".download")
            print(f"Downloading {name}: {asset['size'] / 1_000_000:.1f} MB", flush=True)
            with fetch(asset["browser_download_url"]) as response, temporary.open("wb") as output:
                while block := response.read(1024 * 1024):
                    output.write(block)
                output.flush()
                os.fsync(output.fileno())
            if temporary.stat().st_size != asset["size"]:
                raise RuntimeError(f"Incomplete download: {name}")
            digest = hashlib.sha256(temporary.read_bytes()).hexdigest()
            if expected_digest and expected_digest != f"sha256:{digest}":
                raise RuntimeError(f"Checksum mismatch: {name}")
            temporary.replace(destination)
        digest = hashlib.sha256(destination.read_bytes()).hexdigest()
        if expected_digest and expected_digest != f"sha256:{digest}":
            raise RuntimeError(f"Checksum mismatch: {name}")
        files.append({"name": name, "sha256": digest, "size": asset["size"],
                      "source_url": asset["browser_download_url"]})
        print(f"Verified {name}: {digest}", flush=True)
    for name, url in {
        "MODEL-LICENSE.txt": "https://www.apache.org/licenses/LICENSE-2.0.txt",
    }.items():
        with fetch(url) as response:
            (DESTINATION / name).write_bytes(response.read())
    distribution = importlib.metadata.distribution("kokoro-onnx")
    license_file = next(file for file in distribution.files or [] if file.name == "LICENSE")
    (DESTINATION / "RUNTIME-LICENSE.txt").write_bytes(distribution.locate_file(license_file).read_bytes())
    manifest = {"engine": "kokoro-onnx==0.4.9", "release": RELEASE, "files": files,
                "license": "Apache-2.0", "author": "hexgrad; ONNX export by thewh1teagle",
                "source_url": "https://huggingface.co/hexgrad/Kokoro-82M",
                "commercial_ok": True, "redistribution": "Allowed with Apache-2.0 notices"}
    temporary_manifest = DESTINATION / "manifest.json.tmp"
    temporary_manifest.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    temporary_manifest.replace(DESTINATION / "manifest.json")
    print("Distinct offline voices installed.", flush=True)


if __name__ == "__main__":
    main()
