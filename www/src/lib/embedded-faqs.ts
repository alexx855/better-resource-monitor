import type { FaqItem } from "./faq-types";
import type { ComparisonPageKey, SupportedLocale } from "./site";

export const embeddedFaqHeadings = {
  home: {
    en: "Common questions",
    es: "Preguntas comunes",
    pl: "Najczęstsze pytania",
    "pt-br": "Perguntas comuns",
    "zh-cn": "常见问题",
  },
  comparisonIndex: {
    en: "Choosing a menu bar monitor",
    es: "Cómo elegir un monitor para la barra de menús",
    pl: "Jak wybrać monitor na pasek menu",
    "pt-br": "Como escolher um monitor de barra de menus",
    "zh-cn": "如何选择菜单栏监视器",
  },
  legal: {
    en: "Product privacy questions",
    es: "Preguntas de privacidad del producto",
    pl: "Pytania o prywatność produktu",
    "pt-br": "Perguntas de privacidade do produto",
    "zh-cn": "产品隐私问题",
  },
} satisfies Record<string, Record<SupportedLocale, string>>;

export const comparisonFaqHeadings = {
  en: "Comparison questions",
  es: "Preguntas de comparación",
  pl: "Pytania dotyczące porównania",
  "pt-br": "Perguntas sobre a comparação",
  "zh-cn": "对比问题",
} satisfies Record<SupportedLocale, string>;

const sharedFaqIds = {
  home: [
    "overview",
    "best-fit",
    "not-best-fit",
    "macos-support",
    "pricing",
    "resource-use",
    "gpu-monitoring",
    "privacy",
    "comparison",
    "battery",
    "activity-monitor",
  ],
  comparisonIndex: ["overview", "resource-use", "gpu-monitoring", "privacy", "comparison", "battery"],
  comparisonPage: ["overview", "resource-use", "gpu-monitoring", "privacy", "battery"],
  legal: ["privacy"],
} as const;

export function pickFaqItems(items: FaqItem[], key: keyof typeof sharedFaqIds) {
  const itemById = new Map(items.map((item) => [item.id, item]));
  return sharedFaqIds[key].map((id) => {
    const item = itemById.get(id);
    if (!item) {
      throw new Error(`Missing FAQ item with id "${id}"`);
    }
    return item;
  });
}

export function getComparisonIndexFaqItems(locale: SupportedLocale): FaqItem[] {
  const copy = {
    en: [
      {
        question: "Which monitor should I choose if I only want the basics?",
        answer:
          "Choose Better Resource Monitor if you want CPU, memory, storage, GPU, and network visible in the menu bar without fan, thermal, or sensor depth.",
      },
      {
        question: "Should I use Activity Monitor or a menu bar monitor for local AI slowdowns?",
        answer:
          "Use a menu bar monitor to see when CPU use, system RAM use, or GPU activity changes while a local model runs. Use Activity Monitor to find which process is consuming CPU or memory, and check its Memory tab for Memory Pressure and Swap Used.",
      },
      {
        question: "When should I compare individual apps?",
        answer:
          "Use the [comparisons hub]({{comparisonUrl}}) when you are deciding between specific tools: [Stats]({{vsStatsUrl}}), [iStat Menus]({{vsIstatMenusUrl}}), or [Eul]({{vsEulUrl}}).",
      },
    ],
    es: [
      {
        question: "¿Qué monitor debería elegir si solo quiero lo básico?",
        answer:
          "Elige Better Resource Monitor si quieres ver CPU, memoria, almacenamiento, GPU y red en la barra de menús sin profundizar en ventiladores, temperatura ni sensores.",
      },
      {
        question: "¿Cuándo conviene comparar apps concretas?",
        answer:
          "Usa el [índice de comparaciones]({{comparisonUrl}}) cuando estés decidiendo entre herramientas específicas: [Stats]({{vsStatsUrl}}), [iStat Menus]({{vsIstatMenusUrl}}) o [Eul]({{vsEulUrl}}).",
      },
    ],
    pl: [
      {
        question: "Który monitor wybrać, jeśli potrzebuję tylko podstaw?",
        answer:
          "Wybierz Better Resource Monitor, jeśli chcesz widzieć CPU, pamięć, dysk, GPU i sieć na pasku menu bez zagłębiania się w wentylatory, temperatury czy czujniki.",
      },
      {
        question: "Kiedy warto porównać konkretne aplikacje?",
        answer:
          "Skorzystaj z [przeglądu porównań]({{comparisonUrl}}), gdy wybierasz między konkretnymi narzędziami: [Stats]({{vsStatsUrl}}), [iStat Menus]({{vsIstatMenusUrl}}) lub [Eul]({{vsEulUrl}}).",
      },
    ],
    "pt-br": [
      {
        question: "Qual monitor devo escolher se só quero o básico?",
        answer:
          "Escolha o Better Resource Monitor se você quer CPU, memória, armazenamento, GPU e rede visíveis na barra de menus sem detalhes de ventoinha, temperatura ou sensores.",
      },
      {
        question: "Quando devo comparar aplicativos específicos?",
        answer:
          "Use o [índice de comparações]({{comparisonUrl}}) quando estiver decidindo entre ferramentas específicas: [Stats]({{vsStatsUrl}}), [iStat Menus]({{vsIstatMenusUrl}}) ou [Eul]({{vsEulUrl}}).",
      },
    ],
    "zh-cn": [
      {
        question: "如果我只需要基础功能，应该选择哪个监视器？",
        answer:
          "如果你只想在菜单栏查看 CPU、内存、存储、GPU 和网络，而不需要风扇、温度或深层传感器信息，请选择 Better Resource Monitor。",
      },
      {
        question: "什么时候需要查看具体应用的对比？",
        answer:
          "当你正在具体比较工具时，可以先看[对比总览]({{comparisonUrl}})，再查看：[Stats]({{vsStatsUrl}})、[iStat Menus]({{vsIstatMenusUrl}}) 或 [Eul]({{vsEulUrl}})。",
      },
    ],
  } satisfies Record<SupportedLocale, FaqItem[]>;

  return copy[locale];
}

export function getComparisonFaqItems(pageKey: ComparisonPageKey, locale: SupportedLocale): FaqItem[] {
  const copy = {
    "vs-stats": {
      en: [
        {
          question: "Is Better Resource Monitor a good Stats alternative?",
          answer:
            "Yes, if you want a Stats alternative focused on CPU, memory, storage, GPU, and network. Stats is better if you need fan, thermal, and deeper sensor detail.",
        },
        {
          question: "Does Better Resource Monitor need a helper for thermal status?",
          answer:
            "Better Resource Monitor reads macOS thermal status through public APIs while staying sandboxed. It does not read individual sensor temperatures or fan speeds.",
        },
      ],
      es: [
        {
          question: "¿Better Resource Monitor es una buena alternativa a Stats?",
          answer:
            "Sí, si quieres una alternativa a Stats más simple, centrada en CPU, memoria, almacenamiento, GPU y red. Stats es más amplio si necesitas ventiladores, temperaturas y sensores más profundos.",
        },
        {
          question: "¿Better Resource Monitor necesita un helper para leer el estado térmico?",
          answer:
            "Better Resource Monitor lee el estado térmico de macOS mediante APIs públicas y funciona en sandbox. No lee temperaturas de sensores individuales ni velocidades de ventiladores.",
        },
      ],
      pl: [
        {
          question: "Czy Better Resource Monitor to dobra alternatywa dla Stats?",
          answer:
            "Tak, jeśli chcesz prostszej alternatywy dla Stats, skupionej na CPU, pamięci, dysku, GPU i sieci. Stats jest lepszy, jeśli potrzebujesz danych o wentylatorach, temperaturach i dokładniejszych informacji z czujników.",
        },
        {
          question: "Czy Better Resource Monitor potrzebuje pomocnika do odczytu stanu termicznego?",
          answer:
            "Better Resource Monitor odczytuje stan termiczny macOS przez publiczne API i działa w piaskownicy. Nie odczytuje temperatur poszczególnych czujników ani prędkości wentylatorów.",
        },
      ],
      "pt-br": [
        {
          question: "O Better Resource Monitor é uma boa alternativa ao Stats?",
          answer:
            "Sim, se você quer uma alternativa ao Stats mais simples, focada em CPU, memória, armazenamento, GPU e rede. O Stats é mais amplo se você precisa de ventoinhas, temperatura e sensores mais detalhados.",
        },
        {
          question: "O Better Resource Monitor precisa de um helper para ler o estado térmico?",
          answer:
            "O Better Resource Monitor lê o estado térmico do macOS por APIs públicas e roda em sandbox. Não lê temperaturas de sensores individuais nem velocidades de ventoinhas.",
        },
      ],
      "zh-cn": [
        {
          question: "Better Resource Monitor 是好的 Stats 替代品吗？",
          answer:
            "是的，如果你想要一个更简单、专注于 CPU、内存、存储、GPU 和网络的 Stats 替代品。若需要风扇、温度和更深层传感器，Stats 覆盖更广。",
        },
        {
          question: "Better Resource Monitor 需要辅助工具才能读取温度状态吗？",
          answer:
            "Better Resource Monitor 通过公共 API 读取 macOS 的温度状态，并在沙盒中运行。它不读取各个传感器的温度或风扇转速。",
        },
      ],
    },
    "vs-istat-menus": {
      en: [
        {
          question: "Is Better Resource Monitor an iStat Menus replacement?",
          answer:
            "It can replace iStat Menus if your main goal is a lighter menu bar monitor. If you need a feature-rich dashboard with lots of sensors and controls, iStat Menus is usually the better fit.",
        },
        {
          question: "Why choose Better Resource Monitor instead of iStat Menus?",
          answer:
            "Choose Better Resource Monitor if you care most about low overhead, free pricing, open source code, and Mac App Store availability.",
        },
      ],
      es: [
        {
          question: "¿Better Resource Monitor puede reemplazar a iStat Menus?",
          answer:
            "Puede reemplazar a iStat Menus para una monitorización ligera en la barra de menús. iStat Menus sigue siendo mejor si quieres un panel de sensores más completo.",
        },
        {
          question: "¿Por qué elegir Better Resource Monitor en lugar de iStat Menus?",
          answer:
            "Elige Better Resource Monitor si priorizas bajo consumo, precio gratuito, código abierto y disponibilidad en la Mac App Store.",
        },
      ],
      pl: [
        {
          question: "Czy Better Resource Monitor może zastąpić iStat Menus?",
          answer:
            "Może zastąpić iStat Menus, jeśli zależy Ci przede wszystkim na lżejszym monitorze na pasku menu. Jeśli potrzebujesz bogatego panelu z wieloma czujnikami i ustawieniami, iStat Menus zwykle pasuje lepiej.",
        },
        {
          question: "Dlaczego wybrać Better Resource Monitor zamiast iStat Menus?",
          answer:
            "Wybierz Better Resource Monitor, jeśli najbardziej zależy Ci na niskim narzucie, darmowej aplikacji, otwartym kodzie źródłowym i dostępności w Mac App Store.",
        },
      ],
      "pt-br": [
        {
          question: "O Better Resource Monitor substitui o iStat Menus?",
          answer:
            "Ele pode substituir o iStat Menus para monitoramento leve na barra de menus. O iStat Menus continua melhor se você quer um painel mais completo de sensores.",
        },
        {
          question: "Por que escolher o Better Resource Monitor em vez do iStat Menus?",
          answer:
            "Escolha o Better Resource Monitor se você prioriza baixo consumo, preço gratuito, código aberto e disponibilidade na Mac App Store.",
        },
      ],
      "zh-cn": [
        {
          question: "Better Resource Monitor 能替代 iStat Menus 吗？",
          answer:
            "如果你需要轻量级菜单栏监控，它可以替代 iStat Menus。如果你想要覆盖更广的高级传感器仪表盘，iStat Menus 仍然更合适。",
        },
        {
          question: "为什么选择 Better Resource Monitor 而不是 iStat Menus？",
          answer:
            "如果你更看重低资源占用、免费、开源代码以及 Mac App Store 可用性，请选择 Better Resource Monitor。",
        },
      ],
    },
    "vs-eul": {
      en: [
        {
          question: "How is Better Resource Monitor different from Eul?",
          answer:
            "Both are lightweight options. Better Resource Monitor is narrower, actively packaged for the Mac App Store, and focuses on CPU, memory, storage, GPU, and network.",
        },
        {
          question: "Which one is better for daily menu bar monitoring?",
          answer:
            "Better Resource Monitor is the simpler choice if you want a maintained Mac App Store app with the core numbers visible all day.",
        },
      ],
      es: [
        {
          question: "¿En qué se diferencia Better Resource Monitor de Eul?",
          answer:
            "Ambas son opciones ligeras. Better Resource Monitor es más enfocado, está empaquetado activamente para la Mac App Store y se centra en CPU, memoria, almacenamiento, GPU y red.",
        },
        {
          question: "¿Cuál es mejor para la monitorización diaria en la barra de menús?",
          answer:
            "Better Resource Monitor es la opción más simple si quieres una app mantenida en la Mac App Store con las métricas principales visibles todo el día.",
        },
      ],
      pl: [
        {
          question: "Czym Better Resource Monitor różni się od Eul?",
          answer:
            "Obie aplikacje są lekkie. Better Resource Monitor ma węższy zakres, jest aktywnie wydawany w Mac App Store i skupia się na CPU, pamięci, dysku, GPU i sieci.",
        },
        {
          question: "Która lepiej sprawdza się do codziennego monitorowania na pasku menu?",
          answer:
            "Better Resource Monitor to prostszy wybór, jeśli chcesz rozwijanej aplikacji z Mac App Store, która przez cały dzień pokazuje najważniejsze wskaźniki.",
        },
      ],
      "pt-br": [
        {
          question: "Como o Better Resource Monitor é diferente do Eul?",
          answer:
            "Ambos são opções leves. O Better Resource Monitor é mais focado, tem empacotamento ativo para a Mac App Store e se concentra em CPU, memória, armazenamento, GPU e rede.",
        },
        {
          question: "Qual é melhor para monitoramento diário na barra de menus?",
          answer:
            "O Better Resource Monitor é a escolha mais simples se você quer um app mantido na Mac App Store com os números principais visíveis o dia todo.",
        },
      ],
      "zh-cn": [
        {
          question: "Better Resource Monitor 和 Eul 有什么不同？",
          answer:
            "两者都是轻量级选择。Better Resource Monitor 更聚焦，持续为 Mac App Store 打包，并专注于 CPU、内存、存储、GPU 和网络。",
        },
        {
          question: "哪一个更适合日常菜单栏监控？",
          answer:
            "如果你想要一个持续维护、可在 Mac App Store 获取，并且全天显示核心指标的应用，Better Resource Monitor 是更简单的选择。",
        },
      ],
    },
  } satisfies Record<ComparisonPageKey, Record<SupportedLocale, FaqItem[]>>;

  return copy[pageKey][locale];
}
