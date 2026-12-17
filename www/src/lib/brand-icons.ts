import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// Public icons keep their filenames, so version each URL by its bytes at build time.
function iconUrl(filename: string) {
  const bytes = readFileSync(`public/${filename}`);
  const version = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  return `/${filename}?v=${version}`;
}

export const brandIcons = {
  small: iconUrl("favicon-96x96.png"),
  medium: iconUrl("web-app-manifest-192x192.png"),
  large: iconUrl("icon.png"),
  svg: iconUrl("favicon.svg"),
  ico: iconUrl("favicon.ico"),
  appleTouch: iconUrl("apple-touch-icon.png"),
};
