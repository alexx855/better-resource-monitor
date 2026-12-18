<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/better-resource-monitor.gif" alt="Lecturas de la barra de menús del Mac durante el uso diario. El indicador se vuelve naranja por el alto uso de CPU al exportar un vídeo y, más tarde, cuando quedan 9,6 GB libres en el disco." width="1039" height="43">
</p>

<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/icon.png" alt="Better Resource Monitor" width="84" height="84">
</p>

<h1 align="center">Better Resource Monitor</h1>

<p align="center">
  <strong>Supervisa CPU, memoria, almacenamiento, GPU y red desde la barra de menús de tu Mac.</strong>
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
  <a href="#pensado-para-el-monitoreo-diario">Resumen</a> <span>•</span>
  <a href="#alertas">Alertas</a> <span>•</span>
  <a href="#instalación">Instalación</a> <span>•</span>
  <a href="#comparación">Comparación</a>
</p>

## Pensado para el monitoreo diario

Con una docena de pestañas abiertas en el navegador, puedes ver de un vistazo cuánta memoria usa tu Mac. También puedes seguir el uso de CPU y GPU mientras exportas un vídeo o comprobar la velocidad de subida al compartir un archivo grande.

Los agentes que uso para programar dejan worktrees de Git y compilaciones duplicadas en mi Mac. Por eso vigilo el espacio libre antes de cada compilación. Con **Mostrar almacenamiento** y **Mostrar colores de advertencia** activados, el indicador se vuelve naranja cuando quedan menos de **10 GB** libres.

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
