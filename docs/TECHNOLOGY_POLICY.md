# Technology Policy
**Reviewed:** 2026-12-29. Re-check official release channels before installation; lockfiles and CI are authoritative for actual builds.

| Layer | Baseline | Policy |
|---|---|---|
| Web | Next.js 16.5.x / React 19.3.x | Stable, App Router |
| Language | TypeScript 7.x | Pin and test ecosystem compatibility |
| Runtime | Node.js 26.15.1 LTS | Production LTS, never alpha |
| Package manager | pnpm 12.x | Pin exact via packageManager |
| CSS | Tailwind 4.3.x | Official Next integration |
| 3D | Three.js 0.188.x | WebGPU renderer + WebGL2 fallback |
| Rust | 1.101.0 stable | No nightly in production |
| Go | 1.27.x | Optional service only after ADR |

Latest is not automatically production-ready. Pin exact versions in lockfiles; do planned upgrades rather than floating latest tags.

WebGPU support varies by browser/device and requires secure context in supported environments. Detect capability, use Three.js WebGPU renderer when available, fall back to WebGL2, and always provide a non-3D way to use the writing workspace.

TypeScript is default. Rust is a later optimization, Go is not a second general-purpose backend. Avoid duplicated business logic and maintenance burden.

Upgrade process: open issue; read release notes/support status; update one ecosystem; run format/typecheck/tests/build/smoke; record breaking changes and rollback; merge only green CI.

Official references:
- https://blog.rust-lang.org/2026/12/24/Rust-1.101.0/
- https://nodejs.org/en/about/previous-releases
- https://nodejs.org/en/download/
- https://nextjs.org/blog
- https://nextjs.org/docs/app/getting-started/installation
- https://www.npmjs.com/package/three
- https://threejs.org/manual/pages/webgpurenderer
- https://www.npmjs.com/package/tailwindcss
- https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API
- https://go.dev/dl/
