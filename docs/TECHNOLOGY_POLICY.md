# Technology Policy
**Reviewed:** 2026-12-30. Re-check official release channels before installation; lockfiles and CI are authoritative for actual builds.

| Layer | Baseline | Policy |
| --- | --- | --- |
| Web | Next.js 16.5.x / React 19.3.x | Stable, App Router |
| Language | TypeScript 7.1.2 | Stable compiler target; locked root dev dependency used for strict package builds; CI static type-check gate remains planned |
| Runtime | Node.js 26.15.1 LTS | Node 26.x in CI; package engines enforce the minimum supported baseline |
| Package manager | pnpm 12.31.0 | Exact version installed by the CI action; committed workspace lockfile governs dependencies |
| CSS | Tailwind 4.3.x | Official Next integration |
| 3D | Three.js 0.188.x | WebGPU renderer + WebGL2 fallback |
| Rust | 1.101.0 stable | No nightly in production |
| Go | 1.27.x | Optional service only after ADR |

## CI, GitHub Actions and dependency currency

- Keep every workflow action, CI tool, runtime and dependency on the latest stable release that is compatible with the project and supported by its upstream maintainers.
- Prefer full-length commit-SHA pins for third-party GitHub Actions. Dependabot must propose weekly GitHub Actions updates so SHA pins do not become stale; include the upstream action version in the adjacent comment when pinning.
- Use the latest supported GitHub-hosted runner image (ubuntu-latest where Linux is sufficient). Do not pin obsolete runner images or runtime versions without a documented compatibility reason.
- Pin the CI package-manager executable to an exact tested version in the workflow; pin application dependencies through the committed lockfile. Do not use unbounded dependency ranges in production.
- Never blindly auto-merge dependency or action updates. Require the repository's full CI suite, review release notes and breaking changes, and merge only after green checks.
- Remove deprecated, archived, unmaintained or vulnerable actions and packages promptly; replace them with maintained upstream alternatives.
- Review security advisories and dependency update PRs as part of routine maintenance. A failed update is a signal to resolve compatibility, not a reason to leave dependencies indefinitely outdated.
- Avoid introducing a new runtime or package ecosystem unless an approved architecture decision requires it.

Latest is not automatically production-ready. Use the newest stable, supported and compatible versions, pinned reproducibly for builds; upgrade promptly through reviewed, tested changes rather than floating dependency tags.

WebGPU support varies by browser/device and requires secure context in supported environments. Detect capability, use Three.js WebGPU renderer when available, fall back to WebGL2, and always provide a non-3D way to use the writing workspace.

TypeScript is default. Rust is a later optimization, Go is not a second general-purpose backend. Avoid duplicated business logic and maintenance burden.

Upgrade process: open issue or dependency PR; read release notes/support status; update one ecosystem; run format/typecheck/tests/build/smoke and security checks; record breaking changes and rollback; merge only with green CI.

Official references:
- <https://docs.github.com/en/code-security/dependabot/dependabot-version-updates>
- <https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions>
- <https://github.com/actions/runner-images>
- <https://blog.rust-lang.org/2026/12/24/Rust-1.101.0/>
- <https://nodejs.org/en/about/previous-releases>
- <https://nodejs.org/en/download/>
- <https://nextjs.org/blog>
- <https://nextjs.org/docs/app/getting-started/installation>
- <https://www.npmjs.com/package/three>
- <https://threejs.org/manual/pages/webgpurenderer>
- <https://www.npmjs.com/package/tailwindcss>
- <https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API>
- <https://go.dev/dl/>

Workspace tests execute `src/*.ts` through Node's native TypeScript type-stripping support. Published GitHub Packages tarballs ship precompiled JavaScript and `.d.ts` declarations from `dist/` built by locked TypeScript `7.1.2` (`strict` enabled via `tsconfig.build.json` and `prepack`), because Node refuses type stripping inside `node_modules`.
Package builds enforce strict typing locally; a dedicated CI type-check gate is still required before declaring the engine's public API stable.
