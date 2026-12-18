import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { siteMarketingLocales, type SiteMarketingLocale } from "./lib/translations";
import { addExternalLinkTargets } from "./lib/site";

/** Pixel size of a tray PNG in www/public, read from its IHDR chunk. */
function trayPngSize(filename: string): { width: number; height: number } {
  // The module runs from www/src in dev and checks, and from a bundled chunk
  // under the repo root during builds.
  const candidates = ["../public", "../../public", "www/public"].map((dir) =>
    resolve(import.meta.dirname, dir, filename),
  );
  candidates.push(resolve("public", filename), resolve("www/public", filename));
  const pngPath = candidates.find((path) => existsSync(path));
  if (!pngPath) {
    throw new Error(`Missing tray image ${filename}; looked in: ${candidates.join(", ")}`);
  }
  const png = readFileSync(pngPath);
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

const productionOrigin = "https://better-resource-monitor.alexpedersen.dev";
const executableHtmlPatterns = [
  { label: "script tags", pattern: /<\s*script\b/i },
  { label: "inline event handlers", pattern: /\son[a-z]+\s*=/i },
  { label: "javascript URLs", pattern: /javascript\s*:/i },
  { label: "embedded frames", pattern: /<\s*(iframe|object|embed)\b/i },
];

function assertNoExecutableHtml(html: string, source: string) {
  for (const { label, pattern } of executableHtmlPatterns) {
    if (pattern.test(html)) {
      throw new Error(`${source} contains unsafe HTML: ${label}`);
    }
  }
}

const homeReadmeLabels = {
  en: {
    comparison: "Menu bar monitor comparison",
    preview: "Compact menu bar showing CPU as it climbs into its warning state and recovers",
    alertsQuestion: "When do warning alerts trigger?",
    starNote: "If this is useful, star and share the project so other Mac users can find it.",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Copy failed",
    copyFailedShort: "Failed",
  },
  es: {
    comparison: "Comparación de monitores para la barra de menús",
    preview: "Barra de menús compacta que muestra la CPU mientras sube hasta el estado de alerta y se recupera",
    alertsQuestion: "¿Cuándo se activan las alertas de advertencia?",
    starNote: "Si te resulta útil, dale una estrella y comparte el proyecto para que otros usuarios de Mac lo encuentren.",
    copy: "Copiar",
    copied: "Copiado",
    copyFailed: "Error al copiar",
    copyFailedShort: "Error",
  },
  pl: {
    comparison: "Porównanie monitorów na pasek menu",
    preview: "Kompaktowy pasek menu pokazujący CPU, gdy rośnie do poziomu ostrzeżenia i wraca do normy",
    alertsQuestion: "Kiedy pojawiają się ostrzeżenia?",
    starNote: "Jeśli aplikacja jest przydatna, zostaw gwiazdkę i udostępnij projekt, aby inni użytkownicy Maca mogli go znaleźć.",
    copy: "Kopiuj",
    copied: "Skopiowano",
    copyFailed: "Błąd kopiowania",
    copyFailedShort: "Błąd",
  },
  "pt-br": {
    comparison: "Comparação de monitores de barra de menus",
    preview: "Barra de menus compacta mostrando a CPU enquanto sobe até o estado de alerta e se recupera",
    alertsQuestion: "Quando os alertas de aviso são ativados?",
    starNote: "Se for útil, dê uma estrela e compartilhe o projeto para que outros usuários de Mac possam encontrá-lo.",
    copy: "Copiar",
    copied: "Copiado",
    copyFailed: "Falha ao copiar",
    copyFailedShort: "Falha",
  },
  "zh-cn": {
    comparison: "菜单栏监视器对比",
    preview: "紧凑菜单栏，展示 CPU 升至警告状态后恢复正常的过程",
    alertsQuestion: "警告提示什么时候会触发？",
    starNote: "如果觉得好用，欢迎给项目点个星并分享给更多 Mac 用户。",
    copy: "复制",
    copied: "已复制",
    copyFailed: "复制失败",
    copyFailedShort: "失败",
  },
} satisfies Record<
  SiteMarketingLocale,
  {
    comparison: string;
    preview: string;
    alertsQuestion: string;
    starNote: string;
    copy: string;
    copied: string;
    copyFailed: string;
    copyFailedShort: string;
  }
>;

function stripHtmlToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface HtmlSection {
  id: string;
  title: string;
  content: string;
}

function splitByHeading(html: string, tag: "h2" | "h3"): { intro: string; sections: HtmlSection[] } {
  const regex = new RegExp(`<${tag}(?:\\s+id="([^"]+)")?[^>]*>([\\s\\S]*?)<\\/${tag}>`, "g");
  const matches = [...html.matchAll(regex)];
  if (matches.length === 0) {
    return { intro: html.trim(), sections: [] };
  }

  const intro = html.slice(0, matches[0].index ?? 0).trim();
  const sections: HtmlSection[] = matches.map((match, index) => {
    const start = (match.index ?? 0) + match[0].length;
    const end = index + 1 < matches.length ? (matches[index + 1].index ?? html.length) : html.length;
    return {
      id: match[1] ?? `${tag}-${index}`,
      title: match[2].trim(),
      content: html.slice(start, end).trim(),
    };
  });

  return { intro, sections };
}

function parseHomeHtml(html: string, locale: SiteMarketingLocale, filename: string) {
  const { intro: heroHtml, sections } = splitByHeading(html, "h2");
  if (sections.length !== 8) {
    throw new Error(`${filename}: expected 8 top-level ## sections, found ${sections.length}`);
  }

  const heroParagraphs = [...heroHtml.matchAll(/<p>([\s\S]*?)<\/p>/g)];
  const previewParagraph = heroParagraphs.find((m) => m[1].includes('src="/better-resource-monitor.gif"'));
  const previewMatch = previewParagraph?.[1].match(/<picture>[\s\S]*?<\/picture>|<img\s+src="\/better-resource-monitor\.gif"[^>]*>/);
  const titleMatch = heroHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  const taglineMatch = heroHtml.match(/<p>\s*<strong>([\s\S]*?)<\/strong>\s*<\/p>/);
  const badgesParagraph = heroParagraphs.find((m) => m[1].includes("/badges/"));

  if (!previewMatch || !titleMatch || !taglineMatch || !badgesParagraph) {
    throw new Error(`${filename}: failed to parse required hero elements from README`);
  }

  // Section 0: Why
  const whySection = sections[0];
  const whyFirstParagraph = whySection.content.match(/^<p>[\s\S]*?<\/p>/);
  const whyLeadHtml = whyFirstParagraph ? whyFirstParagraph[0] : "";
  const whyBodyHtml = whyFirstParagraph ? whySection.content.slice(whyFirstParagraph[0].length).trim() : whySection.content;

  // Section 1: Best fit (already consolidated in faq/*.json)
  // Section 2: iStat Menus alternative FAQ (already consolidated in faq/*.json)
  // Section 3: Compact menu bar
  const compactSection = sections[3];

  // Section 4: Alerts (absorbed into unified FAQ accordion)
  const alertsSection = sections[4];

  // Section 5: Installation
  const installSection = sections[5];
  const installSplit = splitByHeading(installSection.content, "h3");
  const commandSubs = installSplit.sections.filter((sub) => sub.content.includes("<pre"));
  if (commandSubs.length === 0) {
    throw new Error(`${filename}: expected command subsections in Installation`);
  }
  const commands = commandSubs.map((sub, idx) => {
    const codeId = `install-code-${locale}-${idx}`;
    const bodyHtml = sub.content.replace(/<code\b/, `<code id="${codeId}"`);
    return {
      id: sub.id,
      title: sub.title,
      codeId,
      bodyHtml,
    };
  });

  // Section 6: Comparison
  const comparisonSection = sections[6];
  const tableMatch = comparisonSection.content.match(/<div\s+class="table-scroll"[\s\S]*?<\/table><\/div>/);
  const footnoteMatch = comparisonSection.content.match(/<blockquote>[\s\S]*?<\/blockquote>/);
  if (!tableMatch || !footnoteMatch) {
    throw new Error(`${filename}: failed to parse Comparison section structure`);
  }

  // Section 7: Credits
  const creditsSection = sections[7];

  const labels = homeReadmeLabels[locale];

  return {
    hero: {
      previewHtml: previewMatch[0],
      titleHtml: titleMatch[1].trim(),
      taglineHtml: taglineMatch[1].trim(),
      badgesHtml: badgesParagraph[1].trim(),
      starNote: labels.starNote,
    },
    why: {
      id: whySection.id,
      title: whySection.title,
      leadHtml: whyLeadHtml,
      bodyHtml: whyBodyHtml,
    },
    compact: {
      id: compactSection.id,
      title: compactSection.title,
      bodyHtml: compactSection.content,
    },
    alerts: {
      id: alertsSection.id,
      question: labels.alertsQuestion,
      answer: stripHtmlToText(alertsSection.content),
      bodyHtml: alertsSection.content,
    },
    installation: {
      id: installSection.id,
      title: installSection.title,
      introHtml: installSplit.intro,
      commands,
    },
    comparison: {
      id: comparisonSection.id,
      title: comparisonSection.title,
      tableHtml: tableMatch[0],
      footnoteHtml: footnoteMatch[0],
    },
    credits: {
      id: creditsSection.id,
      title: creditsSection.title,
      bodyHtml: creditsSection.content,
    },
    copyLabels: {
      copy: labels.copy,
      copied: labels.copied,
      failed: labels.copyFailed,
      failedShort: labels.copyFailedShort,
    },
  };
}

const ui = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/content/ui" }),
  schema: z.object({
    backToHome: z.string(),

    footer: z.object({
      internalNavigation: z.string(),
      externalNavigation: z.string(),
      languages: z.string(),
      comparison: z.string(),
      privacyPolicy: z.string(),
      terms: z.string(),
      license: z.string(),
      support: z.string(),
      github: z.string(),
    }),
  }),
});

const home = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/content/home" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    ogImage: z.string(),
  }),
});

const homeBody = defineCollection({
  schema: z.object({
    hero: z.object({
      previewHtml: z.string(),
      titleHtml: z.string(),
      taglineHtml: z.string(),
      badgesHtml: z.string(),
      starNote: z.string(),
    }),
    why: z.object({
      id: z.string(),
      title: z.string(),
      leadHtml: z.string(),
      bodyHtml: z.string(),
    }),
    compact: z.object({
      id: z.string(),
      title: z.string(),
      bodyHtml: z.string(),
    }),
    alerts: z.object({
      id: z.string(),
      question: z.string(),
      answer: z.string(),
      bodyHtml: z.string(),
    }),
    installation: z.object({
      id: z.string(),
      title: z.string(),
      introHtml: z.string(),
      commands: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          codeId: z.string(),
          bodyHtml: z.string(),
        }),
      ),
    }),
    comparison: z.object({
      id: z.string(),
      title: z.string(),
      tableHtml: z.string(),
      footnoteHtml: z.string(),
    }),
    credits: z.object({
      id: z.string(),
      title: z.string(),
      bodyHtml: z.string(),
    }),
    copyLabels: z.object({
      copy: z.string(),
      copied: z.string(),
      failed: z.string(),
      failedShort: z.string(),
    }),
  }),
  loader: {
    name: "readme-loader",
    load: async ({ store, renderMarkdown }) => {
      const rootDir = resolve(import.meta.dirname, "../..");
      store.clear();

      for (const locale of siteMarketingLocales) {
        const filename = locale === "en" ? "README.md" : `README.${locale}.md`;
        const raw = await readFile(resolve(rootDir, filename), "utf-8");
        const labels = homeReadmeLabels[locale];
        const body = raw
          .replace(/<!-- README-LANG-START -->[\s\S]*?<!-- README-LANG-END -->\s*/u, "")
          .replace(/<p align="center">\s*<a href="#[\s\S]*?<\/p>\s*/u, "")
          .trim();

        const rendered = await renderMarkdown(body);
        let headingId: string | undefined;
        const html = addExternalLinkTargets(
          rendered.html
            .replace(/(<(?:h1|p|td)) align="center"/g, "$1")
            .replace(
              "<table>",
              `<div class="table-scroll" tabindex="0" role="region" aria-labelledby="home-comparison-caption"><table>\n<caption id="home-comparison-caption" class="sr-only">${labels.comparison}</caption>`,
            )
            .replace("</table>", "</table></div>")
            .replace(/<th width="20%">/g, '<th scope="col">')
            .replaceAll(`src="${productionOrigin}/`, 'src="/')
            .replaceAll(`href="${productionOrigin}/`, 'href="/'),
        )
          .replace(
            /<img src="\/better-resource-monitor\.gif" alt="Better Resource Monitor" width="(\d+)" height="(\d+)">/,
            `<picture><source srcset="/better-resource-monitor-storage.png" media="(prefers-reduced-motion: reduce)" width="${trayPngSize("better-resource-monitor-storage.png").width}" height="${trayPngSize("better-resource-monitor-storage.png").height}"><img src="/better-resource-monitor.gif" alt="${labels.preview}" width="$1" height="$2" fetchpriority="high" decoding="async"></picture>`,
          )
          // Name scrollable code blocks after the preceding Markdown heading.
          .replace(/<h[1-6](?: id="([^"]+)")?[^>]*>|<pre\b/g, (tag, id: string | undefined) => {
            if (tag !== "<pre") {
              headingId = id;
              return tag;
            }
            return headingId ? `<pre role="region" aria-labelledby="${headingId}"` : tag;
          });
        assertNoExecutableHtml(html, filename);
        const parsed = parseHomeHtml(html, locale, filename);
        store.set({ id: locale, data: parsed, rendered: { html } });
      }
    },
  },
});

const faqItems = z.array(
  z.object({
    id: z.string().optional(),
    question: z.string(),
    answer: z.string(),
  }),
);

const faq = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/content/faq" }),
  schema: z.object({
    items: faqItems,
  }),
});

const comparisonTable = z.object({
  featureLabel: z.string(),
  productLabel: z.string(),
  competitorLabel: z.string(),
  features: z.array(z.string()),
  productValues: z.array(z.string()),
  competitorValues: z.array(z.string()),
});

const comparisons = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "./src/content/comparisons" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    ogImage: z.string(),
    heading: z.string(),
    intro: z.string(),
    table: comparisonTable,
    sections: z.array(
      z.object({
        heading: z.string(),
        body: z.string(),
      }),
    ),
    cta: z.string(),
    faqItems: faqItems.optional(),
  }),
});

const legal = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/legal" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    ogImage: z.string(),
  }),
});

export const collections = { ui, home, homeBody, faq, comparisons, legal };
