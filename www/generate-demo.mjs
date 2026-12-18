#!/usr/bin/env node
// Render the menu bar demo, its static preview and the rounded website icons.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import sharp from "sharp";

const ROOT = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(ROOT, "..");
const OUT_PATH = join(ROOT, "public", "better-resource-monitor.gif");
const ICON_SRC_PATH = join(REPO_ROOT, "src-tauri", "icons", "icon.png");

const TRAY_BACKGROUND = "#1b2124";

const FRAMES = [
  // Browsing and downloading.
  { mem: 54, cpu: 24, gpu: 18, storageGB: 10.4, down: "1.5 MB", up: "0.1 MB", delay: 1000 },
  { mem: 63, cpu: 32, gpu: 21, storageGB: 10.4, down: "12 MB", up: "0.3 MB", delay: 1000 },
  { mem: 72, cpu: 38, gpu: 26, storageGB: 10.3, down: "24 MB", up: "0.6 MB", delay: 1000 },

  // An export pushes only CPU usage over the warning threshold.
  { mem: 74, cpu: 76, gpu: 64, storageGB: 10.3, down: "2.1 MB", up: "0.4 MB", delay: 1000 },
  { mem: 74, cpu: 81, gpu: 64, storageGB: 10.3, down: "2.1 MB", up: "0.4 MB", delay: 1000 },
  { mem: 76, cpu: 94, gpu: 73, storageGB: 10.2, down: "1.8 MB", up: "0.3 MB", delay: 2000 },
  { mem: 69, cpu: 42, gpu: 29, storageGB: 10.1, down: "1.2 MB", up: "0.2 MB", delay: 1000 },

  // Free space falls below 10 GB and recovers while other readings stay below their thresholds.
  { mem: 68, cpu: 62, gpu: 44, storageGB: 10.0, down: "8.6 MB", up: "1.4 MB", delay: 1000 },
  { mem: 68, cpu: 62, gpu: 44, storageGB: 9.9, down: "8.6 MB", up: "1.4 MB", delay: 1000 },
  { mem: 72, cpu: 64, gpu: 48, storageGB: 9.6, down: "11 MB", up: "2.6 MB", delay: 2500, preview: true },
  { mem: 58, cpu: 29, gpu: 21, storageGB: 10.0, down: "0.9 MB", up: "0.1 MB", delay: 1500 },
];

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h, s, l) {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  const hn = h / 360;
  return [
    Math.round(hue2rgb(hn + 1 / 3) * 255),
    Math.round(hue2rgb(hn) * 255),
    Math.round(hue2rgb(hn - 1 / 3) * 255),
  ];
}

function recolorRedToBrandOrange(rawBuffer) {
  const out = Buffer.from(rawBuffer);
  const targetH = 17; // #d14715 brand Signal Orange
  for (let i = 0; i < out.length; i += 4) {
    const r = out[i];
    const g = out[i + 1];
    const b = out[i + 2];
    const [h, s, l] = rgbToHsl(r, g, b);
    if ((h >= 330 || h <= 25) && r > g && r > b && s > 0.12) {
      const w = Math.min(1, Math.max(0, (s - 0.12) / 0.18));
      const deltaH = ((targetH - h + 540) % 360) - 180;
      const newH = (h + deltaH * w + 360) % 360;
      const newS = s + (0.90 - s) * w * 0.90;
      const newL = l + (Math.min(0.54, Math.max(0.32, l * 1.12)) - l) * w * 0.65;
      const [nr, ng, nb] = hslToRgb(newH, newS, newL);
      out[i] = nr;
      out[i + 1] = ng;
      out[i + 2] = nb;
    }
  }
  return out;
}

async function makeRoundedPng(orangeRawBuf, srcSize, targetSize) {
  const rx = Math.round(targetSize * 0.225);
  const mask = Buffer.from(
    `<svg width="${targetSize}" height="${targetSize}" viewBox="0 0 ${targetSize} ${targetSize}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${targetSize}" height="${targetSize}" rx="${rx}" ry="${rx}" fill="#fff"/></svg>`,
  );

  return sharp(orangeRawBuf, { raw: { width: srcSize, height: srcSize, channels: 4 } })
    .resize(targetSize, targetSize)
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

function buildIco(entries) {
  const headerSize = 6;
  const dirEntrySize = 16;
  const dirSize = entries.length * dirEntrySize;
  let offset = headerSize + dirSize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  const dir = Buffer.alloc(dirSize);
  const payloads = [];
  for (let i = 0; i < entries.length; i++) {
    const { size, buf } = entries[i];
    const base = i * dirEntrySize;
    dir.writeUInt8(size >= 256 ? 0 : size, base);
    dir.writeUInt8(size >= 256 ? 0 : size, base + 1);
    dir.writeUInt8(0, base + 2);
    dir.writeUInt8(0, base + 3);
    dir.writeUInt16LE(1, base + 4);
    dir.writeUInt16LE(32, base + 6);
    dir.writeUInt32LE(buf.length, base + 8);
    dir.writeUInt32LE(offset, base + 12);
    offset += buf.length;
    payloads.push(buf);
  }
  return Buffer.concat([header, dir, ...payloads]);
}

async function generateWebIcons() {
  const srcSize = 512;
  const { data, info } = await sharp(ICON_SRC_PATH)
    .resize(srcSize, srcSize)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  assert.equal(info.width, srcSize);
  assert.equal(info.height, srcSize);
  const orangeRaw = recolorRedToBrandOrange(data);

  const pngTargets = [
    ["icon.png", 512],
    ["favicon-96x96.png", 96],
    ["apple-touch-icon.png", 180],
    ["web-app-manifest-192x192.png", 192],
    ["web-app-manifest-512x512.png", 512],
  ];

  for (const [filename, targetSize] of pngTargets) {
    const buf = await makeRoundedPng(orangeRaw, srcSize, targetSize);
    writeFileSync(join(ROOT, "public", filename), buf);
    const meta = await sharp(buf).metadata();
    assert.equal(meta.width, targetSize);
    assert.equal(meta.height, targetSize);
    assert.equal(meta.hasAlpha, true);
  }

  const svgPng = await makeRoundedPng(orangeRaw, srcSize, 256);
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs><clipPath id="r"><rect width="256" height="256" rx="58" ry="58"/></clipPath></defs><image width="256" height="256" clip-path="url(#r)" href="data:image/png;base64,${svgPng.toString("base64")}"/></svg>\n`;
  writeFileSync(join(ROOT, "public", "favicon.svg"), faviconSvg, "utf8");

  const icoEntries = [];
  for (const size of [16, 32, 48]) {
    icoEntries.push({ size, buf: await makeRoundedPng(orangeRaw, srcSize, size) });
  }
  writeFileSync(join(ROOT, "public", "favicon.ico"), buildIco(icoEntries));

  console.log("Generated orange-accented rounded web/favicon icons in www/public/");
}

async function main() {
  assert.equal(FRAMES.filter((frame) => frame.preview).length, 1, "Select one static warning frame");
  await generateWebIcons();

  const workDir = mkdtempSync(join(tmpdir(), "brm-demo-gif-"));
  try {
    let trayWidth;
    let trayHeight;
    const rawFrames = [];

    for (let i = 0; i < FRAMES.length; i++) {
      const frame = FRAMES[i];
      const framePath = join(workDir, `frame-${String(i).padStart(2, "0")}.png`);

      execFileSync(
        "cargo",
        [
          "run", "--quiet", "--locked", "--manifest-path", "src-tauri/Cargo.toml", "--example", "render_tray_icon", "--",
          "--preset", "macos",
          "--scale", "0.6666667",
          "--bg", TRAY_BACKGROUND,
          "--show-storage", "true",
          "--include-alert-row", "false",
          "--mem", String(frame.mem),
          "--cpu", String(frame.cpu),
          "--gpu", String(frame.gpu),
          "--storage", `${frame.storageGB.toFixed(1)} GB`,
          "--storage-available-bytes", String(Math.round(frame.storageGB * 1_000_000_000)),
          "--down", frame.down,
          "--up", frame.up,
          "--out", framePath,
        ],
        { cwd: REPO_ROOT, stdio: "inherit" },
      );

      const image = sharp(framePath);
      const frameMeta = await image.metadata();
      assert.ok(frameMeta.width && frameMeta.height, `Frame ${i} missing dimensions`);

      if (trayWidth === undefined) {
        trayWidth = frameMeta.width;
        trayHeight = frameMeta.height;
      } else {
        assert.ok(frameMeta.width <= trayWidth, `Frame ${i} exceeds the initial width`);
        assert.equal(frameMeta.height, trayHeight, `Frame ${i} height mismatch`);
      }

      // The native tray shrinks by one digit below 10 GB. Keep the network readings anchored.
      if (frameMeta.width < trayWidth) {
        image.extend({ left: trayWidth - frameMeta.width, background: TRAY_BACKGROUND });
      }
      if (frame.preview) {
        await image.clone().png().toFile(join(ROOT, "public", "better-resource-monitor-alert.png"));
      }

      const raw = await image.ensureAlpha().raw().toBuffer();
      assert.equal(raw.length, trayWidth * trayHeight * 4, `Frame ${i} raw buffer length mismatch`);
      rawFrames.push(raw);
    }

    await sharp(Buffer.concat(rawFrames), {
      raw: {
        width: trayWidth,
        height: trayHeight * FRAMES.length,
        channels: 4,
        pageHeight: trayHeight,
      },
    })
      .gif({
        delay: FRAMES.map((frame) => frame.delay),
        loop: 0,
        colours: 64,
        effort: 10,
        dither: 0,
      })
      .toFile(OUT_PATH);

    const outMeta = await sharp(OUT_PATH, { animated: true }).metadata();
    assert.equal(outMeta.format, "gif");
    assert.equal(outMeta.width, trayWidth);
    assert.equal(outMeta.pageHeight, trayHeight);
    assert.equal(outMeta.pages, FRAMES.length);
    assert.equal(outMeta.loop, 0);

    const { size } = statSync(OUT_PATH);
    console.log(
      `Generated ${OUT_PATH} (${outMeta.width}x${outMeta.pageHeight}, ${outMeta.pages} frames, ${size} bytes)`,
    );
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

main();
