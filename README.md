<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/better-resource-monitor.gif" alt="Better Resource Monitor" width="1039" height="43">
</p>

<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/icon.png" alt="Better Resource Monitor" width="84" height="84">
</p>

<h1 align="center">Better Resource Monitor</h1>

<p align="center">
  <strong>Monitor CPU, memory, storage, GPU, and network from your Mac menu bar.</strong>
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
  <a href="#built-for-everyday-monitoring">Overview</a> <span>•</span>
  <a href="#alerts">Alerts</a> <span>•</span>
  <a href="#installation">Installation</a> <span>•</span>
  <a href="#comparison">Comparison</a>
</p>

## Built for everyday monitoring

Better Resource Monitor is for people who just want a quick, low-noise way to keep an eye on their Mac.

Better Resource Monitor is a lightweight macOS resource monitor for the menu bar. It keeps CPU, memory, storage, GPU, and network usage in view, so you can catch unusual load without stopping what you're doing or opening Activity Monitor.

If you're evaluating an iStat Menus alternative, this is the same place to do it: a lightweight monitor for everyday metrics with low overhead and no telemetry.

## Best fit

Choose Better Resource Monitor if you want a lightweight Mac menu bar monitor for a quick daily view of CPU, memory, storage, GPU, and network usage. It is free, open source, sandboxed, works offline, and does not need an admin password or root helper. It runs on Intel and Apple Silicon Macs with macOS 13 or newer.

Choose Stats or iStat Menus instead if you need fan, temperature, battery, deep sensor history, or broader hardware controls. Better Resource Monitor intentionally stays focused on the core metrics people check every day.

## IStat Menus alternative FAQ

### Can Better Resource Monitor replace iStat Menus?

Yes, when your goals are visibility and daily stability. iStat Menus is excellent for deep system control; Better Resource Monitor is for keeping the core numbers easy to read all day with less setup.

### Is it free?

Yes. Better Resource Monitor is free and MIT licensed. Both distributions include the same monitoring features; their update methods differ.

### Does it send telemetry or collect usage data?

No. Better Resource Monitor has zero network requests. No analytics and no telemetry are sent.

### Does it run quietly on a battery-powered Mac?

Yes. It is built to sit in the background with very low impact so it stays usable during daily work.

If this is useful, star and share the project so other Mac users can find it.

## Compact menu bar

With every metric turned on, the full strip is about 440 points wide. On a MacBook with a notch, that can push other apps' menu bar icons out of sight. New installs therefore start with **Compact menu bar** on: the menu bar shows one metric, and clicking it opens the menu with live readings for every metric you turned on. The menu bar shows CPU, or the first of memory, GPU, storage, and network if CPU is off. A shown metric that reaches its warning level takes over that spot until it recovers. Turn off **Compact menu bar** to show every metric side by side. If you had already changed which metrics are shown, the update keeps the full strip.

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

Quick starts:

- [Better Resource Monitor vs iStat Menus](https://better-resource-monitor.alexpedersen.dev/comparison/vs-istat-menus/)
- [Better Resource Monitor vs Stats](https://better-resource-monitor.alexpedersen.dev/comparison/vs-stats/)
- [Better Resource Monitor vs Eul](https://better-resource-monitor.alexpedersen.dev/comparison/vs-eul/)

<table>
  <thead>
    <tr>
      <th width="20%">Feature</th>
      <th width="20%">Better Resource Monitor</th>
      <th width="20%"><a href="https://better-resource-monitor.alexpedersen.dev/comparison/vs-stats/">Stats</a></th>
      <th width="20%"><a href="https://better-resource-monitor.alexpedersen.dev/comparison/vs-eul/">Eul</a></th>
      <th width="20%"><a href="https://better-resource-monitor.alexpedersen.dev/comparison/vs-istat-menus/">iStat Menus</a></th>
    </tr>
  </thead>
  <tbody>
    <tr><th scope="row">Mac App Store</th><td align="center">Yes (full features)</td><td align="center">No</td><td align="center">Limited</td><td align="center">Limited</td></tr>
    <tr><th scope="row">Admin Password / Privileges</th><td align="center">None (sandboxed)</td><td align="center">Requires root helper</td><td align="center">None</td><td align="center">Requires root helper</td></tr>
    <tr><th scope="row">GPU API Stability</th><td align="center">Public API</td><td align="center">Private API</td><td align="center">Private API</td><td align="center">Proprietary</td></tr>
    <tr><th scope="row">Memory Footprint</th><td align="center">~15 MB</td><td align="center">~50 MB</td><td align="center">~40 MB</td><td align="center">~100+ MB</td></tr>
    <tr><th scope="row">App Size</th><td align="center">&lt; 7 MB</td><td align="center">~25 MB</td><td align="center">~5 MB</td><td align="center">~65 MB</td></tr>
    <tr><th scope="row">Privacy/Telemetry</th><td align="center">100% offline</td><td align="center">Offline</td><td align="center">Offline</td><td align="center">Analytics</td></tr>
    <tr><th scope="row">Status</th><td align="center">Active</td><td align="center">Active</td><td align="center">Unmaintained</td><td align="center">Active</td></tr>
    <tr><th scope="row">Language</th><td align="center">Rust</td><td align="center">Swift / C++</td><td align="center">Swift</td><td align="center">Obj-C / Swift</td></tr>
    <tr><th scope="row">Price</th><td align="center">Free</td><td align="center">Free</td><td align="center">Free</td><td align="center">$14.99</td></tr>
    <tr><th scope="row">License</th><td align="center">MIT</td><td align="center">MIT</td><td align="center">MIT</td><td align="center">Proprietary</td></tr>
  </tbody>
</table>

> Third-party numbers are rough estimates. Your mileage may vary.

## Credits


- <a href="https://github.com/phosphor-icons" target="_blank">Phosphor Icons</a> - Icon set used in the tray
- <a href="https://alexpedersen.dev/" target="_blank">Alex Pedersen</a> - Maintainer
