import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const checker = fileURLToPath(new URL("./check-offline-entitlements.py", import.meta.url));
const check = (input) => execFileSync("python3", ["-I", checker], { input, stdio: "pipe" });

test("both distribution profiles require sandboxing without network access", () => {
  for (const name of ["Entitlements.plist", "Entitlements.appstore.plist"]) {
    check(readFileSync(new URL(`../src-tauri/${name}`, import.meta.url)));
  }
});

test("the checker rejects invalid plists, missing sandbox and network permissions", () => {
  const plist = (keys) => `<?xml version="1.0"?><plist version="1.0"><dict>${keys}</dict></plist>`;
  const sandbox = "<key>com.apple.security.app-sandbox</key>";
  assert.throws(() => check(""));
  for (const value of ["", sandbox + "<false/>", sandbox + "<string>true</string>"]) {
    assert.throws(() => check(plist(value)), /app-sandbox=true/);
  }
  for (const kind of ["client", "server"]) {
    const network = `<key>com.apple.security.network.${kind}</key><true/>`;
    assert.throws(() => check(plist(sandbox + "<true/>" + network)), /Unexpected network entitlement/);
  }
});
