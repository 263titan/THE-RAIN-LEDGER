"""Tests for the local Story Studio HTTP event bridge."""

from __future__ import annotations

import json
import threading
import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer

from rain_ledger_ai.models import StoryEvent
from rain_ledger_ai.server import EventStore, StoryStudioHandler


class StoryStudioServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), StoryStudioHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.port = cls.server.server_port

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def request(self, method: str, path: str, payload: dict | None = None) -> tuple[int, dict]:
        connection = HTTPConnection("127.0.0.1", self.port, timeout=3)
        body = json.dumps(payload).encode() if payload is not None else None
        headers = {"Content-Type": "application/json"} if body else {}
        connection.request(method, path, body=body, headers=headers)
        response = connection.getresponse()
        result = json.loads(response.read())
        connection.close()
        return response.status, result

    def test_event_store_revision_cursor(self) -> None:
        store = EventStore(limit=3)
        first = store.publish(
            StoryEvent(
                event_id="cursor-one", event_type="test", title="One", description="One"
            )
        )
        store.publish(
            StoryEvent(
                event_id="cursor-two", event_type="test", title="Two", description="Two"
            )
        )
        batch = store.wait_for_revision(first["revision"], timeout=0.01)
        self.assertEqual([revision for revision, _ in batch], [2])

    def test_event_store_requires_positive_history_limit(self) -> None:
        with self.assertRaises(ValueError):
            EventStore(limit=0)

    def test_health_and_snapshot(self) -> None:
        status, health = self.request("GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(health["status"], "ok")
        status, snapshot = self.request("GET", "/api/snapshot")
        self.assertEqual(status, 200)
        self.assertTrue(snapshot["canon_is_read_only"])

    def test_publish_and_duplicate_event_protection(self) -> None:
        event = {
            "event_id": "server-test-event",
            "event_type": "test",
            "title": "A test event",
            "description": "An explicitly supplied test fact.",
            "character_ids": ["Tariro"],
            "location_id": "archive",
            "canon_status": "proposed",
        }
        status, result = self.request("POST", "/api/events", event)
        self.assertEqual(status, 201)
        self.assertEqual(result["event"]["canon_status"], "proposed")
        status, result = self.request("POST", "/api/events", event)
        self.assertEqual(status, 400)
        self.assertIn("duplicate", result["error"])

    def test_public_event_api_cannot_promote_canon(self) -> None:
        status, result = self.request(
            "POST",
            "/api/events",
            {
                "event_id": "blocked-canon-event",
                "event_type": "test",
                "title": "Attempted canon promotion",
                "description": "This must not be accepted as canon.",
                "canon_status": "approved",
            },
        )
        self.assertEqual(status, 400)
        self.assertIn("cannot create or promote", result["error"])

    def test_invalid_event_fields_are_rejected(self) -> None:
        status, result = self.request(
            "POST",
            "/api/events",
            {
                "event_id": "invalid-character-event",
                "event_type": "test",
                "title": "Invalid character data",
                "description": "Character IDs must be a list of strings.",
                "character_ids": [7],
                "canon_status": "proposed",
            },
        )
        self.assertEqual(status, 400)
        self.assertIn("character_ids", result["error"])

    def test_narration_fallback_is_grounded(self) -> None:
        status, result = self.request(
            "POST",
            "/api/narrate",
            {
                "event": {
                    "event_type": "question",
                    "title": "What is here?",
                    "description": "A record room holds the supplied documents.",
                    "location_id": "archive",
                    "canon_status": "proposed",
                }
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(result["provider"], "grounded-fallback")
        self.assertIn("provisional", result["narration"])


if __name__ == "__main__":
    unittest.main()
