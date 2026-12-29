# THE RAIN LEDGER
### The Zimbabwean story universe

> **The rain remembers what the world has forgotten.**

A long-running creative production repository for developing **The Rain Ledger** as both an original novel and a television series, supported by a carefully scoped narrative-engine and visual-development platform.

**Status:** Foundation / pre-production  
**Canon status:** Development draft — nothing is locked until accepted in the canon register.  
**Primary setting:** Zimbabwe, near-future (working year 2038).  
**Working title:** The Rain Ledger (Shona subtitle: *Mutambo Wemvura*, provisional; linguistic review required).

---

## Start here

1. Read [the project charter](docs/PROJECT_CHARTER.md).
2. Read [the creative bible](docs/CREATIVE_BIBLE.md).
3. Review [the canon rules](docs/CANON_AND_CONTINUITY.md) before changing story facts.
4. Follow [the workflow](docs/WORKFLOW.md) for every writing session.
5. Use [the roadmap](docs/ROADMAP.md) to choose the next small deliverable.
6. Record decisions in [the decision log](docs/DECISION_LOG.md).

## Two creative deliverables, one canon

| Division | Deliverable | Source of truth |
|---|---|---|
| Novel | A complete, edited, publishable novel | `stories/novel/` |
| Television | A series bible, season arcs, episode outlines and production-ready scripts | `stories/series/` |
| Shared universe | Characters, places, timeline, rules, objects and glossary | `canon/` |
| Story Engine | Validation, continuity queries and narrative tooling | `packages/` |
| Visual Studio | Interactive maps and 3D location/concept explorations | `apps/studio/` |

The novel and series may adapt events differently, but they must declare their continuity relationship. No silent contradictions.

## Technology principles

- **TypeScript + Next.js**: primary web application and creative workspace.
- **Node.js LTS + pnpm**: JavaScript runtime and reproducible workspace management.
- **Rust**: deterministic, testable narrative validation and graph algorithms when profiling proves they are needed.
- **Go**: optional integration/worker services only when a separately deployable service is justified.
- **Three.js**: 3D scene and location visualization.
- **WebGPU with WebGL2 fallback**: progressive rendering, never a requirement for reading or writing.
- **Tailwind CSS**: interface styling.
- **Markdown + YAML/JSON schemas**: portable, reviewable story source files.

Do not add a language or service merely because it is fashionable. See [the architecture](docs/ARCHITECTURE.md) and [technology policy](docs/TECHNOLOGY_POLICY.md).

## Repository map

```text
apps/                 Web studio and future production tools
canon/                Authoritative shared story-world facts
docs/                 Project governance, architecture and handbooks
packages/             Reusable schemas, story engine and tooling
stories/novel/        Novel manuscript and editorial materials
stories/series/       Series bible, seasons, episodes and scripts
production/           Research, locations, visual and production planning
assets/               Rights-cleared reference assets and metadata
scripts/              Repeatable maintenance and validation commands
.github/              Issue templates, pull-request template and CI
```

## Non-negotiable project habits

- Work in small, finishable milestones.
- Make a dated decision record when canon or architecture changes.
- Keep research separate from fictional facts.
- Never present invented Zimbabwean history, language, law or geography as verified fact.
- Preserve a source and rights note for every external asset.
- Validate before merging; use pull requests for meaningful changes.
- Keep secrets, private personal data and unlicensed media out of Git.
- Prefer a finished chapter or episode over an elaborate unfinished tool.

## Current first milestone

Create a reliable story foundation: approved premise, character records, world rules, chronology, novel outline, series format, and a repeatable continuity review. The software platform follows the creative workflow rather than delaying it.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [the definition of done](docs/DEFINITION_OF_DONE.md).
