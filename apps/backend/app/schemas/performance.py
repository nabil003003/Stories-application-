"""Persisted delivery settings shared by editing and rendering."""

from typing import Any, Literal

from pydantic import BaseModel, Field


class LinePerformance(BaseModel):
    style: str | None = None
    rateOffset: str | None = Field(default=None, pattern=r"^[+-]?\d+%$")
    pitchOffset: str | None = Field(default=None, pattern=r"^[+-]?\d+Hz$")
    volumeOffset: str | None = Field(default=None, pattern=r"^[+-]?\d+%$")
    emotion: Literal["cheating", "happy", "drama", "fear", "scream", "frustration", "confusion"] | None = None
    emotionLabel: str | None = None
    cameraShot: Literal["close-up", "medium", "over-the-shoulder", "two-shot", "reaction"] | None = None
    visualCue: str | None = None
    videoId: str | None = None


def performance_json(line: LinePerformance) -> str:
    return line.model_dump_json(include=set(LinePerformance.model_fields), exclude_none=True)


def restore_line(row: dict[str, Any]) -> dict[str, Any]:
    line = dict(row)
    stored = line.pop("performance_json", "{}")
    performance = LinePerformance.model_validate_json(stored or "{}")
    line.update(performance.model_dump(exclude_none=True))
    return line
