# THE RAIN LEDGER
### A Zimbabwean story universe — novel, television and narrative technology

> The rain remembers what the world has forgotten.

**Stage:** Creative development / pre-production · **Canon:** Proposed, awaiting creator approval · **Setting:** Zimbabwe, working year 2038.

## Start here
1. [Master Story Bible v1](docs/MASTER_STORY_BIBLE_V1.md)
2. [Project charter](docs/PROJECT_CHARTER.md)
2. [Creative bible](docs/CREATIVE_BIBLE.md)
3. [Canon rules](docs/CANON_AND_CONTINUITY.md)
4. [Continuity matrix](docs/CONTINUITY_MATRIX_V1.md)
5. [Workflow](docs/WORKFLOW.md)
6. [Roadmap](docs/ROADMAP.md)
7. [Architecture](docs/ARCHITECTURE.md)
8. [Technology policy](docs/TECHNOLOGY_POLICY.md)

## One canon, two productions
| Division | Deliverable | Home |
|---|---|---|
| Novel | Complete, edited manuscript | stories/novel/ |
| Television | Series bible, seasons, episode outlines and scripts | stories/series/ |
| Shared universe | Characters, places, timeline, rules, glossary | canon/ |
| Story Engine | Validation and narrative utilities | packages/ |
| Visual Studio | Interactive maps and 3D visual development | apps/studio/ |
| Production | Research, locations, pitch and production planning | production/ |

## Principles
- Finish creative milestones before expanding software.
- Approved canon is the source of truth; proposals are not facts.
- Verify Zimbabwean geography, language, history and culture with reliable sources and local readers.
- Track rights and provenance for external assets.
- Keep tasks small, visible and finishable.
- No secrets, private data or unlicensed media in Git.

## Technology
TypeScript/Next.js is the main workspace; Node.js LTS and pnpm manage it; Three.js provides 3D; WebGPU is progressive with WebGL2 fallback; Rust and Go are conditional tools, not mandatory services. See the architecture and technology policy.

## Current milestone
Review and approve the Master Story Bible v1, resolve continuity questions, then lock the premise and proceed to the full novel synopsis and pilot beat sheet. The software must serve the writing, never postpone it.
