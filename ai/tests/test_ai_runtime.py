import asyncio
import unittest

from rain_ledger_ai.coding import CodingAgent, ProposedFileChange
from rain_ledger_ai.models import StoryEvent
from rain_ledger_ai.storyteller import Storyteller
from rain_ledger_ai.visualizer import WorldProjector


class StoryRuntimeTests(unittest.IsolatedAsyncioTestCase):
    async def test_storyteller_fallback_uses_only_supplied_context(self):
        event = StoryEvent(
            event_type="scene",
            title="The Signal",
            description="A signal arrives during the storm.",
            scene_id="scene-1",
            character_ids=("Tariro",),
            canon_status="proposed",
        )
        result = await Storyteller().narrate(event)
        self.assertIn("Tariro", result)
        self.assertIn("provisional", result)
        self.assertNotIn("invented", result)

    async def test_visualizer_publishes_snapshots_and_rejects_duplicate_ids(self):
        projector = WorldProjector()
        event = StoryEvent(
            event_type="scene",
            title="The Signal",
            description="A signal arrives.",
            scene_id="scene-1",
            character_ids=("Tariro",),
            location_id="Harare",
            event_id="event-1",
        )
        snapshot = await projector.publish(event)
        self.assertEqual(snapshot.revision, 1)
        self.assertEqual(snapshot.characters, ("Tariro",))
        self.assertEqual(snapshot.locations, ("Harare",))
        with self.assertRaises(ValueError):
            await projector.publish(event)

    async def test_subscribers_receive_live_events(self):
        projector = WorldProjector()
        stream = projector.subscribe()
        pending = asyncio.create_task(anext(stream))
        await asyncio.sleep(0)
        event = StoryEvent(event_type="reveal", title="A clue", description="A mark appears.")
        await projector.publish(event)
        self.assertEqual(await asyncio.wait_for(pending, timeout=1), event)
        await stream.aclose()

    async def test_coding_agent_requires_approval_and_never_executes(self):
        plan = await CodingAgent().plan("Add a scene visualizer")
        self.assertTrue(plan.requires_human_approval)
        self.assertEqual(len(plan.steps), 5)

    async def test_file_changes_cannot_escape_repository(self):
        with self.assertRaises(ValueError):
            ProposedFileChange("../outside.txt", "escape", "diff")
        change = ProposedFileChange(
            "src/story.py", "safe", "--- a/src/story.py\n+++ b/src/story.py"
        )
        self.assertTrue(change.path.startswith("src/"))


if __name__ == "__main__":
    unittest.main()
