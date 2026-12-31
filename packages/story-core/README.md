# @263titan/story-core

Deterministic, read-only validation, continuity analysis and source-ingestion engines for THE RAIN LEDGER Story Engine. Consumes the shared contract from `@263titan/story-schema` and never promotes or rewrites canon.

Published on GitHub Packages (`https://npm.pkg.github.com`) as a private package linked to `263titan/THE-RAIN-LEDGER`.

## Requirements

- Node.js `>=26.15.1` (package baseline engine requirement; tarballs ship precompiled JavaScript and `.d.ts` declarations built with TypeScript `7.1.2`).
- A GitHub token with the `read:packages` scope belonging to an account with access to this private package (`263titan` or a user granted access in package settings). Both `@263titan/story-core` and `@263titan/story-schema` are private and installed under the same credentials.

## Install

Configure the `@263titan` scope in your project `.npmrc` (safe to commit). Both `@263titan/story-core` and its dependency `@263titan/story-schema` resolve from this scope mapping.

```ini
@263titan:registry=https://npm.pkg.github.com
```

Put the credential line in your **user-level** `.npmrc` (for example `~/.npmrc`, or a file selected with `NPM_CONFIG_USERCONFIG`), because pnpm 12 ignores environment-variable token expansion in project `.npmrc` files and tokens must never be committed:

```ini
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Then export `NODE_AUTH_TOKEN` in your shell and install with pnpm or npm:

```sh
export NODE_AUTH_TOKEN=<your-read-packages-token>
pnpm add @263titan/story-core
```

In PowerShell, use `$env:NODE_AUTH_TOKEN = "<your-read-packages-token>"` instead of `export`.

## Usage

```ts
import { analyseStory } from "@263titan/story-core";
import { NARRATIVE_SCHEMA_VERSION } from "@263titan/story-schema";

const report = analyseStory({
  schema_version: NARRATIVE_SCHEMA_VERSION,
  records: [
    {
      id: "CHR-ADA",
      type: "character",
      name: "Ada",
      status: "proposed",
      source_path: "canon/characters/ada.yml"
    }
  ]
});

console.log(report.summary.record_count, report.has_errors);
```

## Public API

- Validation: `validateCanonRecords`, `validateNarrativeDataset`, `hasValidationErrors`.
- Independent engines: `buildRelationshipGraph`, `buildTimeline`, `buildAppearanceIndex`, `validateClueRevealOrder`, `compareAdaptationFacts`.
- Orchestrator: `analyseStory`.
- Source adapters: `ingestYamlCanon`, `ingestMarkdownScenes`, `ingestFountainScenes`, `ingestStorySources`.

## License

Proprietary — all rights reserved. See `LICENSE` in this package for terms.
