#!/usr/bin/env bash
set -euo pipefail

suite="$1"
shift
chromium=(--project=phone --project=desktop --project=night)
heavy='keeps the motion|3d'
pictures='keeps the screen'

case "$suite" in
  motions) chosen=("${chromium[@]}" --grep "$heavy") ;;
  pictures) chosen=("${chromium[@]}" --grep "$pictures" --grep-invert "$heavy") ;;
  safari) chosen=(--project=safari) ;;
  visits) chosen=("${chromium[@]}" --grep-invert "$heavy|$pictures") ;;
  *)
    printf 'There is no suite of screens named %s\n' "$suite" >&2
    exit 1
    ;;
esac
pnpm exec playwright test "${chosen[@]}" "$@"
