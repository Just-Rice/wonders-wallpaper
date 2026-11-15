#!/bin/zsh
# Builds the Windows version on this Mac and packs it as build/windows/Wonders-Wallpaper-windows.zip
# Needs the .NET SDK in ~/.dotnet (installed with Microsoft's dotnet-install.sh, no admin rights).
set -euo pipefail
cd "${0:A:h}"
export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
DOTNET="$HOME/.dotnet/dotnet"
ROOT="${0:A:h:h}"

# the program icon, made from the Mac app's icon (PNG images inside an .ico)
if [[ ! -f app.ico ]]; then
  T=$(mktemp -d)
  for s in 16 24 32 48 64 128 256; do sips -z $s $s "$ROOT/icon/icon-1024.png" --out "$T/$s.png" >/dev/null; done
  python3 - "$T" <<'EOF'
import struct,sys,os
d=sys.argv[1];sizes=[16,24,32,48,64,128,256];imgs=[open(os.path.join(d,'%d.png'%s),'rb').read() for s in sizes]
off=6+16*len(sizes);head=struct.pack('<HHH',0,1,len(sizes));ents=b'';data=b''
for s,b in zip(sizes,imgs):
    ents+=struct.pack('<BBBBHHII',s%256,s%256,0,0,1,32,len(b),off+len(data));data+=b
open('app.ico','wb').write(head+ents+data)
EOF
  rm -rf "$T"
fi

"$DOTNET" build -c Release -nologo -v quiet
OUT="$ROOT/build/windows"
PKG="$OUT/Wonders Wallpaper"
rm -rf "$OUT"; mkdir -p "$PKG"
cp -R bin/Release/net48/. "$PKG/"
rm -f "$PKG"/*.pdb
cp -R "$ROOT/Scenes" "$PKG/Scenes"
find "$PKG" -name '.DS_Store' -delete
cp README-windows.txt "$PKG/Read me first.txt"
(cd "$OUT" && python3 - <<'EOF'
import os,zipfile
with zipfile.ZipFile('Wonders-Wallpaper-windows.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for root,_,files in os.walk('Wonders Wallpaper'):
        for f in sorted(files):
            p=os.path.join(root,f);z.write(p,p.replace(os.sep,'/'))
EOF
)
echo "Built: $OUT/Wonders-Wallpaper-windows.zip ($(du -h "$OUT/Wonders-Wallpaper-windows.zip" | cut -f1))"
