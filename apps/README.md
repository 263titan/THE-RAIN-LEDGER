# Applications

- **Studio** — the browser-based interactive 3D world explorer lives in `studio/public/`; it is published under `/studio/` by the Pages workflow. Its Python HTTP/SSE bridge lives in `ai/rain_ledger_ai/server.py`.
- **Production boundary** — GitHub Pages serves static assets only. Live APIs and model credentials must remain on a separately secured server; never place secrets in browser bundles.
