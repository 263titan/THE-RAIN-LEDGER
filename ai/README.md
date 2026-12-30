# THE RAIN LEDGER AI

The Python AI runtime is the intelligence and experience layer of THE RAIN LEDGER:
a storyteller, live-world projection engine and human-supervised coding/wiring
assistant.

## Components

- **Storyteller** accepts structured story context and delegates narration to a
  provider adapter. Its built-in fallback is deterministic and grounded only
  in supplied facts. Proposed material remains explicitly provisional.
- **WorldProjector** turns events into versioned world snapshots and async live
  event streams. It supports real-time visualizer clients without coupling the
  story engine to a specific frontend or transport.
- **CodingAgent** creates implementation plans and optional unified-diff
  proposals through a provider-neutral planner interface. It cannot execute
  shell commands, write files, commit, deploy or merge. Every plan requires
  human approval.
- **Typed event contracts** provide a stable boundary for future WebSocket/SSE,
  browser visualizer and model-provider adapters.

## Architecture

```text
TypeScript story-core + story-schema
          | normalized narrative data
          v
Python rain-ledger-ai
  | storyteller / coding planner
  | world projection / event stream
  v
Provider adapters + visualizer clients
          |
          v
Rust graph engine (heavy deterministic analysis)
```

Python does not replace the TypeScript schema or Rust graph engine. It consumes
explicit structured context and produces narration, plans and visual events.
It never promotes canon or edits manuscript facts.

## Story Studio API

Run the local HTTP and Server-Sent Events bridge from the repository root:

```sh
PYTHONPATH=ai python -m rain_ledger_ai.server
```

The API binds to loopback at `127.0.0.1:8787` and provides health, world snapshot, live event stream, proposed-event publishing and narration endpoints. Event history is bounded and in-memory in this development server. Public event writes cannot create or promote approved canon. Production use requires a separate authenticated HTTPS service, durable storage, origin controls and rate limiting.

The browser experience is in `apps/studio/public/`. It uses Three.js for the interactive scene and can run in demo mode without the API or model credentials.

## Provider integration

An OpenAI-compatible chat-completions adapter is available for the Storyteller. Configure `RAIN_LEDGER_LLM_ENDPOINT` (HTTPS), `RAIN_LEDGER_LLM_API_KEY` and `RAIN_LEDGER_LLM_MODEL` on the API server. All three are required. Secrets are never sent to the browser. If unset, narration uses the deterministic grounded fallback. The coding planner remains provider-neutral and human-supervised.

## Development

Requires Python 3.15.3 or a compatible Python 3.15 patch release.

```sh
python -m unittest discover -s tests -v
ruff check rain_ledger_ai tests
```

The first milestone intentionally uses only the Python standard library.
