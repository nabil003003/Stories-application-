"""Serve the Android web app and pair it with the existing loopback backend."""

import argparse
import json
import secrets
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path, PurePosixPath

import httpx
import uvicorn
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, Field

COOKIE_NAME = "storyforge_phone"
PUBLIC_FILES = {
    "index.html",
    "phone-sw.js",
    "storyforge.webmanifest",
    "phone-192.png",
    "phone-512.png",
    "phone-maskable.png",
}
PUBLIC_DIRECTORIES = {"assets", "audio", "cinematic"}
UPSTREAM_REQUEST_HEADERS = {"accept", "content-type", "range", "if-range"}
UPSTREAM_RESPONSE_HEADERS = {
    "accept-ranges",
    "content-disposition",
    "content-encoding",
    "content-length",
    "content-range",
    "content-type",
    "etag",
    "last-modified",
    "x-duration-seconds",
    "x-export-id",
}


class PairRequest(BaseModel):
    code: str = Field(min_length=1, max_length=128)


def create_phone_app(
    dist: Path,
    runtime_file: Path,
    pairing_code: str,
    *,
    transport: httpx.AsyncBaseTransport | None = None,
) -> FastAPI:
    session_key = secrets.token_urlsafe(32)
    dist = dist.resolve()

    @asynccontextmanager
    async def lifespan(instance: FastAPI) -> AsyncIterator[None]:
        async with httpx.AsyncClient(
            transport=transport, trust_env=False, timeout=httpx.Timeout(60, read=None)
        ) as client:
            instance.state.backend = client
            yield

    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)

    def require_pairing(request: Request) -> None:
        cookie = request.cookies.get(COOKIE_NAME, "")
        if not secrets.compare_digest(cookie.encode("utf-8"), session_key.encode("utf-8")):
            raise HTTPException(401, "Pair this phone with your PC.")

    def require_same_origin(request: Request) -> None:
        if request.headers.get("origin") != f"{request.url.scheme}://{request.url.netloc}":
            raise HTTPException(403, "Open StoryForge from its phone address.")

    def backend_connection() -> tuple[httpx.URL, str]:
        try:
            connection = json.loads(runtime_file.read_text(encoding="utf-8"))
            port, token = connection["port"], connection["token"]
            if (
                type(port) is not int
                or not 1 <= port <= 65535
                or not isinstance(token, str)
                or not token
            ):
                raise ValueError("Invalid runtime connection")
        except (OSError, ValueError, KeyError, TypeError) as error:
            raise HTTPException(503, "Start StoryForge Studio on your PC.") from error
        return httpx.URL(f"http://127.0.0.1:{port}"), token

    @app.post("/phone/pair", status_code=204)
    async def pair(request: Request, body: PairRequest) -> Response:
        require_same_origin(request)
        if not secrets.compare_digest(body.code.encode("utf-8"), pairing_code.encode("utf-8")):
            raise HTTPException(401, "The pairing code did not match.")
        response = Response(status_code=204, headers={"Cache-Control": "no-store"})
        response.set_cookie(
            COOKIE_NAME,
            session_key,
            httponly=True,
            secure=request.url.scheme == "https",
            samesite="strict",
            max_age=7 * 24 * 60 * 60,
        )
        return response

    @app.get("/phone/session", status_code=204)
    async def check_session(request: Request) -> Response:
        require_pairing(request)
        base_url, token = backend_connection()
        try:
            health = await request.app.state.backend.get(
                base_url.copy_with(path="/api/health"),
                headers={"Authorization": f"Bearer {token}"},
                timeout=4,
            )
        except httpx.RequestError as error:
            raise HTTPException(503, "StoryForge Studio is unavailable on your PC.") from error
        if not health.is_success:
            raise HTTPException(503, "StoryForge Studio is unavailable on your PC.")
        return Response(status_code=204, headers={"Cache-Control": "no-store"})

    @app.api_route("/api/{api_path:path}", methods=["GET", "HEAD", "POST", "PUT", "DELETE"])
    async def proxy_api(request: Request, api_path: str) -> StreamingResponse:
        require_pairing(request)
        if request.method not in {"GET", "HEAD"}:
            require_same_origin(request)

        if (
            any(part in {"", ".", ".."} for part in api_path.split("/"))
            or any(char in api_path for char in "%\\")
            or api_path.startswith("exporter/open-")
            or api_path in {"docs", "openapi.json"}
        ):
            raise HTTPException(404, "This action is unavailable on the phone.")

        base_url, desktop_token = backend_connection()
        authorization = request.headers.get("authorization", "")
        if not authorization.startswith("Bearer ") or not authorization[7:].strip():
            authorization = f"Bearer {desktop_token}"
        headers = {
            name: value
            for name, value in request.headers.items()
            if name in UPSTREAM_REQUEST_HEADERS
        }
        headers["Authorization"] = authorization
        headers["Accept-Encoding"] = "identity"

        backend: httpx.AsyncClient = request.app.state.backend
        upstream_request = backend.build_request(
            request.method,
            base_url.copy_with(path=f"/api/{api_path}", query=request.scope["query_string"]),
            headers=headers,
            content=request.stream() if request.method not in {"GET", "HEAD"} else None,
        )
        try:
            upstream = await backend.send(upstream_request, stream=True)
        except httpx.RequestError as error:
            raise HTTPException(503, "StoryForge Studio is unavailable on your PC.") from error

        async def stream_body() -> AsyncIterator[bytes]:
            try:
                async for chunk in upstream.aiter_raw():
                    yield chunk
            finally:
                await upstream.aclose()

        response_headers = {
            name: value
            for name, value in upstream.headers.items()
            if name in UPSTREAM_RESPONSE_HEADERS
        }
        response_headers["Cache-Control"] = "no-store"
        response_headers["X-Content-Type-Options"] = "nosniff"
        return StreamingResponse(
            stream_body(), status_code=upstream.status_code, headers=response_headers
        )

    @app.api_route("/{asset:path}", methods=["GET", "HEAD"])
    async def serve_app(asset: str) -> FileResponse:
        name = asset or "index.html"
        asset_path = PurePosixPath(name)
        target = (dist / name).resolve()
        if (
            ".." in asset_path.parts
            or "\\" in name
            or not (
                name in PUBLIC_FILES
                or (asset_path.parts and asset_path.parts[0] in PUBLIC_DIRECTORIES)
            )
            or not target.is_relative_to(dist)
            or not target.is_file()
        ):
            raise HTTPException(404, "File not found.")
        cache_control = (
            "public, max-age=31536000, immutable" if name.startswith("assets/") else "no-cache"
        )
        return FileResponse(
            target,
            media_type="application/manifest+json" if name.endswith(".webmanifest") else None,
            headers={
                "Cache-Control": cache_control,
                "Referrer-Policy": "no-referrer",
                "X-Content-Type-Options": "nosniff",
                "X-Frame-Options": "DENY",
            },
        )

    return app


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--cert", help="Certificate or full chain trusted by the phone")
    parser.add_argument("--key", help="Private key for the certificate")
    options = parser.parse_args()
    if bool(options.cert) != bool(options.key):
        parser.error("--cert and --key must be supplied together.")
    if options.host not in {"127.0.0.1", "::1"} and not options.cert:
        parser.error("Supply a TLS certificate for a non-loopback address.")

    backend_dir = Path(__file__).resolve().parents[1]
    dist = backend_dir.parent / "desktop" / "dist-phone"
    if not (dist / "index.html").is_file():
        parser.error("Build the phone app with pnpm build:phone from the repository root.")

    pairing_code = secrets.token_urlsafe(16)
    print(f"StoryForge phone pairing code: {pairing_code}", flush=True)
    uvicorn.run(
        create_phone_app(dist, backend_dir / "runtime.json", pairing_code),
        host=options.host,
        port=options.port,
        ssl_certfile=options.cert,
        ssl_keyfile=options.key,
        forwarded_allow_ips="127.0.0.1,::1",
        access_log=False,
    )


if __name__ == "__main__":
    main()
