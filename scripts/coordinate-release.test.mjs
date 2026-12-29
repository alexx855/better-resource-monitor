import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { auditRelease, eligible, publish, verifyAssets, withReceipt } from "./coordinate-release.mjs";
import { requireEditable, storefronts, submitReview } from "./app-review.mjs";

const version = "1.1.13";
const old = "1.1.12";
const candidate = {
  sha: "1".repeat(40), number: "20261222101010", buildId: "apple-123",
  zip: "2".repeat(64), dmg: "3".repeat(64),
};
const store = {
  ...candidate, state: "READY_FOR_DISTRIBUTION", releaseType: "AFTER_APPROVAL",
};
function draft(value = version) {
  return {
    draft: true, prerelease: false, target_commitish: candidate.sha, tag_name: "v" + value,
    body: "Notes\n<!-- apple-first " + JSON.stringify(candidate) + " -->",
    assets: ["zip", "dmg"].map(ext => ({
      name: `Better-Resource-Monitor-${value}-macOS-universal.${ext}`,
      digest: "sha256:" + candidate[ext], state: "uploaded",
    })),
  };
}

test("only Release builds both distributions from one merged commit", () => {
  const flow = readFileSync(".github/workflows/release.yml", "utf8");
  assert.match(flow, /needs: \[version-bump, direct, apple\]/);
  assert.equal(flow.match(/release_sha: \$\{\{ needs.version-bump.outputs.release_sha \}\}/g).length, 2);
  assert.doesNotMatch(flow, /git tag |gh release create/);
  assert.match(flow, /uses: \.\/.github\/workflows\/testflight.yml/);
  assert.match(flow, /uses: \.\/.github\/workflows\/direct-download.yml/);
});

test("legacy versions cannot be promoted or rebuilt", async () => {
  for (const v of ["0.9.9", "1.0.99", old]) {
    assert.equal(eligible(v), false);
    const item = draft(v);
    assert.throws(() => verifyAssets(item, candidate, v), /Legacy release assets are ineligible/);
    let publishes = 0;
    await assert.rejects(publish(item, v, store, () => [v, v], release => {
      publishes++;
      return { ...release, draft: false };
    }), /Cannot publish a legacy release/);
    assert.equal(publishes, 0);
  }
  for (const v of [version, "1.2.0", "2.0.0"]) assert(eligible(v));
  assert.throws(() => requireEditable(store));
  assert.throws(() => requireEditable({ state: "WAITING_FOR_REVIEW" }));
  requireEditable({ state: "REJECTED" });
});

test("submission retries replace only the final receipt and preserve marker text in commit subjects", async () => {
  const changes = '- Document <!-- apple-first {"example":true} -->\n- More fixes\n\n[Full changelog](url)';
  const first = withReceipt(changes, { ...candidate, buildId: "previous" });
  const body = withReceipt(first + "\r\n", candidate);
  assert.equal(body, changes + "\n\n<!-- apple-first " + JSON.stringify(candidate) + " -->");
  assert.deepEqual(await publish({ ...draft(), body }, version, store, () => [version, version],
    item => ({ ...item, draft: false })), candidate);
});

test("approval alone and partial propagation keep the draft private", async () => {
  for (const state of ["WAITING_FOR_REVIEW", "IN_REVIEW", "ACCEPTED", "PROCESSING_FOR_DISTRIBUTION"]) {
    assert.equal(await publish(draft(), version, { ...store, state }, assert.fail, assert.fail), undefined);
  }
  for (const shops of [[version, old], [old, version], [old, old]]) {
    assert.equal(await publish(draft(), version, store, () => shops, assert.fail), undefined);
  }
});

test("rejection, missing assets, changed SHA or wrong Apple build fail the run", async () => {
  const cases = [
    [{ body: "" }], [{ target_commitish: "a".repeat(40) }], [{ assets: [] }],
    [{ assets: draft().assets.map(a => ({ ...a, digest: "sha256:wrong" })) }],
    [{}, { state: "METADATA_REJECTED" }], [{}, { state: "REJECTED" }],
    [{}, { state: "PENDING_DEVELOPER_RELEASE" }], [{}, { buildId: "other" }],
    [{}, { number: "1" }], [{}, { releaseType: "MANUAL" }],
  ];
  let publishes = 0;
  for (const [item, apple] of cases) {
    await assert.rejects(publish({ ...draft(), ...item }, version, { ...store, ...apple },
      () => [version, version], () => { publishes++; }));
  }
  assert.equal(publishes, 0);
});

test("audit stays read-only through review, publication and a Homebrew retry", async () => {
  const item = draft();
  const snapshot = {
    value: version, item, store: { ...store, state: "WAITING_FOR_REVIEW" },
    versions: [old, old], latest: "v" + old, tagSha: "",
    cask: { version: old, sha256: "4".repeat(64) },
  };
  let publishes = 0;
  const run = () => publish(item, version, snapshot.store, () => snapshot.versions, release => {
    publishes++;
    snapshot.latest = release.tag_name;
    snapshot.tagSha = release.target_commitish;
    release.draft = false;
    return release;
  });
  assert.equal(await auditRelease(snapshot), "pending Apple distribution");
  assert.equal(await run(), undefined);
  snapshot.store = store;
  snapshot.versions = [version, old];
  assert.equal(await auditRelease(snapshot), "pending Apple distribution");
  assert.equal(await run(), undefined);
  snapshot.versions = [version, version];
  snapshot.store = { ...store, buildId: "other" };
  await assert.rejects(auditRelease(snapshot), /different build ID/);
  await assert.rejects(run(), /different build ID/);
  snapshot.store = store;
  assert.equal(await auditRelease(snapshot), "pending GitHub publication");
  await assert.rejects(auditRelease({ ...snapshot, cask: { version, sha256: candidate.zip } }), /Homebrew/);
  await assert.rejects(auditRelease({ ...snapshot, tagSha: candidate.sha }), /tag/);
  assert.equal(item.draft, true);
  assert.equal(publishes, 0);

  assert.deepEqual(await run(), candidate);
  assert.equal(await auditRelease(snapshot), "pending Homebrew update");
  assert.deepEqual(await run(), candidate);
  assert.equal(publishes, 1);
  snapshot.cask = { version, sha256: candidate.dmg };
  await assert.rejects(auditRelease(snapshot), /Homebrew/);
  snapshot.cask.sha256 = candidate.zip;
  await assert.rejects(auditRelease({ ...snapshot, latest: "v" + old }), /latest/);
  await assert.rejects(auditRelease({ ...snapshot, tagSha: "0".repeat(40) }), /tag/);
  await assert.rejects(auditRelease({ ...snapshot, versions: [old, version] }), /diverged/);
  const before = structuredClone(snapshot);
  assert.equal(await auditRelease(snapshot), "synchronized");
  assert.deepEqual(snapshot, before);
});

test("legacy audit checks public versions and the ZIP without requiring an Apple receipt", async () => {
  const snapshot = {
    value: old, item: { ...draft(old), draft: false, body: "Legacy release" },
    store, versions: [old, old], latest: "v" + old, tagSha: candidate.sha,
    cask: { version: old, sha256: candidate.zip },
  };
  assert.equal(await auditRelease(snapshot), "synchronized");
  await assert.rejects(auditRelease({ ...snapshot, versions: [old, version] }), /diverged/);
  snapshot.cask.sha256 = candidate.dmg;
  await assert.rejects(auditRelease(snapshot), /Homebrew/);
});

test("storefronts require the right app ID and bundle in both countries", async () => {
  const countries = [];
  const result = { version, trackId: 6758237306, bundleId: "app" };
  const lookup = async url => {
    countries.push(new URL(url).searchParams.get("country"));
    return { ok: true, json: () => ({ results: [result] }) };
  };
  assert.deepEqual(await storefronts("app", lookup), [version, version]);
  assert.deepEqual(countries, ["es", "us"]);
  await assert.rejects(storefronts("other", lookup), /Wrong storefront bundle ID/);
  result.trackId = 123;
  await assert.rejects(storefronts("app", lookup), /Wrong storefront app ID/);
});

function appleFixture({ otherItem = false, reviewState } = {}) {
  const writes = [];
  const build = { type: "builds", id: candidate.buildId, attributes: {
    processingState: "VALID", expired: false, version: candidate.number,
  } };
  const entry = {
    id: "mac", attributes: { versionString: version, platform: "MAC_OS",
      appVersionState: reviewState || "PREPARE_FOR_SUBMISSION", releaseType: "AFTER_APPROVAL" },
    relationships: { build: { data: build } },
  };
  let created = Boolean(reviewState);
  const items = otherItem ? [{ relationships: { appStoreVersion: { data: { id: "ios" } } } }] : [];
  const api = async (path, method, data) => {
    if (method) writes.push({ path, method, data });
    if (path.startsWith("builds?")) {
      assert(path.includes("filter[preReleaseVersion.version]=" + version));
      return { data: [build] };
    }
    if (path.includes("/appStoreVersions?")) return { data: created ? [entry] : [], included: [build] };
    if (path === "appStoreVersions") { created = true; return { data: entry }; }
    if (path.includes("/appStoreVersionLocalizations?")) return { data: [
      { id: "en", attributes: { locale: "en-US" } }, { id: "es", attributes: { locale: "es-ES" } },
    ] };
    if (path.startsWith("appStoreVersionLocalizations/")) return {};
    if (path.includes("/reviewSubmissions?")) return { data: otherItem ? [{ id: "review" }] : [] };
    if (path === "reviewSubmissions") return { data: { id: "review" } };
    if (path.includes("/items?")) return { data: items };
    if (path === "reviewSubmissionItems") { items.push(data); return {}; }
    if (path === "reviewSubmissions/review") return { data: { attributes: { state: "WAITING_FOR_REVIEW" } } };
    assert.fail(path);
  };
  return { api, writes };
}

const notes = { "en-US": "English", "es-ES": "Español" };
test("submits only the matching Mac build with localized notes and automatic release", async () => {
  const { api, writes } = appleFixture();
  await submitReview(version, candidate, notes, api);
  assert.equal(writes[0].data.relationships.build.data.id, candidate.buildId);
  assert.equal(writes[0].data.attributes.releaseType, "AFTER_APPROVAL");
  assert.equal(writes[0].data.attributes.platform, "MAC_OS");
  assert.deepEqual(writes.slice(1, 3).map(w => w.data.attributes), [{ whatsNew: "English" }, { whatsNew: "Español" }]);
  assert.equal(writes.at(-1).method, "PATCH");
  assert.equal(writes.at(-1).data.attributes.submitted, true);
});

test("retry does not submit twice or send unrelated Apple review items", async () => {
  const retry = appleFixture({ reviewState: "WAITING_FOR_REVIEW" });
  await submitReview(version, candidate, notes, retry.api);
  assert.equal(retry.writes.length, 0);
  const other = appleFixture({ otherItem: true });
  await assert.rejects(submitReview(version, candidate, notes, other.api));
  assert(!other.writes.some(w => w.data.attributes?.submitted));
  await assert.rejects(submitReview(version, candidate, {}, appleFixture().api));
  const mismatch = appleFixture();
  await assert.rejects(submitReview(version, { ...candidate, buildId: "wrong" }, notes, mismatch.api),
    /Wrong processed build ID/);
  assert.deepEqual(mismatch.writes, []);
});
