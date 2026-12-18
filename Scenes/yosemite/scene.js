/* Yosemite Valley (replaces the Norwegian fjord, 0.4.7). Composed from the user's photographs: the main view is Valley
   View on the Merced River (El Capitan on the left, Cathedral Rocks on the right, tall pines along a golden meadow, the
   river running towards the camera over rounded boulders, a tuft of grass on the near bank); Bridalveil Fall is taken
   from the Tunnel View photograph. The gap between the walls opens on rolling green hills, layer behind layer, fading
   into the haze (Half Dome stood there from 0.4.7 to 0.4.12; the user found it jarring, and chose these hills from a
   set of options on 2026-11-16).
   Measured from the Valley View photo (16:9 crop): El Capitan from the left edge to 0.38 of the width, summit at 0.05 of
   the height; the right-hand cliffs from 0.59, tops at 0.10 to 0.20; the foot of the trees at 0.66. With the eye 3 units
   above the water, a 42 degree lens tilted up 6 degrees, and 1 unit about 4 m, that puts the prow of El Capitan 470 away
   (summit 225 high) and the face of Cathedral Rocks 380 away (about 160 high). */
/* 0.4.11: the centre of the background was rebuilt in layers (buttresses stepping back from both walls, hazier with
   distance), and the foreground follows the photo more closely:
   a tussock of grass bottom left, many small dark stones, gravel shoals, driftwood, grass and willow scrub on the far
   bank, cottonwoods, and tall pines flanking the view. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0) ----
   The valley follows the date there (37.7 N), or the season picked in the app. From photographs of Valley View and the
   valley through the year (Wikimedia Commons: "Yosemite Valley May 2011", "Valley View Yosemite August 2013", "Yosemite
   Valley in Autumn" (panoramio), "Winter Morning Sunrise Tunnel View"), and what the valley is known for:
     spring: the snowmelt flood (the Merced over its bars and into the trees), new yellow-green leaves on the cottonwoods
       and willows, a green meadow with wildflowers, Bridalveil Fall at its widest in a cloud of spray, more cloud
     summer: as before (the reference photo): a green-gold meadow, low clear water over the stones, a slimmer fall
     autumn: a tan meadow, the cottonwoods and willows yellow and orange, Bridalveil down to a thread, warm haze
     winter: snow on everything that isn't sheer (meadow, bars, boulders, the forest, the rims and ledges and the hills),
       the bare granite faces dark against it, bare cottonwoods and red willow stems, snow falling, a grey sky, a thin
       fall with an ice cone at its foot, one eagle, and no birdsong */
var S=W.season(37.74,-119.6),WIN=S==='winter',SPR=S==='spring',AUT=S==='autumn';
var DEF={
  g1:[0xcfc9bb,0.05],g2:[0xbdb6a6,0.05],g3:[0xe0dbcf,0.04],gD:[0x8d877b,0.06],gW:[0xa89e8a,0.05],
  hg1:[0x527a33,0.08],hg2:[0x5c8538,0.08],hg3:[0x4a6e2f,0.08],hg4:[0x67903e,0.07],hgS:[0x3c5d27,0.08],
  f1:[0x1d3923,0.1],f2:[0x274628,0.1],f3:[0x325431,0.1],f4:[0x3e6337,0.1],f5:[0x4d7140,0.09],
  m1:[0xbba95c,0.08],m2:[0xa69852,0.08],m3:[0x8f9a4a,0.08],gr:[0x5f8a3a,0.09],gr2:[0x7da344,0.08],
  r1:[0x9a9284,0.08],r2:[0x7f786c,0.08],r3:[0xb4ac9c,0.07],r4:[0x6a645a,0.08],w1:[0x4f4a42,0.08],w2:[0x625b50,0.08],w3:[0x3e3a34,0.08],pn1:[0x1b3322,0.1],pn2:[0x23402a,0.1],pn3:[0x2d4d31,0.1],
  b1:[0x6e5a3e,0.08],b2:[0x8a7450,0.08],b3:[0x5a4a34,0.08],
  s1:[0xf0f3f6,0.03],s2:[0xdde4ea,0.03],trunk:[0x4a3a28,0.06],trunk2:[0x6a4a30,0.06],
  gr0:[0x3d5a28,0.08],gr3:[0x9cbc50,0.07],k1:[0x4a443c,0.07],k2:[0x5e574c,0.07],k3:[0x37332e,0.07],kt:[0x8d8475,0.06],log:[0xa59c8a,0.05],
  wl1:[0x5f7a36,0.08],wl2:[0x728b3c,0.08],wl3:[0x889a44,0.08],wl4:[0x7a5c38,0.08],yl:[0x94a846,0.08],
  s3:[0xc9d3dd,0.04],fl1:[0xe9c63a,0.06],fl2:[0x8c6cc4,0.06],fl3:[0xf1eee2,0.04],ice:[0xd6e8f2,0.04],ice2:[0xb4d2e4,0.05],
  cwT:[0x7c7364,0.06],cwW:[0x9c907c,0.06],wlR:[0x8a3e2a,0.07],wlR2:[0x6e4a32,0.07]};
/* each season's colours where they differ from summer's: the meadow and its grass, the hills, the willows (wl), the
   cottonwoods (yl, and the meadow and forest greens they mix in through their own entries below) */
var SEAS={
  m1:{spring:0x8cb04c,autumn:0xc8b27a},m2:{spring:0x79a344,autumn:0xb49c64},m3:{spring:0x689a3e,autumn:0xa08b5a},
  gr:{spring:0x6aa63c,autumn:0x9c8c52,winter:0x8e7c52},gr2:{spring:0x8cc04a,autumn:0xb6a262,winter:0xa89264},gr3:{spring:0xacd25e,autumn:0xcab274,winter:0xc2aa7a},gr0:{winter:0x4c4632},
  hg1:{spring:0x5c8a36,autumn:0x9a9050},hg2:{spring:0x6a983c,autumn:0xab9c58},hg3:{spring:0x527c32,autumn:0x857e46},hg4:{spring:0x7aa846,autumn:0xbaa862},hgS:{spring:0x426a2a,autumn:0x6c6838},
  wl1:{spring:0x86b448,autumn:0xc9a03a},wl2:{spring:0x98c050,autumn:0xd48a30},wl3:{spring:0xaacc5c,autumn:0xb88a32},wl4:{spring:0x7a8a40,autumn:0x9a5a2c},
  yl:{spring:0xb2d264,autumn:0xe2bc3c}};
Object.keys(SEAS).forEach(function(k){var v=SEAS[k][S];if(v!=null)DEF[k][0]=v;});
var P=W.pal(DEF);
/* leaves of the cottonwoods and the small round trees, and the willows, by season (winter: bare) */
var CW=SPR?[0xa6cc5c,0x94c052,0xb8d470]:AUT?[0xe6c03e,0xd6a232,0xc98a2a]:null,cwLeaf;
if(CW){var CWP=W.pal({cw1:[CW[0],0.08],cw2:[CW[1],0.08],cw3:[CW[2],0.08]});cwLeaf=[CWP.cw1,CWP.cw2,CWP.cw3];}else cwLeaf=[P.f5,P.m3,P.yl];
var smallLeaf=SPR?[P.wl1,P.wl2,P.f5]:AUT?[P.wl2,P.wl4,P.wl1]:[P.f4,P.f5,P.m3];
/* snow, in three whites by a coarse hash so it reads as drifts, not noise */
function snowy(x,z){var h=W.hash(Math.floor(x*0.7),3,Math.floor(z*0.7));return h>0.72?P.s2:(h>0.16?P.s1:P.s3);}
var NX=-82,NZ=-428,FX=-0.94,FZ=0.34,IX=-0.34,IZ=-0.94;     /* El Capitan: its prow, the direction along its south face, the direction into the rock */
function elcap(x,z){var dx=x-NX,dz=z-NZ,u=dx*FX+dz*FZ,v=dx*IX+dz*IZ;
  u+=10*(W.noise(v*0.012,3,3)-0.5);v+=16*(W.noise(u*0.011,5,5)-0.5)+6*(W.noise(u*0.05,2,7)-0.5);
  var d=Math.min(u,v),top=210+18*W.sm(0,260,v)-40*Math.pow(1-W.sm(0,130,u),2)+8*(W.fbm(x*0.01,z*0.01,3,4)-0.5);
  if(d<=0)return Math.max(0,32+d*0.85)*(0.7+0.3*W.noise(x*0.05,z*0.05,6));     /* the talus apron at the foot */
  return Math.max(top*(0.86*W.sm(0,11,d)+0.14*W.sm(0,110,d)),32*(1-Math.min(1,d/40)));}
function cathedral(x,z){var a=(x-62)-0.3*(-370-z),b=(-345-z)-0.2*(x-62);
  a+=9*(W.noise(z*0.013,8,8)-0.5);b+=12*(W.noise(x*0.012,9,9)-0.5);var d=Math.min(a,b);
  var top=124+14*(W.fbm(x*0.012,z*0.012,3,6)-0.5)+30*Math.exp(-Math.pow((x-122)/30,2)-Math.pow((z+410)/44,2))+46*Math.exp(-Math.pow((x-205)/36,2)-Math.pow((z+440)/54,2))
    -26*Math.exp(-Math.pow((z+502)/22,2))*W.sm(70,100,x)*(1-W.sm(150,200,x));                                      /* the notch Bridalveil Creek falls from */
  if(d<=0)return Math.max(0,28+d*0.8)*(0.7+0.3*W.noise(x*0.05,z*0.05,7));
  return Math.max(top*(0.7*W.sm(0,10,d)+0.3*W.sm(0,80,d)),28*(1-Math.min(1,d/36)));}
/* ---- the valley beyond the gate, in layers that step back into the haze ----
   Granite buttresses reach in from either wall, each further off than the last. Each one's toe lies along a line of sight
   (a fixed place across the frame), so from the river they overlap like stage flats: the nearest furthest out, the next
   showing inside it, down to Half Dome at the head of the valley. [side, toe's place across the frame, distance of its
   highest part, height, half length, steepness of the face] */
var BUTT=[[-1,0.432,940,150,250,5],[1,0.572,1040,185,270,5.5],[-1,0.462,1420,235,310,5.5],[1,0.547,1540,255,320,5],[-1,0.486,2000,295,390,5],[1,0.532,2140,300,430,4.5]];
/* each buttress, seen from the river: a forested talus at its foot, then a sheer granite face (on the valley side and
   round its downstream end, so each one shows the camera a prow like El Capitan's), then forest along the rim.
   BK says which of those the last point fell on (1 forest, 2 granite), for the colouring. */
var BK=0;
function buttress(x,z){BK=0;if(z>-620)return 0;var m=0,d=40-z;
  for(var i=0;i<BUTT.length;i++){var b=BUTT[i],dF=b[2]-b[4],dB=b[2]+b[4];if(d<dF||d>dB)continue;
    var e=b[0]*(x-((b[1]-0.5)/0.731-0.0074)*d)+(14+0.01*d)*(W.noise(z*0.011,i*3.7,31)-0.5);
    e=Math.min(e,(d-dF)*1.4+12*(W.noise(x*0.02,i*1.3,33)-0.5),(dB-d)*0.8);if(e<=0)continue;
    var cap=b[3]*(0.86+0.28*W.fbm(x*0.006,z*0.006,3,40+i)),tH=cap*0.26,e0=tH/0.75,eF=e0+(cap-tH)/b[5],h,k;
    if(e<e0){h=e*0.75;k=1;}else if(e<eF){h=tH+(e-e0)*b[5];k=2;}else{h=cap+Math.min(25,(e-eF)*0.1);k=1;}
    h+=(W.ridge(x*0.012,z*0.012,3,50+i)-0.45)*cap*0.08*W.sm(e0,eF,e);
    if(h>m){m=h;BK=k;}}
  return m;}
/* the head of the valley: the floor climbs into forested high country around Half Dome */
function upValley(x,z){if(z>-1700)return 0;return W.sm(-1700,-2700,z)*(100+170*W.sm(40,320,Math.abs(x-60)))*(0.82+0.36*W.ridge(x*0.004+3,z*0.004,3,19));}
/* Half Dome from down the valley: a forested shoulder, and on it the bare dome, highest at the edge of its sheer face.
   The face is cut along a plane facing left and a little down the valley, so from the river it forms the dome's sheer
   left edge, its top curving down at both ends; the back falls away in a smooth curve to the right.
   About 375 units (1500 m) above the valley floor, the face some 200 tall. DK: 1 forest, 2 granite. */
var DK=0;
function halfDome(x,z){DK=0;return 0;}
/* in Half Dome's place: rolling green hills, layer behind layer, each further off and a little higher in the frame, so
   they overlap and fade into the haze. Every layer is a row of separate rounded hills (not one long ridge), their grass
   broken by patches of forest. [distance, height of the crests' line of sight above the eye] */
var HILLS=[[1900,0.085],[2350,0.097],[2900,0.108],[3550,0.119],[4300,0.13],[5200,0.14],[6300,0.149]];
function hills(x,z){var d=40-z;if(d<1500)return 0;var m=0;
  for(var i=0;i<HILLS.length;i++){var R=HILLS[i],w=0.2*R[0],dc=R[0]+0.06*R[0]*Math.sin(x/(0.25*R[0])+i*2.1),dz=(d-dc)/w;if(dz<=-1||dz>=1)continue;
    var u=x/(0.07*R[0])+i*5.3,hm=W.fbm(u,i*1.9,2,90+i),crest=(3+R[1]*R[0])*(0.58+0.5*hm*hm*(3-2*hm)+0.06*(W.noise(u*3.1,i,95+i)-0.5));
    var h=crest*Math.pow(1-dz*dz,0.6)*(0.97+0.06*W.noise(x*14/R[0],z*14/R[0],97+i));if(h>m)m=h;}
  return m;}
/* what the far background is made of at a point: 0 not part of it, 1 forest, 2 bare granite */
var BKC=new Map();
function bgKind(x,z){if(z>-620)return 0;var k0=key(x,z),c=BKC.get(k0);if(c!==undefined)return c;
  var h=H(x,z),hb=buttress(x,z),bk=BK,hh=hills(x,z),r=0;
  if(hb>0&&hb>=h-0.5)r=bk;else if(hh>0&&hh>=h-0.5)r=3;BKC.set(k0,r);return r;}
function peaks(x,z){if(z>-3000)return 0;return 0.85*(260+(320+120*W.sm(-3000,-4200,z))*Math.pow(W.ridge(x*0.0016+2,z*0.0016,4,21),1.15)*W.sm(-3000,-3500,z));}
var BED=-2.6;
function riverBed(x,z){return z>-24+2.2*Math.sin(x*0.05)+1.5*W.noise(x*0.1,1,2);}
var MH=new Map();
W.afterBuild(function(){MH.clear();BKC.clear();});   /* build-time caches, not needed once the scene is built */
function key(x,z){return Math.round(x*4)*400009+Math.round(z*4);}
function H(x,z){var k=key(x,z),v=MH.get(k);if(v!==undefined)return v;
  var h=0.6+0.5*W.fbm(x*0.02,z*0.02,3,1)+Math.max(0,-z-30)*0.004,rock=Math.max(elcap(x,z),cathedral(x,z),buttress(x,z),upValley(x,z),hills(x,z));
  /* the river bed has to stay well under the water surface (y 0) on every terrain layer: the rock functions return 0 away
     from the cliffs, and a bed left at 0 lies in the water's own plane, where the two flicker against each other */
  v=(riverBed(x,z)&&rock<=0)?BED:Math.max(h,rock);MH.set(k,v);return v;}
function floorZone(x,z){return H(x,z)<4;}
var DX=[1,-1,0,0],DZ=[0,0,1,-1];
function granite(x,y,z){var s=W.noise((x+z)*0.07,y*0.005,4)*0.6+W.noise((x-z)*0.21,y*0.012,9)*0.4;if(s>0.64)return P.gD;if(s<0.3)return P.gW;
  var h=W.hash(Math.floor(x/2),Math.floor(y/3),Math.floor(z/2));return h>0.66?P.g3:(h>0.33?P.g1:P.g2);}
function forest(x,z){var n=W.noise(x*0.09,z*0.09,4)*0.6+W.noise(x*0.3,z*0.3,8)*0.4;return n>0.66?P.f5:n>0.54?P.f4:n>0.42?P.f3:n>0.3?P.f2:P.f1;}
/* the hills' surface: grass in several greens, with clumps of forest */
function hillTop(x,z){var n=W.noise(x*0.0045,z*0.0045,91)*0.7+W.noise(x*0.02,z*0.02,92)*0.3;if(n>0.56)return forest(x,z);
  var g=W.noise(x*0.03,z*0.03,93);return g>0.68?P.hg4:g>0.48?P.hg2:g>0.3?P.hg1:P.hg3;}
/* winter: snow lies on every top that isn't a sheer face; on the forest it shows between the dark crowns */
function wTop(t,x,y,z,dr){if(t===P.gD||t===P.gW||t===P.g1||t===P.g2||t===P.g3)return dr>3&&W.hash(Math.floor(x),Math.floor(y),Math.floor(z))>0.55?t:snowy(x,z);
  if(t===P.f1||t===P.f2||t===P.f3||t===P.f4||t===P.f5)return W.hash(Math.floor(x*0.8),5,Math.floor(z*0.8))>0.42?snowy(x,z):(t===P.f5||t===P.f4?P.f2:P.f1);
  return snowy(x,z);}
function mkTop(cell){var plain=mkTopPlain(cell);return WIN?function(x,z,y){if(riverBed(x,z)&&z>-30)return plain(x,z,y);
  var t=plain(x,z,y),dr=(H(x,z)-Math.min(H(x+cell,z),H(x-cell,z),H(x,z+cell),H(x,z-cell)))/cell;
  if(z>-50&&y<3&&W.hash(Math.floor(x*2),9,Math.floor(z*2))>0.96)return P.gr;    /* a few dry stems through the snow */
  return wTop(t,x,y,z,dr);}:plain;}
function mkTopPlain(cell){return function(x,z,y){
  if(riverBed(x,z)&&z>-30){var b=W.noise(x*0.15,z*0.15,5);return b>0.62?P.b1:P.b3;}
  if(z>-31){var g=W.hash(Math.floor(x*1.5),6,Math.floor(z*1.5));return g>0.66?P.r3:(g>0.33?P.r1:P.r2);}       /* the gravel bar */
  if(z>-50&&y<3){if(SPR){var fl=W.hash(Math.floor(x*2),11,Math.floor(z*2));if(fl>0.962)return fl>0.987?P.fl2:(fl>0.975?P.fl1:P.fl3);}   /* spring flowers */
    var m=W.noise(x*0.12,z*0.4,10);return m>0.6?P.m1:(m>0.35?P.m2:P.m3);}                                        /* the golden meadow */
  var bk=bgKind(x,z);if(bk===2)return granite(x,y,z);if(bk===1)return forest(x,z);if(bk===3)return hillTop(x,z);
  var dr=(H(x,z)-Math.min(H(x+cell,z),H(x-cell,z),H(x,z+cell),H(x,z-cell)))/cell;
  if(dr>1.6||(y>120&&W.noise(x*0.03,z*0.03,7)>0.62))return granite(x,y,z);return forest(x,z);};}
/* winter sides: the risers of gentle ground (meadow, bars, hills) are snow too; cliffs and the forest's edges stay dark */
function mkSide(cell){var plain=mkSidePlain(cell);return WIN?function(x,y,z,f){var t=plain(x,y,z,f);if(y<0)return t;
  var dr=(H(x,z)-H(x+DX[f]*cell,z+DZ[f]*cell))/cell,bk=bgKind(x,z);
  if(bk===3&&(t===P.hg3||t===P.hgS))return W.hash(Math.floor(x),Math.floor(y),Math.floor(z))>0.3?P.s3:P.hgS;
  if((t===P.f1||t===P.f2)&&bk!==1&&dr<1.2&&y<8)return P.s3;
  if(t===P.f1||t===P.f2){var hs=W.hash(Math.floor(x),Math.floor(y*1.5),Math.floor(z));return hs>0.52?(hs>0.8?P.s2:P.s3):P.f1;}   /* snow-laden forest edges */
  if(t===P.r2&&dr<1.2)return W.hash(Math.floor(x*2),Math.floor(y*2),Math.floor(z*2))>0.4?P.s3:P.r2;
  return t;}:plain;}
function mkSidePlain(cell){return function(x,y,z,f){var dr=(H(x,z)-H(x+DX[f]*cell,z+DZ[f]*cell))/cell,bk=bgKind(x,z);
  if(bk===2||(bk===1&&dr>3&&y>8))return granite(x,y,z);if(bk===1)return W.hash(Math.floor(x),Math.floor(y),Math.floor(z))>0.5?P.f1:P.f2;
  if(bk===3){var t=hillTop(x,z);return t===P.hg4||t===P.hg2?P.hg3:t===P.hg1||t===P.hg3?P.hgS:P.f2;}
  if(dr>1.2&&y>8)return granite(x,y,z);if(y<0)return P.b3;if(z>-31)return P.r2;return W.hash(Math.floor(x),Math.floor(y),Math.floor(z))>0.5?P.f1:P.f2;};}
function hBump(x,z){var h=H(x,z);if(h<1||h>140||riverBed(x,z)||z>-60)return h;var dr=Math.abs(H(x+3,z)-H(x-3,z))+Math.abs(H(x,z+3)-H(x,z-3));if(dr>12)return h;
  return h+(W.hash(Math.floor(x/3),2,Math.floor(z/3))>0.45?3:1)+(W.hash(Math.floor(x/3),7,Math.floor(z/3))>0.8?2:0);}   /* the forest canopy */

/* the weather, the water and the sounds by season (summer is the scene as it was) */
function by(o){return o[S]!==undefined?o[S]:o.summer;}
var FALLW=by({spring:11,summer:7,autumn:1.8,winter:3});      /* Bridalveil's width */
W.start({
  /* the sway is kept small: the camera turns about a point 540 away, so a wider swing would carry the near bank's grass and
     boulders right across the picture */
  camera:{pos:[0,3,40],target:[-4,61,-500],fov:42,near:2,far:9500,yawSway:0.0025,riseSway:0.2},
  fog:by({summer:{near:400,far:7800},spring:{near:340,far:6600},autumn:{near:330,far:6200},winter:{near:240,far:4600}}),
  shadow:{center:[0,10,-60],r:140},
  /* the surface sits a touch above 0 so that no block face of a stone or shoal (all on a 0.25 grid) lies exactly in it */
  /* spring: the snowmelt has the river half a unit higher, over the shoals and the low stones, and greener (0.55 lies
     between the block faces at 0.5 and 0.6, so nothing sits in the water's plane) */
  water:by({summer:{y:0.04,rects:[[-420,-28,420,320]],deep:0x22384a,shallow:0x51707a,refl:1.1,clarity:0.9,steep:0.025,len:3.2,dir:1.6,distort:0.02},
    spring:{y:0.55,rects:[[-420,-28,420,320]],deep:0x2a463e,shallow:0x5c7c62,refl:0.95,clarity:0.97,steep:0.035,len:3.6,dir:1.6,distort:0.025},
    autumn:{y:0.04,rects:[[-420,-28,420,320]],deep:0x22384a,shallow:0x55717a,refl:1.15,clarity:0.88,steep:0.02,len:3.2,dir:1.6,distort:0.02},
    winter:{y:0.04,rects:[[-420,-28,420,320]],deep:0x233648,shallow:0x56707e,refl:1.05,clarity:0.92,steep:0.025,len:3.2,dir:1.6,distort:0.02}}),
  sun:by({summer:{az:[1.2,-0.35],tint:[1,0.8,0.52],amt:0.85,boost:1.3,ambient:1.2},spring:{az:[1.2,-0.35],tint:[1,0.84,0.6],amt:0.8,boost:1.2,ambient:1.25},
    autumn:{az:[1.2,-0.35],tint:[1,0.75,0.45],amt:0.9,boost:1.3,ambient:1.2},winter:{az:[1.2,-0.35],tint:[1,0.86,0.72],amt:0.75,boost:1.05,ambient:1.3}}),
  sky:by({summer:{zenith:'#2d6fc4',zamt:0.7,horizon:'#d9e6ee',amt:0.5},spring:{zenith:'#4f80bd',zamt:0.6,horizon:'#dde6ea',amt:0.5},
    autumn:{zenith:'#3a72c0',zamt:0.7,horizon:'#e6dcc2',amt:0.6},winter:{zenith:'#6a88ad',zamt:0.7,horizon:'#e2e8ee',amt:0.6}}),
  birds:{kind:'eagle',n:by({summer:3,spring:3,autumn:2,winter:1}),center:[-10,-520],ringR:120,ringH:150,spreadH:20,scale:1.6},
  clouds:by({summer:{n:10,y:[420,600],z:[-3200,-1200],span:4200,size:6,seed:11},spring:{n:16,y:[380,580],z:[-3200,-1100],span:4200,size:6.5,seed:12},
    autumn:{n:6,y:[440,620],z:[-3200,-1200],span:4200,size:5.5,seed:14},winter:{n:20,y:[300,520],z:[-3200,-1000],span:4200,size:6.5,seed:13,stormColor:0xdfe4ea}}),
  /* winter: a grey sky (a light 'storm': flatter light, no rain) and snow falling through the near valley */
  storm:WIN?{level:0.3}:null,
  snow:WIN?{n:5000,center:[0,13,-25],size:[130,32,130],flake:0.11,sway:0.6}:null,
  music:{root:50,scale:[0,2,4,7,9],step:0.9,density:WIN?0.24:0.3,lead:'pluck',tone:{bright:0.6,decay:0.998},pad:true,padLp:600,
    nature:by({summer:['water','wind','birds'],spring:['waterfall','water','wind','birds'],autumn:['water','wind','birds'],winter:['water','wind']})},
  loopHour:17.2,
  build:function(B){
    function nearR(x,z){return x>-120&&x<120&&z>-200&&z<60;}
    function cliffR(x,z){return x>-760&&x<560&&z>-920&&z<60;}
    function midR(x,z){return x>-1400&&x<1400&&z>-3100&&z<60;}
    function view(x,z,m){return Math.abs(x)<(40-z)*0.72+m;}
    B.heightfield({x0:-120,z0:-200,nx:240,nz:260,cell:1,step:0.5,h:hBump,top:mkTop(1),side:mkSide(1),floor:-3,shadow:true});
    B.heightfield({x0:-760,z0:-920,nx:330,nz:245,cell:4,step:2,mask:function(x,z){return!nearR(x,z)&&view(x,z,60);},h:hBump,top:mkTop(4),side:mkSide(4),floor:-3,shadow:true});
    B.heightfield({x0:-1400,z0:-3100,nx:350,nz:396,cell:8,step:4,mask:function(x,z){return!cliffR(x,z)&&view(x,z,120);},h:H,top:mkTop(8),side:mkSide(8),floor:-3});
    B.heightfield({x0:-5000,z0:-7800,nx:500,nz:290,cell:20,step:5,mask:function(x,z){var d=40-z;return!midR(x,z)&&view(x,z,300)&&(d<5600||Math.abs(x+0.02*d)<0.3*d+250);},h:H,top:mkTop(20),side:mkSide(20),floor:-3});
    var fg=B.grid(0.25),g=B.grid(0.5),r=W.rng(23),i;
    /* boulders in the river: big rounded ones near the camera, smaller ones scattered upstream, some half under water */
    var ROCKS=[[1,30,1.25,0.75,1.05],[6.5,26,1.1,0.65,0.95],[-2.5,22,0.9,0.55,0.8],[10,20,0.8,0.5,0.7],[-7,16,0.75,0.45,0.7],[3,13,0.7,0.45,0.65],[14,10,0.75,0.45,0.65]];
    for(i=0;i<150;i++){var rx=-70+r()*140,rz=-27+r()*52;if(Math.hypot(rx,rz-40)<9)continue;var rs=(0.22+r()*0.5)*(1+Math.max(0,rz)/40);ROCKS.push([rx,rz,rs*1.2,rs*0.6,rs]);}
    for(i=0;i<60;i++){var gx=-90+r()*180,gz=-26-r()*4;ROCKS.push([gx,gz,0.4+r()*0.6,0.4+r()*0.3,0.4+r()*0.5]);}           /* stones along the gravel bar */
    /* (W.place with no gap: stones may touch, but none sits inside another) */
    ROCKS.forEach(function(q,k){var rc=k<7?[P.k2,P.k1,P.kt]:(k%3?[P.k1,P.k3,P.k2]:[P.k2,P.k1,P.kt]);if(WIN)rc=[rc[0],rc[1],P.s1];     /* winter: a cap of snow */
      W.place(fg,function(t){W.rock(t,q[0],q[3]*0.35-0.1,q[1],q[2],q[3],q[4],rc,k*7+1);},{gap:0});});
    /* many small dark stones breaking the surface across the river, as in the photo */
    for(i=0;i<130;i++){var sx=-85+r()*170,sz=-26+r()*38,ss=0.18+r()*0.26;if(Math.hypot(sx,sz-40)<10)continue;W.place(fg,function(t){W.rock(t,sx,ss*0.2-0.08,sz,ss*1.3,ss*0.55,ss,WIN?[P.k1,P.k3,P.s2]:[P.k1,P.k3,P.k2],i*13+5);},{gap:0});}
    /* low gravel shoals just clear of the water, and driftwood stranded on the bar and among the rocks */
    [[20,0,11,3.2],[-27,-9,9,2.6],[45,-17,13,3]].forEach(function(q){for(var k=0;k<170;k++){var a=r()*6.283,d=Math.sqrt(r()),px=q[0]+Math.cos(a)*d*q[2],pz=q[1]+Math.sin(a)*d*q[3],sz=0.2+r()*0.3,c=r();
      fg.box(px-sz,px+sz,-0.25,r()<0.25*(1-d)?0.5:0.25,pz-sz*0.8,pz+sz*0.8,WIN?(c<0.7?P.s1:c<0.85?P.s2:P.k2):(c<0.3?P.r1:c<0.55?P.r2:c<0.75?P.r3:c<0.9?P.k2:P.b2));}});
    fg.line(-38,1.15,-27.6,-30,1.3,-28.7,0.3,P.log);fg.line(-33,1.2,-28.1,-31.5,1.9,-29.4,0.14,P.log);fg.line(22,1.05,-27.2,31,1.25,-28,0.28,P.log);fg.line(-14.5,0.15,-6,-9.5,0.5,-7.6,0.26,P.log);
    /* the clump of grass on the near bank, bottom left, as in the photo: a dome of fine blades, dark at the root and bright
       at the tip, on a little mound; and a smaller one in the bottom right corner */
    var tg=B.grid(0.1);
    function clump(cx,cz,R,n,hmax,sd){var rr=W.rng(sd);
      fg.fill(cx-R,cx+R,-1.4,0.4,cz-R*0.85,cz+R*0.85,function(x,y,z){return Math.hypot((x-cx)/R,(z-cz)/(R*0.85))<1?(y>0?P.gr0:P.k1):-1;});
      /* the body of the tussock: a ragged dome whose colour runs in vertical streaks (the blades), darker low down */
      tg.fill(cx-R,cx+R,0.2,0.2+hmax,cz-R*0.85,cz+R*0.85,function(x,y,z){var q=Math.hypot((x-cx)/R,(y-0.2)/hmax,(z-cz)/(R*0.85));if(q>1)return -1;
        var ix=Math.floor(x*10),iz=Math.floor(z*10),col=W.hash(ix,7,iz);if(q>0.86&&W.hash(ix,Math.floor(y*5),iz)>0.45+3*(1-q))return -1;
        var t=(y-0.2)/hmax+(col-0.5)*0.5;if(WIN&&q>0.72&&(y-0.2)/hmax>0.45)return P.s1;return t<0.22?P.gr0:(t<0.55?P.gr:(t<0.92?P.gr2:P.gr3));});
      /* loose blades arching out of it */
      for(var k=0;k<n;k++){var a=rr()*6.283,el=0.25+rr()*1.2,bx=cx+Math.cos(a)*Math.cos(el)*R*0.9,bz=cz+Math.sin(a)*Math.cos(el)*R*0.78,by=0.2+Math.sin(el)*hmax*0.9,len=0.25+rr()*0.4;
        tg.line(bx,by,bz,bx+Math.cos(a)*len*(1.1-el*0.5),by+len*(0.3+el*0.45),bz+Math.sin(a)*len*(1.1-el*0.5),0.05,rr()<0.6?P.gr2:P.gr);}}
    clump(-5.3,31,1.55,130,1.55,5);clump(4.8,33,0.75,45,1.3,6);
    /* the far bank: tufts of gold and green grass along the top of the gravel, willow scrub behind it, a few cottonwoods */
    var GC=[P.m1,P.m2,P.m3,P.gr,P.gr2];
    for(i=0;i<200;i++){var ux=-95+r()*190,uz=-30.5-r()*7,ub=H(ux,uz);if(ub<0.3||(WIN&&i%2))continue;fg.line(ux,ub,uz,ux+(r()-0.5)*0.5,ub+0.6+r()*1.3,uz+(r()-0.5)*0.3,0.13,GC[(r()*5)|0]);}
    /* every tree and bush goes in with W.place, so that none grows into another (they used to fuse into blobs): the
       willows and cottonwoods first, then the pines, the far pines and the small trees, each loop trying until it has
       about as many as the view had before */
    var n;
    for(i=0,n=0;i<80&&n<26;i++){var wx=-92+r()*184,wz=-35-r()*13,red=r()<0.2,ws=0.8+r()*0.9;
      if(W.place(g,function(t){W.tree(t,'bush',wx,H(wx,wz)-0.2,wz,ws,i*7+301,WIN?{bare:true,trunk:P.wlR2,twig:red?P.wlR:P.wlR2}:{trunk:P.trunk,leaf:red?[P.wl4,P.wl1]:[P.wl1,P.wl2,P.wl3]});}))n++;}
    for(i=0,n=0;i<40&&n<10;i++){var cx2=-78+r()*156,cz2=-54-r()*38,cs=0.85+r()*0.6;if(Math.abs(cx2+8)<14)continue;
      if(W.place(g,function(t){W.tree(t,'round',cx2,H(cx2,cz2)-0.3,cz2,cs,i*9+501,WIN?{bare:true,trunk:P.cwT,twig:P.cwW}:{trunk:P.trunk,leaf:cwLeaf});}))n++;}
    /* slender pines along the meadow (tiers of short drooping branches round a straight trunk), shorter in the middle so
       the gap to Half Dome stays open, and the forest canopy behind */
    function pine(G,x,y,z,h,sd){var rr=W.rng(sd),rmax=h*(0.11+rr()*0.03),base=y+h*(0.22+rr()*0.12),cols=[P.pn1,P.pn2,P.pn3];
      G.box(x-0.3,x+0.3,y,y+h,z-0.3,z+0.3,rr()<0.5?P.trunk:P.trunk2);
      for(var yy=base;yy<y+h;yy+=0.5){var t=(yy-base)/(y+h-base),rad=rmax*(1-t)*(0.75+0.25*Math.sin(yy*2.3+sd))+0.4,ph=rr()*6.28;
        G.fill(x-rad,x+rad,yy,yy+0.5,z-rad,z+rad,function(px,py,pz){var dx=px-x,dz=pz-z,dd=Math.hypot(dx,dz);if(dd>rad)return -1;var a=Math.atan2(dz,dx);
          if(!((Math.cos(a*5+ph+yy)>-0.2||dd<rad*0.5)&&W.hash(Math.floor(px*2),Math.floor(py*2),Math.floor(pz*2))>0.18))return -1;
          if(WIN&&dd>rad*0.3&&Math.floor(yy*2)%2===0&&W.hash(Math.floor(px*2),Math.floor(py*2)+7,Math.floor(pz*2))<0.35+0.4*t)return dd>rad*0.7?P.s1:P.s3;
          return cols[(Math.floor(dd*1.5)+Math.floor(yy))%3];});}
      /* a green leader at the top, so the trunk doesn't stick out of the crown */
      G.box(x-0.3,x+0.3,y+h-2,y+h+0.5,z-0.3,z+0.3,cols[0]);}
    for(i=0,n=0;i<1200&&n<215;i++){var tx=-150+r()*300,tz=-50-r()*140,ax=Math.abs(tx+8),th=H(tx,tz);if(th>5||riverBed(tx,tz)||Math.abs(tx)>(40-tz)*0.7+8)continue;
      var hgt=(ax<16?10:(ax<32?15:(ax<58?21:26)))*(0.7+r()*0.5)*(tz>-80?1.1:1);if(W.place(g,function(t){pine(t,tx,th-0.3,tz,hgt,i*11+3);}))n++;}
    for(i=0,n=0;i<200&&n<44;i++){var fd=230+r()*300,fx=(r()-0.5)*2*(0.2*fd+12),fz=40-fd,fh=H(fx,fz),fs=(13+r()*13)*(Math.abs(fx+8)<fd*0.05?0.75:1);if(fh>6)continue;
      if(W.place(g,function(t){pine(t,fx,fh-0.3,fz,fs,i*17+901);}))n++;}
    /* winter: the spray freezes into a cone of ice at the foot of Bridalveil Fall */
    if(WIN){var IX0=50+0.3*(-340+472)-1.5,IZ0=-471.5,iy=Math.min(16,H(IX0,IZ0))-1;g.cone(IX0,IZ0,iy,6.5,iy+10,0.6,function(x,y,z){return W.hash(Math.floor(x*2),Math.floor(y*2),Math.floor(z*2))>0.6?P.ice2:P.ice;});}
    for(i=0,n=0;i<60&&n<15;i++){var dx2=-60+r()*120,dz2=-42-r()*8,ds=0.35+r()*0.25;
      if(W.place(g,function(t){W.tree(t,'round',dx2,H(dx2,dz2)-0.3,dz2,ds,i*5+77,WIN?{bare:true,trunk:P.trunk,twig:P.cwT}:{trunk:P.trunk,leaf:smallLeaf});}))n++;}
  },
  extras:function(E){var T=E.T,Mt=new T.Matrix4();
    /* Bridalveil Fall: a long ribbon down the face of Cathedral Rocks below the notch, with spray at its foot */
    function fall(bx,bz,nx,nz,run,top,bot,wd){var mid=(top+bot)/2,nh=new T.Vector3(nx,0,nz).normalize(),u=new T.Vector3(0,1,0).addScaledVector(nh,-run).normalize(),n=nh.clone().add(new T.Vector3(0,run,0)).normalize(),xa=new T.Vector3().crossVectors(u,n);
      var m=E.waterfall({x:0,z:0,top:top,bottom:bot,width:wd});Mt.makeBasis(xa,u,n);m.quaternion.setFromRotationMatrix(Mt);m.scale.y=Math.hypot(1,run);m.position.set(bx,0,bz).addScaledVector(nh,-mid*run+2).setY(mid);return m;}
    var FZ0=-472,FX0=50+0.3*(-340-FZ0);fall(FX0,FZ0,-1,0.3,0.06,124,16,FALLW);
    var NM=by({summer:50,spring:130,autumn:12,winter:20}),mist=E.points(NM,{size:by({summer:9,spring:13,autumn:6,winter:7}),color:0xffffff,opacity:by({summer:0.18,spring:0.24,autumn:0.12,winter:0.14}),soft:true});
    return function(env){var a=mist.pos;for(var j=0;j<NM;j++){var t=((env.tt/7+j/50)%1+1)%1;var sp=SPR?1.6:1;a[j*3]=FX0-4-t*(6+W.hash(j,1,1)*10)*sp;a[j*3+1]=16+t*(10+W.hash(j,2,1)*16)*sp;a[j*3+2]=FZ0+(W.hash(j,3,1)-0.5)*16*t*sp+2;}mist.done();};}
});
})();
