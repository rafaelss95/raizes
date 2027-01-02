#!/usr/bin/env bash
set -euo pipefail

repository="$GITHUB_REPOSITORY"
mark='<!-- screens-report -->'
comment="$REPORT_FOLDER/README.md"

work="$(mktemp -d)"
cp -r "$REPORT_FOLDER/." "$work/"
git -C "$work" init --quiet
git -C "$work" add --all
git -C "$work" \
  -c user.name='github-actions[bot]' \
  -c user.email='41898283+github-actions[bot]@users.noreply.github.com' \
  commit --quiet --message 'test: show the screens that changed'
git -C "$work" \
  -c "http.extraheader=AUTHORIZATION: basic $(printf 'x-access-token:%s' "$GH_TOKEN" | base64 --wrap=0)" \
  push --quiet --force "https://github.com/$repository.git" "HEAD:$REPORT_REFERENCE"

pictures="https://raw.githubusercontent.com/$repository/$(git -C "$work" rev-parse HEAD)"
sed --in-place "s|PICTURES_ADDRESS|$pictures|g" "$comment"

known="$(gh api "repos/$repository/issues/$PULL_REQUEST/comments?per_page=100" \
  --jq "[.[] | select(.body | startswith(\"$mark\"))][0].id // empty")"
if [ -n "$known" ]; then
  gh api --method PATCH "repos/$repository/issues/comments/$known" --field "body=@$comment" > /dev/null
else
  gh api --method POST "repos/$repository/issues/$PULL_REQUEST/comments" --field "body=@$comment" > /dev/null
fi
