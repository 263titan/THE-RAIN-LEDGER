"""Narration orchestration with a swappable language-model provider."""

from __future__ import annotations

from collections.abc import Awaitable, Callable, Mapping
from typing import Protocol

from .models import StoryEvent


class NarrationProvider(Protocol):
    async def narrate(self, context: Mapping[str, object]) -> str: ...


class Storyteller:
    """Turns explicit story context into narration without inventing canon."""

    def __init__(self, provider: NarrationProvider | None = None) -> None:
        self._provider = provider

    async def narrate(self, event: StoryEvent, *, style: str = "cinematic") -> str:
        context: dict[str, object] = {
            "title": event.title,
            "description": event.description,
            "scene_id": event.scene_id,
            "character_ids": event.character_ids,
            "location_id": event.location_id,
            "canon_status": event.canon_status,
            "style": style,
            "instruction": (
                "Narrate only the supplied facts. Do not add characters, events, "
                "locations, motives or canon facts that are not in the context. "
                "Treat proposed material as provisional."
            ),
        }
        if self._provider is not None:
            return await self._provider.narrate(context)
        return self._grounded_fallback(event, style)

    @staticmethod
    def _grounded_fallback(event: StoryEvent, style: str) -> str:
        cast = ", ".join(event.character_ids) if event.character_ids else "The scene"
        place = f" at {event.location_id}" if event.location_id else ""
        provisional = (
            " This moment remains provisional."
            if event.canon_status == "proposed"
            else ""
        )
        return f"[{style}] {cast}{place}: {event.description}{provisional}"


class FunctionNarrationProvider:
    """Adapter for an async callable supplied by a configured model integration."""

    def __init__(self, callback: Callable[[Mapping[str, object]], Awaitable[str]]) -> None:
        self._callback = callback

    async def narrate(self, context: Mapping[str, object]) -> str:
        return await self._callback(context)
