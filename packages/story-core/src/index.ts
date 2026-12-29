import { NARRATIVE_SCHEMA_VERSION, type CanonRecord, type NarrativeDataset } from "@rain-ledger/story-schema";

export type IssueSeverity = "error" | "warning";

export interface ValidationIssue {
  severity: IssueSeverity;
  code: string;
  path: string;
  message: string;
}

const REQUIRED_TEXT_FIELDS = ["id", "type", "name", "status", "source_path"] as const;
const VALID_STATUSES = new Set(["idea", "proposed", "draft", "approved", "retired"]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validate normalized canon records without modifying them.
 * YAML/Markdown/Fountain parsing is intentionally outside this first core slice.
 */
export function validateCanonRecords(input: unknown): ValidationIssue[] {
  if (!Array.isArray(input)) {
    return [{
      severity: "error",
      code: "INPUT_NOT_ARRAY",
      path: "$",
      message: "Expected an array of canon records."
    }];
  }

  const issues: ValidationIssue[] = [];
  const ids = new Map<string, number>();
  const records: Array<{ record: Record<string, unknown>; index: number }> = [];

  input.forEach((value: unknown, index: number) => {
    const basePath = `records[${index}]`;
    if (!isObject(value)) {
      issues.push({
        severity: "error",
        code: "RECORD_NOT_OBJECT",
        path: basePath,
        message: "Canon record must be an object."
      });
      return;
    }

    records.push({ record: value, index });

    for (const field of REQUIRED_TEXT_FIELDS) {
      if (typeof value[field] !== "string" || value[field].trim().length === 0) {
        issues.push({
          severity: "error",
          code: "REQUIRED_FIELD",
          path: `${basePath}.${field}`,
          message: `Required field "${field}" must be a non-empty string.`
        });
      }
    }

    if (typeof value.status === "string" && !VALID_STATUSES.has(value.status)) {
      issues.push({
        severity: "error",
        code: "INVALID_STATUS",
        path: `${basePath}.status`,
        message: `Unknown canon status "${value.status}".`
      });
    }

    if (typeof value.id === "string" && value.id.trim().length > 0) {
      if (!/^[A-Z][A-Z0-9_-]*$/.test(value.id)) {
        issues.push({
          severity: "error",
          code: "INVALID_ID_FORMAT",
          path: `${basePath}.id`,
          message: "Stable IDs must start with an uppercase letter and contain only uppercase letters, digits, underscores or hyphens."
        });
      }
      const firstIndex = ids.get(value.id);
      if (firstIndex !== undefined) {
        issues.push({
          severity: "error",
          code: "DUPLICATE_ID",
          path: `${basePath}.id`,
          message: `ID "${value.id}" is already declared at records[${firstIndex}].id.`
        });
      } else {
        ids.set(value.id, index);
      }
    }
  });

  for (const { record, index } of records) {
    const relationships = record.relationships;
    if (relationships === undefined) continue;
    if (!Array.isArray(relationships)) {
      issues.push({
        severity: "error",
        code: "RELATIONSHIPS_NOT_ARRAY",
        path: `records[${index}].relationships`,
        message: "Relationships must be an array when supplied."
      });
      continue;
    }

    relationships.forEach((relationship: unknown, relationshipIndex: number) => {
      const path = `records[${index}].relationships[${relationshipIndex}]`;
      if (
        !isObject(relationship) ||
        typeof relationship.type !== "string" ||
        relationship.type.trim() === "" ||
        typeof relationship.target_id !== "string" ||
        relationship.target_id.trim() === ""
      ) {
        issues.push({
          severity: "error",
          code: "INVALID_RELATIONSHIP",
          path,
          message: "Relationship must contain non-empty type and target_id values."
        });
        return;
      }
      if (!ids.has(relationship.target_id)) {
        issues.push({
          severity: "error",
          code: "MISSING_REFERENCE",
          path: `${path}.target_id`,
          message: `Referenced ID "${relationship.target_id}" does not exist in this record set.`
        });
      }
    });
  }

  const compare = (left: string, right: string): number =>
    left < right ? -1 : left > right ? 1 : 0;

  return issues.sort((a, b) =>
    compare(a.path, b.path) ||
    compare(a.code, b.code) ||
    compare(a.message, b.message)
  );
}

export function hasValidationErrors(issues: readonly ValidationIssue[]): boolean {
  return issues.some((issue) => issue.severity === "error");
}

/**
 * Validate the shared narrative dataset contract and cross-document references.
 * This is a read-only structural pass; chronology and editorial ordering remain
 * the responsibility of their independent engines.
 */
export function validateNarrativeDataset(input: unknown): ValidationIssue[] {
  if (!isObject(input)) {
    return [{
      severity: "error",
      code: "DATASET_NOT_OBJECT",
      path: "$",
      message: "Expected a narrative dataset object."
    }];
  }

  const issues: ValidationIssue[] = [];
  if (input.schema_version !== NARRATIVE_SCHEMA_VERSION) {
    issues.push({
      severity: "error",
      code: "UNSUPPORTED_SCHEMA_VERSION",
      path: "schema_version",
      message: `Expected narrative schema version "${NARRATIVE_SCHEMA_VERSION}".`
    });
  }

  const records = input.records;
  if (!Array.isArray(records)) {
    issues.push({
      severity: "error",
      code: "RECORDS_NOT_ARRAY",
      path: "records",
      message: "Narrative datasets must contain a records array."
    });
    return issues.sort((a, b) => a.path.localeCompare(b.path) || a.code.localeCompare(b.code));
  }
  issues.push(...validateCanonRecords(records));

  const ids = new Set<string>();
  const recordTypes = new Map<string, string>();
  for (const [index, record] of records.entries()) {
    if (isObject(record) && typeof record.id === "string") {
      ids.add(record.id);
      if (typeof record.type === "string") recordTypes.set(record.id, record.type);
    }
    }

  const validateArray = (field: string): Array<Record<string, unknown>> => {
    const value = input[field];
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
      issues.push({
        severity: "error",
        code: "COLLECTION_NOT_ARRAY",
        path: field,
        message: `"${field}" must be an array when supplied.`
      });
      return [];
    }
    const result: Array<Record<string, unknown>> = [];
    value.forEach((item: unknown, index: number) => {
      if (!isObject(item)) {
        issues.push({
          severity: "error",
          code: "COLLECTION_ITEM_NOT_OBJECT",
          path: `${field}[${index}]`,
          message: `Each ${field} item must be an object.`
        });
      } else {
        result.push(item);
      }
    });
    return result;
  };

  const events = validateArray("events");
  const scenes = validateArray("scenes");
  const clues = validateArray("clues");
  const reveals = validateArray("reveals");
  const novelFacts = validateArray("novel_facts");
  const televisionFacts = validateArray("television_facts");

  const checkText = (items: readonly Record<string, unknown>[], collection: string, fields: readonly string[]) => {
    items.forEach((item, index) => {
      for (const field of fields) {
        if (typeof item[field] !== "string" || item[field].trim() === "") {
          issues.push({
            severity: "error",
            code: "REQUIRED_FIELD",
            path: `${collection}[${index}].${field}`,
            message: `Required field "${field}" must be a non-empty string.`
          });
        }
      }
    });
  };

  const checkReference = (target: unknown, path: string) => {
    if (typeof target === "string" && target.length > 0 && !ids.has(target)) {
      issues.push({
        severity: "error",
        code: "MISSING_REFERENCE",
        path,
        message: `Referenced ID "${target}" does not exist in the canon record set.`
      });
    }
  };

  checkText(events, "events", ["id"]);
  events.forEach((event, index) => {
    checkReference(event.location_id, `events[${index}].location_id`);
    if (event.participant_ids !== undefined) {
      if (!Array.isArray(event.participant_ids)) {
        issues.push({ severity: "error", code: "INVALID_PARTICIPANT_IDS", path: `events[${index}].participant_ids`, message: "participant_ids must be an array." });
      } else {
        event.participant_ids.forEach((id: unknown, itemIndex: number) => checkReference(id, `events[${index}].participant_ids[${itemIndex}]`));
      }
    }
  });

  checkText(scenes, "scenes", ["id", "format"]);
  const sceneIds = new Set<string>();
  scenes.forEach((scene, index) => {
    if (typeof scene.id === "string") sceneIds.add(scene.id);
    if (scene.format !== "novel" && scene.format !== "television") {
      issues.push({ severity: "error", code: "INVALID_SCENE_FORMAT", path: `scenes[${index}].format`, message: "Scene format must be novel or television." });
    }
    if (typeof scene.order !== "number" || !Number.isFinite(scene.order)) {
      issues.push({ severity: "error", code: "INVALID_SCENE_ORDER", path: `scenes[${index}].order`, message: "Scene order must be a finite number." });
    }
    if (!Array.isArray(scene.character_ids)) {
      issues.push({ severity: "error", code: "INVALID_CHARACTER_IDS", path: `scenes[${index}].character_ids`, message: "character_ids must be an array." });
    } else {
      scene.character_ids.forEach((id: unknown, itemIndex: number) => {
        const path = `scenes[${index}].character_ids[${itemIndex}]`;
        checkReference(id, path);
        if (typeof id === "string" && ids.has(id) && recordTypes.get(id) !== "character") {
          issues.push({ severity: "error", code: "REFERENCE_TYPE_MISMATCH", path, message: `"${id}" is not declared as a character record.` });
        }
      });
    }
  });

  checkText(reveals, "reveals", ["id", "occurs_in_scene"]);
  const revealIds = new Set(reveals.flatMap((item) => typeof item.id === "string" ? [item.id] : []));
  reveals.forEach((reveal, index) => {
    if (typeof reveal.occurs_in_scene === "string" && !sceneIds.has(reveal.occurs_in_scene)) {
      issues.push({ severity: "error", code: "MISSING_REVEAL_SCENE", path: `reveals[${index}].occurs_in_scene`, message: `Scene "${reveal.occurs_in_scene}" is not declared.` });
    }
  });

  checkText(clues, "clues", ["id", "seeded_in_scene", "reveal_id"]);
  clues.forEach((clue, index) => {
    if (typeof clue.seeded_in_scene === "string" && !sceneIds.has(clue.seeded_in_scene)) {
      issues.push({ severity: "error", code: "MISSING_CLUE_SEED_SCENE", path: `clues[${index}].seeded_in_scene`, message: `Scene "${clue.seeded_in_scene}" is not declared.` });
    }
    if (typeof clue.reveal_id === "string" && !revealIds.has(clue.reveal_id)) {
      issues.push({ severity: "error", code: "MISSING_REVEAL", path: `clues[${index}].reveal_id`, message: `Reveal "${clue.reveal_id}" is not declared.` });
    }
  });

  for (const [collection, facts] of [["novel_facts", novelFacts], ["television_facts", televisionFacts]] as const) {
    checkText(facts, collection, ["entity_id", "key"]);
    facts.forEach((fact, index) => checkReference(fact.entity_id, `${collection}[${index}].entity_id`));
  }

  return issues.sort((a, b) =>
    a.path < b.path ? -1 : a.path > b.path ? 1 :
    a.code < b.code ? -1 : a.code > b.code ? 1 :
    a.message < b.message ? -1 : a.message > b.message ? 1 : 0
  );
}

export type { CanonRecord };

export * from "./engines.ts";

export * from "./pipeline.ts";
