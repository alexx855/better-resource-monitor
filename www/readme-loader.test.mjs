import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import test from "node:test";

// Resolve the virtual Astro import and Vite's TS/JSON imports under plain Node.
const hooks = registerHooks({
  resolve(id, _context, next) {
    if (id === "astro:content") return next("astro/content/config");
    if (["./lib/translations", "./lib/site", "./translations"].includes(id)) return next(id + ".ts");
    if (id === "./marketing-copy.json") return { ...next(id), importAttributes: { type: "json" } };
    return next(id);
  },
});
const { collections } = await import("./src/content.config.ts");
hooks.deregister();

test("the README loader extracts validated FAQ text with entities, punctuation and paragraph boundaries", async () => {
  const { loader, schema } = collections.homeBody;
  const requireAstro = createRequire(import.meta.resolve("astro"));
  const { createSatteriMarkdownProcessor } = requireAstro("@astrojs/markdown-satteri");
  const renderer = await createSatteriMarkdownProcessor({ syntaxHighlight: false });
  const validated = new Map();
  const answers = new Map();
  await loader.load({
    async renderMarkdown(markdown) {
      const { code } = await renderer.render(markdown);
      const html = code
        .replaceAll("</p>\n<p>", "</p><p>")
        .replace("reaches <strong>81%</strong>", 'reaches <strong title="usage > 80%">81% &amp; above</strong>');
      return { html };
    },
    async parseData({ id, data }) {
      const parsed = schema.parse(data);
      validated.set(id, parsed);
      return parsed;
    },
    store: {
      clear: () => answers.clear(),
      set({ id, data }) {
        assert.equal(data, validated.get(id));
        answers.set(id, data.alerts.answer);
      },
    },
  });
  assert.match(answers.get("en"), /reaches 81% & above, .*10 GB\..*available\. Alerts/);
  assert.match(answers.get("zh-cn"), /启用显示警告颜色后，.*81%，/);
});
