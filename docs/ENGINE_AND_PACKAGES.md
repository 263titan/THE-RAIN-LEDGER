# Story Engine and Package Architecture

## Current implementation status

The engine is an incremental, deterministic TypeScript system. Implemented capabilities are deliberately limited to explicit structured inputs; the repository's Markdown/YAML/Fountain files are not yet parsed automatically.

- `@rain-ledger/story-schema` defines the initial canon record contract and JSON Schema 2020-12.
- `@rain-ledger/story-core` validates normalized canon record arrays, stable IDs, statuses, required fields and relationship references.
- The core now also provides a deterministic relationship graph, date-aware event timeline, character appearance index, clue/reveal ordering checks and explicit novel/television fact comparison.
- Unit tests cover the implemented engines, including malformed dates, missing references, ordering warnings and adaptation differences.
- All engines are read-only. They report declared facts; they do not infer canon, edit manuscripts or decide whether a creative choice is good.

## Engine boundaries

| Engine | Responsibility | Status |
|---|---|---|
| Schema | Versioned contracts and TypeScript types | Initial v1 |
| Validation | Record shape, required fields, IDs and references | Implemented for normalized records |
| Relationship graph | Deterministic nodes and typed edges | Initial |
| Timeline | Explicit event date/order validation and sorting | Initial |
| Appearance | Character-to-scene index by format | Initial |
| Clue/reveal | Explicit seed/reveal references and order checks | Initial |
| Adaptation continuity | Compare declared novel and television facts | Initial |
| Source adapters | YAML, Markdown and Fountain parsing with provenance | Planned |
| CLI/reporting | Commands, Markdown and JSON diagnostics | Planned |
| Studio integration | Read-only browser and graph visualisation | Later |

## Dependency direction

`story-schema` → `story-core` → source adapters / CLI / reports → read-only Studio.

The core must remain deterministic and independent of Next.js, browser APIs, databases, network services and generative AI. It must never edit source story files.

## Package rules

- TypeScript is the first implementation language.
- Packages use explicit names, exports, versions and Node engine requirements.
- Internal dependencies use pnpm workspace references.
- `pnpm-lock.yaml` is committed and CI uses frozen-lockfile installs.
- No package is published until its API, tests, licensing and release notes are reviewed.
- Rust is considered only after profiling demonstrates a measurable bottleneck. Go is not part of the initial engine.
- Warnings are editorial prompts, not declarations that a creative choice is wrong.
- Package publication remains disabled until the proprietary GitHub Packages access model and release process are explicitly configured.

## Engineering gates

1. Add strict static type-checking and schema validation to CI.
2. Define and version the full entity/event/scene/clue contracts.
3. Implement YAML and Markdown adapters with source-line provenance.
4. Validate the existing canon register without changing canon status.
5. Add timeline, appearance, clue and adaptation reports over parsed source data.
6. Add a CLI with stable exit codes and machine-readable output.
7. Add fixture-based regression tests and performance baselines.
8. Add a read-only browser only after the CLI and data contracts are stable.
