# Story Engine and Package Architecture

## Current implementation status

The Story Engine is now beginning its first executable slice. It is not yet the complete functional specification.

- `@rain-ledger/story-schema` defines the first structured canon record contract and JSON Schema.
- `@rain-ledger/story-core` contains a deterministic, read-only validator for normalized record arrays.
- Node's test runner covers duplicate IDs, required fields, status values and missing relationship targets.
- YAML, Markdown and Fountain adapters, timeline logic, clue/reveal analysis, CLI commands and report generation remain future work.

## Dependency direction

`story-schema` → `story-core` → future adapters and CLI → future read-only studio.

The core must remain deterministic and independent of Next.js, browser APIs, databases, network services and generative AI. It must never edit source story files.

## Package rules

- TypeScript source is the default for new engine code.
- Packages use explicit names, exports, version numbers and Node engine requirements.
- Internal dependencies use pnpm workspace references.
- `pnpm-lock.yaml` is committed and CI uses frozen-lockfile installs.
- No package is published until its API, tests, license and release notes are reviewed.
- Rust is considered only after profiling demonstrates a real bottleneck. Go is not part of the initial engine.
- A warning is an editorial prompt, not a declaration that a creative choice is wrong.

## Next implementation gates

1. Add strict static type-checking and schema validation to CI.
2. Add YAML and Markdown adapters with source-line provenance.
3. Validate the existing canon register without changing canon status.
4. Add timeline and character appearance reports.
5. Add clue/reveal dependency checks.
6. Add a CLI and deterministic Markdown/JSON output.
7. Add a read-only browser only after the CLI and data contracts are stable.
