import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { optimize } = createRequire(require.resolve("astro"))("svgo");

// Exercise SVGO and css-select together while they still request css-what 7.
test("SVGO applies a compound selector only to the matching SVG path", () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">
    <style>g > path.active[role="img"] { fill: red }</style>
    <g>
      <path class="active" role="img" d="M0 0h8v8z"/>
      <path class="active" d="M1 1h2v2z"/>
    </g>
  </svg>`;
  const { data } = optimize(svg, { plugins: ["inlineStyles"] });
  const paths = data.match(/<path\b[^>]*>/g);
  assert.equal(paths?.length, 2);
  assert.match(paths[0], /fill:\s*red/);
  assert.doesNotMatch(paths[1], /fill/);
});
