"""StoryForge Studio — Production Audio & Subtitle Exporter
Synthesizes and stitches actual audio master files (.mp3) from dialogue lines,
generates compliant broadcast-grade Subtitles (.srt and .vtt),
and records persistent export history in SQLite database.
"""

from __future__ import annotations

import asyncio
import io
import math
import os
import re
import subprocess
import time
import uuid
from pathlib import Path
from typing import Any

from app.services.local_speech import synthesize_local, clean_spoken_text
import imageio_ffmpeg
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import FileResponse
from pydantic import BaseModel
from pydub import AudioSegment

try:
    AudioSegment.converter = imageio_ffmpeg.get_ffmpeg_exe()
except Exception:
    pass

from app.api.tts import preprocess_emotional_text, resolve_voice_and_acoustics
from app.core.database import get_db
from app.core.security import get_current_user
from app.schemas.performance import restore_line

router = APIRouter(prefix="/exporter", tags=["Exporter"])

EXPORTS_DIR = Path(os.getenv("STORYFORGE_EXPORTS_DIR", "storage/exports"))
EXPORTS_DIR.mkdir(parents=True, exist_ok=True)


def story_voice_params(
    voice: str | None, mood: str, language: str,
    custom_rate: str | None = None, custom_pitch: str | None = None,
    custom_volume: str | None = None,
) -> tuple[str, str, str, str]:
    """Use restrained acoustic changes for prose without changing narrator identity."""
    delivery = {
        "Suspense": (-5, -2, -4),
        "Emotional": (-6, -2, -5),
        "Storybook": (2, 2, 2),
    }
    rate, pitch, volume = delivery.get(mood, (-2, 0, 0))
    return resolve_voice_and_acoustics(
        voice, "NaturalNarration", custom_rate or f"{rate:+d}%",
        custom_pitch or f"{pitch:+d}Hz", custom_volume or f"{volume:+d}%", language
    )


class LineTimingInput(BaseModel):
    line_id: str
    start_seconds: float
    end_seconds: float


class SubtitleExportPayload(BaseModel):
    timings: list[LineTimingInput] | None = None


class VideoExportPayload(BaseModel):
    clip_ids: list[str] | None = None
    aspect_ratio: str = "9:16"
    resolution: str = "720p"  # "720p" (default fast) or "1080p"
    burn_subtitles: bool = True
    words_per_frame: int = 4
    subtitle_style: str = "tiktok-viral"
    pitch_offset: int = 0
    rate_offset: int = 0
    timings: list[LineTimingInput] | None = None


def sanitize_filename(name: str) -> str:
    """Sanitize string for filesystem safety."""
    cleaned = re.sub(r'[\\/*?:"<>|]', "", name).strip()
    return cleaned.replace(" ", "_")[:60] or "story_export"


def format_srt_timestamp(seconds: float) -> str:
    """Format seconds into SRT timestamp: HH:MM:SS,mmm"""
    hrs = int(seconds // 3600)
    mins = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds - int(seconds)) * 1000)
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{millis:03d}"


def format_vtt_timestamp(seconds: float) -> str:
    """Format seconds into WebVTT timestamp: HH:MM:SS.mmm"""
    hrs = int(seconds // 3600)
    mins = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds - int(seconds)) * 1000)
    return f"{hrs:02d}:{mins:02d}:{secs:02d}.{millis:03d}"


def chunk_text_into_subtitles(
    text: str,
    start_time: float,
    end_time: float,
    words_per_frame: int = 4,
    strip_speaker: bool = True,
) -> list[tuple[float, float, str]]:
    """Splits a dialogue line into timed 3-4 word punchy chunks matching
    the live studio preview in VideoPlayer.
    """
    clean_text = text.strip()
    if strip_speaker:
        clean_text = re.sub(r"^\[[^\]]+\]:\s*", "", clean_text).strip()
    if not clean_text:
        return []

    if words_per_frame >= 999:
        sentences = [s.strip() for s in re.split(r"(?<=[.!?؟;\n])\s+", clean_text) if s.strip()]
        chunks = sentences if sentences else [clean_text]
    else:
        words = clean_text.split()
        if len(words) <= words_per_frame:
            chunks = [clean_text]
        else:
            chunks_list: list[str] = []
            for i in range(0, len(words), words_per_frame):
                chunks_list.append(" ".join(words[i : i + words_per_frame]))
            chunks = chunks_list

    if not chunks:
        chunks = [clean_text]

    chunk_word_counts = [max(1, len(c.split())) for c in chunks]
    total_words = sum(chunk_word_counts)
    total_duration = max(0.4, end_time - start_time)

    timed_chunks: list[tuple[float, float, str]] = []
    t_cursor = start_time
    for idx, chunk_str in enumerate(chunks):
        c_words = chunk_word_counts[idx]
        c_dur = total_duration * (c_words / total_words)
        c_end = end_time if idx == len(chunks) - 1 else t_cursor + c_dur
        timed_chunks.append((t_cursor, c_end, chunk_str))
        t_cursor = c_end

    return timed_chunks


class ExportSummaryResponse(BaseModel):
    id: str
    export_type: str
    filename: str
    file_size: int
    duration_seconds: float
    created_at: float
    download_url: str


@router.post("/projects/{project_id}/audio", status_code=status.HTTP_200_OK)
async def export_project_audio(
    project_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> Response:
    """Synthesize all story lines sequentially with Edge-TTS, stitch into an MP3 master,

    record export history in SQLite, and return the downloadable audio file.
    """
    user_id = user["id"]

    # 1. Fetch Project & Lines from DB
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, title, language, story_mode FROM projects WHERE id = ? AND user_id = ?;",
            (project_id, user_id),
        )
        proj = cursor.fetchone()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found or access denied.",
            )

        cursor.execute(
            """
            SELECT id, speaker, voice, language, text, mood, sequence_order, performance_json
            FROM lines
            WHERE project_id = ?
            ORDER BY sequence_order ASC;
            """,
            (project_id,),
        )
        lines = [restore_line(dict(l)) for l in cursor.fetchall()]

    if not lines:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot export empty story. Please add dialogue lines first.",
        )

    # Preview and every export use the same cached, local narration engine.
    master, total_duration_estimate = await build_project_master_audio(dict(proj), lines)
    buffer = io.BytesIO()
    master.export(buffer, format="mp3", bitrate="192k")
    combined_audio = buffer.getvalue()

    # 3. Save to disk in storage/exports
    safe_title = sanitize_filename(proj["title"])
    export_id = f"exp-{uuid.uuid4().hex[:10]}"
    filename = f"{safe_title}_{export_id}.mp3"
    file_path = EXPORTS_DIR / filename
    file_path.write_bytes(combined_audio)

    now = time.time()

    # 4. Record in SQLite Database
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO exports (id, project_id, export_type, filename, file_size, duration_seconds, created_at)
            VALUES (?, ?, 'audio_mp3', ?, ?, ?, ?);
            """,
            (export_id, project_id, filename, len(combined_audio), total_duration_estimate, now),
        )

    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"',
        "Content-Type": "audio/mpeg",
        "X-Export-Id": export_id,
        "X-Duration-Seconds": str(round(total_duration_estimate, 1)),
    }

    return Response(content=combined_audio, media_type="audio/mpeg", headers=headers)


def get_best_video_encoder(ffmpeg_exe: str) -> tuple[str, list[str]]:
    """Probe for GPU hardware acceleration (NVENC, QSV, AMF) or fall back to libx264."""
    for enc, args in [
        ("h264_nvenc", ["-preset", "p4", "-tune", "hq"]),
        ("h264_qsv", ["-preset", "veryfast"]),
        ("h264_amf", ["-quality", "speed"]),
    ]:
        try:
            res = subprocess.run(
                [ffmpeg_exe, "-hide_banner", "-f", "lavfi", "-i", "nullsrc=s=64x64:d=0.1", "-c:v", enc, "-f", "null", "-"],
                capture_output=True,
                timeout=1.5,
            )
            if res.returncode == 0:
                print(f"[Exporter] Detected GPU Hardware Acceleration: {enc}")
                return enc, args
        except Exception:
            continue

    return "libx264", ["-preset", "veryfast"]


async def _synthesize_single_line(
    line: dict[str, Any],
    lang: str,
    pitch_offset: int = 0,
    rate_offset: int = 0,
    is_story: bool = False,
) -> AudioSegment:
    """Synthesize a single dialogue line with full emotional prosody and custom pitch/rate offsets."""
    text = line.get("text", "").strip()
    if not text:
        return AudioSegment.silent(duration=300)

    lang = line.get("language") or lang

    # Strip bracket speaker tags so narration speaks dialogue naturally
    speech_text = re.sub(r"^\[[^\]]+\]:\s*", "", text).strip()
    if not speech_text:
        speech_text = text

    voice = line.get("voice")
    mood = line.get("style") or line.get("mood") or "Cinematic"

    line_rate = line.get("rateOffset", line.get("rate_offset"))
    custom_rate = line_rate if line_rate is not None else (f"{rate_offset:+d}%" if rate_offset != 0 else None)
    if isinstance(custom_rate, (int, float)):
        custom_rate = f"{int(custom_rate):+d}%"

    line_pitch = line.get("pitchOffset", line.get("pitch_offset"))
    custom_pitch = line_pitch if line_pitch is not None else (f"{pitch_offset:+d}Hz" if pitch_offset != 0 else None)
    if isinstance(custom_pitch, (int, float)):
        custom_pitch = f"{int(custom_pitch):+d}Hz"

    custom_volume = line.get("volumeOffset", line.get("volume_offset"))
    if isinstance(custom_volume, (int, float)):
        custom_volume = f"{int(custom_volume):+d}%"

    if is_story:
        actual_voice, rate_str, pitch_str, volume_str = story_voice_params(
            voice, mood, lang, custom_rate, custom_pitch, custom_volume
        )
    else:
        actual_voice, rate_str, pitch_str, volume_str = resolve_voice_and_acoustics(
            voice, mood, custom_rate, custom_pitch, custom_volume, lang
        )
    acting_text = preprocess_emotional_text(speech_text, lang)

    try:
        line_bytes = await synthesize_local(acting_text, lang, mood, custom_rate, voice=actual_voice)

        if line_bytes:
            ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
            dec = subprocess.run(
                [ffmpeg_exe, "-y", "-i", "pipe:0", "-f", "wav", "pipe:1"],
                input=bytes(line_bytes),
                capture_output=True,
            )
            if dec.returncode == 0 and dec.stdout:
                return AudioSegment.from_wav(io.BytesIO(dec.stdout))
    except Exception as e:
        print(f"[Warning] Failed to synthesize line: {e}")
        raise HTTPException(
            status_code=502,
            detail="Local voice generation failed. Check storage/voice-worker.log and retry; no passage was replaced by silence.",
        ) from e

    raise HTTPException(status_code=502, detail="Voice generation returned no usable audio. Retry the export.")


async def build_project_master_audio(
    proj: dict[str, Any],
    lines: list[dict[str, Any]],
    pitch_offset: int = 0,
    rate_offset: int = 0,
) -> tuple[AudioSegment, float]:
    """Synthesize dialogue lines concurrently with full emotion and mix with background music track."""
    lang = proj.get("language", "en")
    valid_lines = [l for l in lines if l.get("text", "").strip()]

    voice_segments: list[AudioSegment] = []
    narration_ms = 0
    if valid_lines:
        # Bound provider requests so a long story cannot flood the voice service.
        for start in range(0, len(valid_lines), 3):
            batch = valid_lines[start:start + 3]
            results = await asyncio.gather(*[
                _synthesize_single_line(
                    line, lang, pitch_offset, rate_offset, proj.get("story_mode") == "story"
                ) for line in batch
            ], return_exceptions=True)
            for line, segment in zip(batch, results, strict=True):
                if isinstance(segment, BaseException):
                    raise segment
                line["render_start_seconds"] = narration_ms / 1000
                narration_ms += len(segment)
                line["render_end_seconds"] = narration_ms / 1000
                voice_segments.append(segment)
                if proj.get("story_mode") == "story":
                    pause_ms = 240 if line["text"].rstrip().endswith((".", "!", "?", "؟")) else 120
                else:
                    pause_ms = 320
                voice_segments.append(AudioSegment.silent(duration=pause_ms))
                narration_ms += pause_ms
    else:
        raise HTTPException(status_code=400, detail="Add text to your story before exporting audio.")

    full_voice = AudioSegment.empty()
    for s in voice_segments:
        full_voice += s

    track_name = proj.get("background_track", "none")

    candidate_audio_dirs = [
        Path("storage/audio"),
        Path("../apps/backend/storage/audio"),
        Path("apps/backend/storage/audio"),
        Path("apps/desktop/public/audio"),
        Path("../desktop/public/audio"),
    ]

    music_file: Path | None = None
    if track_name and track_name != "none":
        for cdir in candidate_audio_dirs:
            p = cdir / track_name
            if p.exists():
                music_file = p
                break

    if music_file and music_file.exists() and float(proj.get("music_volume", 0.35)) > 0:
        try:
            ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
            dec_music = subprocess.run(
                [ffmpeg_exe, "-y", "-i", str(music_file), "-f", "wav", "pipe:1"],
                capture_output=True,
            )
            if dec_music.returncode == 0 and dec_music.stdout:
                music = AudioSegment.from_wav(io.BytesIO(dec_music.stdout))
            else:
                music = AudioSegment.silent(duration=3000)

            target_duration = len(full_voice) + 1200
            loops = (target_duration // max(1, len(music))) + 2
            looped = (music * loops)[:target_duration]

            # Normalize music_volume: database stores float 0.35; percentage stores 35.0
            raw_vol = float(proj.get("music_volume", 0.35))
            vol_fraction = raw_vol / 100.0 if raw_vol > 1.0 else raw_vol
            vol_fraction = max(0.0001, min(1.0, vol_fraction))

            # Apply the project's music attenuation while narration is present.
            ducking_db = max(-30.0, min(0.0, float(proj.get("ducking_db", -12.0))))
            db_adjust = 20.0 * math.log10(vol_fraction) + ducking_db
            looped = looped + db_adjust
            looped = looped.fade_out(1500)

            mixed_audio = looped.overlay(full_voice, position=0)
        except Exception as err:
            print(f"[Warning] Music mixing failed, falling back to pure voice: {err}")
            mixed_audio = full_voice
    else:
        mixed_audio = full_voice

    duration_sec = len(mixed_audio) / 1000.0
    return mixed_audio, duration_sec


@router.post("/projects/{project_id}/mixed-audio", status_code=status.HTTP_200_OK)
async def export_project_mixed_audio(
    project_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> Response:
    """Synthesize dialogue lines with Edge-TTS, stitch into master voice track,
    and blend background soundtrack with proper volume ducking and smooth fade-out.
    """
    user_id = user["id"]

    # 1. Fetch Project & Lines from DB
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, title, language, story_mode, background_track, music_volume, ducking_db FROM projects WHERE id = ? AND user_id = ?;",
            (project_id, user_id),
        )
        proj = cursor.fetchone()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found or access denied.",
            )

        cursor.execute(
            """
            SELECT id, speaker, voice, language, text, mood, sequence_order, performance_json
            FROM lines
            WHERE project_id = ?
            ORDER BY sequence_order ASC;
            """,
            (project_id,),
        )
        lines = [restore_line(dict(l)) for l in cursor.fetchall()]

    if not lines:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot export empty story. Please add dialogue lines first.",
        )

    proj_dict = dict(proj)
    mixed_audio, duration_sec = await build_project_master_audio(proj_dict, lines)

    out_buf = io.BytesIO()
    mixed_audio.export(out_buf, format="mp3", bitrate="192k")
    final_bytes = out_buf.getvalue()

    safe_title = sanitize_filename(proj_dict["title"])
    export_id = f"exp-{uuid.uuid4().hex[:10]}"
    filename = f"{safe_title}_master_mixed_{export_id}.mp3"
    file_path = EXPORTS_DIR / filename
    file_path.write_bytes(final_bytes)

    now = time.time()

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO exports (id, project_id, export_type, filename, file_size, duration_seconds, created_at)
            VALUES (?, ?, 'audio_master_mixed', ?, ?, ?, ?);
            """,
            (export_id, project_id, filename, len(final_bytes), duration_sec, now),
        )

    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"',
        "Content-Type": "audio/mpeg",
        "X-Export-Id": export_id,
        "X-Duration-Seconds": str(round(duration_sec, 1)),
    }

    return Response(content=final_bytes, media_type="audio/mpeg", headers=headers)


@router.post("/projects/{project_id}/subtitles")
def export_project_subtitles(
    project_id: str,
    format: str = Query("srt", pattern="^(srt|vtt)$"),
    payload: SubtitleExportPayload | None = None,
    user: dict[str, Any] = Depends(get_current_user),
) -> Response:
    """Generate broadcast-compliant Subtitle file (.srt or .vtt) with dialogue timings.
    Accepts client-measured actual timestamps if provided, or calculates high-accuracy cadence.
    """
    user_id = user["id"]

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, title FROM projects WHERE id = ? AND user_id = ?;",
            (project_id, user_id),
        )
        proj = cursor.fetchone()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found or access denied.",
            )

        cursor.execute(
            """
            SELECT id, speaker, text
            FROM lines
            WHERE project_id = ?
            ORDER BY sequence_order ASC;
            """,
            (project_id,),
        )
        lines = [dict(l) for l in cursor.fetchall()]

    if not lines:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot export subtitles for empty story.",
        )

    # Build index of measured client timings if provided
    measured_timings: dict[str, LineTimingInput] = {}
    if payload and payload.timings:
        for t in payload.timings:
            measured_timings[t.line_id] = t

    current_time = 0.5  # 500ms initial lead-in
    entries = []

    for idx, line in enumerate(lines, 1):
        text = line["text"].strip()
        if not text:
            continue

        speaker = line["speaker"].strip()
        caption_text = f"[{speaker}]: {text}" if speaker else text

        if line["id"] in measured_timings:
            t = measured_timings[line["id"]]
            start_time = t.start_seconds
            end_time = t.end_seconds
            current_time = max(current_time, end_time)
        else:
            words = len(text.split())
            duration = max(1.8, words / 2.7)
            start_time = current_time
            end_time = current_time + duration
            current_time = end_time + 0.45

        if format == "srt":
            start_str = format_srt_timestamp(start_time)
            end_str = format_srt_timestamp(end_time)
            entries.append(f"{idx}\n{start_str} --> {end_str}\n{caption_text}\n")
        else:
            start_str = format_vtt_timestamp(start_time)
            end_str = format_vtt_timestamp(end_time)
            entries.append(f"{idx}\n{start_str} --> {end_str}\n{caption_text}\n")

    if format == "vtt":
        subtitle_content = "WEBVTT - StoryForge Studio Subtitle Export\n\n" + "\n".join(entries)
        media_type = "text/vtt; charset=utf-8"
        ext = "vtt"
    else:
        subtitle_content = "\n".join(entries)
        media_type = "application/x-subrip; charset=utf-8"
        ext = "srt"

    safe_title = sanitize_filename(proj["title"])
    export_id = f"exp-{uuid.uuid4().hex[:10]}"
    filename = f"{safe_title}_{export_id}.{ext}"

    file_path = EXPORTS_DIR / filename
    file_path.write_text(subtitle_content, encoding="utf-8")

    now = time.time()
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO exports (id, project_id, export_type, filename, file_size, duration_seconds, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?);
            """,
            (export_id, project_id, f"subtitles_{ext}", filename, len(subtitle_content.encode("utf-8")), current_time, now),
        )

    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"',
        "Content-Type": media_type,
        "X-Export-Id": export_id,
    }

    return Response(content=subtitle_content, media_type=media_type, headers=headers)


@router.post("/projects/{project_id}/video", status_code=status.HTTP_200_OK)
async def export_project_video(
    project_id: str,
    payload: VideoExportPayload | None = None,
    user: dict[str, Any] = Depends(get_current_user),
) -> Response:
    """Render full production broadcast MP4 video:
    - Master dialogue audio synthesized & mixed with ducked soundtrack.
    - Story narrative duration divided equally across all chosen video clips.
    - Clips loop automatically if shorter than their allocated time slot.
    - Subtitles burned in the middle of frame.
    - Saved to exports storage and database, returned as downloadable MP4.
    """
    project, lines = video_export_snapshot(project_id, user["id"])
    return await render_project_video(project_id, project, lines, payload)


def video_export_snapshot(
    project_id: str, user_id: str,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, title, language, story_mode, background_track, music_volume, ducking_db FROM projects WHERE id = ? AND user_id = ?;",
            (project_id, user_id),
        )
        proj = cursor.fetchone()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found or access denied.",
            )

        cursor.execute(
            """
            SELECT id, speaker, voice, language, text, mood, sequence_order, performance_json
            FROM lines
            WHERE project_id = ?
            ORDER BY sequence_order ASC;
            """,
            (project_id,),
        )
        lines = [restore_line(dict(l)) for l in cursor.fetchall()]

    if not lines:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot render video for empty story. Please add lines first.",
        )

    return dict(proj), lines


async def render_project_video(
    project_id: str,
    proj_dict: dict[str, Any],
    lines: list[dict[str, Any]],
    payload: VideoExportPayload | None,
    *,
    stream_file: bool = False,
) -> Response:

    # 2. Synthesize Master Audio
    mixed_audio, duration_sec = await build_project_master_audio(proj_dict, lines)
    duration_sec = max(2.5, duration_sec)

    export_id = f"exp-{uuid.uuid4().hex[:10]}"
    safe_title = sanitize_filename(proj_dict["title"])
    temp_audio_file = EXPORTS_DIR / f"temp_{export_id}_audio.mp3"
    mixed_audio.export(str(temp_audio_file), format="mp3", bitrate="192k")

    # 3. Resolve Video Clips & AI Scene Images
    candidate_media_dirs = [
        Path(__file__).resolve().parent.parent.parent / "storage" / "media" / "videos",
        Path(__file__).resolve().parent.parent.parent / "storage" / "media" / "scenes",
        Path("storage/media/videos"),
        Path("storage/media/scenes"),
        Path("apps/backend/storage/media/videos"),
        Path("apps/backend/storage/media/scenes"),
        Path("../storage/media/videos"),
        Path("../storage/media/scenes"),
    ]

    requested_clips = [c.strip() for c in (payload.clip_ids if payload and payload.clip_ids else []) if c and c.strip()]
    if not requested_clips:
        requested_clips = [str(l["video_id"]) for l in lines if l.get("video_id")]
    if not requested_clips:
        raise HTTPException(422, "Choose relevant video clips before exporting.")

    all_media_exts = [".mp4", ".webm", ".mov", ".mkv", ".avi", ".jpg", ".jpeg", ".png", ".webp"]
    resolved_clip_paths: list[Path] = []
    for cid in requested_clips:
        found_path: Path | None = None
        # Check if cid is already a direct filepath
        p_direct = Path(cid)
        if p_direct.exists() and p_direct.is_file() and p_direct.stat().st_size > 0:
            found_path = p_direct

        if not found_path:
            for mdir in candidate_media_dirs:
                if not mdir.exists():
                    continue
                for ext in all_media_exts:
                    candidate = mdir / f"{cid}{ext}"
                    if candidate.exists() and candidate.stat().st_size > 0:
                        found_path = candidate
                        break
                    # Also check if cid already had extension
                    candidate_raw = mdir / cid
                    if candidate_raw.exists() and candidate_raw.is_file() and candidate_raw.stat().st_size > 0:
                        found_path = candidate_raw
                        break
                if found_path:
                    break
        if found_path:
            resolved_clip_paths.append(found_path)

    if len(resolved_clip_paths) != len(requested_clips):
        temp_audio_file.unlink(missing_ok=True)
        raise HTTPException(422, "A selected clip is missing locally. Import or download that clip before exporting; unrelated footage will not be substituted.")

    # Short shots in the same cyclic order used by the preview.
    clip_slot_seconds = min(8.0, duration_sec / len(resolved_clip_paths))
    shot_count = max(len(resolved_clip_paths), math.ceil(duration_sec / clip_slot_seconds))
    original_paths = resolved_clip_paths
    resolved_clip_paths = [original_paths[i % len(original_paths)] for i in range(shot_count)]
    num_clips = len(resolved_clip_paths)

    # 4. Generate Dynamic Punchy Subtitles Matching VideoPlayer Preview
    words_per_frame = payload.words_per_frame if payload and payload.words_per_frame else 4
    subtitle_style = (payload.subtitle_style if payload and payload.subtitle_style else "tiktok-viral").lower()
    measured_map = {t.line_id: t for t in payload.timings} if payload and payload.timings else {}
    current_time = 0.4
    all_subtitle_chunks: list[tuple[float, float, str]] = []

    for line in lines:
        txt = line["text"].strip()
        if not txt:
            continue
        clean_speech = clean_spoken_text(txt)
        if not clean_speech:
            continue

        # Use durations of the audio actually rendered, not word-rate guesses.
        start_s = float(line.get("render_start_seconds", 0))
        end_s = float(line.get("render_end_seconds", start_s))
        if end_s <= start_s:
            continue

        chunks = chunk_text_into_subtitles(
            clean_speech,
            start_s,
            end_s,
            words_per_frame=words_per_frame,
            strip_speaker=True,
        )
        all_subtitle_chunks.extend(chunks)

    srt_entries = []
    for idx, (cs, ce, ctext) in enumerate(all_subtitle_chunks, 1):
        srt_entries.append(
            f"{idx}\n{format_srt_timestamp(cs)} --> {format_srt_timestamp(ce)}\n{ctext}\n"
        )

    temp_srt_file = EXPORTS_DIR / f"temp_{export_id}.srt"
    temp_srt_file.write_text("\n".join(srt_entries), encoding="utf-8")

    # 5. Build FFmpeg Assembly Command
    is_16_9 = payload and payload.aspect_ratio == "16:9"
    is_1080p = payload and payload.resolution == "1080p"
    if is_16_9:
        target_w, target_h = (1920, 1080) if is_1080p else (1280, 720)
    else:
        target_w, target_h = (1080, 1920) if is_1080p else (720, 1280)

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    out_filename = f"{safe_title}_{export_id}.mp4"
    out_file_path = EXPORTS_DIR / out_filename

    # Construct visual filters: Ken Burns zoompan for images, rich cinematic grading for all
    filter_chains = []
    for i, cp in enumerate(resolved_clip_paths):
        is_still = cp.suffix.lower() in [".jpg", ".jpeg", ".png", ".webp"]
        if is_still:
            # Smooth cinematic Ken Burns zoom-in motion
            total_frames = max(30, int(clip_slot_seconds * 30))
            filter_chains.append(
                f"[{i}:v]zoompan=z='min(zoom+0.0012,1.22)':d={total_frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={target_w}x{target_h}:fps=30,"
                f"scale={target_w}:{target_h}:force_original_aspect_ratio=increase,crop={target_w}:{target_h},setsar=1,fps=30,"
                f"setpts=PTS-STARTPTS[v{i}]"
            )
        else:
            # Motion video loop with aspect crop & cinematic color grading
            filter_chains.append(
                f"[{i}:v]scale={target_w}:{target_h}:force_original_aspect_ratio=increase,crop={target_w}:{target_h},setsar=1,fps=30,"
                f"setpts=PTS-STARTPTS[v{i}]"
            )

    concat_inputs = "".join(f"[v{i}]" for i in range(num_clips))
    filter_chains.append(f"{concat_inputs}concat=n={num_clips}:v=1:a=0[vraw]")

    clean_srt_path = temp_srt_file.resolve().as_posix().replace(":", r"\:")
    font_size = 32 if is_1080p else 24
    margin_v = 75 if is_16_9 else 110

    # Subtitle Style Presets matching in-app VideoPlayer
    if subtitle_style == "tiktok-viral":
        sub_style_str = (
            f"Alignment=2,MarginV={margin_v},FontSize={font_size},"
            f"PrimaryColour=&H0000FFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=4,Shadow=2.5,Fontname=Arial,Bold=1"
        )
    elif subtitle_style == "gold-contrast":
        sub_style_str = (
            f"Alignment=2,MarginV={margin_v},FontSize={font_size},"
            f"PrimaryColour=&H0024BFFB,OutlineColour=&H00000000,BorderStyle=1,Outline=3.5,Shadow=2,Fontname=Arial,Bold=1"
        )
    elif subtitle_style == "boxed-matte":
        sub_style_str = (
            f"Alignment=2,MarginV={margin_v},FontSize={font_size},"
            f"PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&H99000000,BorderStyle=3,Outline=2,Shadow=0,Fontname=Arial,Bold=1"
        )
    else:  # clean-minimal
        sub_style_str = (
            f"Alignment=2,MarginV={margin_v},FontSize={font_size},"
            f"PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2.5,Shadow=3,Fontname=Arial,Bold=1"
        )

    filter_chains_with_sub = list(filter_chains)
    if payload and payload.burn_subtitles and temp_srt_file.exists() and temp_srt_file.stat().st_size > 0:
        filter_chains_with_sub.append(
            f"[vraw]subtitles='{clean_srt_path}':force_style='{sub_style_str}'[vout]"
        )
    else:
        filter_chains_with_sub.append("[vraw]null[vout]")


    encoder, encoder_args = get_best_video_encoder(ffmpeg_exe)

    base_cmd = [ffmpeg_exe, "-y", "-filter_complex_threads", "2"]
    for cp in resolved_clip_paths:
        is_still_image = cp.suffix.lower() in [".jpg", ".jpeg", ".png", ".webp"]
        if is_still_image:
            # Still images require -loop 1 for infinite frames clamped by -t
            base_cmd.extend(["-loop", "1", "-t", f"{clip_slot_seconds:.3f}", "-i", str(cp)])
        else:
            # Video loops use -stream_loop -1
            base_cmd.extend(["-stream_loop", "-1", "-t", f"{clip_slot_seconds:.3f}", "-i", str(cp)])
    base_cmd.extend(["-i", str(temp_audio_file)])

    cmd_with_subtitles = base_cmd + [
        "-filter_complex", ";".join(filter_chains_with_sub),
        "-map", "[vout]",
        "-map", f"{num_clips}:a:0",
        "-c:v", encoder,
    ] + encoder_args + [
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-t", f"{duration_sec:.3f}",
        "-shortest",
        "-movflags", "+faststart",
        str(out_file_path),
    ]

    # Run FFmpeg rendering
    res = await asyncio.to_thread(subprocess.run, cmd_with_subtitles, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"[Exporter] Hardware or subtitle burn failed, executing fallback CPU render: {res.stderr[-250:]}")
        cmd_fallback = base_cmd + [
            "-filter_complex", ";".join(filter_chains_with_sub),
            "-map", "[vout]",
            "-map", f"{num_clips}:a:0",
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "18",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "192k",
            "-t", f"{duration_sec:.3f}",
        "-shortest",
            "-movflags", "+faststart",
            str(out_file_path),
        ]
        res_fb = await asyncio.to_thread(subprocess.run, cmd_fallback, capture_output=True, text=True)
        if res_fb.returncode != 0:
            temp_audio_file.unlink(missing_ok=True)
            temp_srt_file.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"FFmpeg video render failed: {res_fb.stderr[-300:]}",
            )

    # Clean up temp working files
    temp_audio_file.unlink(missing_ok=True)
    temp_srt_file.unlink(missing_ok=True)

    if not out_file_path.exists() or out_file_path.stat().st_size == 0:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Rendered video file was empty.",
        )

    file_size = out_file_path.stat().st_size
    now = time.time()

    # 6. Record in Database
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO exports (id, project_id, export_type, filename, file_size, duration_seconds, created_at)
            VALUES (?, ?, 'video_mp4', ?, ?, ?, ?);
            """,
            (export_id, project_id, out_filename, file_size, duration_sec, now),
        )

    headers = {
        "Content-Disposition": f'attachment; filename="{out_filename}"',
        "Content-Type": "video/mp4",
        "X-Export-Id": export_id,
        "X-Duration-Seconds": str(round(duration_sec, 1)),
        "X-Clips-Count": str(num_clips),
    }

    if stream_file:
        return FileResponse(out_file_path, media_type="video/mp4", headers=headers)
    return Response(content=out_file_path.read_bytes(), media_type="video/mp4", headers=headers)


@router.get("/history", response_model=list[ExportSummaryResponse])
def list_exports(user: dict[str, Any] = Depends(get_current_user)) -> list[dict[str, Any]]:
    """List recent export records created by the user with direct download URLs."""
    user_id = user["id"]

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT e.id, e.export_type, e.filename, e.file_size, e.duration_seconds, e.created_at
            FROM exports e
            JOIN projects p ON e.project_id = p.id
            WHERE p.user_id = ?
            ORDER BY e.created_at DESC
            LIMIT 50;
            """,
            (user_id,),
        )
        rows = cursor.fetchall()

    return [
        {
            "id": r["id"],
            "export_type": r["export_type"],
            "filename": r["filename"],
            "file_size": r["file_size"],
            "duration_seconds": r["duration_seconds"],
            "created_at": r["created_at"],
            "download_url": f"/api/exporter/file/{r['filename']}",
        }
        for r in rows
    ]


@router.get("/file/{filename}")
def download_export_file(
    filename: str, user: dict[str, Any] = Depends(get_current_user)
) -> Response:
    """Download an existing exported video, audio, or subtitle file."""
    # Prevent directory traversal
    clean_name = Path(filename).name
    file_path = EXPORTS_DIR / clean_name

    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exported file not found.",
        )

    content = file_path.read_bytes()
    if clean_name.endswith(".mp4"):
        media_type = "video/mp4"
    elif clean_name.endswith(".mp3"):
        media_type = "audio/mpeg"
    else:
        media_type = "text/plain; charset=utf-8"

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{clean_name}"'},
    )


@router.post("/open-folder")
def open_exports_folder(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    """Open the exports directory in the native desktop file explorer."""
    try:
        if os.name == "nt":
            os.startfile(str(EXPORTS_DIR.resolve()))
        else:
            subprocess.Popen(["xdg-open", str(EXPORTS_DIR.resolve())])
        return {"status": "ok", "path": str(EXPORTS_DIR.resolve())}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to open folder: {e}")


@router.post("/open-file/{filename}")
def open_export_file_in_explorer(filename: str, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    """Select and highlight the exported file in Windows Explorer."""
    clean_name = Path(filename).name
    target = EXPORTS_DIR / clean_name
    if not target.exists():
        raise HTTPException(status_code=404, detail="Exported file not found.")

    try:
        if os.name == "nt":
            subprocess.Popen(f'explorer /select,"{target.resolve()}"')
        else:
            subprocess.Popen(["xdg-open", str(target.resolve())])
        return {"status": "ok", "file": str(target.resolve())}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to open file: {e}")
