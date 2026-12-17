import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const readmes = ["README.md", "README.es.md", "README.pl.md", "README.pt-br.md", "README.zh-cn.md"];
const gifFilename = "better-resource-monitor.gif";
const gifPattern = new RegExp(
  `<img src="https://better-resource-monitor\\.alexpedersen\\.dev/${gifFilename}" alt="[^"]+" width="(\\d+)" height="(\\d+)">`,
);

test("README animated tray GIF dimensions match the published GIF", async () => {
  const gif = await readFile(new URL(`./public/${gifFilename}`, import.meta.url));
  const header = gif.toString("ascii", 0, 6);
  assert.ok(header === "GIF89a" || header === "GIF87a", `Unexpected GIF header: ${header}`);
  const width = gif.readUInt16LE(6);
  const height = gif.readUInt16LE(8);

  const fallback = await readFile(new URL("./public/better-resource-monitor-alert.png", import.meta.url));
  assert.deepEqual(
    [fallback.readUInt32BE(16), fallback.readUInt32BE(20)],
    [width, height],
    "Reduced-motion preview must match the GIF dimensions",
  );

  for (const filename of readmes) {
    const markdown = await readFile(new URL(`../${filename}`, import.meta.url), "utf8");
    const match = markdown.match(gifPattern);
    assert.ok(match, `${filename} should contain the animated tray GIF with explicit dimensions`);
    assert.deepEqual(
      [Number(match[1]), Number(match[2])],
      [width, height],
      `${filename} dimensions should match the generated GIF`,
    );
  }
});

test("Static tray images remain valid PNGs", async () => {
  for (const filename of ["better-resource-monitor-storage.png", "better-resource-monitor-alert.png"]) {
    const png = await readFile(new URL(`./public/${filename}`, import.meta.url));
    assert.equal(png.toString("ascii", 1, 4), "PNG", `${filename} should remain a valid PNG`);
  }
});
