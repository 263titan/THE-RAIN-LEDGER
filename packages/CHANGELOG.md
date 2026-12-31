# Story Engine package changelog

Release notes for Story Engine packages published to GitHub Packages (`https://npm.pkg.github.com`).

## 0.1.0 — 2026-12-31

Affected packages and versions:

- `@263titan/story-schema@0.1.0`
- `@263titan/story-core@0.1.0`

### Added

- Versioned narrative contract (`schema_version` `1.0`) and exported TypeScript domain types in `@263titan/story-schema`.
- JSON Schema 2020-12 documents exported at `@263titan/story-schema/record.schema.json` and `@263titan/story-schema/dataset.schema.json`.
- Record and dataset validation (`validateCanonRecords`, `validateNarrativeDataset`, `hasValidationErrors`).
- Deterministic relationship graph, timeline, appearance index, clue/reveal and adaptation comparison engines.
- `analyseStory` aggregate read-only analysis pipeline.
- Source adapters for YAML canon registers, Markdown manuscript scenes and Fountain screenplay scenes with source provenance.
- GitHub Packages publishing configuration (`publishConfig.registry`, `repository` links, package `files` allowlists and package READMEs).
- Strict TypeScript `7.1.2` package builds emitting precompiled JavaScript and `.d.ts` declarations into `dist/`, mapped through `publishConfig.exports` and `publishConfig.types` and built automatically on `prepack`. Raw `.ts` files are not shipped as runtime entry points because Node refuses type stripping inside `node_modules`.

### Changed

- Package names moved from the internal `@rain-ledger/*` scope to `@263titan/*` so GitHub Packages can publish them under the `263titan` account (GitHub Packages requires the scope to match the owning account).
- Package manifests for `story-schema` and `story-core` are no longer marked `private` so they can be published.

### Fixed

- None (initial package registry publication).

### Removed

- None.

### Migration notes

- Replace `@rain-ledger/story-schema` with `@263titan/story-schema` and `@rain-ledger/story-core` with `@263titan/story-core` in imports and dependency manifests.
- Add `@263titan:registry=https://npm.pkg.github.com` to `.npmrc` and supply a GitHub token with `read:packages` (from an account with package access) via `NODE_AUTH_TOKEN` in a user-level `.npmrc` (pnpm 12 ignores token env interpolation in project `.npmrc`).
- Node.js `>=26.15.1` is required by package engine policy; published entry points are precompiled JavaScript in `dist/`.

### Canon approval status

Software-only release. Schema version remains `1.0`; no story canon was promoted, modified or approved by this release.

### Known limitations

- Packages are pre-1.0 and workspace tests still execute `src/*.ts` via Node's native type-stripping; static type-checking in a dedicated CI gate remains planned, although package builds run strict `tsc` checks during `prepack`.
- Strict static type-checking in CI and the Story Engine CLI remain planned engineering gates (see `docs/ENGINE_AND_PACKAGES.md`).
- Both packages are published as private packages on GitHub Packages under `@263titan` and linked to `263titan/THE-RAIN-LEDGER`; only `263titan` and accounts granted package/repository access can install them.
- GitHub Packages npm clients must authenticate with a `read:packages` token; pnpm 12 requires the token setting in a user-level `.npmrc`.

### Rollback guidance

- Prefer a forward fix in `0.1.1` and pin consumers to a known-good version while rolling back.
- If a version must be withdrawn, an admin can delete that package version in GitHub Packages settings or via the REST API; deleting a version does not roll back consumer lockfiles, so consumers must also downgrade their pinned versions.
- Once a GitHub Packages package is changed from private to public, GitHub does not allow changing it back to private.
