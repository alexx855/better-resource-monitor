import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import test from "node:test";

const exec = promisify(execFile);
const buildScript = fileURLToPath(new URL("./build-appstore-bundle.sh", import.meta.url));
const uploadScript = fileURLToPath(new URL("./upload-appstore-package.sh", import.meta.url));
const sha = "0123456789abcdef0123456789abcdef01234567";

async function buildFixture(t) {
  const fixture = await mkdtemp(join(tmpdir(), "brm-appstore-build-"));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  const source = join(fixture, "old release");
  const bin = join(fixture, "bin");
  for (const directory of [bin, "src-tauri/src", ".github", "scripts"].map((path) =>
    path === bin ? bin : join(source, path))) {
    await mkdir(directory, { recursive: true });
  }
  await writeFile(join(source, "src-tauri/Cargo.toml"), "");
  await writeFile(join(source, "src-tauri/tauri.conf.json"), JSON.stringify({ version: "1.0.0" }));
  return { fixture, source, bin };
}

test("unsigned builds of older tags use the trusted override without a provisioning profile", async (t) => {
  const { fixture, source, bin } = await buildFixture(t);
  await writeFile(join(source, "src-tauri/tauri.appstore.conf.json"), JSON.stringify({
    bundle: { macOS: { files: { "embedded.provisionprofile": "embedded.provisionprofile" } } },
  }));
  // Stand in for the expensive compiler; reject the old tag's profile-dependent
  // config and leave an executable marker for the build script's real checks.
  await writeFile(join(bin, "pnpm"), `#!/usr/bin/env node
const { readFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const args = process.argv.slice(2);
const config = JSON.parse(readFileSync(args[args.indexOf('--config') + 1], 'utf8'));
if (config.bundle.macOS.files || config.bundle.macOS.entitlements !== 'Entitlements.appstore.plist') process.exit(1);
const output = join('src-tauri/target/universal-apple-darwin/release/bundle/macos', 'Better Resource Monitor.app/Contents/MacOS');
mkdirSync(output, { recursive: true });
writeFileSync(join(output, 'better-resource-monitor'), process.env.BRM_BUILD_COMMIT);
`, { mode: 0o755 });
  const { stdout } = await exec("bash", [buildScript, source, "123", sha], {
    cwd: fixture,
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
  });
  assert.match(stdout, /Build commit embedded successfully/);
  assert.match(stdout, /No private GPU sampling executable references found/);
});

test("the three packaging paths reject incomplete GPU scans before signing", async (t) => {
  const { fixture, source, bin } = await buildFixture(t);
  const action = await readFile(new URL("../.github/actions/build-direct-download/action.yml", import.meta.url), "utf8");
  const direct = action.match(/- name: Build app bundle[\s\S]*?\n      run: \|\n([\s\S]*?)\n    - name:/)?.[1];
  assert.ok(direct);
  const app = join(source, "src-tauri/target/universal-apple-darwin/release/bundle/macos/Better Resource Monitor.app/Contents");
  await mkdir(join(app, "MacOS"), { recursive: true });
  const executable = join(app, "MacOS/better-resource-monitor");
  await writeFile(executable, sha);
  await writeFile(join(app, "Info.plist"), `<plist version="1.0"><dict>
    <key>CFBundleShortVersionString</key><string>1.2.3</string>
    <key>CFBundleVersion</key><string>456</string>
  </dict></plist>`);
  const profile = join(fixture, "profile");
  await writeFile(profile, "dummy");
  await writeFile(join(bin, "pnpm"), "#!/bin/bash\nexit 0\n", { mode: 0o755 });
  // Stop the successful upload path at profile embedding, before signing.
  await writeFile(join(bin, "cp"), "#!/bin/bash\nexit 37\n", { mode: 0o755 });
  // Let commit verification pass before failing either side of the private API scan.
  await writeFile(join(bin, "strings"), `#!/bin/bash
if [[ "$FAIL" == strings ]]; then
  [[ -f "$SEEN" ]] && exit 2
  touch "$SEEN"
fi
exec /usr/bin/strings "$@"
`, { mode: 0o755 });
  await writeFile(join(bin, "grep"), `#!/bin/bash
if [[ "$FAIL" == grep && "$1" != -R ]]; then exit 2; fi
exec /usr/bin/grep "$@"
`, { mode: 0o755 });
  const builds = [[buildScript, source, "123", sha], ["-c", direct]];
  const upload = [uploadScript, source, "123", sha, profile];
  const run = (args, failure = "") => exec("bash", args, {
    cwd: fixture,
    env: {
      PATH: `${bin}:${process.env.PATH}`, SOURCE_DIR_INPUT: source, BRM_BUILD_COMMIT_INPUT: sha,
      GITHUB_ENV: join(fixture, "env"), FAIL: failure, SEEN: join(fixture, "seen"),
      APPLE_TEAM_ID: "dummy", APPLE_DISTRIBUTION_IDENTITY: "dummy", APPLE_INSTALLER_IDENTITY: "dummy",
      APPLE_API_KEY_ID: "dummy", APPLE_API_ISSUER: "dummy",
    },
  });
  for (const args of builds) {
    assert.match((await run(args)).stdout, /No private GPU sampling executable references found/);
  }
  await assert.rejects(run(upload), error => {
    assert.equal(error.code, 37);
    assert.match(error.stdout, /^Version: 1\.2\.3$/m);
    assert.match(error.stdout, /No private GPU sampling executable references found/);
    return true;
  });
  for (const args of [...builds, upload]) {
    for (const failure of ["strings", "grep"]) {
      await rm(join(fixture, "seen"), { force: true });
      await assert.rejects(run(args, failure), error => {
        assert.match(error.stderr, /private GPU sampling executable scan failed/);
        assert.doesNotMatch(error.stdout, /No private GPU sampling executable references|Provisioning profile embedded/);
        return true;
      });
    }
  }
  const forbidden = "IO" + "Report";
  await writeFile(executable, sha + "\n" + forbidden);
  for (const args of [...builds, upload]) {
    await assert.rejects(run(args), { stdout: /App executable contains private GPU sampling references/ });
  }
  await writeFile(join(source, "src-tauri/src/lib.rs"), forbidden);
  for (const args of builds) {
    await assert.rejects(run(args), { stdout: /must not reference private GPU sampling APIs/ });
  }
  await rm(join(source, "scripts"), { recursive: true });
  for (const args of builds) {
    await assert.rejects(run(args), { stderr: /private GPU sampling source scan failed/ });
  }
});
