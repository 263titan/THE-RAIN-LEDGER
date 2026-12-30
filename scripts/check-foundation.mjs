import { access, readFile } from "node:fs/promises";

const requiredFiles = [
  "README.md",
  "docs/MASTER_STORY_BIBLE_V1.md",
  "docs/TECHNOLOGY_POLICY.md",
  "docs/RELEASE_AND_VERSIONING.md",
  "docs/DEPLOYMENT.md",
  "packages/story-schema/schema/record.schema.json",
  "packages/story-core/src/index.ts",
  "site/index.html",
  "site/story/index.html",
  "site/formats/index.html",
  "site/assets/site.css",
  "site/assets/site.js"
];

for (const file of requiredFiles) {
  await access(file);
  process.stdout.write(`OK ${file}\n`);
}

const schema = JSON.parse(await readFile("packages/story-schema/schema/record.schema.json", "utf8"));
if (schema.$schema !== "https://json-schema.org/draft/2020-12/schema") {
  throw new Error("Canon schema must declare JSON Schema 2020-12.");
}
if (!Array.isArray(schema.required) || !schema.required.includes("id")) {
  throw new Error("Canon schema must require a stable record ID.");
}

const site = await readFile("site/index.html", "utf8");
if (!/<title>\\s*THE RAIN LEDGER\\b[^<]*<\\/title>/i.test(site)) {
  throw new Error("Pages site is missing its document title.");
}

process.stdout.write("Foundation checks passed.\n");
