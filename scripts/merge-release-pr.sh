#!/usr/bin/env bash
# Shared gate for the version bump and the post-publication cask PR.
set -euo pipefail
RELEASE_BRANCH="$1"
PR_NUMBER="$2"
PR_HEAD_SHA="$3"
TITLE="$4"
BODY="$5"
if [[ "$(git rev-parse HEAD)" != "$PR_HEAD_SHA" ]]; then
  echo "Error: checkout does not match the release PR head." >&2
  exit 1
fi
ci_run_id="$(gh api \
  --method POST \
  "repos/${GITHUB_REPOSITORY}/actions/workflows/ci.yml/dispatches" \
  -H "Accept: application/vnd.github+json" \
  -H "X-GitHub-Api-Version: 2026-03-10" \
  -f "ref=$RELEASE_BRANCH" \
  --jq '.workflow_run_id')"
case "$ci_run_id" in
  ''|*[!0-9]*)
    echo "Error: CI dispatch did not return a numeric run ID" >&2
    exit 1
    ;;
esac

gh run watch "$ci_run_id" --exit-status

MERGE_STATE=""
for _ in {1..180}; do
  MERGE_STATE="$(gh pr view "$PR_NUMBER" --json mergeStateStatus -q '.mergeStateStatus')"
  if [ "$MERGE_STATE" = "CLEAN" ]; then
    break
  fi
  sleep 5
done

if [ "$MERGE_STATE" != "CLEAN" ]; then
  echo "Error: release PR #$PR_NUMBER did not become mergeable after CI passed."
  gh pr checks "$PR_NUMBER" || true
  exit 1
fi

gh pr merge "$PR_NUMBER" \
  --match-head-commit "$PR_HEAD_SHA" \
  --squash \
  --delete-branch \
  --subject "$TITLE" \
  --body "$BODY"
