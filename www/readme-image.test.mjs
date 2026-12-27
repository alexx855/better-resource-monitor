import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const readmes = ["README.md", "README.es.md", "README.pl.md", "README.pt-br.md", "README.zh-cn.md"];
const gifFilename = "better-resource-monitor.gif";

test("README animated tray GIF dimensions match the published GIF", async () => {
  const gif = await readFile(new URL(`./public/${gifFilename}`, import.meta.url));
  const header = gif.toString("ascii", 0, 6);
  assert.ok(header === "GIF89a" || header === "GIF87a", `Unexpected GIF header: ${header}`);
  const width = gif.readUInt16LE(6);
  const height = gif.readUInt16LE(8);

  for (const filename of readmes) {
    const markdown = await readFile(new URL(`../${filename}`, import.meta.url), "utf8");
    const image = markdown.match(/<img\s[^>]*>/)?.[0];
    assert.ok(image?.includes(`src="https://better-resource-monitor.alexpedersen.dev/${gifFilename}"`), filename);
    assert.deepEqual(
      [Number(image.match(/\swidth="(\d+)"/)?.[1]), Number(image.match(/\sheight="(\d+)"/)?.[1])],
      [width, height],
      `${filename} dimensions should match the generated GIF`,
    );
  }
});
