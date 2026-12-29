# Release and Versioning Policy

## Release streams

This repository contains creative canon and software tooling. They must not share an ambiguous version number.

| Stream | Tag pattern | Meaning |
|---|---|---|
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

Packages under `packages/` begin at `0.1.0`. Package versions are independently managed until a release process is adopted for the workspace. Internal workspace dependencies use the workspace protocol and the committed pnpm lockfile is authoritative.

## Release automation

Pushing a matching version tag creates a **draft GitHub Release** with generated notes. A human reviews the tag, release notes, artifacts and checks before publishing. No automatic release is published from an ordinary branch push.

## Changelog discipline

Every release note should include:
- Added, changed, fixed and removed items.
- Affected package names and versions.
- Migration notes for breaking changes.
- Canon approval status for story releases.
- Known limitations and rollback guidance.
