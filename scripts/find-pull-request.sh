#!/usr/bin/env bash
set -euo pipefail

owner="${GITHUB_REPOSITORY%%/*}"
number="$(gh api "repos/$GITHUB_REPOSITORY/pulls?state=open&head=$owner:$GITHUB_REF_NAME" --jq '.[0].number // empty')"
printf 'pull-request=%s\n' "$number" >> "$GITHUB_OUTPUT"
