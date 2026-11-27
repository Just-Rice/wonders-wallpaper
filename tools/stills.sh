#!/bin/zsh
# tools/stills.sh <scenesURL> <outdir> [scene ...]
# Renders each scene at its golden hour, noon and night (still mode) in headless Chrome: <outdir>/<scene>-<golden|noon|night>.png
# EXTRA is appended to every scene URL (e.g. EXTRA='&season=winter'). NAMED=1 asks for the named times instead of clock
# hours (golden, noon, night), which follow each season's own sun in scenes that have seasons.
cd "${0:A:h}"; URL=$1; OUT=$2; shift 2; mkdir -p "$OUT"
typeset -A G; G=(taj-mahal 17.3 great-wall 16.4 petra 17.9 colosseum 17.3 chichen-itza 17.3 machu-picchu 17.0 christ-the-redeemer 17.2
  venice 17.3 ha-long-bay 17.2 yosemite 17.2 angkor-wat 17.3 koi-pond 17.2 lighthouse-storm 17.3)
LIST=(${@:-${(k)G}})
for s in $LIST; do for t in golden:${G[$s]} noon:12.5 night:22; do n=${t%%:*}; h=${t##*:}; [ -n "$NAMED" ] && h=$n
  OUT=$OUT/$s-$n.png node cdp.js "$URL/$s/scene.html?mode=still&audio=0&speed=0.0001&hour=$h$EXTRA" still.js | grep -v "^LOG\|^CON" ; done; done
