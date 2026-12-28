import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { appleVersion, checkBuild, localizations, requireEditable, storefronts, submitReview } from "./app-review.mjs";

const env = process.env;
const read = file => readFileSync(file, "utf8");
const { version, identifier } = JSON.parse(read("src-tauri/tauri.conf.json"));
const tag = "v" + version;
const sha = env.RELEASE_SHA;
const notes = JSON.parse(read("scripts/whats-new.json"));
const receiptPattern = /(?:^|\n)<!-- apple-first (\{[^\r\n]+\}) -->\s*$/;
const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();

function github(path, method = "GET", data) {
  const args = ["api", "repos/{owner}/{repo}/" + path, "--method", method];
  if (data) args.push("--input", "-");
  return JSON.parse(execFileSync("gh", args, { input: JSON.stringify(data), encoding: "utf8" }));
}

export function eligible(value) {
  assert(/^\d+\.\d+\.\d+$/.test(value));
  const [major, minor, patch] = value.split(".").map(Number);
  return major > 1 || (major === 1 && (minor > 1 || (minor === 1 && patch >= 13)));
}

function release() {
  const found = github("releases?per_page=100").filter(r => r.tag_name === tag);
  assert(found.length <= 1, "Duplicate release");
  return found[0];
}

function caskMatches(value, digest) {
  const cask = read("Casks/better-resource-monitor.rb");
  return cask.includes(`  version "${value}"`) && (!digest || cask.includes(`  sha256 "${digest}"`));
}

function checkTag(expected) {
  const ref = run("git", "ls-remote", "--refs", "origin", "refs/tags/" + tag);
  assert.equal(ref.split(/\s/)[0], expected, "Unexpected public release tag");
}

async function preflight() {
  const latest = github("releases/latest").tag_name;
  assert(caskMatches(latest.slice(1)), "Finish Homebrew before starting a new release");
  if (env.BUMP === "rebuild") {
    assert(eligible(version) && tag !== latest, "Rebuild only unpublished versions");
    checkTag("");
    requireEditable(await appleVersion(version));
  } else {
    assert.equal(latest, tag, "Finish the open candidate or use rebuild");
  }
  const previous = await appleVersion(latest.slice(1));
  assert.equal(previous?.state, "READY_FOR_DISTRIBUTION", "Previous version still pending with Apple");
  assert((await storefronts(identifier)).every(v => "v" + v === latest), "Apple storefronts still updating");
  const locales = await localizations(previous.id);
  assert.deepEqual(locales.map(l => l.attributes.locale).sort(), Object.keys(notes).sort());
  for (const note of Object.values(notes)) assert(note.trim() && note.length <= 4000);
}

function draft() {
  checkTag("");
  const previous = github("releases/latest").tag_name;
  const changes = run("git", "log", previous + ".." + sha, "--no-merges", "--format=- %s");
  const base = "https://github.com/" + env.GITHUB_REPOSITORY;
  const body = [
    "## What's Changed", "", changes, "",
    `[Full changelog](${base}/compare/${previous}...${tag})`, "",
    `[Source commit ${sha}](${base}/commit/${sha}) · [Release workflow](${base}/actions/runs/${env.GITHUB_RUN_ID})`,
  ].join("\n");
  const existing = release();
  if (existing) {
    assert(existing.draft && !existing.prerelease && env.BUMP === "rebuild", "Cannot overwrite release");
  }
  // GitHub creates the final lightweight tag only when the draft goes public.
  github(existing ? "releases/" + existing.id : "releases", existing ? "PATCH" : "POST", {
    tag_name: tag, target_commitish: sha, draft: true, name: "Better Resource Monitor " + tag, body,
  });
}

export function verifyAssets(item, candidate, value) {
  assert(eligible(value), "Legacy release assets are ineligible");
  assert.equal(item.tag_name, "v" + value);
  assert.equal(item.prerelease, false);
  assert.match(candidate.sha, /^[a-f0-9]{40}$/);
  assert.equal(item.target_commitish, candidate.sha);
  assert.match(candidate.buildId, /^[A-Za-z0-9-]+$/);
  assert.match(candidate.number, /^[0-9]+$/);
  assert.equal(item.assets.length, 2);
  for (const ext of ["zip", "dmg"]) {
    assert.match(candidate[ext], /^[a-f0-9]{64}$/);
    const name = `Better-Resource-Monitor-${value}-macOS-universal.${ext}`;
    const asset = item.assets.find(a => a.name === name);
    assert.equal(asset?.state, "uploaded", "Missing " + name);
    assert.equal(asset.digest, "sha256:" + candidate[ext], "Digest mismatch for " + name);
  }
}

export function withReceipt(body, candidate) {
  const notes = body.replace(receiptPattern, "").trimEnd();
  return notes + "\n\n<!-- apple-first " + JSON.stringify(candidate) + " -->";
}

async function submit() {
  const item = release();
  assert(item.draft, "Cannot change a published release");
  checkTag("");
  const candidate = { sha, buildId: env.BUILD_ID, number: env.BUILD_NUMBER,
    zip: env.ZIP_SHA256, dmg: env.DMG_SHA256 };
  verifyAssets(item, candidate, version);
  // Persist the exact pair across review delays, workflow retries and runner expiry.
  const body = withReceipt(item.body, candidate);
  github("releases/" + item.id, "PATCH", { body });
  await submitReview(version, candidate, notes);
}

export async function publish(item, value, store, lookup, publishDraft) {
  assert(eligible(value), "Cannot publish a legacy release");
  const receipt = item.body.match(receiptPattern);
  assert(receipt, "Incomplete release. Check both build jobs and App Review submission");
  const candidate = JSON.parse(receipt[1]);
  verifyAssets(item, candidate, value);
  console.log("App Store Connect", value, store?.state);
  if (!checkBuild(store, candidate)) return;
  const versions = await lookup();
  assert.equal(versions.length, 2);
  if (!versions.every(v => v === value)) {
    assert(item.draft, "Public versions have diverged");
    console.log("Waiting for both storefronts");
    return;
  }
  const live = item.draft ? publishDraft(item, candidate) : item;
  assert.equal(live.draft, false);
  verifyAssets(live, candidate, value);
  return candidate;
}

async function monitor() {
  if (!eligible(version)) return console.log("Legacy release left untouched", tag);
  const item = release();
  assert(item, "Release draft missing");
  const candidate = await publish(item, version, await appleVersion(version),
    () => storefronts(identifier), (draft, expected) => {
      checkTag("");
      const current = github("releases/" + draft.id);
      assert(current.draft && current.body === draft.body, "Draft changed during checks");
      verifyAssets(current, expected, version);
      return github("releases/" + draft.id, "PATCH", {
        draft: false, target_commitish: expected.sha, make_latest: "true",
      });
    });
  if (!candidate) return;
  checkTag(candidate.sha);
  assert.equal(github("releases/latest").tag_name, tag);
  if (!caskMatches(version, candidate.zip)) {
    appendFileSync(env.GITHUB_OUTPUT, `tag=${tag}\nzip_sha256=${candidate.zip}\n`);
  } else console.log("Apple, GitHub and Homebrew match", version);
}

async function main(command) {
  assert.equal(env.GITHUB_REF, "refs/heads/main");
  if (command === "audit") {
    const store = await appleVersion(version);
    console.log("Apple", version, store?.state, store?.number, store?.releaseType);
    if (store) console.log("Locales", (await localizations(store.id)).map(l => l.attributes.locale));
    console.log("GitHub", github("releases/latest").tag_name);
    await storefronts(identifier);
    return;
  }
  if (command === "monitor") return monitor();
  if (command === "preflight") return preflight();
  assert(eligible(version));
  assert.equal(run("git", "rev-parse", "HEAD"), sha);
  if (command === "draft") return draft();
  if (command === "submit") return submit();
  throw new Error("Unknown release command");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv[2]).catch(error => {
    console.error("::error::" + error.message);
    process.exitCode = 1;
  });
}
