cask "better-resource-monitor" do
  version "1.1.12"
  sha256 "c662c3b5befe32d270ea7cce57ed7f76eb18831a8d99220e2098f16ed5924479"

  url "https://github.com/alexx855/better-resource-monitor/releases/download/v#{version}/Better-Resource-Monitor-#{version}-macOS-universal.zip"
  name "Better Resource Monitor"
  desc "Menu bar system resource monitor"
  homepage "https://github.com/alexx855/better-resource-monitor"

  livecheck do
    url :url
    strategy :github_latest
  end

  depends_on macos: :ventura

  app "Better Resource Monitor.app"

  zap trash: [
    "~/Library/Application Support/dev.alexpedersen.better-resource-monitor",
    "~/Library/Caches/dev.alexpedersen.better-resource-monitor",
    "~/Library/Preferences/dev.alexpedersen.better-resource-monitor.plist",
    "~/Library/WebKit/dev.alexpedersen.better-resource-monitor",
  ]
end
