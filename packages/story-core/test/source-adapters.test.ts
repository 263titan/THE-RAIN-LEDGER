import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ingestFountainScenes,
  ingestMarkdownScenes,
  ingestStorySources,
  ingestYamlCanon
} from "../src/source-adapters.ts";
import type { CanonRecord } from "@rain-ledger/story-schema";

const read = (path: string) => readFileSync(path, "utf8");
const canonPaths = [
  "canon/canon-register.yml",
  "canon/characters/nyasha-chikowore.yml",
  "canon/characters/tapiwa.yml",
  "canon/characters/mai-rudo.yml",
  "canon/characters/gideon-munyaradzi.yml",
  "canon/characters/kudzai.yml",
  "canon/locations/harare.yml",
  "canon/world-rules/mvura.yml"
];
const canonSources = canonPaths.map((path) => ({ path, content: read(path) }));

test("YAML canon adapter reads the real register and preserves declared IDs/status", () => {
  const result = ingestYamlCanon(canonSources);
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.items.length, 7);
  assert.ok(result.items.some((record) => record.id === "CHR-NYASHA" && record.status === "proposed"));
  assert.ok(result.items.every((record) => record.source_format === "yaml" && record.source_path.startsWith("canon/")));
});

test("Markdown adapter creates stable chapter scene IDs and line provenance from the real manuscript", () => {
  const source = { path: "stories/novel/manuscript/chapter-001-opening.md", content: read("stories/novel/manuscript/chapter-001-opening.md") };
  const canon = ingestYamlCanon(canonSources).items;
  const first = ingestMarkdownScenes([source], canon);
  const second = ingestMarkdownScenes([source], canon);
  assert.deepEqual(first.items, second.items);
  assert.equal(first.items.length, 1);
  assert.equal(first.items[0]?.format, "novel");
  assert.equal(first.items[0]?.start_line, 1);
  assert.equal(first.items[0]?.source_format, "markdown");
  assert.match(first.items[0]?.id ?? "", /^SCN-NOVEL-/);
});

test("Fountain adapter extracts real screenplay scenes, character cues and source lines", () => {
  const source = { path: "stories/series/scripts/S01E01-the-signal.fountain", content: read("stories/series/scripts/S01E01-the-signal.fountain") };
  const canon = ingestYamlCanon(canonSources).items;
  const result = ingestFountainScenes([source], canon);
  assert.ok(result.items.length >= 4);
  assert.ok(result.items.every((scene) => scene.format === "television" && scene.source_format === "fountain" && typeof scene.start_line === "number"));
  assert.ok(result.items.some((scene) => scene.character_ids.includes("CHR-NYASHA")));
});

test("combined ingestion produces a shared dataset without changing proposed canon", () => {
  const result = ingestStorySources({
    canon: canonSources,
    markdown: [{ path: "stories/novel/manuscript/chapter-001-opening.md", content: read("stories/novel/manuscript/chapter-001-opening.md") }],
    fountain: [{ path: "stories/series/scripts/S01E01-the-signal.fountain", content: read("stories/series/scripts/S01E01-the-signal.fountain") }]
  });
  assert.equal(result.dataset.schema_version, "1.0");
  assert.equal(result.dataset.records.find((record) => record.id === "CHR-NYASHA")?.status, "proposed");
  assert.ok((result.dataset.scenes?.length ?? 0) >= 5);
});

test("adapters report missing register and malformed YAML instead of fabricating records", () => {
  const missing = ingestYamlCanon([{ path: "canon/characters/example.yml", content: "id: CHR-X\nname: Example\nstatus: proposed\n" }]);
  assert.ok(missing.diagnostics.some((item) => item.code === "CANON_REGISTER_MISSING"));
  const malformed = ingestYamlCanon([{ path: "canon/canon-register.yml", content: "records: [\n" }]);
  assert.ok(malformed.diagnostics.some((item) => item.code === "YAML_PARSE_ERROR"));
});

test("Markdown does not infer character appearances from prose mentions", () => {
  const canon: CanonRecord[] = [{ id: "CHR-NYASHA", type: "character", name: "Nyasha Chikowore", status: "proposed", source_path: "canon/characters/nyasha.yml" }];
  const result = ingestMarkdownScenes([{ path: "chapter.md", content: "# Chapter 1\nNyasha Chikowore enters the room.\n" }], canon);
  assert.deepEqual(result.items[0]?.character_ids, []);
});
