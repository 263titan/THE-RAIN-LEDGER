# Story Engine and Package Architecture

## Current implementation status

The Story Engine is a deterministic, read-only multi-language platform built around one shared, versioned narrative contract.

- `@263titan/story-schema` is the authoritative contract package. It defines schema version `1.0`, canon records, character and location record types, events, scenes, clues, reveals, adaptation facts and source provenance.
- JSON Schema 2020-12 is published for both individual canon records and complete narrative datasets.
- `@263titan/story-core` consumes the shared schema types. It validates normalized canon records and provides independent relationship, timeline, appearance, clue/reveal and adaptation-analysis engines.
- `analyseStory()` is a convenience orchestrator over the independent engines. It accepts the shared versioned dataset and returns a deterministic aggregate report; it does not own the entity contracts or engine implementations.
- Tests cover deterministic output, malformed dates, missing references, ordering warnings, adaptation differences, shared schema exports and preservation of canon status.
- Source ingestion is implemented for YAML canon registers, Markdown manuscript scenes and Fountain screenplay scenes, preserving source provenance and refusing to infer character appearances from prose.
- The Rust 1.101.0 native graph engine provides weak/strong components, weighted PageRank, cycle-aware topological analysis and weighted shortest paths for heavier graph workloads.

## Architecture invariants

1. **Schema owns the contract.** Domain types and JSON Schema live in `story-schema`; engines do not redefine domain entities.
2. **Engines are independent.** Each engine accepts the smallest relevant shared-schema inputs and can be called without the orchestrator.
3. **The orchestrator is optional.** It coordinates engines but does not contain their domain rules.
4. **Determinism is mandatory.** Identical inputs produce identical ordered results and stable diagnostic codes.
5. **Provenance is preserved.** Source-derived facts retain repository-relative paths and, where available, line ranges and anchors.
6. **Canon is never silently changed.** Analysis reports declared facts; it does not infer, approve, rewrite or promote canon.

## Engine boundaries

| Engine | Responsibility | Status |
| --- | --- | --- |
| Shared schema | Versioned contracts and JSON Schema 2020-12 | Initial v1 |
| Validation | Record shape, required fields, IDs and references | Implemented for normalized records |
| Relationship graph | Deterministic nodes and typed edges | Initial |
| Timeline | Explicit event date/order validation and sorting | Initial |
| Appearance | Character-to-scene index by format | Initial |
| Clue/reveal | Explicit seed/reveal references and order checks | Initial |
| Adaptation continuity | Compare declared novel and television facts | Initial |
| Analysis pipeline | Compose independent engines into one report | Initial |
| Source adapters | YAML, Markdown and Fountain parsing with provenance | Implemented |
| Native Rust graph analysis | Components, PageRank, cycle analysis and weighted paths | Implemented library; transport pending |
| CLI/reporting | Commands, Markdown and JSON diagnostics | Planned |
| Studio integration | Read-only browser and graph visualisation | Later |

## Dependency direction

`story-schema` → independent `story-core` engines → optional analysis pipeline → CLI / reports → read-only Studio.

Adapters depend on the schema contract and produce normalized records. Engines consume normalized schema values; they do not depend on file formats, the filesystem, a browser, databases, network services or generative AI.

## Package rules

- TypeScript provides the primary schema, ingestion and orchestration APIs; Rust 1.101.0 provides the computational graph-analysis library.
- Packages use explicit names, exports, versions and Node engine requirements.
- Internal dependencies use pnpm workspace references.
- `pnpm-lock.yaml` is committed and CI uses frozen-lockfile installs.
- No package version is published until its API, tests, licensing and release notes are reviewed.
- Rust is considered only after profiling demonstrates a measurable bottleneck. Go is not part of the initial engine.
- Warnings are editorial prompts, not declarations that a creative choice is wrong.
- Story Engine npm packages publish only to GitHub Packages under the access model and release process below; publication anywhere else remains disabled.

## Publishing to GitHub Packages

- Registry: `https://npm.pkg.github.com`, configured per package through `publishConfig.registry` so packages are not published to npmjs.org by accident.
- Scope: `@263titan/*`. GitHub Packages requires the npm scope to match the owning GitHub account; `rain-ledger` is not a GitHub account.
- Access model: packages are published as private packages and linked to `263titan/THE-RAIN-LEDGER` via `repository` metadata, so access is limited to the owner and accounts granted package/repository access.
  On `2026-12-31` the creator reviewed GitHub's irreversible private-to-public option at publication time and explicitly chose to keep `@263titan/story-schema` and `@263titan/story-core` private.
  Changing a package from private to public is only ever done manually by the owner in GitHub package settings and is permanent and irreversible.
- Licensing: packages remain proprietary (`SEE LICENSE IN LICENSE`), and each package directory carries a copy of the repository `LICENSE` so tarballs include the terms.
  Package install access does not grant reuse rights beyond those terms.
- Local publish authentication uses a GitHub token with `read:packages` and `write:packages` scopes, supplied via `NODE_AUTH_TOKEN` and an untracked `.npmrc` outside the repository. Never commit tokens.

Published tarballs contain compiled JavaScript and `.d.ts` declarations in `dist/`, not runtime `.ts` files (Node refuses type stripping inside `node_modules`).
Each package's `prepack` script compiles and strict-type-checks `src/` with locked TypeScript `7.1.2` (`tsconfig.build.json`), and `publishConfig.exports` / `publishConfig.types` point consumers at `dist/`.
Workspace imports and tests keep resolving `src/*.ts` locally via top-level `exports`.

Publish from a clean, reviewed `main` with Node.js `>=26.15.1` and pnpm `12.31.0`, running foundation checks, strict builds and tests first.
Publish `story-schema` before `story-core` because `story-core` depends on it; pnpm rewrites `workspace:*` to the exact package version when packing.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm check
pnpm test
pnpm --filter @263titan/story-schema publish
pnpm --filter @263titan/story-core publish
```

After publishing, verify registry metadata and test installation from `npm.pkg.github.com` in a clean directory.
GitHub Packages npm clients must authenticate with a `read:packages` token belonging to an account that has access to the package.
pnpm 12 ignores `${ENV}` token interpolation in project-level `.npmrc` files; keep `//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}` in a user-level `.npmrc` (or a file referenced via `NPM_CONFIG_USERCONFIG`) and only the scope mapping `@263titan:registry=https://npm.pkg.github.com` in a shared project `.npmrc`.
Record every published version in `packages/CHANGELOG.md`.
Creating a GitHub Release is separate and follows `docs/RELEASE_AND_VERSIONING.md` (`engine-v*` tags create draft releases only).

## Engineering gates

1. Complete the shared schema and stable diagnostic-code registry.
2. Implement Markdown and Fountain adapters with source-line provenance; integrate a maintained YAML parser through the locked workspace dependency process.
3. Add strict static type-checking and runtime schema validation to CI.
4. Validate the existing canon register without changing canon status.
5. Run timeline, appearance, clue and adaptation reports over parsed source data.
6. Add a CLI/Node bridge with stable exit codes and machine-readable output for the native Rust engine.
7. Add fixture-based regression tests and performance baselines.
8. Add a read-only browser only after the CLI and data contracts are stable.
