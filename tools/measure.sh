#!/bin/zsh
# tools/measure.sh <scenesURL> [scene ...]   one JSON line per scene: memory, CPU, GPU in headless Chrome at 1920x1080, live mode
cd "${0:A:h}"; URL=$1; shift
ALL=(taj-mahal great-wall petra colosseum chichen-itza machu-picchu christ-the-redeemer venice ha-long-bay yosemite angkor-wat koi-pond lighthouse-storm)
LIST=("$@"); (( $#LIST )) || LIST=($ALL)
for s in $LIST; do W=1920 H=1080 NAME=$s node cdp.js "$URL/$s/scene.html?mode=live&audio=0&hour=${HOUR:-15}$EXTRA" measure-chrome.js | grep "^{"; done
