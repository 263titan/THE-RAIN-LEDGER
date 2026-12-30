# THE RAIN LEDGER — World Studio

World Studio is being developed as a first-person, research-led Zimbabwean story world rather than a diorama viewer.

## Runtime architecture

- Babylon.js 9.40.0 is the primary renderer. It is bundled and self-hosted with esbuild, attempts WebGPU first and falls back to WebGL 2.
- Rust world mathematics compiles to WebAssembly for deterministic terrain functions, geodesic distance, tile indexing and level-of-detail decisions. A deterministic JavaScript fallback keeps the preview usable if the WASM asset is unavailable.
- Python story intelligence provides read-only location context, approved-event counts, proposed-event separation and visual-accuracy warnings.
- TypeScript contracts validate the production GLB asset boundary; JavaScript modules currently coordinate the player camera, world streaming, lighting, materials, traffic and story UI. TypeScript adoption is incremental rather than a completed migration of every application module.
- glTF/GLB plus PBR assets are the intended path for licensed photogrammetry, authored architecture, vehicles, characters, props and interiors. The pinned Babylon glTF loader and manifest-gated asset streamer are now part of the runtime build. TypeScript 7.1.2 checks the asset contracts before bundling.

## Current controls

- Click the world canvas to capture pointer input.
- Use W/A/S/D or arrow keys to move; use the mouse to look.
- Use the location directory to switch environments.
- Use season and time controls to inspect wet/dry and dawn/day/dusk/night lighting.
- Canon remains read-only; alternate events are always proposed.

## Build and deploy

The GitHub Pages workflow compiles the Rust world-math crate to wasm32-unknown-unknown, then publishes the WASM module alongside the static Studio app. Babylon.js and esbuild are version-pinned in the Studio package manifest and bundled into a self-hosted browser module. This is an early playable architecture foundation, not a photogrammetric or survey-accurate reconstruction.

## Harare CBD geospatial reference

`public/data/harare-cbd.geo.json` records sourced WGS84 landmark anchors and documented CBD grid morphology. It is not a fabricated road network: road-centreline polylines, parcel footprints and survey-aligned elevations must be imported and validated before the scene is described as geographically accurate.

The Harare Master Plan identifies a 90-degree CBD grid, Jacaranda-lined CBD/Avenues streets and a mix of historic low-rise and high-rise buildings. OSM-derived data must retain attribution and ODbL compliance.

The OSM extraction and validation workflow is documented in
[Harare CBD geodata ingestion](../../docs/world-studio/harare-geodata-ingestion.md).
It preserves source IDs and tags, rejects incomplete/out-of-bounds ways and emits a
provenance manifest. OSM geometry is a mapped reference, not survey-grade truth.

The asset streamer loads only GLB entries explicitly marked `approved_for_production`,
with licence evidence and safe relative paths. The asset catalog is intentionally empty
until real assets are cleared for use.

## Accuracy and asset rights

Procedural buildings are architectural studies, not verified reproductions of named buildings. No real shop names, official insignia, transport liveries, private addresses or unlicensed stock assets are introduced.

Production assets must include a complete
`apps/studio/visual/asset-pipeline.schema.json` manifest with provenance, licence evidence,
location verification, LODs, texture sets and collision metadata.

## Local development

Run npm install --prefix apps/studio, then npm run --prefix apps/studio build. Serve apps/studio/public over HTTP. The Pages build compiles the Rust WASM asset; for a local run without it, the deterministic JavaScript fallback is used. Start the Python API with PYTHONPATH=ai python -m rain_ledger_ai.server.
