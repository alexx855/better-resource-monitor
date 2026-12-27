---
title: "Privacy Policy | Better Resource Monitor"
description: "Read how Better Resource Monitor handles privacy: no personal data collection, no analytics, no telemetry, and local-only system monitoring."
ogImage: "/images/og-privacy-en.png"
---

# Privacy Policy

**Last updated: October 30, 2026**

## Overview

Better Resource Monitor ("the App") is a desktop application that displays system resource information in your menu bar. This privacy policy explains how we handle your data.

## Data Collection

**We do not collect any personal data.**

The App operates entirely locally on your device. All system information (CPU usage, memory usage, available disk space, network activity, GPU stats) is:
- Read directly from your operating system
- Displayed only on your local screen
- Never transmitted to any external servers
- Never stored in any external database

The menu bar shows available space on the selected local volume. The App reads this value and the volume’s total capacity from the operating system. By default, it monitors the volume containing your home folder. To offer disk choices, the App reads the names, mount points, and capacity of eligible mounted local volumes, including external disks. Your chosen mount point is saved locally as a preference. The App does not read file names or file contents.

## Data Storage

The App stores your preferences (such as which metrics to display and appearance settings) locally on your device using your operating system's standard configuration storage.

On macOS, the App also appends timestamped diagnostic entries to local `autostart.log` files in Library log directories, including app-container locations, to help troubleshoot startup, launch at login, and menu bar operation. These logs can include the App version and build commit identifier, login-item registration status, selected settings, startup and tray events, error messages, and local file paths (such as executable, App Store receipt, and process-lock paths). Preferences and diagnostic logs remain on your device; the App does not transmit them.

## Third-Party Services

The App does not:
- Use analytics services
- Include advertising
- Connect to external APIs
- Share data with third parties

## Network Access

The App monitors your network activity to display upload/download speeds. It does not:
- Make any outbound network requests
- Send any data over the internet
- Access your network traffic content

## Open Source

Better Resource Monitor is open source software. You can review the complete source code at [GitHub](https://github.com/alexx855/better-resource-monitor) to verify these privacy practices.

## Changes to This Policy

If we make changes to this privacy policy, we will update the "Last updated" date above.

## Contact

If you have questions about this privacy policy, please open an issue on our [GitHub repository](https://github.com/alexx855/better-resource-monitor/issues).
