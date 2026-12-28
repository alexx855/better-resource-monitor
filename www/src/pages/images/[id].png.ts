import type { APIRoute, GetStaticPaths } from "astro";
import { appIconBase64, renderImage, colors, trayIconBase64 } from "../../lib/renderer";
import { marketingCopy, screenshotKeys, siteMarketingLocales } from "../../lib/translations";

export const prerender = true;

const appStoreEntries = siteMarketingLocales.flatMap((locale) =>
  screenshotKeys.map((key) => ({
    slug: `${key}-${marketingCopy[locale].screenshotLang}`,
    title: marketingCopy[locale].screenshots[key],
    width: 2880,
    height: 1800,
    isOg: false,
    lang: marketingCopy[locale].screenshotLang,
  }))
);

const ogEntries = siteMarketingLocales.flatMap((locale) =>
  Object.entries(marketingCopy[locale].ogTitles).map(([key, title]) => ({
    slug: `og-${key}-${locale}`,
    title,
    width: 1200,
    height: 630,
    isOg: true,
    lang: marketingCopy[locale].screenshotLang,
  }))
);

const entries = [...appStoreEntries, ...ogEntries];

const APP_STORE_SPECS = ["macOS 13+", "Intel + Apple Silicon", "~15 MB RAM", "Rust"];

function visualLineLength(line: string): number {
  let len = 0;
  for (const ch of line) {
    len += /[\u3000-\u9fff\uf900-\ufaff]/.test(ch) ? 1.7 : 1;
  }
  return len;
}

export const getStaticPaths: GetStaticPaths = () =>
  entries.map((e) => ({
    params: { id: e.slug },
    props: e,
  }));

export const GET: APIRoute = async ({ props }) => {
  const { title, width, height, isOg, lang } = props;
  const trayIcon = trayIconBase64(isOg ? "alert" : "full");
  const appIcon = appIconBase64();
  const maxLine = Math.max(...String(title).split("\n").map(visualLineLength));
  const titleFontSize = isOg
    ? maxLine > 20 ? 64 : 74
    : maxLine > 30 ? 110 : maxLine > 22 ? 132 : 168;

  const topbarNode = {
    type: "div",
    props: {
      style: {
        width: "100%",
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surface,
        padding: isOg ? "18px 80px" : "40px 180px",
      },
      children: {
        type: "img",
        props: {
          src: trayIcon,
          width: isOg ? 1040 : 2520,
          height: isOg ? 43 : 209,
        },
      },
    },
  };

  const iconSize = isOg ? 56 : 132;
  const brandLockupNode = {
    type: "div",
    props: {
      style: {
        display: "flex",
        alignItems: "center",
        gap: isOg ? 20 : 44,
      },
      children: [
        {
          type: "img",
          props: { src: appIcon, width: iconSize, height: iconSize },
        },
        {
          type: "div",
          props: {
            style: {
              fontSize: isOg ? 32 : 68,
              fontWeight: 700,
              color: colors.text,
              letterSpacing: isOg ? "-0.02em" : "-0.025em",
              lineHeight: isOg ? 1.15 : 1.1,
            },
            children: "Better Resource Monitor",
          },
        },
      ],
    },
  };

  const headlineNode = {
    type: "div",
    props: {
      style: {
        fontSize: titleFontSize,
        fontWeight: 700,
        color: colors.text,
        textAlign: "left",
        whiteSpace: "pre-line",
        lineHeight: 1.12,
        letterSpacing: "-0.03em",
      },
      children: title,
    },
  };

  const squareSize = isOg ? 10 : 14;
  const footerItem = (label: string) => ({
    type: "div",
    props: {
      style: {
        display: "flex",
        alignItems: "center",
        gap: isOg ? 14 : 18,
      },
      children: [
        {
          type: "div",
          props: {
            style: { width: squareSize, height: squareSize, backgroundColor: colors.brand },
          },
        },
        {
          type: "div",
          props: {
            style: {
              fontSize: isOg ? 22 : 40,
              fontWeight: 400,
              color: isOg ? colors.textMuted : colors.textDim,
            },
            children: label,
          },
        },
      ],
    },
  });

  const footerRailNode = isOg
    ? footerItem("better-resource-monitor.alexpedersen.dev")
    : {
        type: "div",
        props: {
          style: { display: "flex", alignItems: "center", gap: 56 },
          children: APP_STORE_SPECS.map(footerItem),
        },
      };

  const element = {
    type: "div",
    props: {
      style: {
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        backgroundColor: colors.bg,
        fontFamily: lang === "zh-Hans" ? "JetBrains Mono, Noto Sans SC" : "JetBrains Mono",
      },
      children: [
        topbarNode,
        {
          type: "div",
          props: {
            style: {
              flex: 1,
              width: "100%",
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              alignItems: "flex-start",
              padding: isOg ? "52px 80px 48px" : "132px 180px 128px",
            },
            children: [brandLockupNode, headlineNode, footerRailNode],
          },
        },
      ],
    },
  };

  const png = await renderImage(element, width, height, lang);
  return new Response(Buffer.from(png), { headers: { "Content-Type": "image/png" } });
};
