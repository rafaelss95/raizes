#!/usr/bin/env bash
# Temporary: runs on GitHub Actions. Opens the sealed bundle, lets git-crypt
# encrypt the files, checks every protected file, and pushes one commit.
# Every command that could print a file is silenced.
set -euo pipefail
umask 077

BUNDLE=.transfer/bundle.bin
GIT_CRYPT_ADDRESS=https://github.com/AGWA/git-crypt/releases/download/0.8.0/git-crypt-0.8.0-linux-x86_64
GIT_CRYPT_DIGEST=522683f89693ad2da1f3fa7e1076f5e8934619a55ff2e1246866eeb2ad587b0c
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

fail() {
  echo "::error::$1"
  exit 1
}

PUBLIC=$(node .transfer/box.mjs public) || fail "could not derive the transfer key"
echo "transfer public key: $PUBLIC"
echo "::notice title=transfer-public-key::$PUBLIC"

if [ ! -f "$BUNDLE" ]; then
  echo "no bundle, nothing else to do"
  exit 0
fi

if ! command -v git-crypt >/dev/null 2>&1; then
  mkdir -p "$WORK/bin"
  curl -fsSL -o "$WORK/bin/git-crypt" "$GIT_CRYPT_ADDRESS" || fail "git-crypt download failed"
  echo "$GIT_CRYPT_DIGEST  $WORK/bin/git-crypt" | sha256sum -c --status || fail "git-crypt digest is wrong"
  chmod 700 "$WORK/bin/git-crypt"
  PATH="$WORK/bin:$PATH"
fi

printf '%s' "$GIT_CRYPT_KEY" | base64 -d >"$WORK/key" 2>/dev/null || fail "the key is not base64"
git-crypt unlock "$WORK/key" >/dev/null 2>&1 || fail "git-crypt unlock failed"
rm -f "$WORK/key"

node .transfer/box.mjs open "$BUNDLE" "$WORK/bundle.tar.gz" 2>/dev/null || fail "the bundle did not open"
mkdir "$WORK/files"
tar -xzf "$WORK/bundle.tar.gz" -C "$WORK/files" --no-same-owner --no-same-permissions >/dev/null 2>&1 || fail "the bundle is not an archive"
rm -f "$WORK/bundle.tar.gz"

COUNT=0
: >"$WORK/list"
while IFS= read -r -d '' FILE; do
  PATH_IN_REPO=${FILE#"$WORK/files/"}
  case "$PATH_IN_REPO" in
    data/* | source/client/public/documents/* | source/client/public/index.html) ;;
    *) fail "the bundle has a path outside the protected folders" ;;
  esac
  [ -L "$FILE" ] && fail "the bundle has a link"
  FILTER=$(git check-attr filter -- "$PATH_IN_REPO" | sed 's/.*: filter: //')
  [ "$FILTER" = "git-crypt" ] || fail "a bundle path is not marked for git-crypt"
  mkdir -p "$(dirname "$PATH_IN_REPO")"
  cp "$FILE" "$PATH_IN_REPO"
  printf '%s  %s\n' "$(sha256sum <"$FILE" | cut -d' ' -f1)" "$PATH_IN_REPO" >>"$WORK/list"
  git add -- "$PATH_IN_REPO" >/dev/null 2>&1 || fail "git add failed"
  COUNT=$((COUNT + 1))
done < <(find "$WORK/files" -mindepth 1 \( -type f -o -type l \) -print0 | LC_ALL=C sort -z)
[ "$COUNT" -gt 0 ] || fail "the bundle is empty"
DIGEST=$(LC_ALL=C sort -k2 "$WORK/list" | sha256sum | cut -d' ' -f1)

git rm -q --cached -- "$BUNDLE" >/dev/null 2>&1 || fail "could not drop the bundle"
rm -f "$BUNDLE"
git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
  commit -q -m "feat: add encrypted files" >/dev/null 2>&1 || fail "commit failed"

# Every protected file of the commit must start with the git-crypt header.
CHECKED=0
while IFS= read -r -d '' TRACKED; do
  FILTER=$(git check-attr filter -- "$TRACKED" | sed 's/.*: filter: //')
  [ "$FILTER" = "git-crypt" ] || continue
  git cat-file blob "HEAD:$TRACKED" >"$WORK/blob" 2>/dev/null || fail "could not read a committed file"
  HEADER=$(od -An -tx1 -N10 "$WORK/blob" | tr -d ' \n')
  rm -f "$WORK/blob"
  [ "$HEADER" = "00474954435259505400" ] || fail "a protected file is not encrypted, nothing was pushed"
  CHECKED=$((CHECKED + 1))
done < <(git ls-files -z)
[ "$CHECKED" -ge "$COUNT" ] || fail "fewer encrypted files than expected, nothing was pushed"
[ -z "$(git status --porcelain 2>/dev/null)" ] || fail "the work tree differs from the commit, nothing was pushed"

git push -q origin "HEAD:$GITHUB_REF_NAME" >/dev/null 2>&1 || fail "push failed"
echo "files: $COUNT, encrypted and checked: $CHECKED"
echo "bundle digest: $DIGEST"
echo "::notice title=transfer-result::files $COUNT, checked $CHECKED, digest $DIGEST"
