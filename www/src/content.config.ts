import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { siteMarketingLocales, type SiteMarketingLocale } from "./lib/translations";
import { addExternalLinkTargets, replaceContentTokens } from "./lib/site";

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
    alertsQuestion: "When do warning alerts trigger?",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Copy failed",
    copyFailedShort: "Failed",
  },
  es: {
    comparison: "Comparación de monitores para la barra de menús",
    alertsQuestion: "¿Cuándo se activan las alertas de advertencia?",
    copy: "Copiar",
    copied: "Copiado",
    copyFailed: "Error al copiar",
    copyFailedShort: "Error",
  },
  pl: {
    comparison: "Porównanie monitorów na pasek menu",
    alertsQuestion: "Kiedy pojawiają się ostrzeżenia?",
    copy: "Kopiuj",
    copied: "Skopiowano",
    copyFailed: "Błąd kopiowania",
    copyFailedShort: "Błąd",
  },
  "pt-br": {
    comparison: "Comparação de monitores de barra de menus",
    alertsQuestion: "Quando os alertas de aviso são ativados?",
    copy: "Copiar",
    copied: "Copiado",
    copyFailed: "Falha ao copiar",
    copyFailedShort: "Falha",
  },
  "zh-cn": {
    comparison: "菜单栏监视器对比",
    alertsQuestion: "警告提示什么时候会触发？",
    copy: "复制",
    copied: "已复制",
    copyFailed: "复制失败",
    copyFailedShort: "失败",
  },
} satisfies Record<
  SiteMarketingLocale,
  {
    comparison: string;
    alertsQuestion: string;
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
  if (sections.length !== 7) {
    throw new Error(`${filename}: expected 7 top-level ## sections, found ${sections.length}`);
  }

  const heroParagraphs = [...heroHtml.matchAll(/<p>([\s\S]*?)<\/p>/g)];
  const previewParagraph = heroParagraphs.find((m) => m[1].includes('src="/better-resource-monitor.gif"'));
  const previewMatch = previewParagraph?.[1].match(/<picture>[\s\S]*?<\/picture>/);
  const titleMatch = heroHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  const taglineMatch = heroHtml.match(/<p>\s*<strong>([\s\S]*?)<\/strong>\s*<\/p>/);
  const badgesParagraph = heroParagraphs.find((m) => m[1].includes("/badges/"));

  const githubUrl = replaceContentTokens("{{githubUrl}}", locale);
  const starParagraph = heroParagraphs.find((m) => m[1].includes(`href="${githubUrl}"`));

  if (!previewMatch || !titleMatch || !taglineMatch || !badgesParagraph || !starParagraph) {
    throw new Error(`${filename}: failed to parse required hero elements from README`);
  }

  // Section 0: Why
  const whySection = sections[0];
  const whyFirstParagraph = whySection.content.match(/^<p>[\s\S]*?<\/p>/);
  const whyLeadHtml = whyFirstParagraph ? whyFirstParagraph[0] : "";
  const whyBodyHtml = whyFirstParagraph ? whySection.content.slice(whyFirstParagraph[0].length).trim() : whySection.content;

  // Section 1: Best fit (already consolidated in faq/*.json)
  // Section 2: iStat Menus alternative FAQ (already consolidated in faq/*.json)
  // Section 3: Alerts (absorbed into unified FAQ accordion)
  const alertsSection = sections[3];

  // Section 4: Installation
  const installSection = sections[4];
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

  // Section 5: Comparison
  const comparisonSection = sections[5];
  const tableMatch = comparisonSection.content.match(/<div\s+class="table-scroll"[\s\S]*?<\/table><\/div>/);
  const footnoteMatch = comparisonSection.content.match(/<blockquote>[\s\S]*?<\/blockquote>/);
  if (!tableMatch || !footnoteMatch) {
    throw new Error(`${filename}: failed to parse Comparison section structure`);
  }

  // Section 6: Credits
  const creditsSection = sections[6];

  const labels = homeReadmeLabels[locale];

  return {
    hero: {
      previewHtml: previewMatch[0],
      titleHtml: titleMatch[1].trim(),
      taglineHtml: taglineMatch[1].trim(),
      badgesHtml: badgesParagraph[1].trim(),
      starLinkHtml: starParagraph[1].trim(),
    },
    why: {
      id: whySection.id,
      title: whySection.title,
      leadHtml: whyLeadHtml,
      bodyHtml: whyBodyHtml,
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
      starLinkHtml: z.string(),
    }),
    why: z.object({
      id: z.string(),
      title: z.string(),
      leadHtml: z.string(),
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
            /(<img src="\/better-resource-monitor\.gif"[^>]*)>/,
            `<picture><source srcset="/better-resource-monitor-alert.png" media="(prefers-reduced-motion: reduce)">$1 fetchpriority="high" decoding="async"></picture>`,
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
