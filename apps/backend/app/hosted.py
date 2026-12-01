"""Standalone, invite-only StoryForge service. Run one instance per data volume."""

from __future__ import annotations

import asyncio
import base64
import io
import json
import logging
import os
import secrets
import time
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from typing import Annotated, Any, Literal
from urllib.parse import urlsplit

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field
from starlette.middleware.base import RequestResponseEndpoint

from app.api import auth, projects
from app.api.exporter import (
    EXPORTS_DIR,
    VideoExportPayload,
    render_project_video,
    video_export_snapshot,
)
from app.core.database import get_db, init_database
from app.phone_gateway import PUBLIC_FILES
from app.services.local_speech import shutdown_voice_worker, synthesize_local
from app.services.voice_registry import VOICE_BY_ID, resolve_voice

COOKIE = "storyforge_studio"
MAX_IMAGE_BYTES = 8 * 1024 * 1024
logger = logging.getLogger(__name__)


class InviteRegistration(auth.RegisterRequest):
    password: str = Field(min_length=12, max_length=128)
    invite: str = Field(min_length=1, max_length=128)


class Story(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    text: str = Field(min_length=1, max_length=3000)
    language: Literal["en", "ar", "fr"]
    voice: str = Field(max_length=70)

    def project(self) -> projects.ProjectCreateRequest:
        resolve_voice(self.voice, self.language)
        if not self.title.strip() or not self.text.strip():
            raise HTTPException(422, "Add a title and story text.")
        parts = [part.strip() for part in self.text.splitlines() if part.strip()]
        return projects.ProjectCreateRequest(
            title=self.title.strip(), language=self.language, story_mode="story",
            lines=[
                projects.LineSchema(
                    speaker="Narrator", voice=self.voice, language=self.language,
                    text=part, mood="NaturalNarration", sequence_order=index,
                )
                for index, part in enumerate(parts)
            ],
        )


class RenderRequest(BaseModel):
    aspect_ratio: Literal["9:16", "16:9"] = "9:16"


def normalize_image(raw: bytes) -> str:
    try:
        with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"]) as source:
            if source.width * source.height > 20_000_000:
                raise HTTPException(422, "Choose an image smaller than 20 megapixels.")
            image = ImageOps.exif_transpose(source).convert("RGB")
            image.thumbnail((1920, 1920))
            with io.BytesIO() as output:
                image.save(output, format="WEBP", quality=88)
                return base64.b64encode(output.getvalue()).decode("ascii")
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError) as error:
        raise HTTPException(422, "Upload a valid JPEG, PNG, or WebP image.") from error


def session_user(request: Request) -> dict[str, Any]:
    with get_db() as conn:
        user = conn.execute(
            """SELECT u.id, u.email, u.username FROM sessions s JOIN users u ON s.user_id = u.id
               WHERE s.token = ? AND s.expires_at > ? AND u.id != 'usr-default-creator'""",
            (request.cookies.get(COOKIE, ""), time.time()),
        ).fetchone()
    if not user:
        raise HTTPException(401, "Sign in to open your workspace.")
    return dict(user)


User = Annotated[dict[str, Any], Depends(session_user)]


def claim_job() -> dict[str, Any] | None:
    with get_db() as conn:
        row = conn.execute(
            """UPDATE hosted_jobs SET status = 'rendering' WHERE id = (
               SELECT id FROM hosted_jobs WHERE status = 'queued' ORDER BY created_at LIMIT 1
            ) RETURNING id, project_id, snapshot""",
        ).fetchone()
        return dict(row) if row else None


async def render_queue(artwork: Path, wake: asyncio.Event) -> None:
    while True:
        wake.clear()
        job = await asyncio.to_thread(claim_job)
        if job is None:
            await wake.wait()
            continue
        filename = None
        error = None
        private_art = EXPORTS_DIR / f"render-input-{job['id']}.webp"
        try:
            project, lines, ratio, *images = json.loads(job["snapshot"])
            source_image = artwork
            if images and images[0]:
                private_art.write_bytes(base64.b64decode(images[0]))
                source_image = private_art
            result = await render_project_video(
                job["project_id"], project, lines,
                VideoExportPayload(clip_ids=[str(source_image.resolve())], aspect_ratio=ratio),
                stream_file=True,
            )
            if not isinstance(result, FileResponse):
                raise RuntimeError("The renderer returned no downloadable file.")
            filename = Path(result.path).name
        except Exception:
            logger.exception("StoryForge render failed for job %s", job["id"])
            error = "Render failed. Try again or contact your beta administrator."
        finally:
            private_art.unlink(missing_ok=True)
        with get_db() as conn:
            conn.execute(
                "UPDATE hosted_jobs SET status = ?, filename = ?, error = ?, snapshot = NULL WHERE id = ?",
                ("ready" if filename else "failed", filename, error, job["id"]),
            )


def create_hosted_app(dist: Path, public_origin: str, invite: str) -> FastAPI:
    origin = urlsplit(public_origin)
    loopback = origin.hostname in {"localhost", "127.0.0.1", "::1"}
    if (origin.scheme != "https" and not (origin.scheme == "http" and loopback)
            or not origin.hostname or public_origin != f"{origin.scheme}://{origin.netloc}"
            or origin.username or origin.password):
        raise ValueError("Set STORYFORGE_PUBLIC_ORIGIN to the exact HTTPS origin.")
    if len(invite) < 16:
        raise ValueError("Set STORYFORGE_INVITE_CODE to a random code of at least 16 characters.")
    dist = dist.resolve()
    artwork = next((dist / "assets").glob("storyforge-portal-*.webp"), None)
    if artwork is None or not (dist / "index.html").is_file():
        raise ValueError("Build the hosted frontend with pnpm build:hosted.")

    wake = asyncio.Event()
    audition_slot = asyncio.Lock()
    attempts: dict[str, list[float]] = {}

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        init_database()
        with get_db() as conn:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS hosted_jobs (
                    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, title TEXT NOT NULL,
                    status TEXT NOT NULL, snapshot TEXT, filename TEXT, error TEXT, created_at REAL NOT NULL
                );
                CREATE INDEX IF NOT EXISTS hosted_jobs_user ON hosted_jobs (user_id, created_at);
            """)
            interrupted = conn.execute("SELECT id FROM hosted_jobs WHERE status = 'rendering'").fetchall()
            for job in interrupted:
                (EXPORTS_DIR / f"render-input-{job['id']}.webp").unlink(missing_ok=True)
            conn.execute("""
                UPDATE hosted_jobs SET status = 'failed', snapshot = NULL,
                    error = 'The render was interrupted by a server restart. Start a new export.'
                WHERE status = 'rendering';
            """)
        worker = asyncio.create_task(render_queue(artwork, wake))
        try:
            yield
        finally:
            worker.cancel()
            with suppress(asyncio.CancelledError):
                await worker
            await shutdown_voice_worker()

    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

    @app.middleware("http")
    async def guard_api(request: Request, call_next: RequestResponseEndpoint) -> Response:
        if not request.url.path.startswith("/api/"):
            return await call_next(request)
        if request.method not in {"GET", "HEAD"} and request.headers.get("origin") != public_origin:
            return JSONResponse({"detail": "Open StoryForge from its studio address."}, 403)
        if request.method not in {"GET", "HEAD"}:
            upload = request.url.path.endswith("/exports/with-image")
            if upload:
                try:
                    await asyncio.to_thread(session_user, request)
                except HTTPException as error:
                    return JSONResponse({"detail": error.detail}, error.status_code)
            limit = MAX_IMAGE_BYTES + 32_768 if upload else 32_768
            size = 0
            parts = []
            async for chunk in request.stream():
                size += len(chunk)
                if size > limit:
                    return JSONResponse({"detail": "This request exceeds the beta size limit."}, 413)
                parts.append(chunk)
            request._body = b"".join(parts)
        response: Response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    def throttle(request: Request) -> None:
        now = time.monotonic()
        address = request.client.host if request.client else "unknown"
        for key, recorded in list(attempts.items()):
            if now - recorded[-1] >= 60:
                del attempts[key]
        recent = [stamp for stamp in attempts.get(address, []) if now - stamp < 60]
        if len(recent) >= 8:
            raise HTTPException(429, "Wait a minute before trying again.")
        attempts[address] = [*recent, now]

    def sign_in(result: dict[str, Any], response: Response) -> dict[str, Any]:
        response.set_cookie(
            COOKIE, result["token"], max_age=auth.SESSION_LIFETIME_SECONDS, httponly=True,
            secure=origin.scheme == "https", samesite="strict",
        )
        return dict(result["user"])

    @app.post("/api/account/register", status_code=201)
    async def register(body: InviteRegistration, request: Request, response: Response) -> dict[str, Any]:
        throttle(request)
        if not secrets.compare_digest(body.invite.encode(), invite.encode()):
            raise HTTPException(403, "Check the beta invite code.")
        req = auth.RegisterRequest(email=body.email, username=body.username, password=body.password)
        return sign_in(await asyncio.to_thread(auth.register, req), response)

    @app.post("/api/account/login")
    async def login(body: auth.LoginRequest, request: Request, response: Response) -> dict[str, Any]:
        throttle(request)
        if len(body.password) > 128 or len(body.login) > 120:
            raise HTTPException(401, "Check your email or username and password.")
        return sign_in(await asyncio.to_thread(auth.login, body), response)

    @app.get("/api/account")
    def account(user: User) -> dict[str, Any]:
        return user

    @app.post("/api/account/logout", status_code=204)
    def sign_out(request: Request) -> Response:
        auth.logout(request.cookies.get(COOKIE, ""))
        response = Response(status_code=204)
        response.delete_cookie(COOKIE, secure=origin.scheme == "https", httponly=True, samesite="strict")
        return response

    @app.get("/api/stories")
    def list_stories(user: User) -> list[dict[str, Any]]:
        return projects.list_projects(user)

    @app.post("/api/stories", status_code=201)
    def create_story(body: Story, user: User) -> dict[str, Any]:
        return projects.create_project(body.project(), user)

    @app.get("/api/stories/{project_id}")
    def get_story(project_id: str, user: User) -> dict[str, Any]:
        return projects.get_project(project_id, user)

    @app.put("/api/stories/{project_id}")
    def save_story(project_id: str, body: Story, user: User) -> dict[str, Any]:
        return projects.update_project(
            project_id, projects.ProjectUpdateRequest(**body.project().model_dump()), user,
        )

    @app.get("/api/audition/{voice_id}")
    async def audition(voice_id: str, _user: User) -> Response:
        voice = VOICE_BY_ID.get(voice_id)
        if not voice:
            raise HTTPException(404, "Choose a voice from the library.")
        if audition_slot.locked():
            raise HTTPException(429, "A voice is being prepared. Try again in a moment.")
        async with audition_slot:
            audio = await synthesize_local(voice["samplePhrase"], voice["lang"], voice=voice_id)
        return Response(audio, media_type="audio/mpeg")

    def store_job(
        project_id: str, user_id: str, ratio: str,
        snapshot: tuple[dict[str, Any], list[dict[str, Any]]], image: str | None = None,
    ) -> dict[str, str]:
        project, lines = snapshot
        job_id = uuid.uuid4().hex
        with get_db() as conn:
            result = conn.execute(
                """INSERT INTO hosted_jobs (id, user_id, project_id, title, status, snapshot, created_at)
                   SELECT ?, ?, ?, ?, 'queued', ?, ? WHERE NOT EXISTS (
                       SELECT 1 FROM hosted_jobs WHERE user_id = ? AND status IN ('queued', 'rendering')
                   )""",
                (job_id, user_id, project_id, project["title"],
                 json.dumps((project, lines, ratio, image)), time.time(), user_id),
            )
            if result.rowcount != 1:
                raise HTTPException(409, "You already have a video in the render queue.")
        wake.set()
        return {"id": job_id}

    @app.post("/api/stories/{project_id}/exports", status_code=202)
    async def enqueue(project_id: str, body: RenderRequest, user: User) -> dict[str, str]:
        return store_job(project_id, user["id"], body.aspect_ratio, video_export_snapshot(project_id, user["id"]))

    @app.post("/api/stories/{project_id}/exports/with-image", status_code=202)
    async def enqueue_with_image(
        project_id: str, user: User, image: Annotated[UploadFile, File()],
        aspect_ratio: Annotated[Literal["9:16", "16:9"], Form()] = "9:16",
    ) -> dict[str, str]:
        snapshot = video_export_snapshot(project_id, user["id"])
        raw = await image.read(MAX_IMAGE_BYTES + 1)
        if len(raw) > MAX_IMAGE_BYTES:
            raise HTTPException(413, "Choose an image up to 8 MB.")
        normalized = await asyncio.to_thread(normalize_image, raw)
        return store_job(project_id, user["id"], aspect_ratio, snapshot, normalized)

    @app.get("/api/exports")
    def list_jobs(user: User) -> list[dict[str, Any]]:
        with get_db() as conn:
            rows = conn.execute(
                """SELECT id, title, status, error, created_at FROM hosted_jobs
                   WHERE user_id = ? ORDER BY created_at DESC LIMIT 50""", (user["id"],),
            ).fetchall()
        return [dict(row) for row in rows]

    @app.delete("/api/exports/{job_id}", status_code=204)
    def cancel_job(job_id: str, user: User) -> Response:
        with get_db() as conn:
            result = conn.execute(
                """UPDATE hosted_jobs SET status = 'cancelled', snapshot = NULL
                   WHERE id = ? AND user_id = ? AND status = 'queued'""", (job_id, user["id"]),
            )
        if result.rowcount != 1:
            raise HTTPException(409, "This export is no longer queued.")
        return Response(status_code=204)

    @app.get("/api/exports/{job_id}/download")
    def download(job_id: str, user: User) -> FileResponse:
        with get_db() as conn:
            row = conn.execute(
                "SELECT filename FROM hosted_jobs WHERE id = ? AND user_id = ? AND status = 'ready'",
                (job_id, user["id"]),
            ).fetchone()
        if not row or not (path := EXPORTS_DIR / row["filename"]).is_file():
            raise HTTPException(404, "This download is unavailable.")
        return FileResponse(path, media_type="video/mp4", filename=path.name)

    @app.get("/healthz")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

    @app.api_route("/{asset:path}", methods=["GET", "HEAD"], include_in_schema=False)
    def serve(asset: str) -> FileResponse:
        name = asset or "index.html"
        if name not in PUBLIC_FILES:
            raise HTTPException(404)
        return FileResponse(
            dist / name, media_type="application/manifest+json" if name.endswith(".webmanifest") else None,
            headers={"Cache-Control": "no-cache", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer"},
        )

    return app


def app_factory() -> FastAPI:
    if os.getenv("STORYFORGE_HOSTED") != "1":
        raise RuntimeError("Set STORYFORGE_HOSTED=1 and configure a separate hosted data volume.")
    public_origin = os.getenv("STORYFORGE_PUBLIC_ORIGIN") or os.getenv("RENDER_EXTERNAL_URL") or ""
    return create_hosted_app(
        Path(os.getenv("STORYFORGE_WEB_DIST", "../desktop/dist-hosted")),
        public_origin, os.environ["STORYFORGE_INVITE_CODE"],
    )
