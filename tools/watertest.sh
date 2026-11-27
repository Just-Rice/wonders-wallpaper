#!/bin/zsh
# tools/watertest.sh <scene> <season>
# Checks that no block face lies in the water's plane: draws the water in solid magenta (in a scratch copy of Scenes/)
# with the surface 2 cm lower, as set, and 2 cm higher, and counts the magenta pixels. They should change smoothly; a jump
# means something lies in (or within 2 cm of) the surface, where it would flicker.
cd "${0:A:h}"; SC=$1; SE=${2:-summer}; TMP=$(mktemp -d); cp -R ../Scenes $TMP/
python3 - $TMP/Scenes/shared/engine.js <<'PY'
import sys;p=sys.argv[1];s=open(p).read()
a="var WA=cfg.water,water=null,waterMat=null,rt=null,rCam=new T.PerspectiveCamera();"
assert a in s;s=s.replace(a,a+"if(WA){WA=Object.assign({},WA);WA.y+=+(new URLSearchParams(location.search).get('wdy')||0);}")
a="' float a=clamp(mix(uClarity,1.0,F)+sp+fo,0.0,1.0);a=mix(a,1.0,f);gl_FragColor=vec4(col,a);}'"
assert a in s;s=s.replace(a,"' gl_FragColor=vec4(1.0,0.0,1.0,1.0);}'");open(p,'w').write(s)
PY
PORT=$((8990+RANDOM%9)); python3 serve.py $TMP/Scenes $PORT >/dev/null 2>&1 & SRV=$!; sleep 0.5
for d in -0.02 0 0.02; do OUT=$TMP/w$d.png node cdp.js "http://127.0.0.1:$PORT/$SC/scene.html?mode=still&audio=0&hour=noon&season=$SE&wdy=$d" still.js >/dev/null; done
node -e "
const fs=require('fs');eval(fs.readFileSync('pixdiff.js','utf8').split('const A=decode')[0]);
const r=['-0.02','0','0.02'].map(d=>{const im=decode('$TMP/w'+d+'.png');let n=0;for(let i=0;i<im.px.length;i+=4)if(im.px[i]>230&&im.px[i+1]<40&&im.px[i+2]>230)n++;return n;});
console.log('$SC $SE magenta at -2cm, set, +2cm:',r.join(' '),' steps:',r[1]-r[0],r[2]-r[1]);"
kill $SRV; rm -r "$TMP"
