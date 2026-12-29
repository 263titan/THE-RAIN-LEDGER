import test from "node:test";
import assert from "node:assert/strict";
import { analyseStory } from "../src/pipeline.ts";

test("analysis pipeline composes engines into a deterministic read-only report", () => {
  const records = Object.freeze([
    Object.freeze({
      id: "CHR-ADA",
      type: "character",
      name: "Ada",
      status: "proposed" as const,
      source_path: "canon/characters/ada.yml",
      relationships: Object.freeze([])
    })
  ]);
  const dataset = Object.freeze({
    schema_version: "1.0" as const,
    records,
    events: Object.freeze([
      Object.freeze({ id: "EVT-LATE", story_date: "2038-05-02" }),
      Object.freeze({ id: "EVT-EARLY", story_date: "2038-01-10" }),
      Object.freeze({ id: "EVT-BAD", story_date: "2038-02-30" })
    ]),
    scenes: Object.freeze([
      Object.freeze({ id: "SCN-1", format: "novel" as const, order: 1, character_ids: Object.freeze(["CHR-ADA"]) })
    ])
  });

  const first = analyseStory(dataset);
  const second = analyseStory(dataset);

  assert.deepEqual(first, second);
  assert.deepEqual(first.timeline.events.map((event) => event.id), [
    "EVT-EARLY", "EVT-LATE", "EVT-BAD"
  ]);
  assert.equal(first.summary.record_count, 1);
  assert.equal(first.summary.scene_count, 1);
  assert.equal(first.summary.appearance_count, 1);
  assert.equal(first.summary.validation_error_count, 0);
  assert.equal(first.summary.engine_error_count, 1);
  assert.equal(first.has_errors, true);
  assert.equal(records[0]?.status, "proposed");
});
