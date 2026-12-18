/* Venice, rebuilt in 0.4.4 from the Wikipedia lead image of the Grand Canal ("View of the Grand Canal from Rialto to
   Ca' Foscari"). Measured from the photo: the horizon sits at 0.16 of the frame and the roofs of four-storey houses lie
   below it, so the eye is about 25 m up (a rooftop terrace beside the Rialto), pitched 10 degrees down, with a 50 degree
   horizontal field. Landmarks turned into world units (1 unit = 1 m) put the canal dead straight from 105 m to 430 m
   out, 46 m wide, heading 12 degrees right of the view; nearer the bridge it swings towards the camera and narrows to 30.
   Left bank: a broad quay with vaporetto stops in front of ochre, grey Gothic, brick and white palazzi. Right bank: the
   Riva del Vin with restaurant awnings and umbrellas, a field of moored gondolas, red-tiled roofs seen from above.
   The white palaces at the bend close the view, with a brick campanile beyond.
   Facades are built window by window (Gothic, round-arched or shuttered, with balconies) in 1/4-unit blocks nearby. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), Venice (45.4 N):
     spring: clearer, bluer light and fresh green on the trees
     summer: as before (the reference): warm haze over the canal, umbrellas open along the Riva del Vin
     autumn: a golden haze, the plane tree turning yellow
     winter: the lagoon fog (nebbia) closing in, a grey sky, the umbrellas furled, the tree bare, colder water */
var S=W.season(45.44,12.33),WIN=S==='winter',SPR=S==='spring',AUT=S==='autumn';
function by(o){return o[S]!==undefined?o[S]:o.summer;}
var P=W.pal({
  oc:[0xd9a95a,0.05],ocD:[0xc4934a,0.05],sa:[0xdb9a84,0.05],saD:[0xc7846f,0.05],te:[0xb9573f,0.05],teD:[0xa3492f,0.05],cr:[0xe6d6b6,0.04],crD:[0xd3c2a0,0.04],
  pk:[0xe2b8a4,0.04],pkD:[0xd0a48f,0.04],wh:[0xe9e4d8,0.04],whD:[0xd4cdbf,0.04],br:[0xa9644a,0.05],brD:[0x955640,0.05],ye:[0xe2c06a,0.05],yeD:[0xcfab58,0.05],gy:[0xd6cfc0,0.04],gyD:[0xc2baaa,0.04],
  trim:[0xeeeae0,0.03],stone:[0xc9c2b2,0.05],pave:[0x8f897c,0.05],algae:[0x4a5a44,0.07],winDark:[0x26282c,0.03],winLit:[0x8f7c58,0.03,1],shG:[0x3f6a4a,0.05],shB:[0x5a4636,0.05],
  roof:[0xb0603f,0.07],roof2:[0x9a5034,0.07],roof3:[0xc27550,0.07],chim:[0xd8cfc0,0.04],brick:[0x9a4a36,0.07],green:[0x6f8f78,0.05],gold:[0xd9a640,0.04],street:[0x5a554c,0.05],
  pole:[0x6a5a48,0.05],pole1:[0xc23b2e,0.03],pole2:[0xf0ece2,0.03],pole3:[0x2c4f8a,0.03],boat:[0x161616,0.03],seat:[0x8a2a2a,0.04],steel:[0xc8ccd0,0.03],lamp:[0xffd08a,0,1],skin:[0xc99a7a,0.04],
  blueB:[0x2f5f9a,0.05],white:[0xf0eee8,0.03],awn:[0x9e3438,0.04],awn2:[0xb8453f,0.04],umb:[0xefe8d8,0.03],deckW:[0x8a6a4a,0.05],vapY:[0xd8c06a,0.04],pont:[0x7d8a80,0.04],
  s1:[0xd94a3a,0.02],s2:[0x3a6fd0,0.02],s3:[0xf0e9da,0.02],s4:[0x2f2f38,0.02],
  leaf:[by({summer:0x2f5a35,spring:0x5f9a46,autumn:0xc9a03a}),0.1],leaf2:[by({summer:0x3c6b3c,spring:0x76ac52,autumn:0xb8822e}),0.1],trunk:[0x4f3d2a,0.06]});
var WALLS=[['oc','ocD'],['sa','saD'],['te','teD'],['cr','crD'],['pk','pkD'],['wh','whD'],['br','brD'],['ye','yeD'],['gy','gyD']];
var CAMX=24.7;
function xc(z){return z>-105?20*Math.pow((z+105)/105,1.2):0;}
function hw(z){return 15+8*W.sm(0,-110,z);}
function qL(z){return z<-28&&z>-250?16:0;}
function qR(z){return z<-8&&z>-215?10:2;}
function bankL(z){return xc(z)-hw(z);}
function bankR(z){return xc(z)+hw(z);}

/* ---- a building: b = {face:'x+'|'x-'|'z+', a0, a1 (extent along the facade), X (facade plane), dep, fl:[floor heights],
        wall, style (0 Gothic, 1 round arches, 2 square with shutters), seed, quay, gate, plain} ---- */
function prep(b){b.w=b.a1-b.a0;b.H=0;b.fl.forEach(function(h){b.H+=h;});var r=W.rng(b.seed);b.lit=[];for(var i=0;i<53;i++)b.lit.push(r()<0.4);
  b.col=P[WALLS[b.wall][0]];b.colD=P[WALLS[b.wall][1]];b.sh=r()<0.7?P.shG:P.shB;
  var n=Math.max(2,Math.floor((b.w-1.6)/2.6)),pitch=(b.w-1.6)/n,reg=[],i2;for(i2=0;i2<n;i2++)reg.push(0.8+(i2+0.5)*pitch);
  b.poly=(!b.plain&&b.style<2&&n>=5)?(n%2?3:4):0;var grp=[];
  if(b.poly){for(i2=0;i2<b.poly;i2++)grp.push(b.w/2+(i2-(b.poly-1)/2)*1.5);var edge=b.w/2-b.poly*0.75-1.4,ns=Math.max(1,Math.floor((edge-1.2)/2.6));
    for(i2=0;i2<ns;i2++){var p=1.4+(i2+0.5)*(edge-1.4)/ns;grp.push(p);grp.push(b.w-p);}}
  b.cent=b.fl.map(function(h,k){return(b.poly&&k>0&&k<b.fl.length-1)?grp:reg;});b.r=r;return b;}
function wallc(b,u,y){return(W.noise(u*0.35+b.seed,y*0.35,3)>0.6-(y<4?0.15:0))?b.colD:b.col;}
function facade(b,u,y){var k=0,yk=0,H=b.H;
  if(y<0.5)return b.quay?P.stone:P.algae;if(y<1.25&&!b.quay)return P.stone;if(y>H-0.5)return P.trim;
  while(k<b.fl.length-1&&y>=yk+b.fl[k]){yk+=b.fl[k];k++;}
  var ly=y-yk,fh=b.fl[k];if(k>0&&ly<0.25)return P.trim;
  var cs=b.cent[k],du=99,wi=0;for(var i=0;i<cs.length;i++){var dd=u-cs[i];if(Math.abs(dd)<Math.abs(du)){du=dd;wi=i;}}
  var adu=Math.abs(du),lit=b.lit[(k*11+wi)%53];
  if(k===0){if(b.gate){var gu=u-b.w/2,ga=W.round(gu,1.25);if(Math.abs(gu)<=1.25&&(ly<2.5||(ga>=0&&ly<2.5+ga)))return P.winDark;if(Math.abs(gu)<=1.6&&ly<4.1)return P.trim;}
    if(adu<=0.5&&ly>1.75&&ly<3.0)return lit&&b.quay?P.winLit:P.winDark;if(adu<=0.75&&ly>1.5&&ly<3.25)return P.trim;return wallc(b,u,y);}
  var attic=k===b.fl.length-1&&fh<3.6,hwd=attic?0.375:0.5,sill=attic?0.9:1.0,flat=attic||b.style===2,spring=sill+(attic?1.25:fh-2.0)-(flat?0:0.75);
  var a=flat?0:(b.style===0?W.pointed(du,hwd,1.3):W.round(du,hwd));
  if(adu<=hwd&&ly>=sill&&(ly<spring||(!flat&&a>=0&&ly<spring+a)))return lit?P.winLit:P.winDark;
  var a2=flat?0:(b.style===0?W.pointed(du,hwd+0.25,1.3):W.round(du,hwd+0.25));
  if(adu<=hwd+0.25&&ly>=sill-0.25&&(ly<spring+(flat?0.25:0)||(!flat&&a2>=0&&ly<spring+a2)))return P.trim;
  if(b.style===2&&!attic&&adu>hwd+0.25&&adu<=hwd+0.75&&ly>=sill&&ly<spring&&b.lit[(k*5+wi*3)%53])return b.sh;
  return wallc(b,u,y);}
function build(G,vs,b){prep(b);var w=b.w,H=b.H,dep=b.dep,rh=Math.min(w,dep)/2/1.7,isX=b.face!=='z+',sg=b.face==='x-'?1:-1;
  var lo=b.X+(sg>0?-0.75:-dep-0.5),hi=b.X+(sg>0?dep+0.5:0.75);
  G.fill(isX?lo:b.a0-0.5,isX?hi:b.a1+0.5,-1.5,H+rh+0.5,isX?b.a0-0.5:lo,isX?b.a1+0.5:hi,function(x,y,z){var u=(isX?z:x)-b.a0,d=((isX?x:z)-b.X)*sg;
    if(y>=H){var ins=(y-H)*1.7;if(u<ins-0.25||u>w-ins+0.25||d<ins-0.25||d>dep-ins+0.25)return -1;                       // the hipped tile roof
      return W.noise(u*0.22+b.seed,d*0.22,4)>0.66?P.roof3:((Math.floor(y*2)&1)?P.roof:P.roof2);}
    if(d<0){if(y>H-0.5)return d>=-0.25&&u>=-0.25&&u<=w+0.25?P.trim:-1;if(b.plain||!b.cent)return -1;                    // cornice, then balconies
      var k=0,yk=0;while(k<b.fl.length-1&&y>=yk+b.fl[k]){yk+=b.fl[k];k++;}if(k<1||k>2||(k===2&&!b.poly))return -1;var ly=y-yk,bw=b.poly?b.poly*0.75+0.4:99,near=99;
      if(b.poly){if(Math.abs(u-w/2)>bw)return -1;}else{for(var i=0;i<b.cent[k].length;i++)near=Math.min(near,Math.abs(u-b.cent[k][i]));if(near>0.9||b.style===2)return -1;}
      if(ly>=0.75&&ly<1.0)return P.trim;if(d>-0.5)return -1;if(ly>=1.75&&ly<2.0)return P.trim;return(ly>=1.0&&ly<1.75&&(Math.floor(u/vs)&1))?P.trim:-1;}
    if(u<0||u>w||d>dep)return -1;if(y<0)return P.stone;
    if(d<vs)return b.plain?((y>H-0.5)?P.trim:((Math.floor(u/2.8)&1)&&((y%3.6)>1.2)&&((y%3.6)<2.6)&&Math.abs((u%2.8)-1.4)<0.5?P.winDark:wallc(b,u,y))):facade(b,u,y);
    return(y>H-0.5&&(u<vs||u>w-vs||d>dep-vs))?P.trim:b.colD;});
  /* chimneys with flared Venetian tops, now and then a wooden roof terrace */
  function at(u,d){return isX?[b.X+d*sg,b.a0+u]:[b.a0+u,b.X+d*sg];}
  var nc=1+Math.floor(b.r()*2.4);for(var c=0;c<nc;c++){var q=at(1.5+b.r()*(w-3),2+b.r()*(dep-4)),cy=H+rh*0.4;G.box(q[0]-0.4,q[0]+0.4,cy-1,cy+2.6,q[1]-0.4,q[1]+0.4,P.chim);G.box(q[0]-0.75,q[0]+0.75,cy+2.6,cy+3.4,q[1]-0.75,q[1]+0.75,P.chim);}
  if(!b.plain&&b.r()<0.3&&w>12){var t=at(w*0.3,dep*0.5),ty=H+rh*0.75;G.box(t[0]-2,t[0]+2,ty,ty+0.25,t[1]-2,t[1]+2,P.deckW);[[-1.9,-1.9],[1.9,-1.9],[-1.9,1.9],[1.9,1.9]].forEach(function(o){G.box(t[0]+o[0]-0.15,t[0]+o[0]+0.15,ty-2,ty+1.2,t[1]+o[1]-0.15,t[1]+o[1]+0.15,P.deckW);});}}

/* ---- the two banks ---- */
var BLD=[];
(function(){var r=W.rng(21);
  function add(sx,z1,z0,o){var zm=(z0+z1)/2,X=sx<0?bankL(zm)-qL(zm):bankR(zm)+qR(zm),b={face:sx<0?'x+':'x-',a0:z0,a1:z1,X:X,dep:15,fl:[4.5,5,4.25,3],wall:0,style:2,seed:Math.floor(r()*1e5),quay:(sx<0?qL(zm):qR(zm))>3,gate:false};
    for(var k in o)b[k]=o[k];if(!b.quay&&b.gate!==0)b.gate=true;BLD.push(b);return b;}
  /* left bank, after the photo: ochre, grey Gothic, low brick, the white Palazzo Dolfin Manin with its arcade, then a mixed row */
  add(-1,-40,-62,{wall:7,style:2});add(-1,-62,-84,{wall:0,style:2,fl:[4.5,5,4.5,4,3]});add(-1,-84,-108,{wall:8,style:0,fl:[5,5.5,5,3.5]});add(-1,-108,-130,{wall:6,style:1,fl:[4.5,5,4]});
  add(-1,-130,-158,{wall:5,style:1,fl:[6,6,5.5,4.5],dep:18,arcade:true});
  var z=-158,styles=[0,2,1,2,0,2];while(z>-440){var w=14+Math.floor(r()*10);add(-1,z,z-w,{wall:[0,1,3,4,6,7,8,2][Math.floor(r()*8)],style:styles[Math.floor(r()*6)],fl:r()<0.4?[4.5,5,4.5,4,3]:(r()<0.5?[4.5,5,4.25,3]:[4.5,4.75,4])});z-=w+(r()<0.12?2.5:0);}
  /* right bank: ochre, the terracotta house, cream, white with green shutters, then a mixed row */
  add(1,-40,-58,{wall:3,style:2});add(1,-58,-76,{wall:0,style:2,fl:[4.5,4.5,4,3]});add(1,-76,-94,{wall:2,style:1,fl:[4.5,4.75,4.25,3]});add(1,-94,-116,{wall:7,style:2,fl:[4.5,4.5,4,3.5,3]});add(1,-116,-140,{wall:5,style:2,fl:[4.5,4.5,4,3]});
  z=-140;while(z>-425){w=13+Math.floor(r()*9);add(1,z,z-w,{wall:[1,3,4,0,6,8,2,5][Math.floor(r()*8)],style:styles[Math.floor(r()*6)],fl:r()<0.35?[4.5,4.75,4.25,3.5,3]:(r()<0.6?[4.5,4.75,4.25,3]:[4.5,4.5,3.5])});z-=w+(r()<0.1?2.5:0);}
  /* the bend: palaces facing back up the canal close the view (the white Gothic one, the one with two obelisks) */
  [[-58,-32,3,2],[-32,-6,0,2],[-4,22,5,0],[24,46,8,1],[48,76,4,2],[76,100,1,2]].forEach(function(q,i){BLD.push({face:'z+',a0:q[0],a1:q[1],X:-470,dep:16,fl:i===2?[5,5.5,5,4.5,3.5]:[4.5,5,4.5,3.5],wall:q[2],style:q[3],seed:900+i,quay:false,gate:true,far:true});});
  /* second rows behind the fronts make the roofscape */
  BLD.slice().forEach(function(b){if(b.face==='z+')return;var sx=b.face==='x-'?1:-1;for(var k=1;k<=(sx>0?3:1);k++){if(r()<0.12)continue;
      BLD.push({face:b.face,a0:b.a0+(r()-0.5)*3,a1:b.a1+(r()-0.5)*3,X:b.X+sx*(b.dep+2)*k+sx*(r()*2),dep:13,fl:[4+r()*2,4.5,4,r()<0.5?3.5:2.5+(sx<0&&k===1&&b.a1>-135?9:0)],wall:Math.floor(r()*9),style:2,seed:Math.floor(r()*1e5),plain:true,back:true});}});})();
var LAMPS=[];(function(){for(var z=-36;z>-246;z-=13)LAMPS.push([bankL(z)-1.2,4.3,z]);for(z=-16;z>-212;z-=12)LAMPS.push([bankR(z)+1.2,4.3,z]);})();

/* ---- boats ---- */
function gondolaShape(g,ox,oz,alongX,cover){g.fill(ox-(alongX?6:1),ox+(alongX?6:1),-0.5,3,oz-(alongX?1:6),oz+(alongX?1:6),function(x,y,z){var lz=alongX?x-ox:z-oz,lx=alongX?z-oz:x-ox,t=lz/6,
    wid=0.75*(1-Math.pow(Math.abs(t),3))*(t<0?1:0.95),bottom=0.35*t*t*3,top=0.75+(t<-0.6?(-t-0.6)*3.6:0)+(t>0.7?(t-0.7)*2.2:0);
    if(Math.abs(lx)>wid+0.05||y<bottom||y>top)return -1;if(cover&&Math.abs(t)<0.6&&y>0.5)return P.blueB;
    if(Math.abs(lx)<wid-0.25&&y>bottom+0.25&&t>-0.55&&t<0.65)return y<0.55?(Math.abs(t)<0.2?P.seat:P.boat):-1;return P.boat;});}
function gondola(E,lit){return E.model(0.25,function(g){gondolaShape(g,0,0,false,false);
  g.box(-0.1,0.1,1.9,2.9,-5.9,-5.6,P.steel);for(var i=0;i<5;i++)g.box(-0.1,0.1,2.0+i*0.2,2.1+i*0.2,-6.2,-5.9,P.steel);
  g.box(-0.3,0.3,0.6,2.0,3.6,4.2,P.winDark);g.box(-0.35,0.35,2.0,2.8,3.55,4.25,P.cr);g.box(-0.2,0.2,2.8,3.1,3.7,4.1,P.skin);g.box(-0.45,0.45,3.1,3.2,3.45,4.35,P.oc);
  g.line(0.3,2.4,3.9,0.9,-0.2,2.2,0.12,P.deckW);if(lit)g.box(-0.2,0.2,1.2,1.6,-4.6,-4.2,P.lamp);});}
function vapShape(g,ox,oz){g.fill(ox-2.6,ox+2.6,-0.6,1.2,oz-11,oz+11,function(x,y,z){var t=(z-oz)/11,w=2.5*(1-Math.pow(Math.abs(t),5));return Math.abs(x-ox)<w?(y>0.5?P.white:P.boat):-1;});
  g.fill(ox-2.3,ox+2.3,1.2,3.5,oz-7.5,oz+6.5,function(x,y,z){if(y>3.1)return P.white;if(y>1.9&&y<2.9&&Math.abs(((z-oz+20)%1.5)-0.75)<0.55)return P.winDark;return y<1.6?P.vapY:P.white;});
  g.box(ox-1.4,ox+1.4,1.2,3.3,oz-10,oz-7.5,P.white);g.box(ox-0.9,ox+0.9,3.5,4.0,oz-6.5,oz-4.5,P.white);}
function vaporetto(E){return E.model(0.25,function(g){vapShape(g,0,0);});}

W.start({
  camera:{pos:[CAMX,25,0],target:[3.2,7.2,-97.7],fov:30,yawSway:0.006,riseSway:0.5},
  fog:by({summer:{near:320,far:1700},spring:{near:380,far:2000},autumn:{near:280,far:1500},winter:{near:60,far:640}}),
  shadow:{center:[0,10,-150],r:210},
  water:{y:0,rects:[[-500,-1500,600,90]],deep:WIN?0x2a3c3c:0x2c4743,shallow:WIN?0x55696a:0x587a71,refl:0.85,clarity:0.94,steep:0.04,len:3.2,dir:1.5,distort:0.03},
  sun:by({summer:{az:[-0.5,2.2],tint:[1,0.78,0.52],amt:0.8,boost:1.25,ambient:1.3},spring:{az:[-0.5,2.2],tint:[1,0.84,0.62],amt:0.75,boost:1.2,ambient:1.3},
    autumn:{az:[-0.5,2.2],tint:[1,0.74,0.46],amt:0.85,boost:1.25,ambient:1.3},winter:{az:[-0.5,2.2],tint:[1,0.86,0.72],amt:0.6,boost:0.95,ambient:1.4}}),
  sky:by({summer:{horizon:'#f0ece4',amt:0.85,zenith:'#b4c5d4',zamt:0.8},spring:{horizon:'#eef0ee',amt:0.7,zenith:'#8fb3d6',zamt:0.75},
    autumn:{horizon:'#f2e2c6',amt:0.85,zenith:'#aabccc',zamt:0.8},winter:{horizon:'#d9dcdc',amt:0.9,zenith:'#aeb7bf',zamt:0.85}}),
  birds:{kind:'gull',n:WIN?7:10,center:[0,-150],ringR:22,rz:70,ringH:27,spreadH:7,scale:1.1},
  clouds:{n:by({summer:14,spring:12,autumn:16,winter:24}),y:[160,300],z:[-1500,-500],span:2200,size:2.6,seed:3,stormColor:0xd6dade},
  storm:WIN?{level:0.3}:null,
  lamps:{pts:LAMPS,color:0xffc070,size:3.4},
  music:{root:55,scale:[0,2,4,5,7,9,11],step:0.36,density:0.5,lead:'pluck',tone:{bright:0.8,decay:0.994},pad:true,padLp:1100,nature:['water','birds']},
  loopHour:18.0,
  build:function(B){
    /* the city beyond the two banks: blocks of houses with little hipped roofs */
    function lat(x,z){return(x-CAMX)*0.977-z*0.215;}function dpt(x,z){return-(x-CAMX)*0.215-z*0.977;}
    B.heightfield({x0:-700,z0:-1400,nx:375,nz:365,cell:4,step:1,mask:function(x,z){var d=dpt(x,z);if(d<60||Math.abs(lat(x,z))>d*0.56+30)return false;
        if(z<-490)return true;var zc=Math.max(z,-440),L=bankL(zc)-qL(zc)-34,R=bankR(zc)+qR(zc)+68;return x<L||x>R;},
      h:function(x,z){var lx=((x%16)+16)%16,lz=((z%16)+16)%16;if(lx<3||lz<3)return 1;var bh=11+Math.floor(W.hash(Math.floor(x/16),3,Math.floor(z/16))*4)*3;return bh+Math.min(3,Math.min(lx-3,15.9-lx,lz-3,15.9-lz)*0.8);},
      top:function(x,z,y){if(y<2)return P.street;var h=W.hash(Math.floor(x/16),7,Math.floor(z/16));return h>0.66?P.roof3:(h>0.33?P.roof:P.roof2);},
      side:function(x,y,z){var h=W.hash(Math.floor(x/16),9,Math.floor(z/16)),wl=WALLS[Math.floor(h*9)];return(W.hash(Math.floor(x/4),Math.floor(y/3),Math.floor(z/4))>0.9&&y>3)?P.winLit:P[wl[y%7<3.5?0:1]];},floor:-1});
    var fg=B.grid(0.25,{floorY:-2}),g=B.grid(0.5,{floorY:-2}),r=W.rng(8),i,z;
    BLD.forEach(function(b){var zm=(b.a0+b.a1)/2,near=!b.back&&b.face!=='z+'&&(b.face==='x+'?zm>-260:zm>-150);build(near?fg:g,near?0.25:0.5,b);});
    /* quays: paved, with a white stone edge */
    g.fill(-80,80,-1,1.25,-252,-6,function(x,y,z){var l=bankL(z),rr=bankR(z);if(x<l&&x>l-qL(z)-1)return(x>l-0.5||y<0.5)?P.trim:P.pave;if(x>rr&&x<rr+qR(z)+1)return(x<rr+0.5||y<0.5)?P.trim:P.pave;return -1;});
    /* the Riva del Vin: awnings over the restaurant fronts, cream umbrellas along the water, a tree */
    BLD.forEach(function(b){if(b.face!=='x-'||b.back||b.a1<-205||b.a1>-50)return;var col=(b.seed&1)?P.awn:P.awn2;
      fg.fill(b.X-3.5,b.X,3,4,b.a0+1,b.a1-1,function(x,y,z){var d=b.X-x,top=3.9-d*0.22;return(y<top&&y>top-0.3)?((b.seed&2)&&(Math.floor(z)&1)?P.umb:col):-1;});});
    for(z=-64;z>-204;z-=5.2){var ux=bankR(z)+2.6;if(z<-104&&z>-152)continue;if(WIN){fg.box(ux-0.1,ux+0.1,1.25,4.1,z-0.1,z+0.1,P.pole);fg.box(ux-0.3,ux+0.3,2.4,3.9,z-0.3,z+0.3,P.umb);continue;}     /* winter: furled */
      fg.box(ux-1.6,ux+1.6,3.6,3.85,z-1.6,z+1.6,P.umb);fg.box(ux-0.9,ux+0.9,3.85,4.1,z-0.9,z+0.9,P.umb);fg.box(ux-0.1,ux+0.1,1.25,3.6,z-0.1,z+0.1,P.pole);}
    W.tree(g,'round',bankR(-186)+5,1.25,-186,1.5,5,WIN?{bare:true,trunk:P.trunk,twig:P.trunk}:{trunk:P.trunk,leaf:[P.leaf,P.leaf2]});
    /* the left quay: two vaporetto stops (floating pontoons with flat roofs), kiosks */
    [[-92,16],[-116,16]].forEach(function(q){var px=bankL(q[0]);fg.box(px,px+6,0.2,0.9,q[0]-q[1]/2,q[0]+q[1]/2,P.pont);
      fg.fill(px+0.5,px+5.5,0.9,3.6,q[0]-q[1]/2+0.5,q[0]+q[1]/2-0.5,function(x,y,zz){if(y>3.2)return P.pont;if(y>2.9)return P.vapY;var e=x<px+0.75||x>px+5.25||zz<q[0]-q[1]/2+0.75||zz>q[0]+q[1]/2-0.75;if(!e)return -1;return(y>1.6&&(Math.floor(zz*0.8)&1))?P.winDark:P.white;});});
    [-72,-140,-168,-204].forEach(function(kz,k){var kx=bankL(kz)-5;fg.box(kx-1.6,kx+1.6,1.25,3.6,kz-1.6,kz+1.6,k&1?P.cr:P.white);fg.box(kx-2,kx+2,3.6,4.0,kz-2,kz+2,k&1?P.shG:P.blueB);fg.box(kx+1.6,kx+1.85,2.1,3.1,kz-1,kz+1,P.winDark);});
    /* people on both quays */
    for(i=0;i<110;i++){var left=r()<0.5,pz=left?-40-r()*205:-58-r()*150,px2=left?bankL(pz)-1.5-r()*(qL(pz)-4):bankR(pz)+1.2+r()*4.5,sc=[P.s1,P.s2,P.s3,P.s4,P.oc][Math.floor(r()*5)];
      fg.box(px2-0.2,px2+0.2,1.25,2.0,pz-0.2,pz+0.2,P.s4);fg.box(px2-0.25,px2+0.25,2.0,2.75,pz-0.25,pz+0.25,sc);fg.box(px2-0.15,px2+0.15,2.75,3.0,pz-0.15,pz+0.15,P.skin);}
    /* mooring poles, the field of covered gondolas off the Riva del Vin, launches and gondolas along the left quay */
    function pole(G,x,zz,h,st){G.fill(x-0.13,x+0.13,-1,h,zz-0.13,zz+0.13,function(px,py,pz){return st?((Math.floor(py*1.6)&1)?[P.pole1,P.pole3,P.pole1][st-1]:P.pole2):P.pole;});}
    [[-108,6],[-128,6],[-148,6]].forEach(function(q){for(var k3=0;k3<q[1];k3++){var gz=q[0]-k3*2.5,gx=bankR(gz)-7.2;gondolaShape(fg,gx,gz,true,true);if(k3%2===0){pole(fg,bankR(gz)-13.8,gz+1.25,2.6,0);pole(fg,bankR(gz)-0.9,gz+1.25,3,(k3%3)+1);}}});
    for(z=-58;z>-100;z-=7.5)for(var k2=0;k2<2;k2++)if(r()<0.75)pole(fg,bankR(z)-1.5-k2*4-r()*2.5,z+r()*4,2.2+r()*1.2,r()<0.3?2:0);
    for(z=-34;z>-240;z-=13.5){if(z<-78&&z>-128)continue;var lx=bankL(z)+1.5;if(r()<0.7)gondolaShape(fg,lx,z-6,false,r()<0.7);else{fg.fill(lx-1.1,lx+1.1,-0.4,0.9,z-9,z-3,function(x,y,zz){var t=(zz-z+6)/3,w=1.05*(1-Math.pow(Math.abs(t),3));return Math.abs(x-lx)<w?(y>0.5?P.white:P.deckW):-1;});}
      if(r()<0.5)gondolaShape(fg,lx+2.2,z-6.5,false,true);pole(fg,bankL(z)+0.5,z,3,r()<0.5?2:0);pole(fg,bankL(z)+4.2,z,2.6,0);}
    /* the vaporetto stop on this bank lies well clear of the gondola mooring (which ends at z = -161) */
    vapShape(fg,bankR(-198)-3.4,-200);vapShape(fg,bankR(-198)-9.6,-193);
    g.box(bankR(-198)-0.8,bankR(-198),0.2,0.9,-212,-181,P.pont);
    LAMPS.forEach(function(l){fg.box(l[0]-0.1,l[0]+0.1,1.25,4,l[2]-0.1,l[2]+0.1,P.winDark);fg.box(l[0]-0.25,l[0]+0.25,4,4.6,l[2]-0.25,l[2]+0.25,P.lamp);});
    /* the two obelisks on the palace at the bend, the brick campanile and a dome on the skyline */
    [30,40].forEach(function(ox){g.fill(ox-1,ox+1,23,34,-478,-476,function(x,y,zz){var s=1-(y-23)/11*0.85;return Math.abs(x-ox)<s&&Math.abs(zz+477)<s?P.trim:-1;});});
    var CX=24,CZ=-820;g.fill(CX-5,CX+5,0,48,CZ-5,CZ+5,function(x,y,zz){var e=Math.max(Math.abs(x-CX),Math.abs(zz-CZ));if(e>4.5)return -1;return(e>4&&(Math.floor((x+zz)/2)&1))?P.te:P.brick;});
    g.fill(CX-5.2,CX+5.2,48,56,CZ-5.2,CZ+5.2,function(x,y,zz){var lx=x-CX,lz=zz-CZ,e=Math.max(Math.abs(lx),Math.abs(lz));if(e>5)return -1;var u=Math.abs(lx)>Math.abs(lz)?lz:lx;if(e>4&&y>49.5&&y<54&&Math.abs(((u+20)%2.6)-1.3)<0.7)return P.winDark;return P.trim;});
    g.fill(CX-4.5,CX+4.5,56,70,CZ-4.5,CZ+4.5,function(x,y,zz){var ins=(y-56)/14*4.5;return Math.max(Math.abs(x-CX),Math.abs(zz-CZ))<=4.5-ins?P.green:-1;});
    var DX=-189,DZ=-670;g.cyl(DX,DZ,9,0,26,P.gy);g.lathe(DX,DZ,26,36,function(y){var t=(y-26)/10;return 9.5*Math.sqrt(Math.max(0,1-t*t));},P.green);g.cyl(DX,DZ,1.6,35,40,P.trim);
    g.box(-130,-122,0,38,-739,-731,P.brick);g.fill(-130,-122,38,48,-739,-731,function(x,y,zz){var ins=(y-38)/10*4;return Math.max(Math.abs(x+126),Math.abs(zz+735))<=4-ins?P.roof2:-1;});
  },
  extras:function(E){
    var Z0=-455,Z1=35,SPAN=Z1-Z0;
    /* the clear channel between the moored boats: 21 m wide, its centre shifting left past the gondola mooring */
    function laneX(f,z){return xc(z)-1-4.25*W.sm(-60,-100,z)+f*10.5;}
    var B=[];
    [[-0.93,1,0.1,1],[-0.64,1,0.37,0],[-0.36,1,0.21,1],[0.58,-1,0.3,0],[0.9,-1,0.05,1]].forEach(function(o,k){for(var j=0;j<2;j++){var m=gondola(E,o[3]===1);m.userData.o=[o[0],o[1],o[2]+j*0.5];E.scene.add(m);B.push(m);}});
    for(var j=0;j<2;j++){var v=vaporetto(E);v.userData.o=[0.05,-1,0.42+j*0.5];v.userData.vap=1;E.scene.add(v);B.push(v);}
    return function(env){B.forEach(function(m,i){var o=m.userData.o,s=(((env.tt/120+o[2])%1)+1)%1*SPAN,z=o[1]>0?Z0+s:Z1-s,x=laneX(o[0],z),vx=(laneX(o[0],z+0.6)-laneX(o[0],z-0.6))*o[1],vz=1.2*o[1];
        m.position.set(x,(m.userData.vap?0.1:0.05)+0.06*Math.sin(env.tt*2*Math.PI/3+i),z);m.rotation.y=Math.atan2(-vx,-vz);m.rotation.z=0.03*Math.sin(env.tt*2*Math.PI/4+i);});};
  }
});
})();
