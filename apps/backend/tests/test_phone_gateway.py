import json
from pathlib import Path

import httpx
from fastapi.testclient import TestClient

from app.phone_gateway import COOKIE_NAME, create_phone_app

ORIGIN = "https://phone.example"
ORIGIN_HEADERS = {"Origin": ORIGIN}


def test_phone_gateway_pairs_and_proxies_without_publishing_runtime(tmp_path: Path) -> None:
    files = tmp_path / "dist"
    files.mkdir()
    (files / "assets").mkdir()
    (files / "index.html").write_text("<main>StoryForge</main>")
    (files / "runtime.json").write_text("private")
    runtime = tmp_path / "runtime.json"
    runtime.write_text(json.dumps({"port": 8000, "token": "desktop-secret"}))
    requests: list[httpx.Request] = []

    async def backend(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        if request.url.path == "/api/health":
            return httpx.Response(200)
        if request.url.path == "/api/projects":
            assert await request.aread() == b'{"title":"New story"}'
            return httpx.Response(201, stream=httpx.ByteStream(b"{}"))
        return httpx.Response(
            206,
            headers={"Content-Range": "bytes 0-1/10", "X-Export-Id": "export-1"},
            stream=httpx.ByteStream(b"mp"),
        )

    app = create_phone_app(files, runtime, "pairing-code", transport=httpx.MockTransport(backend))
    with TestClient(app, base_url=ORIGIN) as client:
        assert client.get("/").text == "<main>StoryForge</main>"
        assert client.get("/runtime.json").status_code == 404
        assert client.get("/assets/%2e%2e/runtime.json").status_code == 404
        assert (
            client.get(
                "/api/projects", headers={"Authorization": "Bearer desktop-secret"}
            ).status_code
            == 401
        )
        assert client.post("/phone/pair", json={"code": "pairing-code"}).status_code == 403
        assert (
            client.post("/phone/pair", headers=ORIGIN_HEADERS, json={"code": "wrong"}).status_code
            == 401
        )

        paired = client.post("/phone/pair", headers=ORIGIN_HEADERS, json={"code": "pairing-code"})
        assert paired.status_code == 204
        assert all(
            flag in paired.headers["set-cookie"]
            for flag in (COOKIE_NAME, "Secure", "HttpOnly", "SameSite=strict")
        )
        assert client.get("/phone/session").status_code == 204
        assert client.post("/api/projects", json={"title": "New story"}).status_code == 403
        assert client.post("/api/exporter/open-folder", headers=ORIGIN_HEADERS).status_code == 404
        created = client.post(
            "/api/projects", headers=ORIGIN_HEADERS, content=b'{"title":"New story"}'
        )
        assert created.status_code == 201
        assert requests[-1].headers["authorization"] == "Bearer desktop-secret"

        clip = client.get("/api/media/local/clip", headers={"Range": "bytes=0-1"})
        assert clip.status_code == 206
        assert clip.content == b"mp"
        assert clip.headers["content-range"] == "bytes 0-1/10"
        assert clip.headers["x-export-id"] == "export-1"
        assert clip.headers["cache-control"] == "no-store"
        assert requests[-1].headers["range"] == "bytes=0-1"
        assert all(request.url.host == "127.0.0.1" for request in requests)

        runtime.unlink()
        assert client.get("/phone/session").status_code == 503
