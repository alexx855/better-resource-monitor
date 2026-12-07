import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

const forbiddenKnipConfigs = [
  "knip.json",
  "knip.jsonc",
  ".knip.json",
  ".knip.jsonc",
  "knip.ts",
  "knip.js",
  "knip.mjs",
  "knip.cjs",
  "knip.config.ts",
  "knip.config.js",
  "knip.config.mjs",
  "knip.config.cjs",
];

test("forbids Knip config files that could add exclusions or ignores", () => {
  for (const dir of [root, join(root, "www")]) {
    for (const filename of forbiddenKnipConfigs) {
      const fullPath = join(dir, filename);
      assert.equal(
        existsSync(fullPath),
        false,
        `Forbidden Knip config ${fullPath}: do not add Knip exclusions or ignore rules; fix or delete unused code instead.`,
      );
    }
  }
});

test("forbids package.json knip blocks that could suppress findings", () => {
  for (const manifestPath of [join(root, "package.json"), join(root, "www", "package.json")]) {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    assert.equal(
      "knip" in manifest,
      false,
      `Forbidden "knip" config in ${manifestPath}: do not suppress Knip findings with exclusions; fix or delete unused code instead.`,
    );
  }
});
