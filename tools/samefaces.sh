#!/bin/zsh
# tools/samefaces.sh <scene> [season ...]
# Finds block faces lying in the same plane in different meshes (which shimmer as the camera sways): renders the scene
# twice with the voxel meshes' draw order reversed and counts the pixels that change. A clean scene changes only a few
# dozen edge pixels. Uses a scratch copy of Scenes/ with the switch added; prints one line per season.
# DIFF=<folder> also keeps each render and a picture of where the pixels differ.
cd "${0:A:h}"; SC=$1; shift; SEAS=("$@"); (( $#SEAS )) || SEAS=(spring summer autumn winter)
TMP=$(mktemp -d); cp -R ../Scenes $TMP/
python3 - $TMP/Scenes/shared/engine.js <<'PY'
import sys;p=sys.argv[1];s=open(p).read()
a="  afterBuild.forEach(function(f){try{f();}catch(e){}});afterBuild.length=0;"
assert a in s
s=s.replace(a,a+"\n  (function(){var zf=new URLSearchParams(location.search).get('zf');if(zf==null)return;var L=[];scene.traverse(function(m){if(m.isMesh&&m.geometry.attributes.pw)L.push(m);});"
 "L.forEach(function(m,i){m.renderOrder=(zf==='1'?(L.length-i):(i+1))/(L.length+2);});})();")
open(p,'w').write(s)
PY
PORT=$((8960+RANDOM%30)); python3 serve.py $TMP/Scenes $PORT >/dev/null 2>&1 & SRV=$!; sleep 0.5
for se in $SEAS; do for z in 0 1; do OUT=$TMP/$se-$z.png node cdp.js "http://127.0.0.1:$PORT/$SC/scene.html?mode=still&audio=0&hour=golden&season=$se&zf=$z" still.js >/dev/null; done
  echo "$SC $se $(node pixdiff.js $TMP/$se-0.png $TMP/$se-1.png ${DIFF:+$DIFF/$SC-$se-diff.png})"; [[ -n $DIFF ]] && cp $TMP/$se-0.png $DIFF/$SC-$se.png; done
kill $SRV; rm -r "$TMP"
