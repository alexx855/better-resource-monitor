<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/better-resource-monitor.gif" alt="Mac 菜单栏显示日常使用时的各项读数。导出视频时，CPU 占用率过高，指示器变成橙色。随后磁盘可用空间降至 9.6 GB，指示器再次变成橙色。" width="1039" height="43">
</p>

<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/icon.png" alt="Better Resource Monitor" width="84" height="84">
</p>

<h1 align="center">Better Resource Monitor</h1>

<p align="center">
  <strong>在 Mac 菜单栏查看 CPU、内存、存储、GPU 和网络使用情况。</strong>
</p>

<!-- README-LANG-START -->

<p align="center">
  <a href="README.md">English</a> •
  <a href="README.es.md">Español</a> •
  <a href="README.pl.md">Polski</a> •
  <a href="README.pt-br.md">Português (Brasil)</a> •
  简体中文
</p>

<!-- README-LANG-END -->

<p align="center">
  <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/appstore-zh-cn.webp" alt="在 Mac App Store 下载" width="270" height="65"></a>
  <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/macos-zh-cn.webp" alt="从 GitHub Releases 下载 macOS 版" width="270" height="65"></a>
</p>

<p align="center">
  <a href="https://github.com/alexx855/better-resource-monitor">在 GitHub 上给项目加星</a>
</p>

<p align="center">
  <a href="#为日常监控而打造">简介</a> <span>•</span>
  <a href="#警告">警告</a> <span>•</span>
  <a href="#安装">安装</a> <span>•</span>
  <a href="#对比">对比</a>
</p>

## 为日常监控而打造

浏览器里开了十几个标签页时，看一眼菜单栏就知道 Mac 用了多少内存。导出视频时可以查看 CPU 和 GPU 占用率，分享大文件时也能随时查看上传速度。

我自己常看磁盘剩余空间。编程助手会留下闲置的 Git 工作树和重复的构建产物，我想在构建失败前就知道空间快用完了。开启**显示存储空间**和**显示警告颜色**后，当磁盘可用空间不足 **10 GB** 时，菜单栏中的读数会变成橙色。

## 常见问题

### 是否免费？

是的。Better Resource Monitor 免费开源，采用 MIT 许可证。Mac App Store 版和直接下载版的监控功能相同，更新方式不同。

### 会收集使用数据或发送遥测信息吗？

不会。应用可以离线运行，所有读数都保留在你的 Mac 上。

### 对电池续航有什么影响？

应用在设计时就考虑了如何减少后台资源占用。实际耗电量取决于你的 Mac 机型和同时运行的其他程序。

## 警告

启用**显示警告颜色**后，当可见的 CPU、内存或 GPU 使用率达到 **81%**，或可用存储空间低于 **10 GB** 时，菜单栏会变成橙色。当百分比指标低于 81% 且可用存储空间至少为 10 GB 时，它会恢复正常。

警告仅通过视觉方式显示。网络速度和隐藏的指标不会触发警告。阈值固定，但可以在菜单栏菜单中关闭警告颜色。存储警告跟随菜单栏显示的磁盘：启动磁盘，或在**存储磁盘**中选择的其他已连接磁盘。


## 安装

从 <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank">Mac App Store</a> 获取（包含自动更新），或从 <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank">GitHub Releases</a> 下载 `.dmg` 文件（不含自动更新；每个版本需手动下载更新）。

### Homebrew

```bash
brew tap alexx855/better-resource-monitor https://github.com/alexx855/better-resource-monitor
brew install --cask alexx855/better-resource-monitor/better-resource-monitor
```

cask 更新后，运行 `brew upgrade --cask better-resource-monitor` 即可安装新版本。

### 兼容性

支持运行 macOS Ventura 13 或更高版本的 Intel Mac 和 Apple Silicon Mac。

### 从源码构建

你需要 <a href="https://v2.tauri.app/start/prerequisites/" target="_blank">Tauri v2 前置条件</a> 和 <a href="https://pnpm.io/" target="_blank">pnpm</a>。

```bash
git clone https://github.com/alexx855/better-resource-monitor.git
cd better-resource-monitor
pnpm install
pnpm tauri build
```

本地测试请使用 `pnpm dev`。本地构建的未签名 macOS 应用包不属于支持的安装发行版。

开发与验证请参阅[贡献指南](https://github.com/alexx855/better-resource-monitor/blob/main/CONTRIBUTING.md)。

## 对比

- [Better Resource Monitor 与 iStat Menus 对比](https://better-resource-monitor.alexpedersen.dev/zh-cn/comparison/vs-istat-menus/)
- [Better Resource Monitor 与 Stats 对比](https://better-resource-monitor.alexpedersen.dev/zh-cn/comparison/vs-stats/)
- [Better Resource Monitor 与 Eul 对比](https://better-resource-monitor.alexpedersen.dev/zh-cn/comparison/vs-eul/)

## 致谢


- <a href="https://github.com/phosphor-icons" target="_blank">Phosphor Icons</a> - 托盘中使用的图标集
- <a href="https://alexpedersen.dev/" target="_blank">Alex Pedersen</a> - 维护者
