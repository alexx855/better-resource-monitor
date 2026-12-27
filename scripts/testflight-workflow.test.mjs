import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import test from "node:test";

const exec = promisify(execFile);
const root = fileURLToPath(new URL("../", import.meta.url));
const workflow = await readFile(join(root, ".github/workflows/testflight.yml"), "utf8");
const sha = "0123456789abcdef0123456789abcdef01234567";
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
  await writeFile(join(dir, "bin/gh"), `#!/bin/bash
echo "$@" >> "$CALLS"
case "$2" in
  */pulls/*) echo "$PR_JSON" ;;
  */commits/*|*/compare/*) echo "$MOCK_SHA" ;;
  *) exit 1 ;;
esac
`, { mode: 0o755 });
  const env = {
    ...process.env, PATH: `${join(dir, "bin")}:${process.env.PATH}`,
    CALLS: join(dir, "calls"), GITHUB_OUTPUT: join(dir, "output"),
    GITHUB_REF: "refs/heads/main", GITHUB_REPOSITORY: "owner/repo",
    GITHUB_RUN_NUMBER: "1", RELEASE_SHA: "", INPUT_SOURCE_REF: "", INPUT_BUILD_NUMBER: "123",
    MOCK_SHA: sha, GH_TOKEN: "local-test-only",
    PR_JSON: JSON.stringify({ number: 7, state: "open", base: { repo: { full_name: "owner/repo" } }, head: { sha } }),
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
  for (const match of workflow.matchAll(/        run: ([\s\S]*?)(?=\n      - name:|\n  [a-z-]+:|$)/g)) {
    // Expressions become shell source before execution: forbid at every run sink.
    assert.doesNotMatch(match[1], /\$\{\{/);
  }
  const sign = job("sign-upload");
  assert.match(sign, /Validate resolved metadata[\s\S]*Prepare App Store credentials/);
  assert.doesNotMatch(sign, /GH_TOKEN|statuses: write|issues: write/);
  assert.doesNotMatch(workflow, /ref: main\n/);
});

test("TestFlight cannot grant cache-write tokens to contributor code", () => {
  const workflowConfig = workflow.slice(0, workflow.indexOf("\njobs:\n"));
  assert.match(workflowConfig, /^cache-mode: read$/m);
  // No job can override the cap, including the job that runs contributor code.
  assert.doesNotMatch(workflow.slice(workflow.indexOf("\njobs:\n")), /^ +cache-mode:/m);
});

test("trusted resolver preserves main, tag, PR and default build-number workflows", async (t) => {
  for (const ref of ["", "main", "v1.2.3", "refs/pull/7/head"]) {
    const { env } = await fixture(t);
    await exec("bash", ["scripts/resolve-testflight-source.sh"], { cwd: root, env: { ...env, INPUT_SOURCE_REF: ref } });
    assert.equal(await readFile(env.GITHUB_OUTPUT, "utf8"), `sha=${sha}\nbuild_number=123\n`);
  }
  const { env } = await fixture(t);
  await exec("bash", ["scripts/resolve-testflight-source.sh"], { cwd: root, env: { ...env, INPUT_BUILD_NUMBER: "" } });
  assert.match(await readFile(env.GITHUB_OUTPUT, "utf8"), /build_number=[0-9]{14}\n/);
});

test("resolver rejects invalid refs, API metadata and non-main dispatch", async (t) => {
  const { env } = await fixture(t);
  const cases = [
    { INPUT_SOURCE_REF: "refs/pull/07/head" },
    { INPUT_SOURCE_REF: "feature" },
    { INPUT_SOURCE_REF: "refs/pull/7/merge" },
    { GITHUB_REF: "refs/heads/feature" },
    { INPUT_SOURCE_REF: "refs/pull/7/head", PR_JSON: JSON.stringify({ number: 7, state: "closed", base: { repo: { full_name: "owner/repo" } }, head: { sha } }) },
    { INPUT_SOURCE_REF: "refs/pull/7/head", PR_JSON: JSON.stringify({ number: 7, state: "open", base: { repo: { full_name: "other/repo" } }, head: { sha } }) },
    { MOCK_SHA: `${sha}$(printf injected)` },
    { INPUT_BUILD_NUMBER: "123\nsha=forged" },
  ];
  for (const overrides of cases) {
    await assert.rejects(exec("bash", ["scripts/resolve-testflight-source.sh"], { cwd: root, env: { ...env, ...overrides } }));
  }
});

test("full metadata is validated before build and upload side effects", async (t) => {
  const { dir } = await fixture(t);
  for (const script of ["build-appstore-bundle.sh", "upload-appstore-package.sh"]) {
    const run = (number, commit) => exec("bash", [join(root, "scripts", script), dir, number, commit, "unused"], { cwd: dir });
    await assert.rejects(run("123", sha.slice(0, 12)), /full 40-character lowercase git SHA/);
    await assert.rejects(run("123", `${sha}\nother=value`), /full 40-character lowercase git SHA/);
    await assert.rejects(run("1\n2", sha), /build number must be numeric/);
  }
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
  assert.match(await readFile(env.CALLS, "utf8"), new RegExp("compare/" + sha + "\\.\\.\\.main"));
  await assert.rejects(resolve("a".repeat(40)), /Release commit is not on main/);
  await assert.rejects(resolve("main"));
});
