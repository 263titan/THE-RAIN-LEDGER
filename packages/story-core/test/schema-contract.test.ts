import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { NARRATIVE_SCHEMA_VERSION } from "@rain-ledger/story-schema";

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
