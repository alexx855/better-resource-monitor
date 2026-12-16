cask "better-resource-monitor" do
  version "1.1.11"
  sha256 "94897b157ef55f16d4799686a6d92820b918a9cae7e6113d012ea3eb69488ec8"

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
