import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { escapeRegExp, readOptionalReadme } from "./badge-readme.mjs";

test("badge generation skips missing READMEs but surfaces other read failures", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "badge-readme-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "README.es.md");
  assert.equal(readOptionalReadme(path), undefined);
  writeFileSync(path, "Español");
  assert.equal(readOptionalReadme(path), "Español");
  assert.throws(() => readOptionalReadme(dir), { code: "EISDIR" });
});

test("escapes backslashes in a badge base URL before regex construction", () => {
  const baseUrl = "https://example.com\\d/";
  const pattern = new RegExp("^" + escapeRegExp(baseUrl) + "appstore\\.webp$");

  assert.equal(pattern.test(baseUrl + "appstore.webp"), true);
  assert.equal(pattern.test("https://example.com5/appstore.webp"), false);
});
