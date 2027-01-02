#!/usr/bin/env bash
set -euo pipefail

count='[.. | .tests? | arrays | length] | add'
listed="$(mktemp)"
PLAYWRIGHT_JSON_OUTPUT_NAME="$listed" pnpm exec playwright test --list --reporter json > /dev/null
expected="$(jq "$count" "$listed")"
compared="$(jq "$count" "$PLAYWRIGHT_JSON_OUTPUT_NAME")"
printf 'The parts compared %s of %s tests\n' "$compared" "$expected"
[ "$compared" = "$expected" ]
