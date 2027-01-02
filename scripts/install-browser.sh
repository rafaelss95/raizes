#!/usr/bin/env bash
set -euo pipefail

suite="$1"
if [ "$suite" = safari ]; then
  wanted=(--with-deps webkit)
else
  wanted=(--only-shell chromium)
fi

for seconds in 120 240; do
  if timeout "$seconds" pnpm exec playwright install "${wanted[@]}"; then
    exit 0
  fi
  printf 'The browser did not arrive in %s seconds, so the next try leaves the Azure packages\n' "$seconds" >&2
  sudo pkill apt-get || true
  sudo sed --in-place '/azure/d' /etc/apt/apt-mirrors.txt
done
exit 1
