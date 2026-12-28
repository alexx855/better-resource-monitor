import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { requiresMacOSChecks } from "./classify-ci-changes.mjs";

const workflow = await readFile(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");

test("website, documentation and generated schemas avoid macOS builds", () => {
  assert.equal(requiresMacOSChecks([
    "www/src/pages/index.astro", "README.es.md", "CONTRIBUTING.md",
    "images/appstore/en/simplicity.png", "src-tauri/gen/schemas/desktop-schema.json",
    ".github/dependabot.yml", "scripts/check-locale-parity.mjs",
  ]), false);
  assert.equal(requiresMacOSChecks([]), false);
});

test("app code, dependencies and build tooling retain macOS validation", () => {
  for (const file of [
    "src-tauri/src/lib.rs", "src-tauri/Cargo.lock", "src-tauri/PrivacyInfo.xcprivacy",
    "src-tauri/icons/icon.icns", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
    ".npmrc", ".cargo/config.toml", "rust-toolchain.toml",
    ".github/workflows/ci.yml", ".github/workflows/testflight.yml",
    ".github/workflows/release.yml", ".github/workflows/direct-download.yml",
    ".github/actions/build-direct-download/action.yml", "scripts/build-appstore-bundle.sh",
    "scripts/setup-appstore-signing.sh", "scripts/setup-developer-id-signing.sh",
    "scripts/upload-appstore-package.sh", "scripts/classify-ci-changes.mjs",
    "scripts/classify-testflight-changes.mjs", "scripts/check-offline-entitlements.py",
  ]) {
    assert.equal(requiresMacOSChecks(["www/src/pages/index.astro", file]), true, file);
  }
});

test("the classifier emits workflow outputs and preserves removed app paths", () => {
  for (const [paths, expected] of [
    ["www/archived-lib.rs\nsrc-tauri/src/lib.rs\n", "macos=true\n"],
    ["README.md\n", "macos=false\n"],
  ]) {
    assert.equal(execFileSync(process.execPath, [fileURLToPath(new URL("./classify-ci-changes.mjs", import.meta.url))], {
      input: paths, encoding: "utf8",
    }), expected);
  }
});

test("manual dispatches and new branches fail open to full macOS checks", () => {
  const classifier = workflow.match(/- name: Classify macOS checks[\s\S]*?        run: \|\n([\s\S]*?)(?=\n  [a-z][\w-]*:)/)?.[1]
    .split("\n").map((line) => line.replace(/^          /, "")).join("\n");
  assert.ok(classifier);
  assert.match(classifier, /git diff --name-only --no-renames/);
  assert.match(classifier, /range="\$BASE_SHA\.\.\.\$HEAD_SHA"/);
  assert.match(classifier, /range="\$BASE_SHA\.\.\$HEAD_SHA"/);
  const directory = mkdtempSync(join(tmpdir(), "ci-classifier-test-"));
  try {
    const output = join(directory, "output");
    for (const env of [
      { EVENT_NAME: "workflow_dispatch", BASE_SHA: "existing" },
      { EVENT_NAME: "push", BASE_SHA: "0000000000000000000000000000000000000000" },
      { EVENT_NAME: "push", BASE_SHA: "" },
    ]) {
      writeFileSync(output, "");
      execFileSync("bash", ["-c", classifier], {
        env: { ...process.env, ...env, GITHUB_OUTPUT: output }, encoding: "utf8",
      });
      assert.equal(readFileSync(output, "utf8"), "macos=true\n");
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the existing required check rejects failures, cancellation and unexpected skips", () => {
  const gate = workflow.match(/- name: Require all applicable checks[\s\S]*?        run: \|\n([\s\S]*?)(?=\n  [a-z][\w-]*:|$)/)?.[1]
    .split("\n").map((line) => line.replace(/^          /, "")).join("\n");
  assert.ok(gate);
  assert.match(workflow, /name: Rust checks\n    needs: \[changes, checks, audit, rust\]\n    if: \$\{\{ always\(\) \}\}/);
  for (const [checks, macos, audit, rust, passes, changes = "success"] of [
    ["success", "true", "success", "success", true],
    ["success", "false", "skipped", "skipped", true],
    ["success", "false", "skipped", "skipped", false, "failure"],
    ["failure", "false", "skipped", "skipped", false],
    ["success", "", "skipped", "skipped", false],
    ["success", "true", "failure", "success", false],
    ["success", "true", "skipped", "success", false],
    ["success", "true", "success", "failure", false],
    ["success", "true", "success", "cancelled", false],
    ["success", "true", "success", "skipped", false],
    ["success", "false", "success", "skipped", false],
    ["success", "false", "skipped", "failure", false],
  ]) {
    const run = () => execFileSync("bash", ["-c", gate], {
      env: { ...process.env, CHANGES_RESULT: changes, CHECKS_RESULT: checks, MACOS_REQUIRED: macos, AUDIT_RESULT: audit, RUST_RESULT: rust },
      stdio: "pipe",
    });
    if (passes) assert.doesNotThrow(run);
    else assert.throws(run, `${changes}/${checks}/${macos}/${audit}/${rust}`);
  }
});

test("Pages requires static output without a Worker or Functions", (t) => {
  const check = workflow.match(/- name: Verify static Pages output\n        run: \|\n([\s\S]*?)(?=\n      - name:)/)?.[1];
  assert.ok(check);
  const cwd = mkdtempSync(join(tmpdir(), "brm-pages-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = () => execFileSync("bash", ["-ec", check], { cwd, stdio: "pipe" });
  mkdirSync(join(cwd, "www/dist"), { recursive: true });
  assert.throws(run);
  writeFileSync(join(cwd, "www/dist/index.html"), "");
  assert.doesNotThrow(run);
  for (const path of ["www/dist/_worker.js", "functions"]) {
    const dir = join(cwd, path);
    mkdirSync(dir);
    assert.throws(run, /Unexpected Pages runtime code/);
    rmSync(dir, { recursive: true });
  }
  writeFileSync(join(cwd, "www/dist/_worker.js"), "");
  assert.throws(run, /Unexpected Pages runtime code/);
});
