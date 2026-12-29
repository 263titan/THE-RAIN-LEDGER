import { parseDocument } from "yaml";
import type {
  CanonRecord,
  CharacterRecord,
  NarrativeDataset,
  SourceFormat,
  StoryScene
} from "@rain-ledger/story-schema";

export interface SourceFile {
  path: string;
  content: string;
}

export interface IngestionDiagnostic {
  severity: "error" | "warning";
  code: string;
  path: string;
  message: string;
  line?: number;
}

export interface IngestionResult<T> {
  items: readonly T[];
  diagnostics: readonly IngestionDiagnostic[];
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function slug(value: string): string {
  return value.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "UNTITLED";
}

function pathSlug(path: string): string {
  return slug(path.replace(/\\/g, "/").replace(/\.[^.]+$/, ""));
}

function splitList(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(/[,;|]/).map((item) => item.trim()).filter(Boolean);
}

function characterLookup(records: readonly CanonRecord[]): Map<string, string> {
  const result = new Map<string, string>();
  const firstNames = new Map<string, string[]>();
  for (const record of records) {
    if (record.type !== "character") continue;
    const character = record as CharacterRecord;
    for (const name of [record.name, ...(character.aliases ?? [])]) {
      result.set(name.trim().toLocaleLowerCase(), record.id);
    }
    const firstName = record.name.trim().split(/\s+/)[0]?.toLocaleLowerCase();
    if (firstName) firstNames.set(firstName, [...(firstNames.get(firstName) ?? []), record.id]);
  }
  // Screenplay cues commonly use a character's first name. Accept it only
  // when that first name is unique across the declared canon character set.
  for (const [name, ids] of firstNames) {
    if (ids.length === 1 && !result.has(name)) result.set(name, ids[0]!);
  }
  return result;
}

function idsForNames(names: readonly string[], lookup: Map<string, string>): string[] {
  return [...new Set(names.flatMap((name) => {
    const id = lookup.get(name.trim().toLocaleLowerCase());
    return id ? [id] : [];
  }))].sort(compareText);
}

/** Parse Markdown chapter/scene headings and explicit Characters metadata only. */
export function ingestMarkdownScenes(
  sources: readonly SourceFile[],
  canonRecords: readonly CanonRecord[] = []
): IngestionResult<StoryScene> {
  const diagnostics: IngestionDiagnostic[] = [];
  const scenes: StoryScene[] = [];
  const lookup = characterLookup(canonRecords);

  for (const source of [...sources].sort((a, b) => compareText(a.path, b.path))) {
    const lines = source.content.split(/\r?\n/);
    const headings: Array<{ line: number; level: number; title: string }> = [];
    lines.forEach((line, index) => {
      const trimmed = line.trimStart();
      let level = 0;
      while (level < trimmed.length && trimmed[level] === "#" && level < 7) level += 1;
      if (level >= 1 && level <= 6 && /\s/.test(trimmed[level] ?? "")) {
        let title = trimmed.slice(level).trim();
        while (title.endsWith("#")) title = title.slice(0, -1).trimEnd();
        if (title) headings.push({ line: index + 1, level, title });
      }
    });

    const chapterHeadings = headings.filter((heading) =>
      heading.level === 1 || /^scene\b/i.test(heading.title)
    );
    const sections = chapterHeadings.length
      ? chapterHeadings
      : [{ line: 1, level: 1, title: source.path.split("/").at(-1) ?? "Untitled chapter" }];

    sections.forEach((section, index) => {
      const nextLine = sections[index + 1]?.line ?? lines.length + 1;
      const body = lines.slice(section.line, nextLine - 1).join("\n");
      const metadata = /(?:\*\*)?Characters(?:\*\*)?\s*:\s*(.+)$/im.exec(body)?.[1];
      const names = splitList(metadata);
      const characterIds = idsForNames(names, lookup);
      if (metadata && names.length !== characterIds.length) {
        diagnostics.push({
          severity: "warning",
          code: "UNRESOLVED_MARKDOWN_CHARACTER",
          path: source.path,
          line: section.line,
          message: "One or more explicitly listed Characters names do not match a canon character name or alias."
        });
      }

      const sceneId = `SCN-NOVEL-${pathSlug(source.path)}-${String(index + 1).padStart(3, "0")}-${slug(section.title)}`;
      scenes.push({
        id: sceneId,
        format: "novel",
        order: scenes.length + 1,
        title: section.title,
        chapter_id: `CHP-${pathSlug(source.path)}`,
        character_ids: characterIds,
        source_path: source.path,
        source_format: "markdown",
        start_line: section.line,
        end_line: Math.max(section.line, nextLine - 1),
        source_anchor: section.title
      });
    });
  }

  return { items: scenes, diagnostics: diagnostics.sort((a, b) => compareText(a.path, b.path) || (a.line ?? 0) - (b.line ?? 0) || compareText(a.code, b.code)) };
}

function isFountainSceneHeading(value: string): boolean {
  const upper = value.toLocaleUpperCase();
  const prefixes = ["INT./EXT.", "INT/EXT", "INT.", "EXT.", "EST.", "I/E."];
  for (const prefix of prefixes) {
    if (!upper.startsWith(prefix)) continue;
    const remainder = value.slice(prefix.length);
    if (remainder.length > 0 && /\s/.test(remainder[0] ?? "") && remainder.trim().length > 0) {
      return true;
    }
  }
  return false;
}
const FOUNTAIN_TRANSITIONS = /^(?:CUT TO:|SMASH CUT TO:|FADE IN:|FADE OUT\.|DISSOLVE TO:|MATCH CUT TO:|END TEASER\.)$/i;
const FOUNTAIN_NON_CUES = /^(?:CONT'D|CONTINUED|V\.O\.|O\.S\.|PRE-LAP)$/i;

/** Parse Fountain scene headings and uppercase character cues without guessing narration. */
export function ingestFountainScenes(
  sources: readonly SourceFile[],
  canonRecords: readonly CanonRecord[] = []
): IngestionResult<StoryScene> {
  const diagnostics: IngestionDiagnostic[] = [];
  const scenes: StoryScene[] = [];
  const lookup = characterLookup(canonRecords);

  for (const source of [...sources].sort((a, b) => compareText(a.path, b.path))) {
    const lines = source.content.split(/\r?\n/);
    const starts = lines.flatMap((line, index) =>
      isFountainSceneHeading(line.trim()) ? [{ line: index + 1, title: line.trim() }] : []
    );
    if (starts.length === 0) {
      diagnostics.push({ severity: "warning", code: "NO_FOUNTAIN_SCENES", path: source.path, message: "No Fountain scene headings were found." });
      continue;
    }

    starts.forEach((scene, index) => {
      const endLine = starts[index + 1]?.line ? starts[index + 1].line - 1 : lines.length;
      const body = lines.slice(scene.line, endLine);
      const cueNames: string[] = [];
      body.forEach((line, offset) => {
        const value = line.trim();
        if (/^[A-Z][A-Z0-9 .()'-]{1,40}$/.test(value) && !FOUNTAIN_TRANSITIONS.test(value) && !FOUNTAIN_NON_CUES.test(value)) {
          const next = body[offset + 1]?.trim() ?? "";
          if (next && !next.startsWith("(") && !isFountainSceneHeading(next)) cueNames.push(value);
        }
      });
      const matchedIds = idsForNames(cueNames, lookup);
      const unmatched = [...new Set(cueNames)].filter((name) => !lookup.has(name.toLocaleLowerCase()));
      if (unmatched.length) {
        diagnostics.push({
          severity: "warning",
          code: "UNRESOLVED_FOUNTAIN_CHARACTER",
          path: source.path,
          line: scene.line,
          message: `Character cues not matched to canon: ${unmatched.sort(compareText).join(", ")}.`
        });
      }

      scenes.push({
        id: `SCN-TV-${pathSlug(source.path)}-${String(index + 1).padStart(3, "0")}-${slug(scene.title)}`,
        format: "television",
        order: scenes.length + 1,
        title: scene.title,
        episode_id: pathSlug(source.path),
        character_ids: matchedIds,
        source_path: source.path,
        source_format: "fountain",
        start_line: scene.line,
        end_line: endLine,
        source_anchor: scene.title
      });
    });
  }

  return { items: scenes, diagnostics: diagnostics.sort((a, b) => compareText(a.path, b.path) || (a.line ?? 0) - (b.line ?? 0) || compareText(a.code, b.code)) };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function yamlErrorLine(error: unknown): number | undefined {
  if (!isObject(error) || !Array.isArray(error.linePos)) return undefined;
  const first = error.linePos[0];
  return isObject(first) && typeof first.line === "number" ? first.line : undefined;
}

/**
 * Load a canon register and its referenced YAML records. Register IDs and
 * record IDs are preserved; the adapter never invents entity IDs.
 */
export function ingestYamlCanon(sources: readonly SourceFile[]): IngestionResult<CanonRecord> {
  const diagnostics: IngestionDiagnostic[] = [];
  const parsed = new Map<string, unknown>();

  for (const source of [...sources].sort((a, b) => compareText(a.path, b.path))) {
    const document = parseDocument(source.content, { uniqueKeys: true });
    if (document.errors.length) {
      for (const error of document.errors) {
        diagnostics.push({
          severity: "error",
          code: "YAML_PARSE_ERROR",
          path: source.path,
          ...(yamlErrorLine(error) === undefined ? {} : { line: yamlErrorLine(error) }),
          message: error.message
        });
      }
      continue;
    }
    parsed.set(source.path, document.toJS());
  }

  const registerEntry = [...parsed.entries()].find(([path]) => path.endsWith("canon-register.yml") || path.endsWith("canon-register.yaml"));
  if (!registerEntry) {
    diagnostics.push({ severity: "error", code: "CANON_REGISTER_MISSING", path: "canon/", message: "A canon-register.yml source is required to associate stable IDs with canon files." });
    return { items: [], diagnostics };
  }

  const [registerPath, registerValue] = registerEntry;
  if (!isObject(registerValue) || !Array.isArray(registerValue.records)) {
    diagnostics.push({ severity: "error", code: "INVALID_CANON_REGISTER", path: registerPath, message: "Canon register must contain a records array." });
    return { items: [], diagnostics };
  }

  const records: CanonRecord[] = [];
  for (const [index, entry] of registerValue.records.entries()) {
    if (!isObject(entry) || typeof entry.id !== "string" || typeof entry.type !== "string" || typeof entry.path !== "string") {
      diagnostics.push({ severity: "error", code: "INVALID_CANON_REGISTER_ENTRY", path: `${registerPath}:records[${index}]`, message: "Each register entry requires string id, type and path fields." });
      continue;
    }

    const directory = registerPath.slice(0, registerPath.lastIndexOf("/") + 1);
    const recordPath = `${directory}${entry.path}`;
    const value = parsed.get(recordPath);
    if (!isObject(value)) {
      diagnostics.push({ severity: "error", code: "CANON_SOURCE_MISSING", path: recordPath, message: `No parsed YAML source was supplied for registered ID "${entry.id}".` });
      continue;
    }
    const id = typeof value.id === "string" ? value.id : entry.id;
    if (id !== entry.id) {
      diagnostics.push({ severity: "error", code: "CANON_REGISTER_ID_MISMATCH", path: recordPath, message: `Register ID "${entry.id}" does not match source ID "${id}".` });
      continue;
    }
    if (typeof value.name !== "string" || typeof value.status !== "string") {
      diagnostics.push({ severity: "error", code: "CANON_REQUIRED_FIELD_MISSING", path: recordPath, message: "Canon YAML requires name and status fields." });
      continue;
    }

    const facts = Object.fromEntries(
      Object.entries(value).filter(([key]) => key !== "id" && key !== "name" && key !== "status")
    );
    records.push({
      id,
      type: entry.type,
      name: value.name,
      status: value.status as CanonRecord["status"],
      source_path: recordPath,
      source_format: "yaml",
      facts
    });
  }

  return {
    items: records.sort((a, b) => compareText(a.id, b.id)),
    diagnostics: diagnostics.sort((a, b) => compareText(a.path, b.path) || (a.line ?? 0) - (b.line ?? 0) || compareText(a.code, b.code))
  };
}

/** Compose normalized source adapters into the shared dataset without altering canon status. */
export function ingestStorySources(input: {
  canon: readonly SourceFile[];
  markdown?: readonly SourceFile[];
  fountain?: readonly SourceFile[];
}): { dataset: NarrativeDataset; diagnostics: readonly IngestionDiagnostic[] } {
  const canon = ingestYamlCanon(input.canon);
  const markdown = ingestMarkdownScenes(input.markdown ?? [], canon.items);
  const fountain = ingestFountainScenes(input.fountain ?? [], canon.items);
  return {
    dataset: {
      schema_version: "1.0",
      records: canon.items,
      scenes: [...markdown.items, ...fountain.items].sort((a, b) => compareText(a.id, b.id))
    },
    diagnostics: [...canon.diagnostics, ...markdown.diagnostics, ...fountain.diagnostics]
      .sort((a, b) => compareText(a.path, b.path) || (a.line ?? 0) - (b.line ?? 0) || compareText(a.code, b.code))
  };
}

export const SOURCE_FORMATS: readonly SourceFormat[] = ["yaml", "markdown", "fountain"];
