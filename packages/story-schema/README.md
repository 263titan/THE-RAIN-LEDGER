# @263titan/story-schema

Shared, versioned narrative data contracts and JSON Schema 2020-12 documents for THE RAIN LEDGER Story Engine.

Schema version: `1.0`. Published on GitHub Packages (`https://npm.pkg.github.com`) as a private package linked to `263titan/THE-RAIN-LEDGER`.

## Requirements

- Node.js `>=26.15.1` (package baseline engine requirement; tarballs ship precompiled JavaScript and `.d.ts` declarations built with TypeScript `7.1.2`).
- A GitHub token with the `read:packages` scope belonging to an account with access to this private package (`263titan` or a user granted access in package settings). GitHub Packages always requires authentication for npm installs.

## Install

Configure the `@263titan` scope in your project `.npmrc` (safe to commit):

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
pnpm add @263titan/story-schema
```

In PowerShell, use `$env:NODE_AUTH_TOKEN = "<your-read-packages-token>"` instead of `export`.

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
