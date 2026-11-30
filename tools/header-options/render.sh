#!/bin/sh
# Genera los PNG de assets/header-options con Chrome sin pantalla (sin dependencias). Uso: sh tools/header-options/render.sh
D="$(cd "$(dirname "$0")/../.." && pwd)"; OUT="$D/assets/header-options"; mkdir -p "$OUT"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
shot() { "$CH" --headless=new --user-data-dir=/private/tmp/claude-501/hdr-chrome-prof --no-first-run --disable-gpu --hide-scrollbars --allow-file-access-from-files --virtual-time-budget=4000 \
  --force-device-scale-factor=1 --window-size="$2" --screenshot="$OUT/$1" "file://$D/tools/header-options/index.html?$3" >/dev/null 2>&1; }
for o in A B C D E cur; do
  n=$o; [ $o = cur ] && n=0-actual
  shot "$n-x1.png" 402,300 "o=$o&static=1"
  shot "$n-x2.png" 804,600 "o=$o&static=1&scale=2"
done
shot hoja-de-contacto.png 1700,760 "o=sheet&static=1"
