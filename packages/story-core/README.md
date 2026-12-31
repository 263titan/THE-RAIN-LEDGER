# @263titan/story-core

Deterministic, read-only validation, continuity analysis and source-ingestion engines for THE RAIN LEDGER Story Engine. Consumes the shared contract from `@263titan/story-schema` and never promotes or rewrites canon.

Distributed on GitHub Packages (`https://npm.pkg.github.com`).

## Requirements

- Node.js `>=26.15.1` (package baseline engine requirement; tarballs ship precompiled JavaScript and `.d.ts` declarations built with TypeScript `7.1.2`).
- A GitHub token with the `read:packages` scope. GitHub Packages requires authentication for npm installs even when a package is public.

## Install

Configure the `@263titan` scope in your project or user `.npmrc` (keep the token in an environment variable, never in a committed file). Both `@263titan/story-core` and its dependency `@263titan/story-schema` resolve from this scope mapping.

```ini
@263titan:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Then install with pnpm or npm:

```sh
NODE_AUTH_TOKEN=<your-read-packages-token> pnpm add @263titan/story-core
```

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
