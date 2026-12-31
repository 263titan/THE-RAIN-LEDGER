# Decision Log
Record consequential creative and technical decisions; newest first.

## 2026-12-31 — GitHub Packages publication of Story Engine
- **Status:** APPROVED by creator (repository owner `263titan`).
- **Context:** Story Engine packages (`@rain-ledger/story-schema`, `@rain-ledger/story-core`) were unpublished private workspace packages, and `docs/ENGINE_AND_PACKAGES.md` kept publication disabled until the access model and release process were explicitly configured.
- **Decision:**
  - Publish `@263titan/story-schema@0.1.0` and `@263titan/story-core@0.1.0` to GitHub Packages (`https://npm.pkg.github.com`) from the local machine using `pnpm publish`.
  - Rename the npm scope to `@263titan` because GitHub Packages requires the package scope to match the owning GitHub account and no `rain-ledger` organization exists. Update internal imports and docs to match.
  - Publish as private packages linked to the repository. GitHub creates them as private by default; after reviewing the irreversible private-to-public change in package settings at publication time, the creator explicitly chose to keep both packages private. Any future private-to-public change remains a manual owner action in GitHub settings and is permanent.
  - Keep the proprietary `LICENSE` unchanged (`SEE LICENSE IN LICENSE` in package manifests, with a copy of `LICENSE` in each tarball). Package install access does not grant reuse rights beyond those terms.
  - Link packages to `263titan/THE-RAIN-LEDGER` through `repository` metadata and restrict publishing to `publishConfig.registry` (`https://npm.pkg.github.com`).
- **Alternatives:** GitHub Release `.tgz` assets only, private GitHub Packages packages, or retaining `@rain-ledger/*` names (not publishable under account `263titan` on GitHub Packages).
- **Consequences:** Only `263titan` and accounts granted access can install the packages. Installers need Node.js `>=26.15.1`, `@263titan:registry=https://npm.pkg.github.com` scope mapping, and a `read:packages` token in a user-level `.npmrc` (pnpm 12 ignores token env interpolation in project `.npmrc`).
- **Release notes:** Local publishing requires `read:packages` and `write:packages`. `packages/CHANGELOG.md` records release notes; pushing an `engine-v*` tag remains a separate draft GitHub Release action.
- **Owner:** `263titan`.

## 2026-12-29 — Project foundation
- **Status:** Accepted as working process; story content remains provisional.
- One shared canon supports novel and television adaptation.
- Markdown and structured text files are source of truth; application is secondary.
- TypeScript/Next.js is primary; Rust and Go conditional, not mandatory services.
- WebGPU progressive with WebGL2 fallback.
- Reason: keep the project finishable, portable and maintainable.

## Template
### YYYY-MM-DD — Decision
Status: Proposed / Accepted / Superseded  
Context:  
Decision:  
Alternatives:  
Consequences:  
Owner:


## 2026-12-29 — Creative direction approval
- **Status:** APPROVED by creator.
- **Decision:** Approve the *THE RAIN LEDGER* premise and lock the creative direction for full novel and television development.
- **Locked foundation:** title; Zimbabwean speculative mystery/thriller and family-drama identity; Nyasha Chikowore as protagonist; missing-father mystery; MVURA and bounded Memory Engine audio anomaly; Listening Project archive and consent conflict; self-fulfilling warning mechanism; moral priority of community agency and privacy.
- **Format strategy:** Develop the novel and an eight-episode television season as distinct works sharing one canon.
- **Still open for research and dramatic refinement:** exact chronology, supporting-character details, father's full identity and fate, settlement and travel routes, language balance, and detailed physical explanation of the anomaly.
- **Change control:** A locked element can be changed only after an explicit creator decision. Record the proposed change, reason, impact on both formats and approval date here before revising canon documents.
