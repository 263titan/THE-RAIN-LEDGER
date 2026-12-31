# Release and Versioning Policy

## Release streams

This repository contains creative canon and software tooling. They must not share an ambiguous version number.

| Stream | Tag pattern | Meaning |
| --- | --- | --- |
| Project/platform | `vMAJOR.MINOR.PATCH` | Repository tooling, site and integrated platform |
| Story canon | `story-vMAJOR.MINOR.PATCH` | Approved shared-universe canon milestone |
| Story Engine | `engine-vMAJOR.MINOR.PATCH` | Story Engine software release |

## Semantic versioning

- **MAJOR:** incompatible public interfaces or a deliberate canon baseline replacement.
- **MINOR:** backward-compatible capability or canon additions.
- **PATCH:** backward-compatible fixes, corrections and editorial clarifications.
- Software remains pre-1.0 until the relevant package or platform has a stable, documented public contract.
- A draft manuscript, speculative detail or unreviewed research note is not a canon release.

## Canon release gates

A `story-vX.Y.Z` tag may be created only when:
1. The creator has explicitly approved the milestone.
2. The Master Story Bible and decision log agree.
3. Continuity matrix, timeline and glossary are updated.
4. Provisional facts remain labelled as provisional.
5. The release notes identify changes and unresolved research items.

The software release process must never silently promote story proposals to approved canon.

## Package versions

Packages under `packages/` begin at `0.1.0`. Published Story Engine packages (`@263titan/story-schema` and `@263titan/story-core`) are versioned independently per package. Internal workspace dependencies use the `workspace:*` protocol and the committed pnpm lockfile is authoritative; `pnpm pack` and `pnpm publish` rewrite `workspace:*` to the exact dependency version in the published manifest.

## Story Engine package releases

Story Engine npm packages publish to GitHub Packages (`https://npm.pkg.github.com`), not npmjs.org. Publishing a package version to GitHub Packages is separate from creating a GitHub Release.

Before publishing a package version:

1. Record release notes for the affected package names and versions in `packages/CHANGELOG.md`, including added, changed, fixed and removed items, migration notes, canon approval status, known limitations and rollback guidance.
2. Confirm licensing metadata (`SEE LICENSE IN LICENSE`) and that `LICENSE` is present in each package tarball.
3. Run `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm check` and `pnpm test` on the release commit.
4. Inspect `pnpm pack` output (compiled `dist/*.js` and `dist/*.d.ts` entry points matching `publishConfig.exports`) and smoke-test the packed tarballs in a clean project on Node.js `>=26.15.1`.
5. Obtain explicit creator approval for the version and its visibility (Story Engine packages publish and stay private; any private-to-public change is made manually in GitHub package settings and is permanent).

Publish from a reviewed, clean `main` with `pnpm --filter @263titan/story-schema publish` followed by `pnpm --filter @263titan/story-core publish` (schema first so core's dependency resolves). Verify installation from `npm.pkg.github.com` after publishing. Optionally tag the reviewed merge commit as `engine-vX.Y.Z` to create a draft GitHub Release under the automation rules below.

## Release automation

Pushing a matching version tag creates a **draft GitHub Release** with generated notes. A human reviews the tag, release notes, artifacts and checks before publishing. No automatic release is published from an ordinary branch push.

## Changelog discipline

Every release note should include:
- Added, changed, fixed and removed items.
- Affected package names and versions.
- Migration notes for breaking changes.
- Canon approval status for story releases.
- Known limitations and rollback guidance.
