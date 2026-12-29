import type { CanonRecord } from "@rain-ledger/story-schema";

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

export type { CanonRecord };

export * from "./engines.ts";

export * from "./pipeline.ts";
