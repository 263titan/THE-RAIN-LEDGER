# Story Engine — Functional Specification v1
**Status:** Functional specification v1. The normalized-record core and first deterministic analysis engines are implemented incrementally; source parsing, CLI and reporting remain unimplemented.  
**Primary user:** Project creator / novelist / television story editor.  
**Primary goal:** Catch continuity errors early and make the shared canon reusable across a novel and series without automating creative judgement.

## 1. Product principles
- Human authors own story decisions.
- Approved canon is explicit and versioned.
- Draft text is never silently rewritten.
- Every warning points to a source file and stable entity ID.
- The same data can support both novel and screen adaptation.
- Offline-first, portable files and deterministic outputs.
- No generative AI dependency in the core validator.

## 2. First release scope
### In scope
1. Parse canon records and manuscript metadata.
2. Validate stable IDs and references.
3. Detect duplicate IDs and missing linked entities.
4. Validate timeline ordering and date formats.
5. Detect contradictions in explicit structured facts (age, location, event date, status).
6. Produce a character appearance matrix across chapters and episodes.
7. Produce a clue / reveal dependency report.
8. Compare novel and series continuity declarations.
9. Export human-readable Markdown and machine-readable JSON reports.

### Out of scope for v1
- Automatically writing or rewriting scenes.
- Judging whether dialogue is good.
- Claiming a plot twist is original.
- Predicting audience response.
- Automatically promoting proposed canon to approved.
- Replacing an editor, cultural reader, lawyer or subject-matter expert.

## 3. Proposed package boundaries
- story-schema: JSON Schema and TypeScript types for entities, events, scenes, episodes and decisions.
- story-core: pure deterministic parsing, reference graph, chronology and validation.
- story-cli: command-line interface for local and CI checks.
- story-adapters: Markdown, YAML and Fountain metadata readers.
- story-report: Markdown / JSON diagnostics.
- story-graph (later): visual exploration of character, event and clue relationships.

TypeScript is the first implementation language. Rust is considered only if profiling shows a measurable CPU-bound bottleneck. Go is not required for the first release.

## 4. Canon data model
Every record has:
- id: stable unique identifier
- type: character / location / event / system / object / organisation / clue / reveal
- name: display name
- status: idea / proposed / draft / approved / retired
- source_path: repository-relative source
- first_appearance: optional chapter or episode ID
- relationships: typed references to other IDs
- facts: structured, typed facts where validation is needed
- reviewed_on: optional ISO date
- notes: free-text editorial context

Events additionally have:
- story_date or relative_order
- location_id
- participants
- causes and consequences
- evidence_sources

Scenes additionally have:
- scene_id
- format (novel / television)
- chapter_id or episode_id
- location_id and time
- POV or scene focus
- characters_present
- objective, obstacle, turn and consequence

## 5. Validation classes
- ERROR: broken reference, duplicate ID, impossible date ordering or invalid schema.
- WARNING: conflicting age/date declarations, character absent from a location, clue revealed before setup, unused character or unresolved timeline dependency.
- INFO: proposed canon, missing research citation, unreviewed language note or optional metadata.

A warning is not proof that a story choice is wrong. It is a prompt for human review.

## 6. Continuity graph
Nodes: characters, locations, events, objects, systems, clues and reveals.  
Edges: knows, related_to, present_at, caused, discovered, recorded_by, stored_at, revealed_in, depends_on.

The graph should answer:
- Where has a character been, and when?
- Who knows a secret at each point?
- Which clues support a reveal?
- Which scenes depend on a technology rule?
- Which novel scenes differ from their TV adaptation?
- What downstream records are affected by a canon change?

## 7. Clue and reveal engine
A clue record declares:
- clue_id
- first_seed
- repeats
- interpretation_before_reveal
- actual_meaning
- reveal_id
- payoff_location
- status

The validator checks whether a reveal has at least one prior seed and whether the seed appears before the reveal in each format. It cannot judge whether the clue is subtle, fair or emotionally satisfying.

## 8. CLI contract (planned)
- story validate: full validation
- story canon: list entities by type/status
- story timeline: ordered events and unresolved dates
- story appearances: character / location appearances by format
- story clues: clue-to-reveal map
- story diff: compare two canon revisions
- story report --format markdown|json

Exit codes: 0 = no errors; 1 = validation errors; 2 = input/configuration failure. Warnings do not fail CI unless project policy later changes.

## 9. Quality requirements
- Deterministic output for identical input.
- No destructive operations.
- Clear file and line references where possible.
- Unit tests for every validator.
- Fixture corpus includes intentionally broken canon.
- Schema migrations are explicit and versioned.
- CI runs without secrets.
- CLI can validate the project without launching the web app.

## 10. Delivery gates
1. Approve schema design.
2. Implement parser and schema validator.
3. Add reference integrity checks.
4. Add timeline and appearance reports.
5. Add clue/reveal checks.
6. Add adaptation comparison.
7. Only then consider Rust acceleration or graph UI.

## 11. Acceptance criteria for v1
A project contributor can run one command and receive a report that identifies duplicate IDs, missing references, conflicting structured dates/ages, unresolved canon states and clue-order problems, with actionable file references. The tool never modifies story content.
