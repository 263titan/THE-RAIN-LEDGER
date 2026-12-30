"""Local HTTP/SSE bridge for the Story Studio; bind to loopback by default."""

from __future__ import annotations

import asyncio
import json
import os
import threading
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import parse_qs, urlsplit

from .models import StoryEvent
from .providers import configured_narration_provider
from .storyteller import Storyteller
from .world_intelligence import build_world_context


class EventStore:
    """Thread-safe event log with bounded history and SSE subscribers."""

    def __init__(self, limit: int = 500) -> None:
        if limit < 1:
            raise ValueError("event history limit must be positive")
        self._events: deque[tuple[int, StoryEvent]] = deque(maxlen=limit)
        self._ids: set[str] = set()
        self._revision = 0
        self._condition = threading.Condition()

    def publish(self, event: StoryEvent) -> dict[str, Any]:
        with self._condition:
            if event.event_id in self._ids:
                raise ValueError(f"duplicate event_id: {event.event_id}")
            if len(self._events) == self._events.maxlen:
                self._ids.discard(self._events[0][1].event_id)
            self._revision += 1
            self._events.append((self._revision, event))
            self._ids.add(event.event_id)
            self._condition.notify_all()
            return self.snapshot()

    def snapshot(self) -> dict[str, Any]:
        with self._condition:
            events = [event for _, event in self._events]
            return {
                "revision": self._revision,
                "events": [event.to_dict() for event in events],
                "characters": sorted({name for event in events for name in event.character_ids}),
                "locations": sorted({event.location_id for event in events if event.location_id}),
                "active_scene_id": next(
                    (event.scene_id for event in reversed(events) if event.scene_id), None
                ),
                "canon_is_read_only": True,
            }

    def wait_for_revision(
        self, revision: int, timeout: float = 15.0
    ) -> list[tuple[int, StoryEvent]]:
        with self._condition:
            self._condition.wait_for(lambda: self._revision > revision, timeout=timeout)
            return [(number, event) for number, event in self._events if number > revision]


STORE = EventStore()
MAX_BODY_BYTES = 64 * 1024


class StoryStudioHandler(BaseHTTPRequestHandler):
    server_version = "RainLedgerStudio/0.1"
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: object) -> None:
        if os.environ.get("RAIN_LEDGER_HTTP_LOG") == "1":
            super().log_message(format, *args)

    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict[str, Any]:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError as error:
            raise ValueError("invalid content length") from error
        if length < 2 or length > MAX_BODY_BYTES:
            raise ValueError("request body must be between 2 bytes and 64 KiB")
        try:
            payload = json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, UnicodeDecodeError) as error:
            raise ValueError("request body must be valid JSON") from error
        if not isinstance(payload, dict):
            raise ValueError("request body must be a JSON object")
        return payload

    def do_GET(self) -> None:
        if self.path == "/api/health":
            self._send_json(200, {"status": "ok", "service": "rain-ledger-story-studio"})
        elif self.path == "/api/snapshot":
            self._send_json(200, STORE.snapshot())
        elif self.path == "/api/events":
            self._stream_events()
        elif self.path.startswith("/api/world/context"):
            location_id = parse_qs(urlsplit(self.path).query).get("location_id", [""])[0]
            try:
                self._send_json(200, build_world_context(location_id, STORE.snapshot()))
            except ValueError as error:
                self._send_json(400, {"error": str(error)})
        else:
            self._send_json(404, {"error": "not found"})

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._send_cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _send_cors_headers(self) -> None:
        origin = self.headers.get("Origin", "")
        allowed = {
            "http://localhost:4173",
            "http://127.0.0.1:4173",
            *(
                item.strip()
                for item in os.environ.get("RAIN_LEDGER_ALLOWED_ORIGINS", "").split(",")
                if item.strip()
            ),
        }
        if origin in allowed:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_POST(self) -> None:
        try:
            payload = self._read_json()
            if self.path == "/api/events":
                event_data = dict(payload)
                if isinstance(event_data.get("character_ids"), list):
                    event_data["character_ids"] = tuple(event_data["character_ids"])
                event = StoryEvent(**event_data)
                if event.canon_status not in {
                    "proposed",
                    "non_canon",
                }:
                    raise ValueError(
                        "The public event API cannot create or promote approved canon."
                    )
                snapshot = STORE.publish(event)
                self._send_json(201, {"event": event.to_dict(), "revision": snapshot["revision"]})
                return
            if self.path == "/api/narrate":
                event_data = dict(payload.get("event", {}))
                if isinstance(event_data.get("character_ids"), list):
                    event_data["character_ids"] = tuple(event_data["character_ids"])
                event = StoryEvent(**event_data)
                provider = configured_narration_provider()
                storyteller = Storyteller(provider)
                narration = asyncio.run(
                    storyteller.narrate(event, style=str(payload.get("style", "cinematic"))[:40])
                )
                self._send_json(
                    200,
                    {
                        "narration": narration,
                        "provider": "configured-model" if provider else "grounded-fallback",
                        "canon_status": event.canon_status,
                        "narration_status": "non_canon",
                    },
                )
                return
            self._send_json(404, {"error": "not found"})
        except (TypeError, ValueError) as error:
            self._send_json(400, {"error": str(error)})
        except RuntimeError as error:
            self._send_json(502, {"error": str(error)})

    def _stream_events(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache, no-transform")
        self.send_header("Connection", "keep-alive")
        self._send_cors_headers()
        self.end_headers()
        revision = STORE.snapshot()["revision"]
        self.wfile.write(f"event: ready\ndata: {json.dumps({'revision': revision})}\n\n".encode())
        self.wfile.flush()
        while True:
            batch = STORE.wait_for_revision(revision)
            if not batch:
                self.wfile.write(b": keep-alive\n\n")
                self.wfile.flush()
                continue
            for event_revision, event in batch:
                revision = event_revision
                payload = json.dumps(event.to_dict(), ensure_ascii=False)
                self.wfile.write(
                    f"id: {revision}\nevent: story-event\ndata: {payload}\n\n".encode()
                )
            self.wfile.flush()


def main() -> None:
    host = os.environ.get("RAIN_LEDGER_API_HOST", "127.0.0.1")
    port = int(os.environ.get("RAIN_LEDGER_API_PORT", "8787"))
    if host not in {"127.0.0.1", "localhost"}:
        raise RuntimeError(
            "The development API binds to loopback only. Use an authenticated production gateway."
        )
    server = ThreadingHTTPServer((host, port), StoryStudioHandler)
    print(f"THE RAIN LEDGER Story Studio API listening on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Story Studio API.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
