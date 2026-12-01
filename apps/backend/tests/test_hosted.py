import io
import time
from pathlib import Path

from fastapi.responses import FileResponse
from fastapi.testclient import TestClient
from PIL import Image

from app import hosted
from app.core import database


def test_private_workspace_and_background_download(tmp_path: Path, monkeypatch) -> None:
    origin = "https://studio.example"
    invite = "private-test-invite-90"
    headers = {"Origin": origin}
    dist = tmp_path / "web"
    assets = dist / "assets"
    assets.mkdir(parents=True)
    artwork = assets / "storyforge-portal-test.webp"
    artwork.write_bytes(b"test illustration")
    (dist / "index.html").write_text("StoryForge Studio")
    monkeypatch.setenv("STORYFORGE_HOSTED", "1")
    monkeypatch.setattr(database, "DB_PATH", tmp_path / "hosted.sqlite")
    monkeypatch.setattr(hosted, "EXPORTS_DIR", tmp_path)

    async def render(project_id, project, lines, payload, *, stream_file):
        assert project["title"] == "Mountain Gate"
        assert lines[0]["text"] == "The gate opened."
        assert payload.clip_ids
        image = Path(payload.clip_ids[0])
        if payload.aspect_ratio == "9:16":
            assert image == artwork
        else:
            assert image.parent == tmp_path
            assert image.name.startswith("render-input-")
            with Image.open(image) as uploaded:
                assert uploaded.format == "WEBP"
                assert uploaded.size == (96, 64)
        assert stream_file
        path = tmp_path / "scene.mp4"
        path.write_bytes(b"test video")
        return FileResponse(path)

    monkeypatch.setattr(hosted, "render_project_video", render)
    service = hosted.create_hosted_app(dist, origin, invite)

    def sign_up(client: TestClient, username: str):
        return client.post("/api/account/register", headers=headers, json={
            "email": f"{username}@example.test", "username": username,
            "password": "owned-by-test-user", "invite": invite,
        })

    def await_ready(client: TestClient, job_id: str):
        deadline = time.monotonic() + 3
        while time.monotonic() < deadline:
            job = next(job for job in client.get("/api/exports").json() if job["id"] == job_id)
            if job["status"] not in {"queued", "rendering"}:
                assert job["status"] == "ready", job
                return
            time.sleep(0.02)
        raise AssertionError("The background render did not complete.")

    with TestClient(service, base_url=origin) as owner:
        visitor = TestClient(service, base_url=origin)
        assert owner.get("/").status_code == 200
        assert owner.get("/api/stories", headers={"Authorization": "Bearer auto-session-token"}).status_code == 401
        assert owner.post("/api/account/register", json={}).status_code == 403
        session = sign_up(owner, "first")
        assert session.status_code == 201
        assert session.headers["set-cookie"].count("Secure") == 1
        assert "HttpOnly" in session.headers["set-cookie"]
        assert "token" not in session.json()
        assert sign_up(visitor, "second").status_code == 201
        saved = owner.post("/api/stories", headers=headers, json={
            "title": "Mountain Gate", "text": "The gate opened.",
            "language": "en", "voice": "kokoro-af_heart",
        })
        assert saved.status_code == 201
        project = saved.json()["id"]
        assert visitor.get(f"/api/stories/{project}").status_code == 404
        assert visitor.post(f"/api/stories/{project}/exports", headers=headers, json={}).status_code == 404
        queued = owner.post(f"/api/stories/{project}/exports", headers=headers, json={})
        assert queued.status_code == 202
        job_id = queued.json()["id"]
        download = f"/api/exports/{job_id}/download"
        await_ready(owner, job_id)
        assert owner.get(download).content == b"test video"
        assert owner.get(download, headers={"Range": "bytes=0-3"}).content == b"test"
        assert visitor.get("/api/exports").json() == []
        assert visitor.get(download).status_code == 404
        upload_url = f"/api/stories/{project}/exports/with-image"
        assert owner.post(upload_url, headers=headers, files={"image": ("bad.png", b"bad")}).status_code == 422
        with io.BytesIO() as image:
            Image.new("RGB", (96, 64), color="purple").save(image, format="PNG")
            upload = {"image": ("scene.png", image.getvalue(), "image/png")}
        options = {"headers": headers, "files": upload, "data": {"aspect_ratio": "16:9"}}
        assert visitor.post(upload_url, **options).status_code == 404
        custom = owner.post(upload_url, **options)
        assert custom.status_code == 202
        await_ready(owner, custom.json()["id"])
        assert not list(tmp_path.glob("render-input-*"))
        assert owner.post("/api/account/logout", headers=headers).status_code == 204
        assert owner.get(download).status_code == 401
