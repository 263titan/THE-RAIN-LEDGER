# THE RAIN LEDGER — World Studio

A browser-based interactive 3D story-world explorer. The first scene is a deliberately fictionalized Zimbabwean landscape with selectable story locations, an event timeline, grounded narration and proposed alternate events.

## Run locally

1. Serve `apps/studio/public` over HTTP:
    `python -m http.server 4173 --directory apps/studio/public`
2. Open `http://localhost:4173`.
3. Start the Python API from the repository root:
    `PYTHONPATH=ai python -m rain_ledger_ai.server`
4. The browser automatically connects to `http://127.0.0.1:8787` when served from localhost. For another API origin, set `window.RAIN_LEDGER_API` before the module loads; allow that origin through `RAIN_LEDGER_ALLOWED_ORIGINS`.

The 3D scene uses Three.js 0.188.0 and OrbitControls from a pinned jsDelivr ESM distribution. It runs without model credentials and starts with clearly identified sample events.

## Interaction

- Drag to orbit; scroll to zoom; use the on-screen zoom and reset controls.
- Select a marker or directory location to inspect it.
- Select a timeline event to focus its location and read its supplied description.
- Ask the Storyteller. The API uses a grounded fallback unless a provider is configured.
- Create alternate events. They are always marked `proposed` and never promoted to canon.

## API and model provider

The local API exposes `GET /api/health`, `GET /api/snapshot`, `GET /api/events` (SSE), `POST /api/events` and `POST /api/narrate`.

The development server binds to loopback only and keeps events in memory. Do not expose it directly to the internet. A production deployment must place it behind authenticated HTTPS infrastructure and configure allowed origins, authentication, rate limits and durable storage.

An OpenAI-compatible chat-completions provider can be configured server-side with:

- `RAIN_LEDGER_LLM_ENDPOINT` — full HTTPS chat-completions endpoint
- `RAIN_LEDGER_LLM_API_KEY` — secret API key
- `RAIN_LEDGER_LLM_MODEL` — selected model identifier

All three are required. Credentials are never sent to the browser. If unset, the grounded deterministic fallback is used.

## Deployment

The GitHub Pages workflow publishes this app under `/studio/` alongside the existing project site. Pages is static hosting; the live API must be deployed separately behind authentication and configured through `window.RAIN_LEDGER_API`.

All locations and coordinates in this prototype are fictionalized placeholders pending approved canon-linked location data and editorial review.
