# Technical Architecture
## Goal
A dependable authoring and production workspace around portable text files and shared schemas. The repository must remain useful if the web application is unavailable.

## Shape
- Monorepo: pnpm workspaces for JS/TS apps and packages.
- UI: Next.js App Router, TypeScript, Tailwind CSS.
- Content: Markdown prose; YAML/JSON canon; JSON Schema validation.
- Storage first: Git files. Add database only when collaboration, permissions or search require it.
- Story Engine: start as pure deterministic TypeScript library and CLI.
- Rust: consider only after profiling identifies CPU-bound graph/validation workloads.
- Go: separate service only with a clear operational boundary.
- Visual Studio: Three.js, WebGPU where supported, WebGL2 fallback.
- CI: formatting, schema checks, tests, link checks and build.

## Dependency direction
canon files + schemas -> story-core -> story-cli and Next.js studio -> optional Three.js visual tools.

Core library must not depend on Next.js, browser APIs, network services or database. UI consumes validated core data.

## Reliability
Validate imports; version schemas; migrate structure explicitly; test story rules; export Markdown/JSON/Fountain; back up repository and production assets separately. Git history is the first audit trail.

## Package workspace

The initial pnpm workspace contains `@263titan/story-schema` and `@263titan/story-core` (published on GitHub Packages under the repository owner's scope). The core is a deterministic, read-only library over normalized records with source adapters included; static type-checking in CI is an explicit next gate.

## Stages
1. Documents only.
2. Local CLI validation.
3. Read-only canon browser.
4. Search/edit.
5. Continuity reports.
6. Optional 3D visualizer.
7. Collaboration only when collaborators require it.
