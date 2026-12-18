<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/better-resource-monitor.gif" alt="Better Resource Monitor" width="1039" height="43">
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
  <a href="#为日常监控而打造">简介</a> <span>•</span>
  <a href="#警告">警告</a> <span>•</span>
  <a href="#安装">安装</a> <span>•</span>
  <a href="#对比">对比</a>
</p>

## 为日常监控而打造

Better Resource Monitor 适合那些只想用一种简单方式看看自己的 Mac 状态的人。

它会把 CPU、内存、存储、GPU 和网络使用情况直接放在菜单栏里，让你不用打开活动监视器，也不用钻进系统工具，就能更快发现异常负载。

它也被设计得足够轻量，这样监视器本身不会变成问题的一部分。

如果你在寻找 iStat Menus 的替代方案，这里就是你的起点：轻量级日常监控，低开销且不带遥测。

## 适合谁

如果你想要一个轻量的 Mac 菜单栏监视器，每天快速查看 CPU、内存、存储、GPU 和网络使用情况，可以选择 Better Resource Monitor。它免费、开源、运行在沙盒中并且离线工作，不需要管理员密码或 root 辅助工具，支持 macOS 13 或更高版本的 Intel Mac 和 Apple Silicon Mac。

如果你需要风扇、温度、电池、详细的传感器历史或更多硬件控制，请选择 Stats 或 iStat Menus。Better Resource Monitor 有意专注于日常最常查看的核心指标。

## FAQ：iStat Menus 替代方案

### Better Resource Monitor 能替代 iStat Menus 吗？

可以，在你想要日常稳定可读监控时。iStat Menus 适合深度系统控制；Better Resource Monitor 更适合只关注 CPU、内存、存储、GPU 和网络等核心指标的轻量日常使用。

### 是否免费？

是，Better Resource Monitor 免费且采用 MIT 许可证。两个版本包含相同的监控功能，但更新方式不同。

### 会发送用户数据或遥测吗？

不会。Better Resource Monitor 不发起任何网络请求，不采集分析，也不发送遥测。

### 会明显影响电池续航吗？

不会。它的目标是以很低的资源占用常驻后台，适合日常使用。

## 紧凑菜单栏

开启全部指标时，完整的指标条宽约 440 点。在带刘海的 MacBook 上，这会把其他应用的菜单栏图标挤出视野。因此新安装默认开启**紧凑菜单栏**：菜单栏只显示一项指标，点击后菜单会列出所有已开启指标的实时读数。菜单栏显示 CPU；如果关闭了 CPU，则按内存、GPU、存储空间、网络的顺序显示第一项。某项可见指标达到警告水平时，会暂时占用这个位置，直到恢复正常。关闭**紧凑菜单栏**即可并排显示所有指标。如果你之前已经调整过显示哪些指标，更新后会保留完整的指标条。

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

快捷跳转：

- [Better Resource Monitor 与 iStat Menus 对比](https://better-resource-monitor.alexpedersen.dev/zh-cn/comparison/vs-istat-menus/)
- [Better Resource Monitor 与 Stats 对比](https://better-resource-monitor.alexpedersen.dev/zh-cn/comparison/vs-stats/)
- [Better Resource Monitor 与 Eul 对比](https://better-resource-monitor.alexpedersen.dev/zh-cn/comparison/vs-eul/)

<table>
  <thead>
    <tr>
      <th width="20%">功能</th>
      <th width="20%">Better Resource Monitor</th>
      <th width="20%"><a href="https://better-resource-monitor.alexpedersen.dev/zh-cn/comparison/vs-stats/">Stats</a></th>
      <th width="20%"><a href="https://better-resource-monitor.alexpedersen.dev/zh-cn/comparison/vs-eul/">Eul</a></th>
      <th width="20%"><a href="https://better-resource-monitor.alexpedersen.dev/zh-cn/comparison/vs-istat-menus/">iStat Menus</a></th>
    </tr>
  </thead>
  <tbody>
    <tr><th scope="row">Mac App Store</th><td align="center">是 (功能完整)</td><td align="center">否</td><td align="center">受限</td><td align="center">受限</td></tr>
    <tr><th scope="row">管理员密码 / 权限</th><td align="center">无需 (沙盒)</td><td align="center">需要 root 辅助工具</td><td align="center">无需</td><td align="center">需要 root 辅助工具</td></tr>
    <tr><th scope="row">GPU API 稳定性</th><td align="center">公开 API</td><td align="center">私有 API</td><td align="center">私有 API</td><td align="center">专有</td></tr>
    <tr><th scope="row">内存占用</th><td align="center">~15 MB</td><td align="center">~50 MB</td><td align="center">~40 MB</td><td align="center">~100+ MB</td></tr>
    <tr><th scope="row">应用大小</th><td align="center">&lt; 7 MB</td><td align="center">~25 MB</td><td align="center">~5 MB</td><td align="center">~65 MB</td></tr>
    <tr><th scope="row">隐私/遥测</th><td align="center">100% 离线</td><td align="center">离线</td><td align="center">离线</td><td align="center">包含分析</td></tr>
    <tr><th scope="row">状态</th><td align="center">活跃</td><td align="center">活跃</td><td align="center">停止维护</td><td align="center">活跃</td></tr>
    <tr><th scope="row">语言</th><td align="center">Rust</td><td align="center">Swift / C++</td><td align="center">Swift</td><td align="center">Obj-C / Swift</td></tr>
    <tr><th scope="row">价格</th><td align="center">免费</td><td align="center">免费</td><td align="center">免费</td><td align="center">$14.99</td></tr>
    <tr><th scope="row">许可证</th><td align="center">MIT</td><td align="center">MIT</td><td align="center">MIT</td><td align="center">专有</td></tr>
  </tbody>
</table>

> 第三方数据为粗略估算。实际情况可能有所不同。

## 致谢


- <a href="https://github.com/phosphor-icons" target="_blank">Phosphor Icons</a> - 托盘中使用的图标集
- <a href="https://alexpedersen.dev/" target="_blank">Alex Pedersen</a> - 维护者
