"""Check an entitlement plist from a source file or a signed app on stdin."""

import plistlib
import sys

entitlements = plistlib.loads(sys.stdin.buffer.read())
if not isinstance(entitlements, dict):
    raise SystemExit("Expected an entitlement dictionary")
if entitlements.get("com.apple.security.app-sandbox") is not True:
    raise SystemExit("Expected com.apple.security.app-sandbox=true")

for key in ("com.apple.security.network.client", "com.apple.security.network.server"):
    if key in entitlements:
        raise SystemExit(f"Unexpected network entitlement: {key}")
