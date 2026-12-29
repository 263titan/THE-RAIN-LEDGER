/**
 * Shared, versioned narrative data contracts.
 *
 * These types are the platform boundary: adapters normalize source material into
 * this model; engines consume it without depending on adapter implementations.
 */

export const NARRATIVE_SCHEMA_VERSION = "1.0" as const;

export type CanonStatus = "idea" | "proposed" | "draft" | "approved" | "retired";
export type SourceFormat = "yaml" | "markdown" | "fountain" | "novel" | "television" | "unknown";

export interface SourceProvenance {
  /** Repository-relative path, never an absolute machine path. */
  source_path?: string;
  source_format?: SourceFormat;
  /** One-based inclusive line range when the adapter can identify it. */
  start_line?: number;
  end_line?: number;
  /** Optional stable source fragment identifier, such as a heading or scene slug. */
  source_anchor?: string;
}

export interface CanonRelationship {
  type: string;
  target_id: string;
}

export interface CanonRecord extends SourceProvenance {
  source_path: string;
  id: string;
  type: string;
  name: string;
  status: CanonStatus;
  first_appearance?: string;
  relationships?: readonly CanonRelationship[];
  facts?: Readonly<Record<string, unknown>>;
  reviewed_on?: string;
  notes?: string;
}

export interface CharacterRecord extends CanonRecord {
  type: "character";
  aliases?: readonly string[];
  role?: string;
}

export interface LocationRecord extends CanonRecord {
  type: "location";
  aliases?: readonly string[];
  parent_location_id?: string;
}

export interface StoryEvent extends SourceProvenance {
  id: string;
  story_date?: string;
  order?: number;
  title?: string;
  location_id?: string;
  participant_ids?: readonly string[];
}

export interface StoryScene extends SourceProvenance {
  id: string;
  format: "novel" | "television";
  order: number;
  title?: string;
  chapter_id?: string;
  episode_id?: string;
  character_ids: readonly string[];
}

export interface ClueRecord extends SourceProvenance {
  id: string;
  seeded_in_scene: string;
  reveal_id: string;
}

export interface RevealRecord extends SourceProvenance {
  id: string;
  occurs_in_scene: string;
}

export interface ContinuityFact extends SourceProvenance {
  entity_id: string;
  key: string;
  value: unknown;
}

export interface NarrativeDataset {
  schema_version: typeof NARRATIVE_SCHEMA_VERSION;
  records: readonly CanonRecord[];
  events?: readonly StoryEvent[];
  scenes?: readonly StoryScene[];
  clues?: readonly ClueRecord[];
  reveals?: readonly RevealRecord[];
  novel_facts?: readonly ContinuityFact[];
  television_facts?: readonly ContinuityFact[];
}
