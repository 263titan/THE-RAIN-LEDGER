# @263titan/story-schema

Shared, versioned narrative data contracts and JSON Schema 2020-12 documents for THE RAIN LEDGER Story Engine.

Schema version: `1.0`. Distributed on GitHub Packages (`https://npm.pkg.github.com`).

## Requirements

- Node.js `>=26.15.1` (package baseline engine requirement; tarballs ship precompiled JavaScript and `.d.ts` declarations built with TypeScript `7.1.2`).
- A GitHub token with the `read:packages` scope. GitHub Packages requires authentication for npm installs even when a package is public.

## Install

Configure the `@263titan` scope in your project or user `.npmrc` (keep the token in an environment variable, never in a committed file):

```ini
@263titan:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Then install with pnpm or npm:

```sh
NODE_AUTH_TOKEN=<your-read-packages-token> pnpm add @263titan/story-schema
```

## Usage

```ts
import {
  NARRATIVE_SCHEMA_VERSION,
  type CanonRecord,
  type NarrativeDataset
} from "@263titan/story-schema";
import recordSchema from "@263titan/story-schema/record.schema.json" with { type: "json" };
import datasetSchema from "@263titan/story-schema/dataset.schema.json" with { type: "json" };

const record: CanonRecord = {
  id: "CHR-ADA",
  type: "character",
  name: "Ada",
  status: "proposed",
  source_path: "canon/characters/ada.yml"
};

const dataset: NarrativeDataset = {
  schema_version: NARRATIVE_SCHEMA_VERSION,
  records: [record]
};

console.log(record.id, dataset.records.length, recordSchema.$schema, datasetSchema.$schema);
```

## License

Proprietary — all rights reserved. See `LICENSE` in this package for terms.
