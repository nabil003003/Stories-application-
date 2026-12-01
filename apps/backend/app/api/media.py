import asyncio
import json
import re
from collections.abc import Generator
from pathlib import Path
from typing import Annotated, Any

import httpx
from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    HTTPException,
    Query,
    Request,
    UploadFile,
)
from fastapi.responses import FileResponse, Response, StreamingResponse
from pydantic import BaseModel

from app.core.security import verify_bearer_token

router = APIRouter(prefix="/media", tags=["Media"])

# Storage directory for offline cached videos
STORAGE_DIR = Path(__file__).resolve().parent.parent.parent / "storage" / "media" / "videos"
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# Media catalog path (JSON file — update this to add/change videos without touching code)
CATALOG_PATH = Path(__file__).resolve().parents[3] / "desktop/src/services/curatedCatalog.json"
UPLOADED_MEDIA_PATH = Path(__file__).resolve().parent.parent.parent / "storage" / "uploaded_media.json"

def _load_uploaded_media() -> list[dict[str, Any]]:
    try:
        if UPLOADED_MEDIA_PATH.exists():
            with open(UPLOADED_MEDIA_PATH, encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, list):
                    return data
    except Exception as e:
        print(f"[Media] Warning reading uploaded_media.json: {e}")
    return []

def _save_uploaded_media(items: list[dict[str, Any]]) -> None:
    try:
        with open(UPLOADED_MEDIA_PATH, "w", encoding="utf-8") as f:
            json.dump(items, f, indent=2)
    except Exception as e:
        print(f"[Media] Warning writing uploaded_media.json: {e}")


# ══════════════════════════════════════════════════════════════
# THEMATIC KEYWORD DICTIONARY (10 STORY THEMES)
# ══════════════════════════════════════════════════════════════

THEME_KEYWORDS_MAP: dict[str, list[str]] = {
    "love": ["love", "romance", "couple", "heart", "kiss", "wedding", "حب", "رومانسية", "عشق", "زفاف", "قلب", "amour", "romantique"],
    "food": ["food", "cooking", "kitchen", "eat", "meal", "recipe", "chef", "restaurant", "طعام", "طبخ", "مطبخ", "وجبة", "وصفة", "cuisine", "repas"],
    "people": ["people", "person", "human", "crowd", "community", "family", "شخص", "ناس", "بشر", "أسرة", "مجتمع", "gens", "foule"],
    "war": ["war", "battle", "fight", "military", "soldier", "conflict", "weapon", "حرب", "معركة", "جندي", "سلاح", "صراع", "guerre", "soldat"],
    "study": ["study", "school", "education", "learn", "book", "library", "student", "دراسة", "تعلم", "مدرسة", "كتاب", "طالب", "مكتبة", "étude", "école"],
    "nature": ["nature", "forest", "mountain", "ocean", "sky", "river", "flower", "طبيعة", "غابة", "جبل", "محيط", "سماء", "نهر", "nature", "forêt"],
    "games": ["game", "sport", "play", "ball", "competition", "team", "stadium", "لعبة", "رياضة", "كرة", "مباراة", "فريق", "ملعب", "jeu", "sport"],
    "fighting": ["fight", "combat", "punch", "kick", "boxing", "martial", "دuel", "قتال", "ملاكمة", "مبارزة", "حرب", "combat", "lutte"],
    "arguing": ["argue", "argument", "debate", "dispute", "conflict", "disagree", "شجار", "جدال", "خلاف", "نزاع", "نقاش", "dispute", "débat"],
    "eating": ["eat", "eating", "dinner", "lunch", "breakfast", "meal", "restaurant", "أكل", "طعام", "غداء", "عشاء", "وجبة", "مطعم", "manger", "dîner"],
    # Legacy themes kept for backward compat
    "desert_epic": ["صحراء", "رمال", "desert", "dune", "sand", "sahara"],
    "night_stars": ["ليل", "نجوم", "night", "stars", "galaxy", "moon"],
    "ocean_waves": ["بحر", "أمواج", "ocean", "sea", "waves"],
    "storm_dramatic": ["عاصفة", "برق", "storm", "lightning", "thunder"],
    "mystic_forest": ["غابة", "أشجار", "forest", "trees", "jungle", "mist"],
    "fire_embers": ["نار", "لهب", "fire", "flame", "embers"],
    "rain_window": ["مطر", "قطرات", "rain", "raindrops", "clouds"],
    "futuristic_city": ["مدينة", "مستقبل", "city", "streets", "future", "neon"],
    "peaceful_dawn": ["شروق", "صباح", "dawn", "sunrise", "peace", "calm"],
    "noir_crime": ["جريمة", "شرطة", "crime", "detective", "mystery", "noir"],
    "dramatic_dialogue": ["حوار", "مواجهة", "dialogue", "confrontation", "argument"],
}

# ══════════════════════════════════════════════════════════════
# CURATED MEDIA — LOADED FROM JSON CATALOG (100 UNIQUE VIDEOS)
# To add/change videos edit: storage/media_catalog.json
# ══════════════════════════════════════════════════════════════

def _load_catalog() -> list[dict[str, Any]]:
    """Load the media catalog from JSON. Falls back to empty list on error."""
    try:
        if CATALOG_PATH.exists():
            with open(CATALOG_PATH, encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, list) and len(data) > 0:
                    return [item for item in data if item.get("verified")]
    except Exception as e:
        print(f"[Media] Warning: failed to load catalog from {CATALOG_PATH}: {e}")
    return []


CURATED_MEDIA: list[dict[str, Any]] = _load_catalog()
if not CURATED_MEDIA:
    print("[Media] WARNING: CURATED_MEDIA is empty — check storage/media_catalog.json")
else:
    print(f"[Media] Loaded {len(CURATED_MEDIA)} video entries from catalog.")



# Download state for batch offline video caching
DOWNLOAD_STATE: dict[str, Any] = {
    "isDownloading": False,
    "completed": 0,
    "total": len(CURATED_MEDIA) if CURATED_MEDIA else 0,
    "currentId": None,
    "currentTitle": None,
    "percentage": 0,
    "localCachedCount": 0,
    "cachedIds": [],
    "errors": [],
}


def refresh_cached_ids() -> list[str]:
    """Scan storage directory and return all cached video IDs."""
    if not STORAGE_DIR.exists():
        return []
    cached = []
    for f in STORAGE_DIR.glob("*.mp4"):
        cached.append(f.stem)
    return cached


# ══════════════════════════════════════════════════════════════
# REQUEST / RESPONSE SCHEMAS
# ══════════════════════════════════════════════════════════════

class SceneItem(BaseModel):
    id: str
    text: str
    speaker: str | None = None
    mood: str | None = None


class AutoMatchStoryRequest(BaseModel):
    storyTitle: str | None = None
    scenes: list[SceneItem]


class MatchedSceneVisual(BaseModel):
    sceneId: str
    mediaId: str
    title: str
    type: str  # Always "video"
    url: str
    thumbnailUrl: str
    theme: str
    keywords: list[str]
    motionEffect: str  # Always "video-loop"


class DownloadStatusResponse(BaseModel):
    isDownloading: bool
    completed: int
    total: int
    currentId: str | None
    currentTitle: str | None
    percentage: int
    localCachedCount: int
    cachedIds: list[str]
    errors: list[str]


# ══════════════════════════════════════════════════════════════
# INTELLIGENT KEYWORD & MOOD EXTRACTION
# ══════════════════════════════════════════════════════════════

def extract_thematic_keywords(text: str) -> tuple[str, list[str]]:
    """Analyzes text in Arabic, English, or French and determines the best theme and visual tags."""
    if not text:
        return "desert_epic", ["desert", "cinematic"]

    lower_text = text.lower()
    score_per_theme: dict[str, int] = {k: 0 for k in THEME_KEYWORDS_MAP}
    matched_words: list[str] = []

    for theme, keywords in THEME_KEYWORDS_MAP.items():
        for kw in keywords:
            if kw in lower_text:
                score_per_theme[theme] += 1
                if kw not in matched_words:
                    matched_words.append(kw)

    best_theme = max(score_per_theme, key=lambda k: score_per_theme[k])
    if score_per_theme[best_theme] == 0:
        if any(w in lower_text for w in ["night", "dark", "stars", "ليل", "ظلام", "نجوم", "nuit"]):
            best_theme = "night_stars"
        elif any(w in lower_text for w in ["water", "sea", "ocean", "waves", "بحر", "محيط", "أمواج", "mer"]):
            best_theme = "ocean_waves"
        elif any(w in lower_text for w in ["storm", "lightning", "thunder", "عاصفة", "رعد", "برق"]):
            best_theme = "storm_dramatic"
        elif any(w in lower_text for w in ["rain", "drops", "مطر", "رذاذ"]):
            best_theme = "rain_window"
        elif any(w in lower_text for w in ["city", "lights", "future", "مدينة", "أضواء"]):
            best_theme = "futuristic_city"
        else:
            best_theme = "desert_epic"

    tags = [re.sub(r"[^\w\s]", "", w).strip() for w in matched_words if len(w) > 2][:5]
    if not tags:
        tags = ["cinematic", "motion", "video"]

    return best_theme, tags


# ══════════════════════════════════════════════════════════════
# BACKGROUND VIDEO DOWNLOAD WORKER
# ══════════════════════════════════════════════════════════════

async def _batch_download_all_videos() -> None:
    """Background task to cache all 100+ free motion video loops locally."""
    global DOWNLOAD_STATE
    DOWNLOAD_STATE["isDownloading"] = True
    DOWNLOAD_STATE["errors"] = []
    STORAGE_DIR.mkdir(parents=True, exist_ok=True)

    # First discover already cached items
    cached_ids = set(refresh_cached_ids())
    DOWNLOAD_STATE["cachedIds"] = list(cached_ids)
    DOWNLOAD_STATE["localCachedCount"] = len(cached_ids)
    total_items = len(CURATED_MEDIA)
    DOWNLOAD_STATE["total"] = total_items

    client = httpx.AsyncClient(timeout=15.0, follow_redirects=True)
    try:
        for idx, item in enumerate(CURATED_MEDIA):
            vid_id = item["id"]
            DOWNLOAD_STATE["currentId"] = vid_id
            DOWNLOAD_STATE["currentTitle"] = item["title"]
            DOWNLOAD_STATE["completed"] = idx + 1
            DOWNLOAD_STATE["percentage"] = int(((idx + 1) / total_items) * 100)

            target_file = STORAGE_DIR / f"{vid_id}.mp4"
            if not target_file.exists() or target_file.stat().st_size < 1000:
                try:
                    resp = await client.get(item.get("downloadUrl", item["url"]))
                    resp.raise_for_status()
                    if len(resp.content) < 1000:
                        raise ValueError("The source returned an empty video")
                    temporary = target_file.with_suffix(".download.mp4")
                    temporary.write_bytes(resp.content)
                    import imageio_ffmpeg
                    reader = imageio_ffmpeg.read_frames(str(temporary))
                    try:
                        next(reader)
                        next(reader)
                    finally:
                        reader.close()
                    temporary.replace(target_file)
                    cached_ids.add(vid_id)
                except Exception as ex:
                    errs = DOWNLOAD_STATE.get("errors")
                    if isinstance(errs, list):
                        errs.append(f"{vid_id}: source download failed ({type(ex).__name__})")

            DOWNLOAD_STATE["localCachedCount"] = len(cached_ids)
            DOWNLOAD_STATE["cachedIds"] = list(cached_ids)
            await asyncio.sleep(0.01)
    finally:
        await client.aclose()
        DOWNLOAD_STATE["isDownloading"] = False
        DOWNLOAD_STATE["currentId"] = None
        DOWNLOAD_STATE["currentTitle"] = None
        DOWNLOAD_STATE["percentage"] = 100


# ══════════════════════════════════════════════════════════════
# API ROUTES
# ══════════════════════════════════════════════════════════════

@router.post("/upload")
async def upload_custom_media(
    file: UploadFile = File(...),
    _token: Annotated[str, Depends(verify_bearer_token)] = "",
) -> dict[str, Any]:
    """Upload custom video (MP4/MOV/WebM/MKV) or image (PNG/JPG/WEBP) from local disk."""
    import time
    import uuid

    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    filename = file.filename
    ext = Path(filename).suffix.lower()
    allowed_video = [".mp4", ".mov", ".webm", ".mkv", ".avi"]
    allowed_image = [".jpg", ".jpeg", ".png", ".webp"]

    if ext not in allowed_video and ext not in allowed_image:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Allowed: MP4, MOV, WebM, MKV, JPG, PNG, WEBP."
        )

    is_video = ext in allowed_video
    media_type = "video" if is_video else "image"
    clean_stem = re.sub(r'[^a-zA-Z0-9_\u0600-\u06FF]', '_', Path(filename).stem)[:35]
    media_id = f"custom-vid-{uuid.uuid4().hex[:8]}" if is_video else f"custom-img-{uuid.uuid4().hex[:8]}"

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if is_video:
        import subprocess
        import imageio_ffmpeg
        source_path = STORAGE_DIR / f"{media_id}.source{ext}"
        target_path = STORAGE_DIR / f"{media_id}.mp4"
        source_path.write_bytes(content)
        result = await asyncio.to_thread(subprocess.run,
            [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-i", str(source_path), "-an",
             "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p",
             "-movflags", "+faststart", str(target_path)], capture_output=True)
        source_path.unlink(missing_ok=True)
        if result.returncode:
            target_path.unlink(missing_ok=True)
            raise HTTPException(422, "This video could not be decoded. Choose a valid MP4, MOV or WebM file.")
        reader = imageio_ffmpeg.read_frames(str(target_path))
        try:
            metadata = next(reader)
        finally:
            reader.close()
        await asyncio.to_thread(subprocess.run,
            [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-i", str(target_path), "-frames:v", "1",
             "-vf", "scale=480:-2", str(THUMBNAILS_DIR / f"{media_id}.jpg")], capture_output=True)
        play_url = f"/api/media/local/{media_id}"
        thumb_url = f"/api/media/thumbnail/{media_id}"
    else:
        target_path = SCENES_DIR / f"{media_id}{ext}"
        target_path.write_bytes(content)
        play_url = f"/api/media/scene/{media_id}"
        thumb_url = f"/api/media/scene/{media_id}"

    new_item = {
        "id": media_id,
        "title": f"Upload: {clean_stem.replace('_', ' ')}",
        "type": media_type,
        "url": play_url,
        "thumbnailUrl": thumb_url,
        "theme": "uploaded",
        "tags": ["uploaded", media_type] + clean_stem.lower().split("_"),
        "duration": float(metadata.get("duration", 15)) if is_video else 15,
        "source": "Custom Upload",
        "aspectRatio": "9:16",
        "isLocal": True,
        "localUrl": play_url,
        "motionEffect": "video-loop" if is_video else "ken-burns",
        "createdAt": time.time(),
    }

    existing = _load_uploaded_media()
    existing.insert(0, new_item)
    _save_uploaded_media(existing)

    return new_item


@router.get("/uploaded")
async def get_uploaded_media(
    _token: Annotated[str, Depends(verify_bearer_token)] = "",
) -> list[dict[str, Any]]:
    """List all custom uploaded videos and images."""
    return _load_uploaded_media()


@router.delete("/uploaded/{media_id}")
async def delete_uploaded_media(
    media_id: str,
    _token: Annotated[str, Depends(verify_bearer_token)] = "",
) -> dict[str, str]:
    """Delete a custom uploaded media item."""
    items = _load_uploaded_media()
    items = [it for it in items if it.get("id") != media_id]
    _save_uploaded_media(items)

    # Also delete files if found
    for folder in [STORAGE_DIR, SCENES_DIR]:
        for candidate in folder.glob(f"{media_id}.*"):
            candidate.unlink(missing_ok=True)

    return {"status": "ok", "deleted_id": media_id}


@router.get("/curated")
async def get_curated_media(
    _token: Annotated[str, Depends(verify_bearer_token)],
) -> list[dict[str, object]]:
    """Return complete catalogue of 120 studio-grade motion video loops with local caching status."""
    cached = set(refresh_cached_ids())
    enriched: list[dict[str, object]] = []
    for item in CURATED_MEDIA:
        item_copy = dict(item)
        is_local = item["id"] in cached
        item_copy["isLocal"] = is_local
        if is_local:
            item_copy["localUrl"] = f"/api/media/local/{item['id']}"
        enriched.append(item_copy)
    return enriched


@router.get("/search")
async def search_media(
    query: str = Query("", description="Keyword search query"),
    media_type: str = Query("video", description="Always 'video' - image support removed"),
    theme: str = Query("", description="Theme category filter"),
    _token: Annotated[str, Depends(verify_bearer_token)] = "",
) -> list[dict[str, object]]:
    """Search free royalty-free video loops and uploaded media across themes."""
    cached = set(refresh_cached_ids())
    filtered: list[dict[str, object]] = []
    q = query.lower().strip()

    all_items = _load_uploaded_media() + CURATED_MEDIA

    for item in all_items:
        if theme and theme != "all" and item.get("theme") != theme:
            continue
        if q:
            tags = item.get("tags")
            tags_match = isinstance(tags, list) and any(q in str(t).lower() for t in tags)
            match = (
                q in str(item.get("title", "")).lower()
                or q in str(item.get("theme", "")).lower()
                or tags_match
            )
            if not match:
                continue
        item_copy = dict(item)
        is_local = item.get("isLocal", False) or item["id"] in cached
        item_copy["isLocal"] = is_local
        if is_local and not item_copy.get("localUrl"):
            item_copy["localUrl"] = f"/api/media/local/{item['id']}"
        filtered.append(item_copy)

    return filtered



@router.post("/auto-match-story")
async def auto_match_story(
    req: AutoMatchStoryRequest,
    _token: Annotated[str, Depends(verify_bearer_token)],
) -> list[MatchedSceneVisual]:
    """Intelligently analyzes story scenes and returns an adapted sequence of pure moving video loops."""
    cached = set(refresh_cached_ids())
    pool = [item for item in CURATED_MEDIA + _load_uploaded_media()
            if item.get("type") == "video" and item["id"] in cached]
    if not pool:
        raise HTTPException(422, "No local moving footage is available. Import videos related to your story.")
    matched_visuals: list[MatchedSceneVisual] = []
    story_context = " ".join([req.storyTitle or ""] + [scene.text for scene in req.scenes]).lower()
    uses: dict[str, int] = {}
    for scene in req.scenes:
        text = scene.text.lower()
        ranked = []
        for item in pool:
            tags = [str(tag).lower() for tag in item.get("tags", [])]
            tags += re.findall(r"[\w]+", str(item.get("title", "")).lower())
            tags = [tag for tag in set(tags) if len(tag) > 2 and tag not in {"the", "and", "video", "upload", "custom", "uploaded", "with"}]
            exact = sum(1 for tag in tags if tag in text)
            context = sum(1 for tag in tags if tag in story_context)
            score = exact * 6 + context
            if score:
                ranked.append((score - uses.get(item["id"], 0) * 2, item))
        if not ranked:
            raise HTTPException(422, "No footage matches this story's subject. Import relevant clips with descriptive filenames; unrelated footage will not be substituted.")
        ranked.sort(key=lambda pair: pair[0], reverse=True)
        selected = ranked[0][1]
        uses[selected["id"]] = uses.get(selected["id"], 0) + 1
        matched_visuals.append(MatchedSceneVisual(
            sceneId=scene.id, mediaId=str(selected["id"]), title=str(selected["title"]),
            type="video", url=f"/api/media/local/{selected['id']}",
            thumbnailUrl=f"/api/media/thumbnail/{selected['id']}",
            theme=str(selected.get("theme", "uploaded")), keywords=selected.get("tags", []),
            motionEffect="video-loop",
        ))
    return matched_visuals


@router.get("/download-status")
async def get_download_status(
    _token: Annotated[str, Depends(verify_bearer_token)],
) -> DownloadStatusResponse:
    """Check batch video caching status."""
    cached = refresh_cached_ids()
    DOWNLOAD_STATE["cachedIds"] = cached
    DOWNLOAD_STATE["localCachedCount"] = len(cached)
    return DownloadStatusResponse(
        isDownloading=bool(DOWNLOAD_STATE.get("isDownloading", False)),
        completed=int(DOWNLOAD_STATE.get("completed", 0)),
        total=int(DOWNLOAD_STATE.get("total", 0)),
        currentId=DOWNLOAD_STATE.get("currentId"),
        currentTitle=DOWNLOAD_STATE.get("currentTitle"),
        percentage=int(DOWNLOAD_STATE.get("percentage", 0)),
        localCachedCount=int(DOWNLOAD_STATE.get("localCachedCount", 0)),
        cachedIds=list(DOWNLOAD_STATE.get("cachedIds", [])),
        errors=list(DOWNLOAD_STATE.get("errors", [])),
    )


@router.post("/download-all-videos")
async def download_all_videos(
    background_tasks: BackgroundTasks,
    _token: Annotated[str, Depends(verify_bearer_token)],
) -> dict[str, object]:
    """Trigger background batch download of all 100+ free motion video loops for offline fast playback."""
    if DOWNLOAD_STATE["isDownloading"]:
        return {
            "message": "Batch download already in progress",
            "percentage": DOWNLOAD_STATE["percentage"],
            "completed": DOWNLOAD_STATE["completed"],
            "total": DOWNLOAD_STATE["total"],
        }

    background_tasks.add_task(_batch_download_all_videos)
    return {
        "message": "Batch download initialized for all 100+ free videos",
        "total": len(CURATED_MEDIA),
    }


@router.get("/local/{video_id}")
async def serve_local_video(video_id: str, request: Request) -> Response:
    """Serve a locally cached MP4 video or AI-generated scene image with full HTTP range-request support."""
    # 1. Check if video_id corresponds to an AI-generated scene image
    for ext in [".jpg", ".jpeg", ".png", ".webp"]:
        scene_file = SCENES_DIR / f"{video_id}{ext}"
        if scene_file.exists():
            media_t = "image/png" if ext == ".png" else "image/jpeg"
            return FileResponse(
                scene_file,
                media_type=media_t,
                filename=f"{video_id}{ext}",
                headers={"Cache-Control": "public, max-age=86400"},
            )

    # 2. Check cached/uploaded videos
    target_file = None
    media_type = "video/mp4"
    for ext in [".mp4", ".webm", ".mov", ".mkv", ".avi"]:
        cand = STORAGE_DIR / f"{video_id}{ext}"
        if cand.exists():
            target_file = cand
            if ext == ".webm":
                media_type = "video/webm"
            elif ext == ".mov":
                media_type = "video/quicktime"
            elif ext == ".mkv":
                media_type = "video/x-matroska"
            break

    if not target_file or not target_file.exists():
        raise HTTPException(status_code=404, detail="Media not cached locally")

    file_size = target_file.stat().st_size
    range_header = request.headers.get("range")

    if not range_header:
        # No Range header – serve the whole file (200 OK)
        def full_iter() -> Generator[bytes, None, None]:
            with open(target_file, "rb") as f:
                while chunk := f.read(1 << 16):  # 64 KiB chunks
                    yield chunk

        return StreamingResponse(
            full_iter(),
            status_code=200,
            media_type=media_type,
            headers={
                "Accept-Ranges": "bytes",
                "Content-Length": str(file_size),
                "Cache-Control": "no-cache",
            },
        )

    # Parse "bytes=start-end" (only single range supported; browsers send one)
    match = re.match(r"bytes=(\d*)-(\d*)", range_header)
    if not match:
        raise HTTPException(status_code=416, detail="Invalid Range header")

    start_str, end_str = match.group(1), match.group(2)
    start = int(start_str) if start_str else 0
    end = int(end_str) if end_str else file_size - 1

    # Clamp and validate
    end = min(end, file_size - 1)
    if start > end or start >= file_size:
        return Response(
            status_code=416,
            headers={"Content-Range": f"bytes */{file_size}"},
        )

    chunk_size = end - start + 1

    def range_iter() -> Generator[bytes, None, None]:
        with open(target_file, "rb") as f:
            f.seek(start)
            remaining = chunk_size
            while remaining > 0:
                data = f.read(min(1 << 16, remaining))  # 64 KiB chunks
                if not data:
                    break
                remaining -= len(data)
                yield data

    return StreamingResponse(
        range_iter(),
        status_code=206,
        media_type=media_type,
        headers={
            "Accept-Ranges": "bytes",
            "Content-Range": f"bytes {start}-{end}/{file_size}",
            "Content-Length": str(chunk_size),
            "Cache-Control": "no-cache",
        },
    )


THUMBNAILS_DIR = Path(__file__).resolve().parent.parent.parent / "storage" / "media" / "thumbnails"
THUMBNAILS_DIR.mkdir(parents=True, exist_ok=True)


@router.get("/thumbnail/{video_id}")
async def serve_thumbnail(video_id: str) -> Response:
    """Serve real local generated thumbnail for video clip."""
    target_file = THUMBNAILS_DIR / f"{video_id}.jpg"
    if target_file.exists():
        return FileResponse(
            target_file,
            media_type="image/jpeg",
            filename=f"{video_id}.jpg",
            headers={"Cache-Control": "public, max-age=86400"}
        )
    raise HTTPException(status_code=404, detail="Thumbnail not found")


# ══════════════════════════════════════════════════════════════
# FREE AI SCENE ART GENERATION (FLUX.1 via Pollinations.ai)
# ══════════════════════════════════════════════════════════════

SCENES_DIR = Path(__file__).resolve().parent.parent.parent / "storage" / "media" / "scenes"
SCENES_DIR.mkdir(parents=True, exist_ok=True)


class GenerateSceneRequest(BaseModel):
    prompt: str
    aspect_ratio: str = "9:16"


class BatchGenerateScenesRequest(BaseModel):
    prompts: list[str]
    aspect_ratio: str = "9:16"


@router.get("/scenes")
async def list_generated_scenes(
    _token: Annotated[str, Depends(verify_bearer_token)],
) -> list[dict[str, Any]]:
    """List all locally saved AI-generated scenes, sorted newest first."""
    import json
    scenes: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    for img_path in sorted(SCENES_DIR.glob("scene-ai-*.*"), key=lambda p: p.stat().st_mtime, reverse=True):
        if img_path.suffix.lower() not in [".jpg", ".jpeg", ".png", ".webp"]:
            continue
        scene_id = img_path.stem
        if scene_id in seen_ids:
            continue
        seen_ids.add(scene_id)

        meta_file = SCENES_DIR / f"{scene_id}.json"
        title = f"AI Scene {scene_id[-6:]}"
        prompt = ""
        created_at = img_path.stat().st_mtime
        aspect_ratio = "9:16"

        if meta_file.exists():
            try:
                meta_data = json.loads(meta_file.read_text(encoding="utf-8"))
                title = meta_data.get("title", title)
                prompt = meta_data.get("prompt", "")
                created_at = meta_data.get("created_at", created_at)
                aspect_ratio = meta_data.get("aspect_ratio", aspect_ratio)
            except Exception:
                pass

        scenes.append({
            "id": scene_id,
            "title": title,
            "prompt": prompt,
            "type": "image",
            "url": f"/api/media/scene/{scene_id}",
            "thumbnailUrl": f"/api/media/scene/{scene_id}",
            "theme": "ai_generated",
            "tags": ["ai", "scene", "flux", "custom"],
            "duration": 10,
            "source": "FLUX.1 Cinematic",
            "aspectRatio": aspect_ratio,
            "createdAt": created_at,
            "isLocal": True,
            "localUrl": f"/api/media/scene/{scene_id}",
        })
    return scenes


@router.post("/generate-scene")
async def generate_ai_scene(
    payload: GenerateSceneRequest,
    _token: Annotated[str, Depends(verify_bearer_token)],
) -> dict[str, Any]:
    raise HTTPException(503, "This local setup creates videos from moving footage. Use Build Sequence or import relevant video clips; no local text-to-video model is installed.")


@router.post("/generate-scenes-batch")
async def generate_ai_scenes_batch(
    payload: BatchGenerateScenesRequest,
    token: Annotated[str, Depends(verify_bearer_token)],
) -> list[dict[str, Any]]:
    """Generate multiple AI scenes in a batch for story scenes."""
    results: list[dict[str, Any]] = []
    for prompt in payload.prompts:
        p_clean = prompt.strip()
        if not p_clean:
            continue
        req = GenerateSceneRequest(prompt=p_clean, aspect_ratio=payload.aspect_ratio)
        res = await generate_ai_scene(req, token)
        results.append(res)
    return results


@router.get("/scene/{scene_id}")
async def serve_generated_scene(scene_id: str) -> Response:
    """Serve a locally cached AI-generated scene image."""
    clean_id = scene_id
    for ext in [".jpg", ".jpeg", ".png", ".webp"]:
        if clean_id.lower().endswith(ext):
            clean_id = clean_id[:-len(ext)]
            break

    for ext in [".jpg", ".jpeg", ".png", ".webp"]:
        target = SCENES_DIR / f"{clean_id}{ext}"
        if target.exists() and target.stat().st_size > 0:
            media_t = "image/png" if ext == ".png" else "image/jpeg"
            return FileResponse(
                target,
                media_type=media_t,
                filename=f"{clean_id}{ext}",
                headers={"Cache-Control": "public, max-age=86400"},
            )
    raise HTTPException(status_code=404, detail="Scene image not found")


@router.delete("/scene/{scene_id}")
async def delete_generated_scene(
    scene_id: str,
    _token: Annotated[str, Depends(verify_bearer_token)],
) -> dict[str, Any]:
    """Delete an AI-generated scene image and its metadata."""
    clean_id = scene_id
    for ext in [".jpg", ".jpeg", ".png", ".webp"]:
        if clean_id.lower().endswith(ext):
            clean_id = clean_id[:-len(ext)]
            break

    deleted = False
    for ext in [".jpg", ".jpeg", ".png", ".webp", ".json"]:
        target = SCENES_DIR / f"{clean_id}{ext}"
        if target.exists():
            target.unlink(missing_ok=True)
            deleted = True

    if not deleted:
        raise HTTPException(status_code=404, detail="Scene not found")
    return {"status": "ok", "deleted_id": clean_id}
