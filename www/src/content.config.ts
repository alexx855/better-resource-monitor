import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getAlternateLinks, getLocaleMeta } from "./lib/site";
import { siteMarketingLocales, type SiteMarketingLocale } from "./lib/translations";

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
    languages: "Choose language",
    comparison: "Menu bar monitor comparison",
    preview: "Example menu bar readings for CPU, memory, storage, GPU, and network in normal and warning states",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Copy failed",
    copyFailedShort: "Failed",
  },
  es: {
    languages: "Elegir idioma",
    comparison: "Comparación de monitores para la barra de menús",
    preview: "Ejemplos en la barra de menús de CPU, memoria, almacenamiento, GPU y red en estado normal y de alerta",
    copy: "Copiar",
    copied: "Copiado",
    copyFailed: "Error al copiar",
    copyFailedShort: "Error",
  },
  pl: {
    languages: "Wybierz język",
    comparison: "Porównanie monitorów na pasek menu",
    preview: "Przykładowe odczyty CPU, pamięci, dysku, GPU i sieci na pasku menu w stanie normalnym i ostrzegawczym",
    copy: "Kopiuj",
    copied: "Skopiowano",
    copyFailed: "Błąd kopiowania",
    copyFailedShort: "Błąd",
  },
  "pt-br": {
    languages: "Escolher idioma",
    comparison: "Comparação de monitores de barra de menus",
    preview: "Exemplos na barra de menus de CPU, memória, armazenamento, GPU e rede em estado normal e de alerta",
    copy: "Copiar",
    copied: "Copiado",
    copyFailed: "Falha ao copiar",
    copyFailedShort: "Falha",
  },
  "zh-cn": {
    languages: "选择语言",
    comparison: "菜单栏监视器对比",
    preview: "菜单栏示例，展示正常和警告状态下的 CPU、内存、存储、GPU 和网络读数",
    copy: "复制",
    copied: "已复制",
    copyFailed: "复制失败",
    copyFailedShort: "失败",
  },
} satisfies Record<
  SiteMarketingLocale,
  {
    languages: string;
    comparison: string;
    preview: string;
    copy: string;
    copied: string;
    copyFailed: string;
    copyFailedShort: string;
  }
>;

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
  const previewMatch = previewParagraph?.[1].match(/<picture>[\s\S]*?<\/picture>|<img\s+src="\/better-resource-monitor\.gif"[^>]*>/);
  const titleMatch = heroHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  const taglineMatch = heroHtml.match(/<p>\s*<strong>([\s\S]*?)<\/strong>\s*<\/p>/);
  const languageSwitcherMatch = heroHtml.match(/<nav\s+class="language-switcher"[\s\S]*?<\/nav>/);
  const badgesParagraph = heroParagraphs.find((m) => m[1].includes("/badges/"));

  if (!previewMatch || !titleMatch || !taglineMatch || !languageSwitcherMatch || !badgesParagraph) {
    throw new Error(`${filename}: failed to parse required hero elements from README`);
  }

  // Section 0: Why
  const whySection = sections[0];
  const whyFirstParagraph = whySection.content.match(/^<p>[\s\S]*?<\/p>/);
  const whyLeadHtml = whyFirstParagraph ? whyFirstParagraph[0] : "";
  const whyBodyHtml = whyFirstParagraph ? whySection.content.slice(whyFirstParagraph[0].length).trim() : whySection.content;

  // Section 1: Best fit
  const bestFitSection = sections[1];
  const bestFitParagraphs = [...bestFitSection.content.matchAll(/<p>[\s\S]*?<\/p>/g)].map((m) => m[0]);
  if (bestFitParagraphs.length < 2) {
    throw new Error(`${filename}: expected at least 2 paragraphs in Best fit section`);
  }
  const bestFitExtra = bestFitParagraphs.slice(2).join("\n");

  // Section 2: iStat Menus alternative FAQ
  const istatFaqSection = sections[2];
  const istatSplit = splitByHeading(istatFaqSection.content, "h3");
  let istatOutroHtml = "";
  const istatItems = istatSplit.sections.map((sub, index) => {
    let answerHtml = sub.content;
    if (index === istatSplit.sections.length - 1) {
      const paragraphs = [...sub.content.matchAll(/<p>[\s\S]*?<\/p>/g)].map((m) => m[0]);
      if (paragraphs.length > 1) {
        istatOutroHtml = paragraphs[paragraphs.length - 1];
        answerHtml = paragraphs.slice(0, -1).join("\n");
      }
    }
    return {
      id: sub.id,
      question: sub.title,
      answerHtml,
    };
  });

  // Section 3: Alerts
  const alertsSection = sections[3];

  // Section 4: Installation
  const installSection = sections[4];
  const installSplit = splitByHeading(installSection.content, "h3");
  const compatibilitySub = installSplit.sections.find((sub) => !sub.content.includes("<pre"));
  const commandSubs = installSplit.sections.filter((sub) => sub.content.includes("<pre"));
  if (!compatibilitySub || commandSubs.length === 0) {
    throw new Error(`${filename}: expected Compatibility and command subsections in Installation`);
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
  const quickLinksMatch = comparisonSection.content.match(/<ul>[\s\S]*?<\/ul>/);
  const tableMatch = comparisonSection.content.match(/<div\s+class="table-scroll"[\s\S]*?<\/table><\/div>/);
  const footnoteMatch = comparisonSection.content.match(/<blockquote>[\s\S]*?<\/blockquote>/);
  if (!quickLinksMatch || !tableMatch || !footnoteMatch) {
    throw new Error(`${filename}: failed to parse Comparison section structure`);
  }
  const quickLinksIndex = comparisonSection.content.indexOf(quickLinksMatch[0]);
  const comparisonIntroHtml = comparisonSection.content.slice(0, quickLinksIndex).trim();

  // Section 6: Credits
  const creditsSection = sections[6];

  const labels = homeReadmeLabels[locale];

  return {
    hero: {
      previewHtml: previewMatch[0],
      titleHtml: titleMatch[1].trim(),
      taglineHtml: taglineMatch[1].trim(),
      languageSwitcherHtml: languageSwitcherMatch[0],
      badgesHtml: badgesParagraph[1].trim(),
    },
    why: {
      id: whySection.id,
      title: whySection.title,
      leadHtml: whyLeadHtml,
      bodyHtml: whyBodyHtml,
    },
    bestFit: {
      id: bestFitSection.id,
      title: bestFitSection.title,
      primaryHtml: bestFitParagraphs[0],
      secondaryHtml: bestFitParagraphs[1],
      extraHtml: bestFitExtra,
    },
    istatFaq: {
      id: istatFaqSection.id,
      title: istatFaqSection.title,
      items: istatItems,
      outroHtml: istatOutroHtml,
    },
    alerts: {
      id: alertsSection.id,
      title: alertsSection.title,
      bodyHtml: alertsSection.content,
    },
    installation: {
      id: installSection.id,
      title: installSection.title,
      introHtml: installSplit.intro,
      compatibility: {
        id: compatibilitySub.id,
        title: compatibilitySub.title,
        bodyHtml: compatibilitySub.content,
      },
      commands,
    },
    comparison: {
      id: comparisonSection.id,
      title: comparisonSection.title,
      introHtml: comparisonIntroHtml,
      quickLinksHtml: quickLinksMatch[0],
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
      languageSwitcherHtml: z.string(),
      badgesHtml: z.string(),
    }),
    why: z.object({
      id: z.string(),
      title: z.string(),
      leadHtml: z.string(),
      bodyHtml: z.string(),
    }),
    bestFit: z.object({
      id: z.string(),
      title: z.string(),
      primaryHtml: z.string(),
      secondaryHtml: z.string(),
      extraHtml: z.string(),
    }),
    istatFaq: z.object({
      id: z.string(),
      title: z.string(),
      items: z.array(
        z.object({
          id: z.string(),
          question: z.string(),
          answerHtml: z.string(),
        }),
      ),
      outroHtml: z.string(),
    }),
    alerts: z.object({
      id: z.string(),
      title: z.string(),
      bodyHtml: z.string(),
    }),
    installation: z.object({
      id: z.string(),
      title: z.string(),
      introHtml: z.string(),
      compatibility: z.object({
        id: z.string(),
        title: z.string(),
        bodyHtml: z.string(),
      }),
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
      introHtml: z.string(),
      quickLinksHtml: z.string(),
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
        const languageLinks = getAlternateLinks()
          .filter((link) => link.locale !== locale)
          .map(({ locale, hrefLang, href }) =>
            `<a href="${href}" lang="${hrefLang}" hreflang="${hrefLang}">${getLocaleMeta(locale).label}</a>`,
          );
        const body = raw
          // Use the shared site locale metadata for switcher links.
          .replace(/<!-- README-LANG-START -->[\s\S]*?<!-- README-LANG-END -->/,
            `<nav class="language-switcher" aria-label="${labels.languages}">${languageLinks.join(" ")}</nav>`,
          )
          .replace(/<p align="center">\s*<a href="#[\s\S]*?<\/p>\s*/u, "")
          .trim();

        const rendered = await renderMarkdown(body);
        let headingId: string | undefined;
        const html = rendered.html
          .replace(/(<(?:h1|p|td)) align="center"/g, "$1")
          .replace(
            "<table>",
            `<div class="table-scroll" tabindex="0" role="region" aria-labelledby="home-comparison-caption"><table>\n<caption id="home-comparison-caption" class="sr-only">${labels.comparison}</caption>`,
          )
          .replace("</table>", "</table></div>")
          .replace(/<th width="20%">/g, '<th scope="col">')
          .replaceAll(`src="${productionOrigin}/`, 'src="/')
          .replaceAll(`href="${productionOrigin}/`, 'href="/')
          .replace(/target="_blank"(?![^>]*\srel=)/g, 'target="_blank" rel="noopener noreferrer"')
          .replace(
            /<img src="\/better-resource-monitor\.gif" alt="Better Resource Monitor" width="(\d+)" height="(\d+)">/,
            `<picture><source srcset="/better-resource-monitor-storage.png" media="(prefers-reduced-motion: reduce)" width="1039" height="86"><img src="/better-resource-monitor.gif" alt="${labels.preview}" width="$1" height="$2" fetchpriority="high" decoding="async"></picture>`,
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
