<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/better-resource-monitor.gif" alt="The Mac menu bar shows a download, then two separate orange warnings for high CPU usage and low disk space." width="1039" height="43">
</p>

<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/icon.png" alt="Better Resource Monitor" width="84" height="84">
</p>

<h1 align="center">Better Resource Monitor</h1>

<p align="center">
  <strong>CPU, memory, GPU, network speeds and free disk space in your Mac menu bar.</strong>
</p>

<!-- README-LANG-START -->

<p align="center">
  English •
  <a href="README.es.md">Español</a> •
  <a href="README.pl.md">Polski</a> •
  <a href="README.pt-br.md">Português (Brasil)</a> •
  <a href="README.zh-cn.md">简体中文</a>
</p>

<!-- README-LANG-END -->

<p align="center">
  <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/appstore.webp" alt="Download on the Mac App Store" width="270" height="65"></a>
  <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/macos.webp" alt="Download macOS on GitHub Releases" width="270" height="65"></a>
</p>

<p align="center">
  <a href="https://github.com/alexx855/better-resource-monitor">Star on GitHub</a>
</p>

<p align="center">
  <a href="#why-i-keep-it-running">Overview</a> <span>•</span>
  <a href="#alerts">Alerts</a> <span>•</span>
  <a href="#installation">Installation</a> <span>•</span>
  <a href="#comparison">Comparison</a>
</p>

## Why I keep it running

I got tired of finding out my Mac was out of space halfway through a build. Old Git worktrees and duplicate builds from my coding agents were piling up. Now I can see what’s left in the menu bar, with an orange warning below **10 GB**.

- **Two minutes to your next call.** If your Mac is downloading 24 MB/s, check whether you can pause a background update.
- **The video just finished exporting.** Still at 94% CPU? Open Activity Monitor to find the process keeping it busy.
- **A 12 GB video and 9.6 GB free.** Check your external SSD under **Storage disk** before you start copying.

## Frequently asked questions

### Is it free?

Yes. Better Resource Monitor is free and open source under the MIT license. The Mac App Store and direct download versions have the same monitoring features. They differ in how they receive updates.

### Does it send telemetry or collect usage data?

No. The app works offline and keeps your readings on your Mac.

### How does it affect battery life?

The app is designed to use few resources in the background. Battery impact depends on your Mac and what else is running.

## Alerts

With **Show warning colors** enabled, the tray turns orange when visible CPU, memory, or GPU usage reaches **81%**, or when available storage falls below **10 GB**. It returns to normal when the percentage metrics are below 81% and at least 10 GB of storage is available.

Alerts are visual only. Network speed and hidden metrics do not trigger them. The threshold is fixed, but warning colors can be turned off from the tray menu. The storage alert follows the disk shown in the tray: the startup disk, or another connected disk picked under **Storage disk**.

## Installation

Get it from the <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank">Mac App Store</a> (includes automatic updates) or grab the `.dmg` from <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank">GitHub Releases</a> (no automatic updates; download and update manually each version).

### Homebrew

```bash
brew tap alexx855/better-resource-monitor https://github.com/alexx855/better-resource-monitor
brew install --cask alexx855/better-resource-monitor/better-resource-monitor
```

`brew upgrade --cask better-resource-monitor` picks up new versions once the cask is bumped.

### Compatibility

Works on Intel Macs and Apple Silicon Macs running macOS Ventura 13 or newer.

### Build from Source

You'll need <a href="https://v2.tauri.app/start/prerequisites/" target="_blank">Tauri v2 prerequisites</a> and <a href="https://pnpm.io/" target="_blank">pnpm</a>.

```bash
git clone https://github.com/alexx855/better-resource-monitor.git
cd better-resource-monitor
pnpm install
pnpm tauri build
```

Use `pnpm dev` for local testing. An unsigned macOS bundle built locally is not a supported installed release.

For development and validation, see the [contributor guide](https://github.com/alexx855/better-resource-monitor/blob/main/CONTRIBUTING.md).

## Comparison

- [Better Resource Monitor vs iStat Menus](https://better-resource-monitor.alexpedersen.dev/comparison/vs-istat-menus/)
- [Better Resource Monitor vs Stats](https://better-resource-monitor.alexpedersen.dev/comparison/vs-stats/)
- [Better Resource Monitor vs Eul](https://better-resource-monitor.alexpedersen.dev/comparison/vs-eul/)

## Credits


- <a href="https://github.com/phosphor-icons" target="_blank">Phosphor Icons</a> - Icon set used in the tray
- <a href="https://alexpedersen.dev/" target="_blank">Alex Pedersen</a> - Maintainer
