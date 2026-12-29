import { NARRATIVE_SCHEMA_VERSION, type NarrativeDataset } from "@rain-ledger/story-schema";
import {
  buildAppearanceIndex,
  buildRelationshipGraph,
  buildTimeline,
  compareAdaptationFacts,
  validateClueRevealOrder,
  type EngineDiagnostic
} from "./engines.ts";
import { hasValidationErrors, validateNarrativeDataset, type ValidationIssue } from "./validation.ts";

export type StoryDataset = NarrativeDataset;

export interface AnalysisSummary {
  record_count: number;
  event_count: number;
  scene_count: number;
  relationship_count: number;
  appearance_count: number;
  validation_error_count: number;
  validation_warning_count: number;
  engine_error_count: number;
  engine_warning_count: number;
  adaptation_difference_count: number;
}

export interface StoryAnalysisReport {
  schema_version: typeof NARRATIVE_SCHEMA_VERSION;
  validation: readonly ValidationIssue[];
  graph: ReturnType<typeof buildRelationshipGraph>;
  timeline: ReturnType<typeof buildTimeline>;
  appearances: ReturnType<typeof buildAppearanceIndex>;
  clue_diagnostics: readonly EngineDiagnostic[];
  adaptation_differences: ReturnType<typeof compareAdaptationFacts>;
  summary: AnalysisSummary;
  has_errors: boolean;
}

/**
 * Run every deterministic analysis against one shared dataset.
 * The pipeline is read-only: it never mutates or promotes canon records.
 */
export function analyseStory(dataset: StoryDataset): StoryAnalysisReport {
  const validation = validateNarrativeDataset(dataset);
  const graph = buildRelationshipGraph(dataset.records);
  const timeline = buildTimeline(dataset.events ?? []);
  const scenes = dataset.scenes ?? [];
  const appearances = buildAppearanceIndex(scenes);
  const clueDiagnostics = validateClueRevealOrder(
    dataset.clues ?? [],
    dataset.reveals ?? [],
    scenes
  );
  const adaptationDifferences = compareAdaptationFacts(
    dataset.novel_facts ?? [],
    dataset.television_facts ?? []
  );

  const engineDiagnostics = [...timeline.diagnostics, ...clueDiagnostics];
  const validationErrors = validation.filter((item) => item.severity === "error").length;
  const validationWarnings = validation.filter((item) => item.severity === "warning").length;
  const engineErrors = engineDiagnostics.filter((item) => item.severity === "error").length;
  const engineWarnings = engineDiagnostics.filter((item) => item.severity === "warning").length;

  return {
    schema_version: NARRATIVE_SCHEMA_VERSION,
    validation,
    graph,
    timeline,
    appearances,
    clue_diagnostics: clueDiagnostics,
    adaptation_differences: adaptationDifferences,
    summary: {
      record_count: dataset.records.length,
      event_count: timeline.events.length,
      scene_count: scenes.length,
      relationship_count: graph.edges.length,
      appearance_count: appearances.length,
      validation_error_count: validationErrors,
      validation_warning_count: validationWarnings,
      engine_error_count: engineErrors,
      engine_warning_count: engineWarnings,
      adaptation_difference_count: adaptationDifferences.length
    },
    has_errors: hasValidationErrors(validation) || engineErrors > 0
  };
}
