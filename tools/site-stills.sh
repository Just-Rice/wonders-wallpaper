#!/bin/zsh
# tools/site-stills.sh <scenesURL> [scene ...]
# The website's stills: each scene at golden hour in each season, 1600x900, into site/src/stills/<scene>-<season>.jpg
# (named time "golden", so each season's own golden hour). Summer is also saved as <scene>.jpg, the page's first picture.
cd "${0:A:h}"; URL=$1; shift
ALL=(taj-mahal great-wall petra colosseum chichen-itza machu-picchu christ-the-redeemer venice ha-long-bay yosemite angkor-wat koi-pond lighthouse-storm)
LIST=("$@"); (( $#LIST )) || LIST=($ALL)
DST=../site/src/stills; TMP=$(mktemp -d)
for s in $LIST; do for se in spring summer autumn winter; do
  OUT=$TMP/$s-$se.png node cdp.js "$URL/$s/scene.html?mode=still&audio=0&hour=golden&season=$se" still.js | grep -v "^LOG\|^CON"
  sips -s format jpeg -s formatOptions 80 $TMP/$s-$se.png --out $DST/$s-$se.jpg >/dev/null
  [ $se = summer ] && cp $DST/$s-$se.jpg $DST/$s.jpg
done; done
rm -r "$TMP"
