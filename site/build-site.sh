#!/bin/zsh
# Assembles the website into site/dist: the page, a copy of every scene (for the live previews) and the downloads.
# Deploy with:  npx wrangler pages deploy site/dist --project-name wonders-wallpaper
set -euo pipefail
cd "${0:A:h}/.."
VERSION=$(sed -n 's/^VERSION="\(.*\)"/\1/p' build.sh)
OUT=site/dist
rm -rf "$OUT"; mkdir -p "$OUT/download"
cp site/src/index.html "$OUT/index.html"
cp -R Scenes "$OUT/scenes"
cp -R site/src/stills "$OUT/stills"
find "$OUT/scenes" -name '.DS_Store' -delete
cp "build/Wonders Wallpaper.dmg" "$OUT/download/Wonders-Wallpaper-mac.dmg"
cp "build/windows/Wonders-Wallpaper-windows.zip" "$OUT/download/Wonders-Wallpaper-windows.zip"
WMB=$(( ( $(stat -f%z "$OUT/download/Wonders-Wallpaper-windows.zip") + 524288 ) / 1048576 ))
MB=$(( ( $(stat -f%z "$OUT/download/Wonders-Wallpaper-mac.dmg") + 524288 ) / 1048576 ))
sed -i '' -e "s/Version [0-9.]*, disk image, [0-9]* MB/Version $VERSION, disk image, $MB MB/" -e "s/Version [0-9.]*, zip file, [0-9]* MB/Version $VERSION, zip file, $WMB MB/" -e "s#<span id=\"ver\">[0-9.]*</span>#<span id=\"ver\">$VERSION</span>#" "$OUT/index.html"
# downloads are served as files, never cached stale
cat > "$OUT/_headers" <<EOF
/download/*
  Content-Disposition: attachment
  Cache-Control: no-cache
EOF
echo "Site built in $PWD/$OUT ($(du -sh $OUT | cut -f1))"
