#!/usr/bin/env bash
# Pretendard(OFL) 폰트를 npm 레지스트리에서 받아 renderer/fonts 에 둔다. 한 번만 실행.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
[ -f "$DIR/fonts/Pretendard-ExtraBold.otf" ] && { echo "fonts already present"; exit 0; }
TMP="$(mktemp -d)"
( cd "$TMP" && npm pack pretendard@1.3.9 >/dev/null 2>&1 && tar xzf pretendard-*.tgz )
mkdir -p "$DIR/fonts"
cp "$TMP"/package/dist/public/static/Pretendard-{Medium,Bold,ExtraBold}.otf "$DIR/fonts/"
rm -rf "$TMP"
echo "fonts installed -> $DIR/fonts"
