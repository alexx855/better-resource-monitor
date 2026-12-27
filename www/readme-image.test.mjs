import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";

const readmes = ["README.md", "README.es.md", "README.pl.md", "README.pt-br.md", "README.zh-cn.md"];
const gifFilename = "better-resource-monitor.gif";

test("README animated tray GIF dimensions match the published GIF", async () => {
  const gif = sharp(await readFile(new URL(`./public/${gifFilename}`, import.meta.url)), { animated: true });
  assert.equal((await gif.metadata()).format, "gif");
  const { info } = await gif.raw().toBuffer({ resolveWithObject: true });
  assert.ok(info.pages > 1, "The tray demo should be animated");

  for (const filename of readmes) {
    const markdown = await readFile(new URL(`../${filename}`, import.meta.url), "utf8");
    const image = markdown.match(/<img\s[^>]*>/)?.[0];
    assert.ok(image?.includes(`src="https://better-resource-monitor.alexpedersen.dev/${gifFilename}"`), filename);
    assert.deepEqual(
      [Number(image.match(/\swidth="(\d+)"/)?.[1]), Number(image.match(/\sheight="(\d+)"/)?.[1])],
      [info.width, info.pageHeight],
      `${filename} dimensions should match the generated GIF`,
    );
  }
});

test("Static tray PNGs decode to a stacked preview and a single alert row", async () => {
  for (const [filename, rows] of [["better-resource-monitor-storage.png", 2], ["better-resource-monitor-alert.png", 1]]) {
    const png = sharp(await readFile(new URL(`./public/${filename}`, import.meta.url)));
    assert.equal((await png.metadata()).format, "png", filename);
    const { info } = await png.raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [1039, 43 * rows], filename);
  }
});
