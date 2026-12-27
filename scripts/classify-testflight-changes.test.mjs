import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

import { findAppImpactingFile } from "./classify-testflight-changes.mjs";

test("finds the first app change after unrelated paths and generated schemas", () => {
  const other = ["www/index.astro", ".github/workflows/ci.yml", "src-tauri/gen/schemas/desktop-schema.json"];
  assert.equal(findAppImpactingFile(other), undefined);
  assert.equal(findAppImpactingFile([...other, "src-tauri/Cargo.toml", "src-tauri/src/lib.rs"]), "src-tauri/Cargo.toml");
});

test("NUL-delimited classification preserves Unicode, newline, and quoted paths", () => {
  const path = 'src-tauri/ñ\n"quoted".rs';
  const classifier = fileURLToPath(new URL("./classify-testflight-changes.mjs", import.meta.url));
  const classify = input => execFileSync(process.execPath, [classifier, "--null"], { input, encoding: "utf8" });
  assert.equal(classify(`www/docs\0${path}\0`), path);
  assert.equal(classify("www/line\nsrc-tauri/fake\0"), "");
});
