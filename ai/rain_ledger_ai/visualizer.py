"""Deterministic live-world projection and event subscription primitives."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from dataclasses import replace

from .models import StoryEvent, StorySnapshot


class WorldProjector:
    """Projects story events into snapshots; never writes to the canon store."""

    def __init__(self, *, history_limit: int = 500) -> None:
        if history_limit < 1:
            raise ValueError("history_limit must be positive")
        self._history_limit = history_limit
        self._events: list[StoryEvent] = []
        self._subscribers: set[asyncio.Queue[StoryEvent]] = set()
        self._revision = 0
        self._lock = asyncio.Lock()

    async def publish(self, event: StoryEvent) -> StorySnapshot:
        async with self._lock:
            if any(existing.event_id == event.event_id for existing in self._events):
                raise ValueError(f"duplicate event_id: {event.event_id}")
            self._events.append(event)
            self._events = self._events[-self._history_limit :]
            self._revision += 1
            for queue in tuple(self._subscribers):
                if queue.full():
                    try:
                        queue.get_nowait()
                    except asyncio.QueueEmpty:
                        pass
                queue.put_nowait(event)
            return self.snapshot()

    def snapshot(self) -> StorySnapshot:
        characters = tuple(sorted({c for e in self._events for c in e.character_ids}))
        locations = tuple(sorted({e.location_id for e in self._events if e.location_id}))
        active = next((e.scene_id for e in reversed(self._events) if e.scene_id), None)
        return StorySnapshot(
            revision=self._revision,
            events=tuple(self._events),
            characters=characters,
            locations=locations,
            active_scene_id=active,
        )

    async def subscribe(self, *, queue_size: int = 32) -> AsyncIterator[StoryEvent]:
        if queue_size < 1:
            raise ValueError("queue_size must be positive")
        queue: asyncio.Queue[StoryEvent] = asyncio.Queue(maxsize=queue_size)
        self._subscribers.add(queue)
        try:
            while True:
                yield await queue.get()
        finally:
            self._subscribers.discard(queue)

    def snapshot_at_revision(self, revision: int) -> StorySnapshot:
        if revision == self._revision:
            return self.snapshot()
        if revision < 0 or revision > self._revision:
            raise ValueError("revision is outside the known history")
        events = tuple(self._events[:revision])
        characters = tuple(sorted({c for e in events for c in e.character_ids}))
        locations = tuple(sorted({e.location_id for e in events if e.location_id}))
        active = next((e.scene_id for e in reversed(events) if e.scene_id), None)
        return StorySnapshot(revision, events, characters, locations, active)
