import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import test from "node:test";
import { workflows } from "./workflow-fixtures.mjs";

const exec = promisify(execFile);
const root = fileURLToPath(new URL("../", import.meta.url));
const workflow = await readFile(join(root, ".github/workflows/testflight.yml"), "utf8");
const { jobs } = workflows["testflight.yml"];
const sha = "0123456789abcdef0123456789abcdef01234567";
const pr = { number: 7, state: "open", base: { repo: { full_name: "owner/repo" } }, head: { sha } };
const shaError = /build commit must be a full 40-character lowercase git SHA/;
const numberError = /build number must be numeric/;
function job(name) {
  const start = workflow.indexOf(`\n  ${name}:\n`);
  assert.notEqual(start, -1);
  const end = workflow.slice(start + 1).search(/\n  [a-z-]+:\n/);
  return end === -1 ? workflow.slice(start) : workflow.slice(start, start + 1 + end);
}
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), "brm-testflight-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, "bin"));
  await writeFile(join(dir, "bin/gh"), `#!/usr/bin/env node
const fs = require('node:fs');
fs.appendFileSync(process.env.CALLS, JSON.stringify(process.argv.slice(2)) + '\\n');
if (process.argv[3].includes('/pulls/')) console.log(process.env.PR_JSON);
else if (process.argv[3].includes('/commits/') || process.argv[3].includes('/compare/')) console.log(process.env.MOCK_SHA);
`, { mode: 0o755 });
  const env = {
    HOME: dir, PATH: `${join(dir, "bin")}:${process.env.PATH}`,
    CALLS: join(dir, "calls"), GITHUB_OUTPUT: join(dir, "output"),
    GITHUB_REF: "refs/heads/main", GITHUB_REPOSITORY: "owner/repo",
    GITHUB_RUN_NUMBER: "1", RELEASE_SHA: "", INPUT_SOURCE_REF: "", INPUT_BUILD_NUMBER: "123",
    MOCK_SHA: sha, GH_TOKEN: "local-test-only",
    PR_JSON: JSON.stringify(pr),
  };
  return { dir, env };
}

test("untrusted build has no write authority, metadata outputs or signing credentials", () => {
  assert.match(workflow, /permissions:\n  contents: read\n\n/);
  const build = job("build");
  assert.match(build, /permissions:\n      contents: read\n/);
  assert.doesNotMatch(build, /GH_TOKEN|github\.token|secrets\.|outputs:|statuses:|issues:|pull-requests:/);
  assert.match(build, /ref: \$\{\{ needs.resolve.outputs.sha \}\}/);
  assert.doesNotMatch(workflow, /statuses:|issues:|needs\.build\.outputs/);
  for (const [name, { steps }] of Object.entries(jobs)) {
    const scripts = steps.filter(step => step.run !== undefined);
    assert.ok(scripts.length, `missing shell steps for ${name}`);
    // Expressions become shell source before execution: forbid at every run sink.
    for (const step of scripts) assert.doesNotMatch(step.run, /\$\{\{/);
  }
  const sign = job("sign-upload");
  assert.doesNotMatch(sign, /GH_TOKEN|statuses: write|issues: write/);
  assert.doesNotMatch(workflow, /ref: main\n/);
});

test("signing validates the resolved SHA and build number before any credentials", () => {
  const { steps } = jobs["sign-upload"];
  const validate = steps.findIndex(step => step.run?.trim() ===
    'source scripts/validate-appstore-metadata.sh\nvalidate_appstore_metadata "$BUILD_SHA" "$BUILD_NUMBER"');
  const prepare = steps.findIndex(step => step.run?.trim() === "bash scripts/setup-appstore-signing.sh");
  const secrets = steps.findIndex(step => JSON.stringify(step).includes("secrets."));
  assert.ok(validate >= 0, "missing metadata validator");
  assert.ok(prepare > validate && secrets > validate, "credentials must follow validation");
  const step = steps[validate];
  assert.equal(step.if, undefined);
  assert.ok(!step["continue-on-error"]);
  assert.equal(step.env.BUILD_SHA, "${{ needs.resolve.outputs.sha }}");
  assert.equal(step.env.BUILD_NUMBER, "${{ needs.resolve.outputs.build_number }}");
});

test("TestFlight cannot grant cache-write tokens to contributor code", () => {
  const workflowConfig = workflow.slice(0, workflow.indexOf("\njobs:\n"));
  assert.match(workflowConfig, /^cache-mode: read$/m);
  // No job can override the cap, including the job that runs contributor code.
  assert.doesNotMatch(workflow.slice(workflow.indexOf("\njobs:\n")), /^ +cache-mode:/m);
});

test("trusted resolver preserves main, tag, PR and default build-number workflows", async (t) => {
  for (const [ref, request] of [
    ["", ["commits/main", "--jq", ".sha"]],
    ["main", ["commits/main", "--jq", ".sha"]],
    ["v1.2.3", ["commits/v1.2.3", "--jq", ".sha"]],
    ["refs/pull/7/head", ["pulls/7"]],
  ]) {
    const { env } = await fixture(t);
    await exec("bash", ["scripts/resolve-testflight-source.sh"], { cwd: root, env: { ...env, INPUT_SOURCE_REF: ref } });
    const [path, ...args] = request;
    assert.deepEqual(JSON.parse(await readFile(env.CALLS, "utf8")), ["api", "repos/owner/repo/" + path, ...args]);
    assert.equal(await readFile(env.GITHUB_OUTPUT, "utf8"), `sha=${sha}\nbuild_number=123\n`);
  }
  const { env } = await fixture(t);
  await exec("bash", ["scripts/resolve-testflight-source.sh"], { cwd: root, env: { ...env, INPUT_BUILD_NUMBER: "" } });
  assert.match(await readFile(env.GITHUB_OUTPUT, "utf8"), /build_number=[0-9]{14}\n/);
});

test("resolver rejects invalid refs, API metadata and non-main dispatch", async (t) => {
  const reject = async (overrides, stderr, code = 1) => {
    const { env } = await fixture(t);
    await assert.rejects(exec("bash", ["scripts/resolve-testflight-source.sh"], {
      cwd: root, env: { ...env, ...overrides },
    }), { code, stderr });
    await assert.rejects(readFile(env.GITHUB_OUTPUT), { code: "ENOENT" });
  };
  for (const ref of ["refs/pull/07/head", "feature", "refs/pull/7/merge"]) {
    await reject({ INPUT_SOURCE_REF: ref }, /source_ref must be main/);
  }
  await reject({ GITHUB_REF: "refs/heads/feature" }, /dispatch TestFlight from main/);
  await reject({ MOCK_SHA: `${sha}$(printf injected)` }, shaError);
  await reject({ INPUT_BUILD_NUMBER: "123\nsha=forged" }, numberError);
  for (const fields of [{ number: 8 }, { state: "closed" }, { base: { repo: { full_name: "other/repo" } } }]) {
    // jq -e exits 4 when select rejects the PR.
    await reject({ INPUT_SOURCE_REF: "refs/pull/7/head", PR_JSON: JSON.stringify({ ...pr, ...fields }) }, "", 4);
  }
});

test("full metadata is validated before build and upload side effects", async (t) => {
  const { dir, env } = await fixture(t);
  for (const tool of ["jq", "pnpm", "cp", "codesign", "productbuild", "xcrun"]) {
    await writeFile(join(dir, "bin", tool), '#!/bin/sh\necho "$0" >> "$CALLS"\nexit 99\n', { mode: 0o755 });
  }
  const invalid = ["", sha.slice(0, 12), sha.slice(0, 39), `${sha}0`, sha.toUpperCase(), `${sha}$(touch ${join(dir, "executed")})`, `${sha}\nother=value`];
  for (const script of ["build-appstore-bundle.sh", "upload-appstore-package.sh"]) {
    const run = (number, commit) => exec("bash", [join(root, "scripts", script), dir, number, commit, "unused"], { cwd: dir, env });
    for (const value of invalid) {
      await assert.rejects(run("123", value), { code: 1, stderr: value ? shaError : /build commit is required/ });
    }
    for (const value of ["1;echo injected", "1\n2", "-1", "1.0"]) {
      await assert.rejects(run(value, sha), { code: 1, stderr: numberError });
    }
  }
  assert.deepEqual(await readdir(dir), ["bin"], "no tool calls or output files before validation");
});

test("TestFlight runs only by dispatch or workflow call and serializes uploads", () => {
  const triggers = workflow.match(/^on:\n([\s\S]*?)(?=^\S)/m)?.[1];
  assert.deepEqual([...triggers.matchAll(/^  (\w+):/gm)].map((match) => match[1]), ["workflow_call", "workflow_dispatch"]);
  assert.match(workflow, /concurrency:\n  group: testflight\n  cancel-in-progress: false/);
});

test("release uses only a full SHA that is already on main", async t => {
  const { env } = await fixture(t);
  const resolve = value => exec("bash", ["scripts/resolve-testflight-source.sh"], {
    cwd: root, env: { ...env, RELEASE_SHA: value }
  });
  await resolve(sha);
  assert.deepEqual(JSON.parse(await readFile(env.CALLS, "utf8")), [
    "api", `repos/owner/repo/compare/${sha}...main`, "--jq", ".merge_base_commit.sha",
  ]);
  await assert.rejects(resolve("a".repeat(40)), { code: 1, stderr: /Release commit is not on main/ });
  const before = await readFile(env.CALLS, "utf8");
  await assert.rejects(resolve("main"), { code: 1, stderr: "" });
  assert.equal(await readFile(env.CALLS, "utf8"), before);
  assert.equal(await readFile(env.GITHUB_OUTPUT, "utf8"), `sha=${sha}\nbuild_number=123\n`);
});
