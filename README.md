# THE RAIN LEDGER
## A Zimbabwean story universe — novel, television and narrative technology

> The rain remembers what the world has forgotten.

**Stage:** Creative development / pre-production · **Canon:** Core creative direction approved 29 December 2026 · **Setting:** Zimbabwe, working year 2038.

## Start here
1. [Master Story Bible v1](docs/MASTER_STORY_BIBLE_V1.md)
2. [Decision log](docs/DECISION_LOG.md)
3. [Novel synopsis](stories/novel/synopsis-v1.md)
4. [Novel manuscript](stories/novel/manuscript/)
5. [Series bible](stories/series/SERIES_BIBLE_V1.md)
6. [Season one](stories/series/season-01/)
7. [Continuity matrix](docs/CONTINUITY_MATRIX_V1.md)
8. [Roadmap](docs/ROADMAP.md)
9. [Architecture](docs/ARCHITECTURE.md)
10. [Technology policy](docs/TECHNOLOGY_POLICY.md)

## One canon, two productions

| Division | Deliverable | Home |
| --- | --- | --- |
| Novel | Complete, edited manuscript | `stories/novel/` |
| Television | Series bible, seasons, episode outlines and scripts | `stories/series/` |
| Shared universe | Characters, places, timeline, rules, glossary | `canon/` |
| Story Engine | Canon validation, ingestion and deterministic narrative analysis | `packages/` + `crates/` |
| THE-RAIN-LEDGER-ai | AI storyteller, live-world event projection and supervised coding assistant | `ai/` |
| Visual Studio | Interactive maps and 3D visual development | `apps/studio/` |
| Production | Research, locations, pitch and production planning | `production/` |

## Principles
- The core creative direction is approved; drafts remain subject to continuity, factual and editorial review.
- Approved canon is the source of truth; proposals are not facts.
- Verify Zimbabwean geography, language, history and culture with reliable sources and local readers.
- Keep the novel and series distinct in storytelling while preserving shared world rules.
- Finish creative milestones before expanding software.
- Track rights and provenance for external assets.
- Keep tasks small, visible and finishable.
- No secrets, private data or unlicensed media in Git.

## Technology
TypeScript/Next.js is the application workspace; Node.js LTS and pnpm manage it. Python powers THE-RAIN-LEDGER-ai (storytelling, world events and coding plans); Rust powers heavy deterministic graph analysis. Three.js provides 3D; WebGPU is progressive with WebGL2 fallback. Go remains a conditional tool, not a mandatory service. See the architecture and technology policy.

## Current milestone
Creator-approved direction. Active work: detailed novel scene architecture, television series bible, then full pilot screenplay and sequential novel drafting. Software must serve the writing, never postpone it.

## Engineering and public site

- The initial workspace uses pnpm 12.31.0 and Node.js 26 LTS.
- The Story Engine packages are `@263titan/story-schema` and `@263titan/story-core`, published to GitHub Packages (`https://npm.pkg.github.com`); core includes normalized-record validation, relationship graph, timeline, character appearance, clue/reveal and novel/TV fact comparison engines, plus YAML/Markdown/Fountain source ingestion. Package release notes live in `packages/CHANGELOG.md`.
- Run `pnpm install --frozen-lockfile`, `pnpm check` and `pnpm test` before proposing changes.
- The public website lives in `site/`; GitHub Pages publishes it alongside the interactive World Studio from `apps/studio/public/` under `/studio/`. The deployment workflow allowlists both directories and never publishes the repository root.
- See [engine and packages](docs/ENGINE_AND_PACKAGES.md), [release policy](docs/RELEASE_AND_VERSIONING.md) and [deployment policy](docs/DEPLOYMENT.md).

## Community and rights

- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Contributing guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Accessibility statement](ACCESSIBILITY.md)
- [Proprietary rights notice](LICENSE)

Unless a separate written agreement says otherwise, THE RAIN LEDGER materials are proprietary and all rights are reserved. Repository visibility does not grant reuse or adaptation rights.
