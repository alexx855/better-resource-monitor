<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/better-resource-monitor.gif" alt="La barra de menús muestra una descarga y dos avisos en naranja, primero por el uso de CPU y después por el poco espacio libre." width="1039" height="43">
</p>

<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/icon.png" alt="Better Resource Monitor" width="84" height="84">
</p>

<h1 align="center">Better Resource Monitor</h1>

<p align="center">
  <strong>CPU, memoria, GPU, velocidad de red y espacio libre en la barra de menús de tu Mac.</strong>
</p>

<!-- README-LANG-START -->

<p align="center">
  <a href="README.md">English</a> •
  Español •
  <a href="README.pl.md">Polski</a> •
  <a href="README.pt-br.md">Português (Brasil)</a> •
  <a href="README.zh-cn.md">简体中文</a>
</p>

<!-- README-LANG-END -->

<p align="center">
  <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/appstore-es.webp" alt="Descargar en la Mac App Store" width="270" height="65"></a>
  <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/macos-es.webp" alt="Descargar macOS en GitHub Releases" width="270" height="65"></a>
</p>

<p align="center">
  <a href="https://github.com/alexx855/better-resource-monitor">Dar una estrella en GitHub</a>
</p>

<p align="center">
  <a href="#por-qué-lo-tengo-siempre-a-la-vista">Resumen</a> <span>•</span>
  <a href="#alertas">Alertas</a> <span>•</span>
  <a href="#instalación">Instalación</a> <span>•</span>
  <a href="#comparación">Comparación</a>
</p>

## Por qué lo tengo siempre a la vista

Me cansé de enterarme de que el disco estaba lleno a mitad de una compilación. Los agentes que uso para programar iban dejando worktrees de Git y compilaciones duplicadas en el Mac. Ahora veo cuánto espacio me queda en la barra de menús. Por debajo de **10 GB**, la cifra se vuelve naranja.

- **Tu videollamada empieza en dos minutos.** Si el Mac está descargando a 24 MB/s, comprueba si hay alguna actualización que puedas pausar.
- **Ya terminó la exportación del vídeo.** ¿La CPU sigue al 94 %? Abre el Monitor de Actividad para ver qué proceso la está usando.
- **El vídeo pesa 12 GB y te quedan 9,6 GB libres.** Antes de copiarlo, elige tu SSD externo en **Disco de almacenamiento** para ver si cabe.

## Preguntas frecuentes

### ¿Es gratis?

Sí. Better Resource Monitor es gratuito y de código abierto, con licencia MIT. La versión de la Mac App Store y la de descarga directa ofrecen las mismas funciones de monitoreo. Solo cambia la forma de actualizarlas.

### ¿Recopila datos de uso o envía telemetría?

No. La aplicación funciona sin conexión y los datos se quedan en tu Mac.

### ¿Cómo afecta a la duración de la batería?

La aplicación está diseñada para consumir pocos recursos en segundo plano. El impacto en la batería depende de tu Mac y de las demás aplicaciones que tengas abiertas.

## Alertas

Con **Mostrar colores de advertencia** activado, la barra se vuelve naranja cuando el uso visible de CPU, memoria o GPU llega al **81%**, o cuando el almacenamiento disponible baja de **10 GB**. Recupera su aspecto normal cuando los porcentajes están por debajo del 81% y hay al menos 10 GB disponibles.

Las alertas son solo visuales. La velocidad de red y las métricas ocultas no las activan. El umbral es fijo, pero los colores se pueden desactivar desde el menú de la barra. La alerta de almacenamiento sigue al disco que muestra la barra: el disco de arranque u otro disco conectado elegido en **Disco de almacenamiento**.


## Instalación

Descárgalo desde la <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank">Mac App Store</a> (incluye actualizaciones automáticas) o descarga el `.dmg` desde <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank">GitHub Releases</a> (sin actualizaciones automáticas; descarga e instala manualmente cada nueva versión).

### Homebrew

```bash
brew tap alexx855/better-resource-monitor https://github.com/alexx855/better-resource-monitor
brew install --cask alexx855/better-resource-monitor/better-resource-monitor
```

`brew upgrade --cask better-resource-monitor` instala las nuevas versiones cuando se actualiza el cask.

### Compatibilidad

Funciona en Mac con Intel y Apple Silicon con macOS Ventura 13 o posterior.

### Compilar desde el código fuente

Necesitarás los <a href="https://v2.tauri.app/start/prerequisites/" target="_blank">requisitos previos de Tauri v2</a> y <a href="https://pnpm.io/" target="_blank">pnpm</a>.

```bash
git clone https://github.com/alexx855/better-resource-monitor.git
cd better-resource-monitor
pnpm install
pnpm tauri build
```

Usa `pnpm dev` para pruebas locales. Un paquete de macOS sin firmar generado localmente no cuenta con soporte para su uso como aplicación instalada.

Para desarrollo y validación, consulta la [guía de contribución](https://github.com/alexx855/better-resource-monitor/blob/main/CONTRIBUTING.md).

## Comparación

- [Better Resource Monitor vs iStat Menus](https://better-resource-monitor.alexpedersen.dev/es/comparison/vs-istat-menus/)
- [Better Resource Monitor vs Stats](https://better-resource-monitor.alexpedersen.dev/es/comparison/vs-stats/)
- [Better Resource Monitor vs Eul](https://better-resource-monitor.alexpedersen.dev/es/comparison/vs-eul/)

## Créditos


- <a href="https://github.com/phosphor-icons" target="_blank">Phosphor Icons</a> - Conjunto de iconos usado en la bandeja
- <a href="https://alexpedersen.dev/" target="_blank">Alex Pedersen</a> - Responsable del mantenimiento
