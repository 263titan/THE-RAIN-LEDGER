import type { CanonRecord } from "@rain-ledger/story-schema";

export type EngineSeverity = "error" | "warning" | "info";

export interface EngineDiagnostic {
  severity: EngineSeverity;
  code: string;
  path: string;
  message: string;
  entity_id?: string;
}

export interface GraphEdge {
  source_id: string;
  target_id: string;
  relationship: string;
}

export interface RelationshipGraph {
  nodes: readonly CanonRecord[];
  edges: readonly GraphEdge[];
}

export interface StoryEvent {
  id: string;
  story_date?: string;
  order?: number;
  title?: string;
  location_id?: string;
  participant_ids?: readonly string[];
  source_path?: string;
}

export interface TimelineResult {
  events: readonly StoryEvent[];
  diagnostics: readonly EngineDiagnostic[];
}

export interface StoryScene {
  id: string;
  format: "novel" | "television";
  order: number;
  title?: string;
  chapter_id?: string;
  episode_id?: string;
  character_ids: readonly string[];
  source_path?: string;
}

export interface CharacterAppearance {
  character_id: string;
  format: StoryScene["format"];
  scene_id: string;
  order: number;
  title?: string;
  source_path?: string;
}

export interface ClueRecord {
  id: string;
  seeded_in_scene: string;
  reveal_id: string;
  source_path?: string;
}

export interface RevealRecord {
  id: string;
  occurs_in_scene: string;
  source_path?: string;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isValidStoryDate(value: string | undefined): boolean {
  if (value === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function sortDiagnostics(items: EngineDiagnostic[]): EngineDiagnostic[] {
  return items.sort((a, b) =>
    compareText(a.path, b.path) ||
    compareText(a.code, b.code) ||
    compareText(a.message, b.message)
  );
}

/** Build a deterministic, read-only graph from declared canon relationships. */
export function buildRelationshipGraph(records: readonly CanonRecord[]): RelationshipGraph {
  const ids = new Set(records.map((record) => record.id));
  const edges: GraphEdge[] = [];

  for (const record of records) {
    for (const relationship of record.relationships ?? []) {
      if (ids.has(relationship.target_id)) {
        edges.push({
          source_id: record.id,
          target_id: relationship.target_id,
          relationship: relationship.type
        });
      }
    }
  }

  edges.sort((a, b) =>
    compareText(a.source_id, b.source_id) ||
    compareText(a.relationship, b.relationship) ||
    compareText(a.target_id, b.target_id)
  );

  return {
    nodes: [...records].sort((a, b) => compareText(a.id, b.id)),
    edges
  };
}

/** Sort events by explicit story date, then explicit order, then stable ID. */
export function buildTimeline(events: readonly StoryEvent[]): TimelineResult {
  const diagnostics: EngineDiagnostic[] = [];
  const seen = new Map<string, number>();

  events.forEach((event, index) => {
    const path = event.source_path ?? `events[${index}]`;
    if (seen.has(event.id)) {
      diagnostics.push({
        severity: "error",
        code: "DUPLICATE_EVENT_ID",
        path,
        entity_id: event.id,
        message: `Event ID "${event.id}" is duplicated.`
      });
    } else {
      seen.set(event.id, index);
    }

    if (event.story_date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(event.story_date)) {
      diagnostics.push({
        severity: "error",
        code: "INVALID_STORY_DATE",
        path,
        entity_id: event.id,
        message: "Story dates must use YYYY-MM-DD."
      });
    } else if (event.story_date !== undefined) {
      const parsed = new Date(`${event.story_date}T00:00:00.000Z`);
      if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== event.story_date) {
        diagnostics.push({
          severity: "error",
          code: "INVALID_STORY_DATE",
          path,
          entity_id: event.id,
          message: `"${event.story_date}" is not a valid calendar date.`
        });
      }
    }

    if (event.order !== undefined && !Number.isFinite(event.order)) {
      diagnostics.push({
        severity: "error",
        code: "INVALID_EVENT_ORDER",
        path,
        entity_id: event.id,
        message: "Event order must be a finite number."
      });
    }
  });

  const sorted = [...events].sort((a, b) => {
    // Invalid dates are diagnostic data, never chronological anchors.
    const dateA = isValidStoryDate(a.story_date) ? a.story_date! : "9999-99-99";
    const dateB = isValidStoryDate(b.story_date) ? b.story_date! : "9999-99-99";
    return compareText(dateA, dateB) ||
      (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
      compareText(a.id, b.id);
  });

  return { events: sorted, diagnostics: sortDiagnostics(diagnostics) };
}

/** Index declared character appearances without inferring unrecorded presence. */
export function buildAppearanceIndex(scenes: readonly StoryScene[]): readonly CharacterAppearance[] {
  const appearances: CharacterAppearance[] = [];

  for (const scene of scenes) {
    for (const characterId of new Set(scene.character_ids)) {
      appearances.push({
        character_id: characterId,
        format: scene.format,
        scene_id: scene.id,
        order: scene.order,
        ...(scene.title === undefined ? {} : { title: scene.title }),
        ...(scene.source_path === undefined ? {} : { source_path: scene.source_path })
      });
    }
  }

  return appearances.sort((a, b) =>
    compareText(a.character_id, b.character_id) ||
    compareText(a.format, b.format) ||
    a.order - b.order ||
    compareText(a.scene_id, b.scene_id)
  );
}

/** Check explicit clue seed/reveal references and ordering within each format. */
export function validateClueRevealOrder(
  clues: readonly ClueRecord[],
  reveals: readonly RevealRecord[],
  scenes: readonly StoryScene[]
): EngineDiagnostic[] {
  const diagnostics: EngineDiagnostic[] = [];
  const revealById = new Map(reveals.map((reveal) => [reveal.id, reveal]));
  const sceneById = new Map(scenes.map((scene) => [scene.id, scene]));

  for (const clue of clues) {
    const cluePath = clue.source_path ?? `clues/${clue.id}`;
    const reveal = revealById.get(clue.reveal_id);
    if (!reveal) {
      diagnostics.push({
        severity: "error",
        code: "MISSING_REVEAL",
        path: cluePath,
        entity_id: clue.id,
        message: `Reveal "${clue.reveal_id}" is not declared.`
      });
      continue;
    }

    const seedScene = sceneById.get(clue.seeded_in_scene);
    const revealScene = sceneById.get(reveal.occurs_in_scene);
    if (!seedScene) {
      diagnostics.push({
        severity: "error",
        code: "MISSING_CLUE_SEED_SCENE",
        path: cluePath,
        entity_id: clue.id,
        message: `Seed scene "${clue.seeded_in_scene}" is not declared.`
      });
      continue;
    }
    if (!revealScene) {
      diagnostics.push({
        severity: "error",
        code: "MISSING_REVEAL_SCENE",
        path: reveal.source_path ?? `reveals/${reveal.id}`,
        entity_id: reveal.id,
        message: `Reveal scene "${reveal.occurs_in_scene}" is not declared.`
      });
      continue;
    }
    if (seedScene.format !== revealScene.format) {
      diagnostics.push({
        severity: "warning",
        code: "CLUE_FORMAT_MISMATCH",
        path: cluePath,
        entity_id: clue.id,
        message: "Clue seed and reveal are declared in different formats; compare the adaptation intentionally."
      });
      continue;
    }
    if (seedScene.order >= revealScene.order) {
      diagnostics.push({
        severity: "warning",
        code: "CLUE_SEED_NOT_BEFORE_REVEAL",
        path: cluePath,
        entity_id: clue.id,
        message: "The clue seed is not ordered before its reveal in this format. Human review is required."
      });
    }
  }

  return sortDiagnostics(diagnostics);
}

export interface ContinuityFact {
  entity_id: string;
  key: string;
  value: unknown;
  source_path?: string;
}

export interface AdaptationDifference {
  entity_id: string;
  key: string;
  novel_value: unknown;
  television_value: unknown;
  novel_source?: string;
  television_source?: string;
}

/** Compare only explicitly supplied facts; differences are not automatically errors. */
export function compareAdaptationFacts(
  novelFacts: readonly ContinuityFact[],
  televisionFacts: readonly ContinuityFact[]
): AdaptationDifference[] {
  const keyOf = (fact: ContinuityFact) => `${fact.entity_id}\u0000${fact.key}`;
  const novel = new Map(novelFacts.map((fact) => [keyOf(fact), fact]));
  const television = new Map(televisionFacts.map((fact) => [keyOf(fact), fact]));
  const keys = [...new Set([...novel.keys(), ...television.keys()])].sort(compareText);
  const differences: AdaptationDifference[] = [];

  for (const key of keys) {
    const left = novel.get(key);
    const right = television.get(key);
    if (!left || !right || JSON.stringify(left.value) !== JSON.stringify(right.value)) {
      const exemplar = left ?? right!;
      differences.push({
        entity_id: exemplar.entity_id,
        key: exemplar.key,
        novel_value: left?.value,
        television_value: right?.value,
        ...(left?.source_path === undefined ? {} : { novel_source: left.source_path }),
        ...(right?.source_path === undefined ? {} : { television_source: right.source_path })
      });
    }
  }

  return differences;
}
