import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAppearanceIndex,
  buildRelationshipGraph,
  buildTimeline,
  compareAdaptationFacts,
  validateClueRevealOrder
} from "../src/engines.ts";
import type { CanonRecord } from "@rain-ledger/story-schema";

const record = (id: string, relationships: CanonRecord["relationships"] = []): CanonRecord => ({
  id, type: "character", name: id, status: "proposed", source_path: "canon/test.yml", relationships
});

test("relationship graph is stable and excludes dangling references", () => {
  const graph = buildRelationshipGraph([
    record("CHR-B", [{ type: "knows", target_id: "CHR-A" }]),
    record("CHR-A"),
    record("CHR-C", [{ type: "knows", target_id: "MISSING" }])
  ]);
  assert.deepEqual(graph.nodes.map((node) => node.id), ["CHR-A", "CHR-B", "CHR-C"]);
  assert.deepEqual(graph.edges, [{ source_id: "CHR-B", target_id: "CHR-A", relationship: "knows" }]);
});

test("timeline sorts by date and reports impossible calendar dates", () => {
  const result = buildTimeline([
    { id: "EVT-B", story_date: "2038-05-02" },
    { id: "EVT-A", story_date: "2038-01-10" },
    { id: "EVT-C", story_date: "2038-02-30" }
  ]);
  assert.deepEqual(result.events.map((event) => event.id), ["EVT-A", "EVT-B", "EVT-C"]);
  assert.ok(result.diagnostics.some((item) => item.code === "INVALID_STORY_DATE"));
});

test("appearance index is deterministic and de-duplicates a character per scene", () => {
  const result = buildAppearanceIndex([
    { id: "SCN-2", format: "novel", order: 2, character_ids: ["CHR-A", "CHR-A", "CHR-B"] },
    { id: "SCN-1", format: "novel", order: 1, character_ids: ["CHR-A"] }
  ]);
  assert.deepEqual(result.map((item) => [item.character_id, item.scene_id]), [
    ["CHR-A", "SCN-1"], ["CHR-A", "SCN-2"], ["CHR-B", "SCN-2"]
  ]);
});

test("clue validator warns when a seed is not before its reveal", () => {
  const diagnostics = validateClueRevealOrder(
    [{ id: "CLUE-1", seeded_in_scene: "SCN-2", reveal_id: "REV-1" }],
    [{ id: "REV-1", occurs_in_scene: "SCN-1" }],
    [
      { id: "SCN-1", format: "novel", order: 1, character_ids: [] },
      { id: "SCN-2", format: "novel", order: 2, character_ids: [] }
    ]
  );
  assert.ok(diagnostics.some((item) => item.code === "CLUE_SEED_NOT_BEFORE_REVEAL"));
});

test("clue validator reports missing reveal and seed references", () => {
  const diagnostics = validateClueRevealOrder(
    [{ id: "CLUE-1", seeded_in_scene: "MISSING-SCENE", reveal_id: "MISSING-REVEAL" }],
    [],
    []
  );
  assert.equal(diagnostics[0]?.code, "MISSING_REVEAL");
});

test("adaptation comparison reports only explicit differences and omissions", () => {
  const differences = compareAdaptationFacts(
    [{ entity_id: "CHR-A", key: "age", value: 30, source_path: "novel.yml" }],
    [
      { entity_id: "CHR-A", key: "age", value: 31, source_path: "tv.yml" },
      { entity_id: "CHR-A", key: "occupation", value: "archivist" }
    ]
  );
  assert.equal(differences.length, 2);
  assert.deepEqual(differences.map((item) => item.key), ["age", "occupation"]);
});
