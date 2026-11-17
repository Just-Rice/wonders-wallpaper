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
# what the apps check for updates: the newest version, where to get it and its SHA-256 (notes from site/notes.txt)
python3 - "$OUT" "$VERSION" <<'PY'
import hashlib,json,os,sys,datetime
out,ver=sys.argv[1],sys.argv[2]
def f(name):
    p=os.path.join(out,'download',name);h=hashlib.sha256(open(p,'rb').read()).hexdigest()
    return {'url':'https://wonders-wallpaper.pages.dev/download/'+name,'sha256':h,'size':os.path.getsize(p)}
notes=open('site/notes.txt').read().strip() if os.path.exists('site/notes.txt') else ''
json.dump({'version':ver,'date':datetime.date.today().isoformat(),'notes':notes,
           'mac':f('Wonders-Wallpaper-mac.dmg'),'windows':f('Wonders-Wallpaper-windows.zip')},open(os.path.join(out,'update.json'),'w'),indent=1)
PY
# downloads and the update file are never served stale
cat > "$OUT/_headers" <<EOF
/download/*
  Content-Disposition: attachment
  Cache-Control: no-cache
/update.json
  Cache-Control: no-cache
  Access-Control-Allow-Origin: *
EOF
echo "Site built in $PWD/$OUT ($(du -sh $OUT | cut -f1))"
