"""Check the app release version across the four files updated by release.yml."""

import json
import tomllib
from pathlib import Path

root = Path(__file__).resolve().parents[1]
tauri = root / "src-tauri"
version = json.loads((tauri / "tauri.conf.json").read_text())["version"]
manifest = tomllib.loads((tauri / "Cargo.toml").read_text())["package"]
packages = tomllib.loads((tauri / "Cargo.lock").read_text())["package"]
locked_versions = [
    package["version"]
    for package in packages
    if package["name"] == manifest["name"] and "source" not in package
]

for path, versions in (
    ("package.json", [json.loads((root / "package.json").read_text())["version"]]),
    ("src-tauri/Cargo.toml", [manifest["version"]]),
    ("src-tauri/Cargo.lock", locked_versions),
):
    if versions != [version]:
        raise SystemExit(f"{path}: expected Tauri release version {version}, got {versions}")
print(f"Release versions match ({version})")
