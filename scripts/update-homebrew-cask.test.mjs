import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { workflows } from "./workflow-fixtures.mjs";

const script = fileURLToPath(new URL("update-homebrew-cask.sh", import.meta.url));
const cask = "Casks/better-resource-monitor.rb";
const branch = "chore/homebrew-v1.1.11";
const hash = (data) => createHash("sha256").update(data).digest("hex");

test("only the post-Apple gate supplies Homebrew with the verified ZIP digest", () => {
  const { verify, homebrew } = workflows["publish.yml"].jobs;
  assert.equal(verify.if, "github.ref == 'refs/heads/main'");
  const gate = verify.steps.find(step => step.id === "gate");
  assert.equal(gate.run, 'node scripts/coordinate-release.mjs "$MODE"');
  assert.equal(gate.if, undefined);
  assert.equal(gate.env.MODE, "${{ inputs.audit_only && 'audit' || 'monitor' }}");
  assert.equal(verify.outputs.tag, "${{ steps.gate.outputs.tag }}");
  assert.equal(verify.outputs.zip_sha256, "${{ steps.gate.outputs.zip_sha256 }}");
  assert.equal(homebrew.needs, "verify");
  assert.equal(homebrew.if, "needs.verify.outputs.tag != ''");
  const update = homebrew.steps.find(step => step.run === "bash scripts/update-homebrew-cask.sh");
  assert.ok(update, "missing Homebrew update step");
  assert.equal(update.if, undefined);
  assert.equal(update.env.RELEASE_TAG, "${{ needs.verify.outputs.tag }}");
  assert.equal(update.env.ZIP_SHA256, "${{ needs.verify.outputs.zip_sha256 }}");

  for (const [file, workflow] of Object.entries(workflows)) {
    for (const job of Object.values(workflow.jobs)) {
      for (const step of job.steps ?? []) {
        if (step !== update && step.run) assert.doesNotMatch(step.run, /update-homebrew-cask\.sh/, file);
      }
    }
  }
  const upload = workflows["direct-download.yml"].jobs["upload-direct-download-release"];
  assert.ok(upload.steps.some(step => /^\s*jq .*\.isDraft and \.targetCommitish == \$sha/m.test(step.run)));
});

// Use a real local bare origin and a stub gh. Every attempt gets a fresh checkout.
function fixture(t, current = "1.1.9", digest = hash("old")) {
  const root = mkdtempSync(join(tmpdir(), "brm-homebrew-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const origin = join(root, "origin.git");
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: "pipe" });
  git("init", "--initial-branch=main");
  mkdirSync(join(root, "Casks"));
  mkdirSync(join(root, "src-tauri"));
  writeFileSync(join(root, "src-tauri/tauri.conf.json"), '{"version":"1.1.11"}');
  writeFileSync(join(root, cask), `cask "test" do\n  version "${current}"\n  sha256 "${digest}"\nend\n`);
  mkdirSync(join(root, "scripts"));
  writeFileSync(join(root, "scripts/merge-release-pr.sh"), `set -eu
test "$3" = "$(git rev-parse HEAD)"
test -z "\${FAIL_CI:-}"
git push origin HEAD:main
`);
  git("add", ".");
  git("-c", "user.name=Fixture", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "fixture");
  git("clone", "--bare", ".", origin);
  writeFileSync(join(root, "gh"), `#!/bin/bash
set -eu
case "$1 $2" in
  "release view") echo "$RELEASE" ;;
  "release download") printf '%s' "$DOWNLOAD" ;;
  "pr list") if [[ -f "$ROOT/pr" ]]; then echo "existing"; fi ;;
  "pr create") test -z "\${FAIL_CREATE:-}"; test ! -f "$ROOT/pr"; echo "$*" > "$ROOT/pr" ;;
  "pr view") printf '{"number":17,"headRefOid":"%s","isDraft":true}' "$(git rev-parse HEAD)" ;;
  "pr ready") test "$3" = "17" ;;
  *) exit 1 ;;
esac
`, { mode: 0o755 });
  return {
    run({ zip = "published", download = zip, release = {}, ...env } = {}) {
      const cwd = mkdtempSync(join(root, "attempt-"));
      git("clone", origin, cwd);
      return execFileSync("bash", [script], { cwd, encoding: "utf8", stdio: "pipe", env: {
        ...process.env, PATH: root + ":" + process.env.PATH, ROOT: root, GIT_CONFIG_GLOBAL: "/dev/null",
        RELEASE_TAG: "v1.1.11", ZIP_SHA256: hash(zip), DOWNLOAD: download,
        RELEASE: JSON.stringify({
          tagName: "v1.1.11", isDraft: false, isPrerelease: false,
          assets: [{ name: "Better-Resource-Monitor-1.1.11-macOS-universal.zip", state: "uploaded", digest: "sha256:" + hash(zip) }],
          ...release,
        }), ...env,
      }});
    },
    pr: () => readFileSync(join(root, "pr"), "utf8"),
    proposed: () => git("--git-dir", origin, "show", branch + ":" + cask),
    branches: () => git("--git-dir", origin, "branch", "--format=%(refname:short)").trim(),
  };
}

test("a verified upgrade, retry and republished ZIP share one draft PR", (t) => {
  const f = fixture(t);
  assert.throws(() => f.run({ FAIL_CREATE: "1" }));
  assert.ok(f.proposed().includes(hash("published")));
  assert.throws(() => f.run({ FAIL_CI: "1" }));
  f.run();
  assert.match(f.pr(), /pr create --draft --base main --head chore\/homebrew-v1\.1\.11/);
  assert.equal(f.proposed(), `cask "test" do\n  version "1.1.11"\n  sha256 "${hash("published")}"\nend\n`);
  f.run();
  f.run({ zip: "rebuilt" });
  assert.ok(f.proposed().includes(hash("rebuilt")));
});

test("rejects unpublished, missing, mismatched and corrupt ZIPs before pushing", (t) => {
  const f = fixture(t);
  for (const options of [
    { release: { isDraft: true } }, { release: { isPrerelease: true } },
    { release: { assets: [] } }, { release: { tagName: "v1.1.9" } },
    { ZIP_SHA256: "invalid" }, { ZIP_SHA256: hash("different") }, { download: "corrupt" },
  ]) assert.throws(() => f.run(options));
  assert.equal(f.branches(), "main");
});

test("leaves current casks and historical release builds alone, rejects downgrades", (t) => {
  const f = fixture(t, "1.1.11", hash("published"));
  f.run();
  f.run({ RELEASE_TAG: "v1.1.9" });
  assert.equal(f.branches(), "main");
  const newer = fixture(t, "1.1.12");
  assert.throws(() => newer.run(), /downgrade/);
  assert.equal(newer.branches(), "main");
});
