import type { APIRoute, GetStaticPaths } from "astro";
import { appIconBase64, renderImage, colors, imageBackgroundStyle, trayIconBase64, trayIconDisplaySize } from "../../lib/renderer";
import { marketingCopy, screenshotKeys, siteMarketingLocales } from "../../lib/translations";

export const prerender = true;

// App Store screenshots: 5 locales x 3 screenshots = 15 entries (2880x1800, 16:10)
const appStoreEntries = siteMarketingLocales.flatMap((locale) =>
  screenshotKeys.map((key) => ({
    slug: `${key}-${marketingCopy[locale].screenshotLang}`,
    title: marketingCopy[locale].screenshots[key],
    width: 2880,
    height: 1800,
    showAppName: false,
    lang: marketingCopy[locale].screenshotLang,
  }))
);

// OG images: 6 pages x 5 locales = 30 entries (1200x630)
const ogEntries = siteMarketingLocales.flatMap((locale) =>
  Object.entries(marketingCopy[locale].ogTitles).map(([key, title]) => ({
    slug: `og-${key}-${locale}`,
    title,
    width: 1200,
    height: 630,
    showAppName: true,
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
  const { title, width, height, showAppName, lang } = props;
  const trayVariant = showAppName ? "alert" : "full";
  const trayIcon = trayIconBase64(trayVariant);
  const ogTraySize = trayIconDisplaySize(trayVariant, 43);
  const screenshotTraySize = trayIconDisplaySize(trayVariant, 209);
  const appIcon = appIconBase64();
  const maxLine = Math.max(...String(title).split("\n").map(visualLineLength));
  const titleFontSize = showAppName
    ? maxLine > 20 ? 64 : 74
    : maxLine > 30 ? 110 : maxLine > 22 ? 132 : 168;

  const topbarNode = showAppName
    ? {
        type: "div",
        props: {
          style: {
            width: "100%",
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surface,
            padding: "18px 80px",
          },
          children: {
            type: "img",
            props: {
              src: trayIcon,
              width: ogTraySize.width,
              height: ogTraySize.height,
            },
          },
        },
      }
    : {
        type: "div",
        props: {
          style: {
            width: "100%",
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surface,
            padding: "40px 180px",
          },
          children: {
            type: "img",
            props: {
              src: trayIcon,
              width: screenshotTraySize.width,
              height: screenshotTraySize.height,
            },
          },
        },
      };

  const brandLockupNode = showAppName
    ? {
        type: "div",
        props: {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 20,
          },
          children: [
            {
              type: "img",
              props: {
                src: appIcon,
                width: 56,
                height: 56,
              },
            },
            {
              type: "div",
              props: {
                style: {
                  fontSize: 32,
                  fontWeight: 700,
                  color: colors.text,
                  letterSpacing: "-0.02em",
                  lineHeight: 1.15,
                },
                children: "Better Resource Monitor",
              },
            },
          ],
        },
      }
    : {
        type: "div",
        props: {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 44,
          },
          children: [
            {
              type: "img",
              props: {
                src: appIcon,
                width: 132,
                height: 132,
              },
            },
            {
              type: "div",
              props: {
                style: {
                  fontSize: 68,
                  fontWeight: 700,
                  color: colors.text,
                  letterSpacing: "-0.025em",
                  lineHeight: 1.1,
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

  const footerRailNode = showAppName
    ? {
        type: "div",
        props: {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 14,
          },
          children: [
            {
              type: "div",
              props: {
                style: {
                  width: 10,
                  height: 10,
                  backgroundColor: colors.brand,
                },
              },
            },
            {
              type: "div",
              props: {
                style: {
                  fontSize: 22,
                  fontWeight: 400,
                  color: colors.textMuted,
                },
                children: "better-resource-monitor.alexpedersen.dev",
              },
            },
          ],
        },
      }
    : {
        type: "div",
        props: {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 56,
          },
          children: APP_STORE_SPECS.map((item) => ({
            type: "div",
            props: {
              style: {
                display: "flex",
                alignItems: "center",
                gap: 18,
              },
              children: [
                {
                  type: "div",
                  props: {
                    style: {
                      width: 14,
                      height: 14,
                      backgroundColor: colors.brand,
                    },
                  },
                },
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: 40,
                      fontWeight: 400,
                      color: colors.textDim,
                    },
                    children: item,
                  },
                },
              ],
            },
          })),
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
        ...imageBackgroundStyle,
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
              padding: showAppName ? "52px 80px 48px" : "132px 180px 128px",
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
