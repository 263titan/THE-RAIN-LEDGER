import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { NARRATIVE_SCHEMA_VERSION } from "@rain-ledger/story-schema";
import { validateNarrativeDataset } from "../src/validation.ts";

test("shared narrative schema publishes a versioned dataset contract", async () => {
  assert.equal(NARRATIVE_SCHEMA_VERSION, "1.0");
  const schemaUrl = new URL("../../story-schema/schema/dataset.schema.json", import.meta.url);
  const schema = JSON.parse(await readFile(schemaUrl, "utf8")) as {
    properties: Record<string, { const?: string }>;
    required: string[];
    $defs: Record<string, unknown>;
  };

  assert.deepEqual(schema.required, ["schema_version", "records"]);
  assert.equal(schema.properties.schema_version?.const, NARRATIVE_SCHEMA_VERSION);
  for (const entity of ["event", "scene", "clue", "reveal", "fact"]) {
    assert.ok(schema.$defs[entity], `missing shared schema definition: ${entity}`);
  }
});

test("dataset validator reports unsupported versions and broken cross-document references", () => {
  const issues = validateNarrativeDataset({
    schema_version: "2.0",
    records: [{
      id: "LOC-HARARE",
      type: "location",
      name: "Harare",
      status: "approved",
      source_path: "canon/locations/harare.yml"
    }],
    scenes: [{
      id: "SCN-01",
      format: "novel",
      order: 1,
      character_ids: ["LOC-HARARE", "CHR-MISSING"]
    }],
    reveals: [],
    clues: [{
      id: "CLUE-01",
      seeded_in_scene: "SCN-MISSING",
      reveal_id: "REV-MISSING"
    }]
  });

  const codes = issues.map((issue) => issue.code);
  assert.ok(codes.includes("UNSUPPORTED_SCHEMA_VERSION"));
  assert.ok(codes.includes("REFERENCE_TYPE_MISMATCH"));
  assert.ok(codes.includes("MISSING_CLUE_SEED_SCENE"));
  assert.ok(codes.includes("MISSING_REVEAL"));
  assert.deepEqual(issues, [...issues].sort((a, b) =>
    a.path < b.path ? -1 : a.path > b.path ? 1 : a.code.localeCompare(b.code)
  ));
});
