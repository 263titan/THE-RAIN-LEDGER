"""Typed, provider-neutral event contracts for the living story world."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4


@dataclass(frozen=True, slots=True)
class StoryEvent:
    event_type: str
    title: str
    description: str
    scene_id: str | None = None
    character_ids: tuple[str, ...] = ()
    location_id: str | None = None
    canon_status: str = "proposed"
    occurred_at: str = field(default_factory=lambda: datetime.now(UTC).isoformat())
    event_id: str = field(default_factory=lambda: str(uuid4()))

    def __post_init__(self) -> None:
        if not isinstance(self.event_type, str) or not self.event_type.strip():
            raise ValueError("event_type is required")
        if not isinstance(self.title, str) or not self.title.strip():
            raise ValueError("title is required")
        if not isinstance(self.description, str):
            raise ValueError("description must be a string")
        if not isinstance(self.canon_status, str) or self.canon_status not in {
            "proposed",
            "approved",
            "rejected",
            "non_canon",
        }:
            raise ValueError("unsupported canon_status")
        if not isinstance(self.event_id, str) or not self.event_id.strip():
            raise ValueError("event_id is required")
        if not isinstance(self.character_ids, tuple) or any(
            not isinstance(character_id, str) or not character_id.strip()
            for character_id in self.character_ids
        ):
            raise ValueError("character_ids must be a tuple of non-empty strings")
        if self.location_id is not None and not isinstance(self.location_id, str):
            raise ValueError("location_id must be a string or null")
        if self.scene_id is not None and not isinstance(self.scene_id, str):
            raise ValueError("scene_id must be a string or null")
        if not isinstance(self.occurred_at, str):
            raise ValueError("occurred_at must be a string")

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True, slots=True)
class StorySnapshot:
    revision: int
    events: tuple[StoryEvent, ...]
    characters: tuple[str, ...]
    locations: tuple[str, ...]
    active_scene_id: str | None
    canon_is_read_only: bool = True

    def to_dict(self) -> dict[str, Any]:
        return {
            "revision": self.revision,
            "events": [event.to_dict() for event in self.events],
            "characters": list(self.characters),
            "locations": list(self.locations),
            "active_scene_id": self.active_scene_id,
            "canon_is_read_only": self.canon_is_read_only,
        }
