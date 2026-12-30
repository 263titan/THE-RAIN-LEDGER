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

## Provider integration

Implement `NarrationProvider` and `CodingPlanner` adapters for a selected
model provider. Credentials must be supplied through deployment secrets or
environment configuration; no provider, model, API key or endpoint is assumed.
The current built-in storyteller and coding planner work without external
credentials.

## Development

Requires Python 3.15.3 or a compatible Python 3.15 patch release.

```sh
python -m unittest discover -s tests -v
ruff check rain_ledger_ai tests
```

The first milestone intentionally uses only the Python standard library.
