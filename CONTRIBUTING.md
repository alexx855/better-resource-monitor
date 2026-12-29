# Contributing to Better Resource Monitor

## Development

Install [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/)
and pnpm, then run from the repository root:

```sh
pnpm install
pnpm dev
pnpm build
```

Use `pnpm dev` for local testing. Installed macOS releases must be built through
the distribution workflows and run from `/Applications/Better Resource Monitor.app`.

See [www/README.md](www/README.md) for website development.

## Validation

For app changes, run from `src-tauri/`:

```sh
cargo fmt --check
cargo test
cargo clippy -- -D warnings
```

For website changes, run `pnpm check:www` and `pnpm build:www` from the root.
For JavaScript, TypeScript, website, or tooling script changes, also run `pnpm dlx knip`
from the root. Adding Knip config files, `package.json#knip` blocks, or any ignore/exclude
rules is forbidden (enforced by `scripts/knip-policy.test.mjs`) — delete unused files,
scripts, exports, or dependencies instead of suppressing findings.
[CI](.github/workflows/ci.yml) defines the complete checks.

## Coordinated macOS releases

Starting with 1.1.13, update the localized What’s New text in
`scripts/whats-new.json` when preparing a release. Run [Release](.github/workflows/release.yml)
from `main` and select patch, minor or major. The previous version must be
live in both stores and match the Homebrew cask. CI checks the bump PR before
merging. Both distributions use the merge commit. Approve the protected
`testflight` signing job in Actions when prompted.

Release stages the notarized ZIP and DMG in a GitHub draft, verifies their
digests and the processed TestFlight build, then submits the macOS version
to App Review with automatic release. The App Store Connect key needs
permission to manage versions and submit for review. Existing descriptions,
screenshots and links carry over. Only What’s New is updated.

[Publish after App Review](.github/workflows/publish.yml) checks every 30 minutes.
It requires the selected Apple build, automatic release, Ready for Distribution
and the same public version in Spain and the US. Publishing the draft creates
the final tag. The workflow verifies the tag, downloads the public ZIP, checks
its SHA-256, merges the cask PR after CI and verifies the merged cask.

- Run Publish manually with `audit_only` enabled to check Apple, GitHub and
  the Homebrew cask without publishing. Only a synchronized release passes
  (exit 0). A pending step exits 2. A mismatch or failed check exits 1.
  Disable it to retry the gate immediately. Actions reports failures for
  rejected builds, mismatches and failed jobs. Enable workflow failure
  notifications for this repository.
- For a metadata rejection, correct the listing and resubmit the same build
  in App Store Connect. Keep the GitHub draft intact.
- For code changes after rejection, merge the fix and choose `rebuild` in
  Release. This replaces the unpublished draft’s artifacts and uploads a new
  Apple build for the same version. Never move a public tag.
- For a transient failure, rerun failed jobs. If the bump merged but the
  draft was never prepared, choose `rebuild`. Check App Store Connect
  before retrying an interrupted submission.

Standalone TestFlight tests still use `gh workflow run testflight.yml --ref main -f source_ref=main`.
The source may be `main`, a `v*` tag or `refs/pull/<number>/head`.
Standalone builds never submit to review. Pull requests do not trigger uploads.

## Pull requests

Keep changes focused. Explain the problem, the change, and how you checked it.

- Regenerate affected screenshots with `pnpm build:screenshots` and include
  the resulting diff or before/after images. Generate tray art from the app
  renderer, as that command does.
- Update matching localized content when product claims change.
  Root `README*.md` files also supply the website home page body.
- App Store uploads go through the [TestFlight workflow](.github/workflows/testflight.yml).
  The [release workflow](.github/workflows/release.yml) handles releases.

## Questions and reports

Use [Discussions](https://github.com/alexx855/better-resource-monitor/discussions)
for questions and proposals, and
[Issues](https://github.com/alexx855/better-resource-monitor/issues)
for bugs and agreed work. Bug reports should include the macOS version, chip,
steps to reproduce, and expected versus actual behavior.

Report vulnerabilities as described in [SECURITY.md](SECURITY.md).
