import test from "node:test";
import assert from "node:assert/strict";
import { hasValidationErrors, validateCanonRecords } from "../src/index.ts";

const validRecord = {
  id: "CHR-NYASHA",
  type: "character",
  name: "Nyasha Chikowore",
  status: "approved",
  source_path: "docs/MASTER_STORY_BIBLE_V1.md"
};

test("accepts a valid record with no references", () => {
  assert.deepEqual(validateCanonRecords([validRecord]), []);
});

test("reports duplicate stable IDs deterministically", () => {
  const issues = validateCanonRecords([validRecord, { ...validRecord, name: "Duplicate" }]);
  assert.equal(issues.length, 1);
  assert.equal(issues[0]?.code, "DUPLICATE_ID");
  assert.equal(issues[0]?.path, "records[1].id");
});

test("reports missing relationship targets", () => {
  const issues = validateCanonRecords([{
    ...validRecord,
    relationships: [{ type: "knows", target_id: "CHR-UNKNOWN" }]
  }]);
  assert.equal(issues.length, 1);
  assert.equal(issues[0]?.code, "MISSING_REFERENCE");
});

test("rejects missing required fields and unknown statuses", () => {
  const issues = validateCanonRecords([{ id: "BAD-1", status: "locked" }]);
  assert.ok(issues.some((issue) => issue.code === "REQUIRED_FIELD"));
  assert.ok(issues.some((issue) => issue.code === "INVALID_STATUS"));
  assert.equal(hasValidationErrors(issues), true);
});

test("rejects malformed IDs and relationship records", () => {
  const issues = validateCanonRecords([{
    ...validRecord,
    id: "bad id",
    relationships: [{ target_id: "CHR-NYASHA" }]
  }]);
  assert.ok(issues.some((issue) => issue.code === "INVALID_ID_FORMAT"));
  assert.ok(issues.some((issue) => issue.code === "INVALID_RELATIONSHIP"));
});

test("rejects non-array input without throwing", () => {
  const issues = validateCanonRecords(null);
  assert.equal(issues[0]?.code, "INPUT_NOT_ARRAY");
});
