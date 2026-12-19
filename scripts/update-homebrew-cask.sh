#!/usr/bin/env bash
# Called after Apple and the public GitHub release agree.
set -euo pipefail

cask=Casks/better-resource-monitor.rb
version="$(jq -er '.version' src-tauri/tauri.conf.json)"
if [[ "$RELEASE_TAG" != "v$version" ]]; then
  echo "Skipping Homebrew for $RELEASE_TAG (main is v$version)."
  exit 0
fi
[[ "$RELEASE_TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ "$ZIP_SHA256" =~ ^[0-9a-f]{64}$ ]]

# Compare the build artifact, the GitHub asset digest and the actual download.
zip="Better-Resource-Monitor-$version-macOS-universal.zip"
gh release view "$RELEASE_TAG" --json tagName,isDraft,isPrerelease,assets |
  jq -e --arg tag "$RELEASE_TAG" --arg zip "$zip" --arg digest "sha256:$ZIP_SHA256" '
    .tagName == $tag and .isDraft == false and .isPrerelease == false and
    ([.assets[] | select(.name == $zip and .state == "uploaded") | .digest] == [$digest])
  ' >/dev/null
published="$(gh release download "$RELEASE_TAG" --pattern "$zip" --output - | shasum -a 256 | cut -d' ' -f1)"
if [[ "$published" != "$ZIP_SHA256" ]]; then
  echo "Published ZIP differs from the uploaded artifact." >&2
  exit 1
fi

current="$(sed -nE 's/^  version "([0-9]+\.[0-9]+\.[0-9]+)"$/\1/p' "$cask")"
if [[ -z "$current" || "$(printf '%s\n' "$current" "$version" | sort -V | tail -1)" != "$version" ]]; then
  echo "Refusing an unrecognized cask or downgrade from $current to $version." >&2
  exit 1
fi
grep -Eq '^  sha256 "[0-9a-f]{64}"$' "$cask"
next="$(mktemp)"
trap 'rm "$next"' EXIT
sed -E "s/^  version .*/  version \"$version\"/; s/^  sha256 .*/  sha256 \"$ZIP_SHA256\"/" "$cask" > "$next"
if cmp -s "$cask" "$next"; then
  echo "Homebrew already matches $RELEASE_TAG."
  exit 0
fi

branch="chore/homebrew-$RELEASE_TAG"
git config user.name "github-actions[bot]"
git config user.email "github-actions[bot]@users.noreply.github.com"
git switch -c "$branch"
# Resume an interrupted push/PR or refresh a republished ZIP without force-pushing.
if git show-ref --verify --quiet "refs/remotes/origin/$branch"; then
  git diff --quiet "HEAD...origin/$branch" -- . ":(exclude)$cask"
  git merge --no-edit "origin/$branch"
fi

cp "$next" "$cask"
title="chore(homebrew): update cask to $RELEASE_TAG"
if ! git diff --quiet -- "$cask"; then
  git commit -m "$title" -- "$cask"
fi
git diff --quiet origin/main HEAD -- . ":(exclude)$cask"
cmp "$next" "$cask"
git push origin "$branch"
body="The public ZIP matched the signed artifact and GitHub SHA-256 digest."
existing="$(gh pr list --head "$branch" --base main --state open --json url --jq '.[0].url // empty')"
if [[ -z "$existing" ]]; then
  gh pr create --draft --base main --head "$branch" --title "$title" --body "$body"
fi
pr="$(gh pr view "$branch" --json number,headRefOid,isDraft)"
number="$(jq -er .number <<< "$pr")"
head="$(jq -er .headRefOid <<< "$pr")"
[[ "$head" == "$(git rev-parse HEAD)" ]]
if [[ "$(jq -r .isDraft <<< "$pr")" == true ]]; then
  gh pr ready "$number"
fi
bash scripts/merge-release-pr.sh "$branch" "$number" "$head" "$title" "$body"
git fetch origin main
git show "origin/main:$cask" | cmp "$next" -
