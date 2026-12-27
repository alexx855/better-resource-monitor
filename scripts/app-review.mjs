import assert from "node:assert/strict";
import { createAppStoreConnectToken } from "./verify-testflight-build.mjs";

const appId = "6758237306";
const relation = (type, id) => ({ data: { type, id } });
const editable = ["PREPARE_FOR_SUBMISSION", "READY_FOR_REVIEW", "DEVELOPER_REJECTED",
  "REJECTED", "METADATA_REJECTED", "INVALID_BINARY"];
const pending = ["WAITING_FOR_REVIEW", "IN_REVIEW", "ACCEPTED", "PENDING_APPLE_RELEASE",
  "PROCESSING_FOR_DISTRIBUTION"];

// A failed write may already have taken effect. Re-read state on a workflow retry.
async function connect(path, method = "GET", data) {
  const token = createAppStoreConnectToken({
    keyId: process.env.APPLE_API_KEY_ID,
    issuerId: process.env.APPLE_API_ISSUER,
    privateKey: process.env.APPSTORE_CONNECT_API_KEY_P8,
  });
  const response = await fetch("https://api.appstoreconnect.apple.com/v1/" + path, {
    method,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: data && JSON.stringify({ data }),
    signal: AbortSignal.timeout(30000),
  });
  const result = await response.json();
  if (!response.ok) {
    const detail = result.errors?.map(e => e.code + " " + e.detail).join(", ");
    throw new Error(`Apple ${method} ${path} failed (${response.status}) ${detail}`);
  }
  assert(!result.links?.next, "Unexpected paginated Apple result");
  return result;
}

export async function appleVersion(version, api = connect) {
  const { data, included } = await api(`apps/${appId}/appStoreVersions?filter[platform]=MAC_OS&filter[versionString]=${version}&include=build`);
  assert(data.length <= 1, "Ambiguous Apple version");
  if (!data.length) return null;
  const { id, attributes, relationships } = data[0];
  assert.equal(attributes.platform, "MAC_OS");
  assert.equal(attributes.versionString, version);
  const buildId = relationships.build.data?.id;
  const build = included?.find(item => item.type === "builds" && item.id === buildId);
  return { id, state: attributes.appVersionState, releaseType: attributes.releaseType,
    buildId, number: build?.attributes.version };
}

export function checkBuild(store, candidate) {
  assert.equal(store?.buildId, candidate.buildId, "App Review has a different build ID");
  assert.equal(store.number, candidate.number, "Wrong CFBundleVersion");
  assert.equal(store.releaseType, "AFTER_APPROVAL", "Apple automatic release required");
  if (pending.includes(store.state)) return false;
  assert.equal(store.state, "READY_FOR_DISTRIBUTION", `Check App Review: ${store.state}`);
  return true;
}

export async function storefronts(bundleId, fetchImpl = fetch) {
  return Promise.all(["es", "us"].map(async country => {
    const response = await fetchImpl(`https://itunes.apple.com/lookup?id=${appId}&country=${country}&entity=macSoftware`,
      { signal: AbortSignal.timeout(30000) });
    assert(response.ok, "Storefront lookup failed for " + country);
    const { results } = await response.json();
    assert.equal(results.length, 1);
    assert.equal(results[0].trackId, Number(appId), "Wrong storefront app ID");
    assert.equal(results[0].bundleId, bundleId, "Wrong storefront bundle ID");
    console.log(country, results[0].version);
    return results[0].version;
  }));
}

export function requireEditable(store) {
  assert(!store || editable.includes(store.state), "Cannot replace Apple version in " + store?.state);
}

export async function localizations(id, api = connect) {
  const { data } = await api(`appStoreVersions/${id}/appStoreVersionLocalizations?limit=50`);
  assert(data.length, "Missing store listing");
  return data;
}

export async function submitReview(version, candidate, notes, api = connect) {
  const { buildId, number } = candidate;
  const builds = await api(`builds?filter[app]=${appId}&filter[preReleaseVersion.platform]=MAC_OS&filter[preReleaseVersion.version]=${version}&filter[version]=${number}`);
  assert.equal(builds.data.length, 1);
  const build = builds.data[0];
  assert.equal(build.id, buildId, "Wrong processed build ID");
  assert.equal(build.attributes.processingState, "VALID");
  assert.equal(build.attributes.expired, false);

  let store = await appleVersion(version, api);
  if (store && (pending.includes(store.state) || store.state === "READY_FOR_DISTRIBUTION")) {
    checkBuild(store, candidate);
    return;
  }
  requireEditable(store);
  const type = "appStoreVersions";
  const attributes = { releaseType: "AFTER_APPROVAL" };
  const relationships = { build: relation("builds", buildId) };
  if (!store) {
    const { data } = await api(type, "POST", { type,
      attributes: { ...attributes, versionString: version, platform: "MAC_OS" },
      relationships: { ...relationships, app: relation("apps", appId) } });
    store = { id: data.id };
  } else {
    await api(type + "/" + store.id, "PATCH", { type, id: store.id, attributes, relationships });
  }

  // Keep the existing store copy, links and screenshots. Only update What's New.
  const locales = await localizations(store.id, api);
  assert.deepEqual(locales.map(l => l.attributes.locale).sort(), Object.keys(notes).sort(),
    "Review translations for changed App Store locales");
  for (const { id, attributes: { locale, whatsNew } } of locales) {
    if (whatsNew === notes[locale]) continue;
    await api("appStoreVersionLocalizations/" + id, "PATCH", {
      type: "appStoreVersionLocalizations", id, attributes: { whatsNew: notes[locale] },
    });
  }

  const drafts = await api(`apps/${appId}/reviewSubmissions?filter[platform]=MAC_OS&filter[state]=READY_FOR_REVIEW&include=items`);
  assert(drafts.data.length <= 1, "Multiple review drafts");
  const submission = drafts.data[0] ?? (await api("reviewSubmissions", "POST", {
    type: "reviewSubmissions", attributes: { platform: "MAC_OS" },
    relationships: { app: relation("apps", appId) },
  })).data;
  const path = "reviewSubmissions/" + submission.id;
  const items = async () => (await api(path + "/items?include=appStoreVersion")).data;
  if (!(await items()).length) {
    await api("reviewSubmissionItems", "POST", { type: "reviewSubmissionItems", relationships: {
      reviewSubmission: relation("reviewSubmissions", submission.id),
      appStoreVersion: relation(type, store.id),
    } });
  }
  const contents = await items();
  assert.equal(contents.length, 1, "Refusing to submit unrelated review items");
  assert.equal(contents[0].relationships.appStoreVersion.data.id, store.id);
  const selected = await appleVersion(version, api);
  assert.equal(selected.id, store.id);
  assert.equal(selected.buildId, buildId);
  assert.equal(selected.number, number);
  assert.equal(selected.releaseType, "AFTER_APPROVAL");
  const { data } = await api(path, "PATCH", { type: "reviewSubmissions", id: submission.id,
    attributes: { submitted: true } });
  assert(["WAITING_FOR_REVIEW", "IN_REVIEW"].includes(data.attributes.state),
    "Check submission " + submission.id + " in App Store Connect");
  console.log("App Review", submission.id, data.attributes.state);
}
