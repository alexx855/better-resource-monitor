import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const run = (command, args) => execFileSync(command, args, { cwd: root, stdio: "inherit" });
run("cargo", [
  "run", "--manifest-path", "src-tauri/Cargo.toml", "--example", "render_tray_icon", "--",
  "--preset", "macos", "--scale", "0.6666667", "--bg", "#1b2124", "--storage", "19.5 GB",
  "--show-storage", "true", "--include-alert-row", "true",
  "--out", "www/public/better-resource-monitor-storage.png",
]);
run("pnpm", ["--filter", "www", "generate:demo"]);
run("pnpm", ["build:www"]);

const marketingCopy = JSON.parse(readFileSync(join(root, "www/src/lib/marketing-copy.json"), "utf8"));
let count = 0;
for (const { screenshotLang, screenshots } of Object.values(marketingCopy)) {
  const output = join(root, "images/appstore", screenshotLang);
  mkdirSync(output, { recursive: true });
  for (const key of Object.keys(screenshots)) {
    copyFileSync(join(root, "www/dist/images", `${key}-${screenshotLang}.png`), join(output, `${key}.png`));
    count++;
  }
}
console.log(`Saved ${count} App Store screenshots to images/appstore/`);
copyFileSync(join(root, "www/dist/images/og-index-en.png"), join(root, "www/public/social-preview.png"));
console.log("Updated www/public/social-preview.png from og-index-en.png");
