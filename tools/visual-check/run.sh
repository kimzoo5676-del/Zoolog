#!/usr/bin/env bash
# 리팩토링 전후 화면 비교 (README.md 참고)
# 사용: bash run.sh base   — 지금 코드를 기준으로 캡처 (리팩토링 전에 한 번)
#       bash run.sh <이름> — 지금 코드를 캡처해 기준(base)과 비교
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
FRONT="$HERE/../../frontend"
OUT="$HERE/out"
NAME="${1:?이름을 주세요 (base 또는 비교할 이름)}"
mkdir -p "$OUT"
(cd "$FRONT" && npm run build >/dev/null 2>&1)
rm -rf "$OUT/build-$NAME" && cp -r "$FRONT/build/client" "$OUT/build-$NAME"
node "$HERE/serve.mjs" "$OUT/build-$NAME" 4174 & SP=$!
trap 'kill $SP' EXIT
sleep 0.5
rm -rf "$OUT/$NAME"
(cd "$HERE" && BASE=http://localhost:4174 node check.mjs "$OUT/$NAME")
[ "$NAME" = base ] || node "$HERE/diff.mjs" "$OUT/base" "$OUT/$NAME"
