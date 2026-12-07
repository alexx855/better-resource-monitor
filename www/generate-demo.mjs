#!/usr/bin/env node
// Generates an animated demo GIF of the macOS menu bar tray climbing into an
// alert state (>= 81%) and recovering, using the real Rust tray renderer.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import sharp from "sharp";

const ROOT = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(ROOT, "..");
const OUT_PATH = join(ROOT, "public", "better-resource-monitor.gif");

const PAD_X = 16;
const PAD_Y = 10;

const FRAMES = [
  { mem: 54, cpu: 24, gpu: 18, storage: "19.5 GB", storageBytes: 19500000000, down: "0.8 MB", up: "0.1 MB", delay: 1000 },
  { mem: 57, cpu: 38, gpu: 26, storage: "19.5 GB", storageBytes: 19500000000, down: "1.5 MB", up: "0.2 MB", delay: 850 },
  { mem: 63, cpu: 58, gpu: 42, storage: "19.5 GB", storageBytes: 19500000000, down: "4.2 MB", up: "0.6 MB", delay: 850 },
  { mem: 72, cpu: 76, gpu: 64, storage: "19.4 GB", storageBytes: 19400000000, down: "8.6 MB", up: "1.4 MB", delay: 850 },
  { mem: 82, cpu: 86, gpu: 78, storage: "19.4 GB", storageBytes: 19400000000, down: "12 MB", up: "2.8 MB", delay: 900 },
  { mem: 91, cpu: 94, gpu: 88, storage: "19.3 GB", storageBytes: 19300000000, down: "14 MB", up: "3.1 MB", delay: 1100 },
  { mem: 95, cpu: 93, gpu: 91, storage: "19.3 GB", storageBytes: 19300000000, down: "11 MB", up: "2.6 MB", delay: 1100 },
  { mem: 86, cpu: 83, gpu: 74, storage: "19.3 GB", storageBytes: 19300000000, down: "6.4 MB", up: "1.2 MB", delay: 900 },
  { mem: 76, cpu: 62, gpu: 48, storage: "19.3 GB", storageBytes: 19300000000, down: "2.9 MB", up: "0.5 MB", delay: 850 },
  { mem: 65, cpu: 41, gpu: 29, storage: "19.4 GB", storageBytes: 19400000000, down: "1.3 MB", up: "0.2 MB", delay: 850 },
  { mem: 58, cpu: 29, gpu: 21, storage: "19.5 GB", storageBytes: 19500000000, down: "0.9 MB", up: "0.1 MB", delay: 850 },
];

async function main() {
  execFileSync("cargo", ["build", "--manifest-path", "src-tauri/Cargo.toml", "--example", "render_tray_icon"], {
    cwd: REPO_ROOT,
    stdio: "inherit",
  });

  const binaryName = process.platform === "win32" ? "render_tray_icon.exe" : "render_tray_icon";
  const renderBin = join(REPO_ROOT, "src-tauri/target/debug/examples", binaryName);

  const workDir = mkdtempSync(join(tmpdir(), "brm-demo-gif-"));
  try {
    let trayWidth;
    let trayHeight;
    let canvasW;
    let canvasH;
    let innerBgPng;
    const rawFrames = [];

    for (let i = 0; i < FRAMES.length; i++) {
      const frame = FRAMES[i];
      const framePath = join(workDir, `frame-${String(i).padStart(2, "0")}.png`);

      execFileSync(
        renderBin,
        [
          "--preset", "macos",
          "--scale", "0.6666667",
          "--bg", "#121618",
          "--show-storage", "true",
          "--include-alert-row", "false",
          "--mem", String(frame.mem),
          "--cpu", String(frame.cpu),
          "--gpu", String(frame.gpu),
          "--storage", frame.storage,
          "--storage-available-bytes", String(frame.storageBytes),
          "--down", frame.down,
          "--up", frame.up,
          "--out", framePath,
        ],
        { cwd: REPO_ROOT, stdio: "pipe" },
      );

      const frameMeta = await sharp(framePath).metadata();
      assert.ok(frameMeta.width && frameMeta.height, `Frame ${i} missing dimensions`);

      if (trayWidth === undefined) {
        trayWidth = frameMeta.width;
        trayHeight = frameMeta.height;
        canvasW = trayWidth + PAD_X * 2;
        canvasH = trayHeight + PAD_Y * 2;
        innerBgPng = await sharp({
          create: {
            width: canvasW - 2,
            height: canvasH - 2,
            channels: 4,
            background: { r: 18, g: 22, b: 24, alpha: 1 },
          },
        })
          .png()
          .toBuffer();
      } else {
        assert.equal(frameMeta.width, trayWidth, `Frame ${i} width mismatch`);
        assert.equal(frameMeta.height, trayHeight, `Frame ${i} height mismatch`);
      }

      const raw = await sharp({
        create: {
          width: canvasW,
          height: canvasH,
          channels: 4,
          background: { r: 40, g: 49, b: 54, alpha: 1 },
        },
      })
        .composite([
          { input: innerBgPng, left: 1, top: 1 },
          { input: framePath, left: PAD_X, top: PAD_Y },
        ])
        .ensureAlpha()
        .raw()
        .toBuffer();

      assert.equal(raw.length, canvasW * canvasH * 4, `Frame ${i} raw buffer length mismatch`);
      rawFrames.push(raw);
    }

    await sharp(Buffer.concat(rawFrames), {
      raw: {
        width: canvasW,
        height: canvasH * FRAMES.length,
        channels: 4,
        pageHeight: canvasH,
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
    assert.equal(outMeta.width, canvasW);
    assert.equal(outMeta.pageHeight, canvasH);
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
