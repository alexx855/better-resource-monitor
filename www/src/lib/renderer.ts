import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Colors aligned with DESIGN.md Telemetry Spec Sheet (3 colors + white + derived tones).
export const colors = {
  bg: "#121618",
  surface: "#1b2124",
  brand: "#d14715",
  text: "#ffffff",
  textDim: "#c1c5c7",
  textMuted: "#8e9396",
};

export const imageBackgroundStyle = {
  backgroundColor: colors.bg,
};

type FontAsset =
  | "JetBrainsMono-Regular.ttf"
  | "JetBrainsMono-Bold.ttf"
  | "NotoSansSC-Bold.ttf";

const fontCache = new Map<FontAsset, Buffer>();

// Module-relative resolution covers Astro/Vite prerender builds; the
// process.cwd() fallback matches the trayIconBase64() pattern below for
// plain-Node callers running from www/.
const FONT_DIR_CANDIDATES = [
  typeof import.meta.dirname === "string"
    ? join(import.meta.dirname, "..", "assets", "fonts")
    : null,
  join(process.cwd(), "src", "assets", "fonts"),
].filter((dir): dir is string => dir !== null);

function readFontAsset(filename: FontAsset): Buffer {
  const cached = fontCache.get(filename);
  if (cached) return cached;
  const fontPath = FONT_DIR_CANDIDATES.map((dir) => join(dir, filename)).find(existsSync);
  if (!fontPath) {
    throw new Error(
      `Missing vendored font ${filename}; looked in: ${FONT_DIR_CANDIDATES.join(", ")}`
    );
  }
  const data = readFileSync(fontPath);
  fontCache.set(filename, data);
  return data;
}

export async function renderImage(
  element: Record<string, unknown>,
  width: number,
  height: number,
  lang?: string
): Promise<Uint8Array> {
  const fonts: { name: string; data: Buffer; weight: 400 | 700; style: "normal"; lang?: string }[] = [
    { name: "JetBrains Mono", data: readFontAsset("JetBrainsMono-Regular.ttf"), weight: 400, style: "normal" },
    { name: "JetBrains Mono", data: readFontAsset("JetBrainsMono-Bold.ttf"), weight: 700, style: "normal" },
  ];

  if (lang === "zh-Hans") {
    fonts.push({ name: "Noto Sans SC", data: readFontAsset("NotoSansSC-Bold.ttf"), weight: 700, style: "normal", lang: "zh-CN" });
  }

  const svg = await satori(element, { width, height, fonts });

  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
  });
  return resvg.render().asPng();
}

const PUBLIC_DIR_CANDIDATES = [
  typeof import.meta.dirname === "string"
    ? join(import.meta.dirname, "..", "..", "public")
    : null,
  join(process.cwd(), "public"),
].filter((dir): dir is string => dir !== null);

const publicAssetCache = new Map<string, string>();

function findPublicPng(filename: string): string {
  const imgPath = PUBLIC_DIR_CANDIDATES.map((dir) => join(dir, filename)).find(existsSync);
  if (!imgPath) {
    throw new Error(
      `Missing public image ${filename}; looked in: ${PUBLIC_DIR_CANDIDATES.join(", ")}`
    );
  }
  return imgPath;
}

function readPublicPngDataUri(filename: string): string {
  const cached = publicAssetCache.get(filename);
  if (cached) return cached;
  const imgPath = findPublicPng(filename);
  const uri = `data:image/png;base64,${readFileSync(imgPath).toString("base64")}`;
  publicAssetCache.set(filename, uri);
  return uri;
}

function trayIconFilename(variant: "full" | "alert"): string {
  return variant === "alert" ? "better-resource-monitor-alert.png" : "better-resource-monitor-storage.png";
}

export function trayIconBase64(variant: "full" | "alert" = "full"): string {
  return readPublicPngDataUri(trayIconFilename(variant));
}

/**
 * Display size of a marketing tray PNG at `height`, keeping its aspect ratio.
 * The compact menu bar art is much narrower than the full strip, so a fixed
 * width would stretch it.
 */
export function trayIconDisplaySize(
  variant: "full" | "alert",
  height: number,
): { width: number; height: number } {
  const filename = trayIconFilename(variant);
  const png = readFileSync(findPublicPng(filename));
  const pngWidth = png.readUInt32BE(16);
  const pngHeight = png.readUInt32BE(20);
  return { width: Math.round((height * pngWidth) / pngHeight), height };
}

export function appIconBase64(): string {
  return readPublicPngDataUri("icon.png");
}
