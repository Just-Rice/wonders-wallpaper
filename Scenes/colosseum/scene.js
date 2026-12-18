/* Colosseum, from the Palatine (0.6.0), after the Wikimedia photograph "Colosseum from the Palatine Hill - Rome, Italy -
   DSC01449" by Daderot (CC0). From the hill to the south-west you look across the side where the outer wall fell: the
   inner ring's two storeys of arches in front, the surviving outer wall behind them seen from inside (its attic windows
   open to the sky), the wall's west end standing full height at the left with its brick buttress, the east end's
   sloping buttress three-quarters of the way across. Below: the Arch of Constantine seen from behind, holm oaks,
   cypresses and umbrella pines on the slope, ruined tufa walls along the brow at the bottom of the picture, Rome beyond.
   The camera was solved from the photo (the wall ends, the arch and the horizon at the same places across the oval), then
   raised from 29 to 45 units and tilted to look down into the arena (2026-12-11, at the user's request): the brow's tufa
   walls and near trees now fall below the frame, and the gardens round the Colosseum fill its lower part.
   The monument itself was rebuilt in 0.4.1/0.4.2 after "Colosseum in Rome, Italy - April 2007" (Diliff): three arcades
   with engaged columns, an attic with windows and corbels, about 10.4 units per tier, 80 bays round the oval, pale
   travertine in ashlar courses with soot high up; built bay by bay so its curved faces are flat. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), Rome (41.9 N):
     spring: the lawns and parks fresh green, a clear spring sky, swifts back over the arches
     summer: the grass burnt to straw, a hot hazy sky, swifts screaming round the walls at dusk
     autumn: as before (the reference): warm dusk light, the starlings' murmurations beginning
     winter: green lawns again after the rains, a cool grey-blue sky, the great starling murmurations Rome is known for */
var S=W.season(41.89,12.49),WIN=S==='winter',SPR=S==='spring',SUM=S==='summer';
function by(o){return o[S]!==undefined?o[S]:o.autumn;}
var P=W.pal({
  trav:[0xdccdb2,0.06],trav2:[0xcfbfa2,0.06],travD:[0xa3927a,0.07],brick:[0xb39474,0.08],brick2:[0x9a7d62,0.08],marble:[0xe8e2d4,0.04],
  glowS:[0x655140,0.06,1],revS:[0x8a7a60,0.06,1],travM:[0xbdac8e,0.07],travL:[0xeadfc8,0.05],soot:[0x9a8f7c,0.08],brickA:[0xa98568,0.07],brickB:[0x9c785c,0.07],brickC:[0xb89174,0.07],
  dirt:[0x8d7258,0.1],plank:[0x7a5838,0.08],grassT:[0x6e8a48,0.12],pave:[0xb9ab90,0.08],gr1:[0xd9c08e,0.06],gr2:[0xc9ac7c,0.06],gr3:[0xe4d0a4,0.06],lawn:[by({autumn:0x6f8f45,spring:0x6e9c44,summer:0xa8975a,winter:0x648c42}),0.12],lawn2:[by({autumn:0x5f8039,spring:0x5e8c3a,summer:0x9a874e,winter:0x557d38}),0.12],dark:[0x3a332c,0.04],
  roofT:[0xb5653f,0.1],roofT2:[0xa45736,0.1],wallC:[0xdcc9a6,0.08],wallC2:[0xcfb68e,0.08],wallO:[0xd2a66c,0.07],wallR:[0xb8694c,0.07],win:[0xb8966a,0.06,1],winD:[0x9c8a70,0.06],
  pine:[0x3f5f33,0.14],pine2:[0x4d6e3a,0.14],trunk:[0x6a5038,0.08],oak:[0x344f2c,0.12],oak2:[0x40593a,0.12],twig:[0x5f4b38,0.08],
  tufa:[0xa29581,0.08],tufa2:[0x8c7f6c,0.08],tufa3:[0xb5a68d,0.07],tufaD:[0x6f6555,0.06],
  leafR:[by({autumn:0x8f9443,spring:0x7cab4c,summer:0x6e9442,winter:0x6e9442}),0.13],leafR2:[by({autumn:0x6f7f3a,spring:0x6a9840,summer:0x5f843a,winter:0x5f843a}),0.13],grass:[by({autumn:0x6d8a4a,spring:0x6c9446,summer:0x9c8e58,winter:0x648a46}),0.12]});
/* the camera above the brow of the Palatine, looking down about 5 degrees; its frame in plan: s ahead, l to the right */
var CAM={pos:[-127,45,305],target:[0,14,0],fov:20.5,yawSway:0.004,riseSway:0.3};
var CD=Math.hypot(CAM.pos[0],CAM.pos[2]),FX=-CAM.pos[0]/CD,FZ=-CAM.pos[2]/CD,RX=-FZ,RZ=FX,TANH=Math.tan(CAM.fov*Math.PI/360)*16/9;
function local(x,z){var dx=x-CAM.pos[0],dz=z-CAM.pos[2];return[dx*FX+dz*FZ,dx*RX+dz*RZ];}
function world(s,l){return[CAM.pos[0]+FX*s+RX*l,CAM.pos[2]+FZ*s+RZ*l];}
/* the slope of the Palatine: level just behind the brow, then falling away faster than the bottom of the picture, so
   the frame looks over the brow straight down to the valley */
function pal(x,z){var q=local(x,z),s=q[0],l=q[1],e=3+2.5*W.noise(l*0.08,1,31),h=s<e?27.3:27.3-0.3*(s-e);return Math.max(0,h-Math.max(0,Math.abs(l)-75)*0.3);}
var A=78,BZ=64,L=71,N=80,BAY=5.59,THC=Math.atan2(CAM.pos[2],CAM.pos[0]),PHB=THC-0.72,GAP=1.9,GAPW=1.8,AHW=1.75,TOPY=45.4,DIN=-4.6;
var SHELL=1-3.2/L;
function dph(phi){return Math.atan2(Math.sin(phi-PHB),Math.cos(phi-PHB));}
/* how high the outer wall still stands at a bearing: whole round the far side; at its west end (left of the picture) a
   steep stepped brick buttress, at its east end the long sloping one; nothing along the fallen side between */
function outerLimit(phi){var d=dph(phi);if(d>=GAPW||d<=-GAP)return TOPY;
  if(d>GAPW-0.04)return TOPY*Math.ceil((d-GAPW+0.04)/0.04*4)/4;
  if(d<-GAP+0.17)return TOPY*(-GAP+0.17-d)/0.17;return 0;}
function butt(d){return(d>GAPW-0.04&&d<GAPW)||(d<-GAP+0.17&&d>-GAP);}
function colos(x,y,z){
  var ex=x/A,ez=z/BZ,rho=Math.sqrt(ex*ex+ez*ez);if(rho>1.012)return -1;
  var th=Math.atan2(ez,ex),f=th/(2*Math.PI)*N,k=Math.floor(f),fr=f-k,u=(fr-0.5)*BAY,au=Math.abs(u),phi=Math.atan2(z,x),c=Math.cos(phi-PHB);
  var trav=W.hash(x*2,y*2,z*2)>0.5?P.trav:P.trav2;
  if(rho>=SHELL)return -1;   /* the outer facade is built bay by bay below */
  /* ---- ambulatory floors between the outer and second rings ---- */
  if(rho>0.888){if(y<0.5)return P.pave;if(((y>11&&y<12)||(y>21.5&&y<22.5))&&outerLimit(phi)>y+1)return P.travD;return -1;}   /* the ambulatory: paving, and the vaults between storeys */
  /* ---- second ring: two storeys of arches, broken towards the camera ---- */
  if(rho>=0.855&&RING2(phi))return -1;   /* built bay by bay (buildRing2) where the outer wall has fallen */
  if(rho>=0.855){var hl2=33.5-W.sm(0.2,0.95,c)*(2+9*W.noise(phi*12,2,8))-(W.hash(k,3,9)>0.7?3:0);if(y>hl2)return -1;
    if(y<11){if(au<=1.9&&y>0.5&&(y<7.4||y<7.4+Math.sqrt(3.61-u*u)))return 0;}
    else if(y>12&&y<21.5){if(au<=1.9&&(y<18.2||y<18.2+Math.sqrt(3.61-u*u)))return 0;}
    else if(y>23&&y<30&&k%2===0&&au<1.1&&y<28.2)return 0;
    if((y>10.5&&y<12)||(y>21&&y<22.5))return P.travD;
    var row2=Math.floor(y/1.0),hb=W.hash(Math.floor((u+k*BAY+(row2&1))/2),row2,4);
    if(au>1.9&&y<21)return(au<2.5&&(c>0.2||rho>0.876))?P.revS:(hb>0.5?P.trav2:P.travM);   // travertine piers; their flanks catch the lights after dark
    return hb>0.7?P.brick2:(hb>0.25?P.brick:P.travM);}                      // tufa and brick above
  if(rho>=0.836&&y<21&&y>0.5&&RING2(phi))return rho<0.845?P.glowS:-1;             // the lit passage behind the exposed arches (clear of the ring's inner face)
  /* ---- seating (cavea) over brick radial walls ---- */
  var ys=5+(rho-0.585)/0.27*25;
  if(rho>=0.585){
    var hole=c>0.15&&W.noise(phi*8,rho*14,5)>0.55;
    if(y>ys)return -1;
    if(y>ys-2.5&&!hole){if(c>0.1)return W.hash(x,y,z)>0.4?P.brick:P.brick2;return(Math.floor(ys)&1)?P.trav:P.trav2;}
    if((k%2===0&&au<0.5)||(rho>0.74&&rho<0.76))return P.brick2;return -1;}
  /* ---- podium ---- */
  if(rho>=0.57){if(y>5.5)return -1;return y>5?P.marble:P.travD;}
  /* ---- arena: hypogeum maze, part covered by the restored wooden floor ---- */
  if(y<-2.5)return P.dirt;
  if(x>22&&y>3.4&&y<4)return P.plank;
  if(y<3.5){var mz=((z+50)%3.2+3.2)%3.2,mx=((x+60)%9+9)%9;if((Math.abs(mz-1.6)<0.4&&Math.abs(z)>1.6)||Math.abs(mx-4.5)<0.4)return P.brick2;}
  return -1;}
/* ---- the outer facade, bay by bay: local coords u along the wall (+-BAY/2), y up, d outward from the face ---- */
var TI=[{y0:0.6,y1:10.4,sp:6.85},{y0:11.2,y1:21.2,sp:17.45},{y0:22.0,y1:32.0,sp:28.25}];
function ashlar(U,y){var row=Math.floor(y/0.75),h=W.hash(Math.floor((U+(row&1)*0.75)/1.5),row,5);return h>0.88?P.travM:(h>0.45?P.trav:P.trav2);}
function bayC(u,y,d,ib,th){var au=Math.abs(u),pier=BAY/2-au,U=u+ib*BAY;
  if(d<DIN||d>1.3)return -1;
  var tu=th+u/BAY*6.2832/N,phu=Math.atan2(BZ*Math.sin(tu),A*Math.cos(tu)),dd=dph(phu),ymax=outerLimit(phu);
  if(butt(dd)){                                          /* the brick buttresses that prop the two ends */
    if(y>ymax||d>0.5-y*0.004)return -1;var rb=Math.floor(y/0.5),bh=W.hash(Math.floor((U+(rb&1)*0.5)/1.0),rb,8);return bh>0.6?P.brickB:(bh>0.2?P.brickA:P.brickC);}
  if(y>ymax)return -1;
  var tone=ashlar(U,y);if(y>22&&W.noise(U*0.45,y*0.07,9)>0.64+(TOPY-y)*0.012)tone=P.soot;
  if(y<0.6)return d<=0.2?P.travD:-1;
  /* cornices between the tiers: strong projecting bands with a shadow line beneath */
  var cb=[[10.4,11.2],[21.2,22.0],[32.0,33.2]];
  for(var q=0;q<3;q++)if(y>=cb[q][0]&&y<cb[q][1]){var pr=0.5+0.4*(y-cb[q][0])/(cb[q][1]-cb[q][0]);return d<=pr?(y-cb[q][0]<0.25?P.travD:P.travL):-1;}
  if(y>=33.2){                                           /* attic: plain wall, flat pilasters, windows in every other bay, mast corbels, cornice */
    if(d>0){if(y>TOPY-0.9)return d<=0.6?P.travL:-1;
      if(pier<=0.45&&d<=0.25)return y>TOPY-2.2?P.travL:tone;
      if(y>TOPY-3.6&&y<TOPY-2.6&&d<=0.6&&Math.abs(((u+BAY/2)%1.86)-0.93)<0.28)return P.travL;
      return -1;}
    if(ib%2===0&&au<0.8&&y>36.4&&y<39.6)return 0;                                   /* the attic windows, open to the sky */
    return tone;}
  for(var t=0;t<3;t++){var T=TI[t];if(y>=T.y0&&y<T.y1){
    var inArch=au<=AHW&&(y<T.sp||y<T.sp+Math.sqrt(Math.max(0,AHW*AHW-u*u)));
    if(inArch)return 0;                                                               // an open arch, through to the ambulatory and the inner ring
    if(d>0){var cr=Math.hypot(u,y-T.sp);
      if(y>=T.sp&&cr<AHW+0.45&&d<=0.25)return P.travL;                              // archivolt
      if(y>T.sp+AHW-0.02&&y<T.sp+AHW+0.85&&au<0.38&&d<=0.5)return P.travL;          // keystone
      if(y>=T.sp-0.45&&y<T.sp&&au<AHW+0.5&&d<=0.3)return P.travL;                   // impost
      var hc=y>T.y1-1.0?0.8:(y<T.y0+0.5?0.75:0.6);                                    // capital, base, shaft of the engaged column
      if(pier<hc&&d<=hc*Math.sqrt(1-(pier/hc)*(pier/hc))+0.05)return(y>T.y1-1.0||y<T.y0+0.5)?P.travL:tone;
      return -1;}
    return(d<=-0.5&&d>DIN+0.5)?P.revS:tone;}}                                        // the tunnel linings are lit from inside after dark
  return d<=0?tone:-1;}
/* the second ring where the outer wall has fallen: built bay by bay like the outer facade, so its faces are flat instead of
   a staircase of voxels round the curve. Two storeys of deep arches with archivolts and imposts, travertine piers, the
   brick and tufa wall above, its top broken towards the camera. d: 0 its outer face, -2.6 its inner. */
var R2=0.888;
function RING2(phi){return outerLimit(phi)<30;}
function ring2C(u,y,d,ib,th){var au=Math.abs(u)*R2,phi=th+u/(BAY*R2)*6.2832/N,c=Math.cos(phi-PHB),k=ib,U=u+ib*BAY;
  if(d<-2.6||d>0.35)return -1;
  var hl2=33.5-W.sm(0.2,0.95,c)*(2+9*W.noise(phi*12,2,8))-(W.hash(k,3,9)>0.7?3:0);if(y>hl2)return -1;
  if((y>10.5&&y<12)||(y>21&&y<22.5))return d<=0.3?P.travD:-1;                                          /* the string courses */
  if(d>0)return -1;
  var SP=[[0.5,11,7.4],[12,21.5,18.2]];
  for(var q=0;q<2;q++){var T=SP[q];if(y>T[0]&&y<T[1]){
    if(au<=1.9&&(y<T[2]||y<T[2]+Math.sqrt(Math.max(0,3.61-au*au))))return 0;                              /* the arch */
    var cr=Math.hypot(au,y-T[2]);if(y>=T[2]&&cr<2.35&&d>-0.25)return P.travL;                            /* archivolt */
    if(y>=T[2]-0.4&&y<T[2]&&au<2.3&&d>-0.25)return P.travL;                                              /* impost */
    var row=Math.floor(y/0.75),h=W.hash(Math.floor((U+(row&1)*0.75)/1.5),row,6);return h>0.5?P.trav2:P.travM;}}
  if(y>23&&y<30&&k%2===0&&au<1.1&&y<28.2)return 0;                                                       /* windows above */
  var r2=Math.floor(y/0.5),hb=W.hash(Math.floor((U+(r2&1)*0.5)/1.0),r2,4);return hb>0.7?P.brick2:(hb>0.25?P.brick:P.travM);}
function buildRing2(g,vs,ib){var th=(ib+0.5)/N*2*Math.PI;if(!RING2(Math.atan2(BZ*Math.sin(th),A*Math.cos(th))))return;
  var cx=A*R2*Math.cos(th),cz=BZ*R2*Math.sin(th),nxr=Math.cos(th)/A,nzr=Math.sin(th)/BZ,nl=Math.hypot(nxr,nzr),nx=nxr/nl,nz=nzr/nl,tx=-nz,tz=nx,sp=vs*0.5,bw=BAY*R2;
  for(var u=-bw/2;u<bw/2;u+=sp)for(var d=-2.6;d<0.35;d+=sp)for(var y=vs*0.5;y<34;y+=vs){var c=ring2C(u/R2,y,d,ib,th);if(c<0)continue;g.set(cx+tx*u+nx*d,y,cz+tz*u+nz*d,c);}}
function buildBay(g,vs,ib){var th=(ib+0.5)/N*2*Math.PI,cx=A*Math.cos(th),cz=BZ*Math.sin(th),nxr=Math.cos(th)/A,nzr=Math.sin(th)/BZ,nl=Math.hypot(nxr,nzr),nx=nxr/nl,nz=nzr/nl,tx=-nz,tz=nx,sp=vs*0.5;
  if(outerLimit(Math.atan2(cz,cx)+0.05)<0.6&&outerLimit(Math.atan2(cz,cx)-0.05)<0.6)return;
  for(var u=-BAY/2;u<BAY/2;u+=sp)for(var d=DIN;d<1.3;d+=sp)for(var y=vs*0.5;y<TOPY+0.5;y+=vs){
    var c=bayC(u,y,d,ib,th);if(c<0)continue;g.set(cx+tx*u+nx*d,y,cz+tz*u+nz*d,c);}}

var LAMPS=[];(function(){for(var k=0;k<N;k++){var th=(k+0.5)/N*2*Math.PI,x=Math.cos(th)*A*1.01,z=Math.sin(th)*BZ*1.01,dd=dph(Math.atan2(z,x));
  if(dd>=GAPW||dd<=-GAP)[6,17,28].forEach(function(y){LAMPS.push([x*0.97,y,z*0.97]);});}})();

W.start({
  camera:CAM,
  fog:by({autumn:{near:420,far:2200},spring:{near:480,far:2500},summer:{near:380,far:1900},winter:{near:400,far:2100}}),
  shadow:{center:[-30,15,70],r:175},
  sun:by({autumn:{az:[1.2,-0.55],tint:[1,0.8,0.58],amt:0.7,boost:1.3,ambient:1.3},spring:{az:[1.2,-0.55],tint:[1,0.85,0.66],amt:0.65,boost:1.25,ambient:1.3},
    summer:{az:[1.2,-0.55],tint:[1,0.78,0.52],amt:0.75,boost:1.4,ambient:1.25},winter:{az:[1.2,-0.55],tint:[1,0.84,0.68],amt:0.6,boost:1.15,ambient:1.35}}),
  sky:by({autumn:{horizon:'#f4c8a2',amt:0.7},spring:{horizon:'#eedfcc',amt:0.6,zenith:'#5f92cc',zamt:0.6},summer:{horizon:'#f2d6b4',amt:0.8,zenith:'#8fb0cf',zamt:0.7},
    winter:{horizon:'#e2dcd4',amt:0.7,zenith:'#7f9cbd',zamt:0.7}}),
  /* starlings gather over Rome from autumn to late winter; swifts fill the summer sky */
  birds:SPR||SUM?{kind:'swallow',n:22,center:[-10,0],ringR:46,rz:38,ringH:40,spreadH:14,scale:1.6}:{kind:'starling',n:WIN?150:120,center:[-10,0],ringR:42,rz:34,ringH:56,spreadH:8,scale:1.3},
  lamps:{pts:LAMPS,color:0xffc070,size:4.2},
  clouds:by({autumn:undefined,spring:{n:14,size:1.2},summer:{n:5},winter:{n:22,size:1.3}}),
  music:{root:57,scale:[0,2,3,5,7,9,10],step:0.75,density:0.35,lead:'pluck',tone:{bright:0.5,decay:0.997},pad:true,padLp:800,nature:WIN?['birds','wind']:['birds','crickets']},
  loopHour:17.6,
  build:function(B){
    B.plane(-3000,3000,-3000,3000,-0.02,by({autumn:0x6d8a4a,spring:0x6c9446,summer:0x9c8e58,winter:0x648a46}));
    /* Rome beyond, on the Oppian and Esquiline hills rising behind the Colosseum: blocks of buildings, lit windows at night */
    function lift(x,z){return 14*W.sm(330,560,local(x,z)[0]);}
    function nearCity(x,z){var s=local(x,z)[0];return s<720;}
    B.heightfield({x0:-900,z0:-900,nx:300,nz:300,cell:6,step:3,mask:function(x,z){return Math.hypot(x/1.2,z)>230&&local(x,z)[0]>270&&!nearCity(x,z)&&Math.hypot(x,z)<900;},
      h:function(x,z){var b=lift(x,z),bx=((x%22)+22)%22,bz=((z%22)+22)%22;if(bx<4||bz<4)return b;var hh=W.hash(Math.floor(x/22),3,Math.floor(z/22));
        var park=W.fbm(x*0.004,z*0.004,2,7)>0.62;return b+(park?(W.hash(Math.floor(x/4),5,Math.floor(z/4))>0.5?3:0):5+Math.floor(hh*4)*3);},
      top:function(x,z,y){var yy=y-lift(x,z);if(yy<1)return P.grass;if(yy<4)return P.pine;return W.hash(Math.floor(x/22),7,Math.floor(z/22))>0.4?P.roofT:P.roofT2;},
      side:function(x,y,z){var yy=y-lift(x,z);if(yy<4&&yy>0.5&&W.hash(Math.floor(x/6),2,Math.floor(z/6))>0.7)return P.pine2;var w=W.hash(Math.floor(x/6),Math.floor(y/3),Math.floor(z/6));return w>0.78?P.win:(w>0.4?P.wallC:P.wallC2);},floor:-2});
    /* the streets nearest the Colosseum in finer cells: storeys of windows, ochre and Roman-red walls, tiled roofs */
    function blk(x,z){return[Math.floor(x/22),Math.floor(z/22)];}
    B.heightfield({x0:-238,z0:-432,nx:396,nz:386,cell:1.5,step:1.5,mask:function(x,z){return Math.hypot(x/1.2,z)>230&&local(x,z)[0]>270&&nearCity(x,z);},
      h:function(x,z){var b=lift(x,z),bx=((x%22)+22)%22,bz=((z%22)+22)%22;if(bx<4||bz<4)return b;var k=blk(x,z),hh=W.hash(k[0],3,k[1]);
        if(W.fbm(x*0.004,z*0.004,2,7)>0.62)return b+(W.hash(Math.floor(x/4),5,Math.floor(z/4))>0.5?4.5:0);
        var inner=bx>7&&bx<19&&bz>7&&bz<19;return b+(inner?3:6+Math.floor(hh*5)*3);},                     /* courtyards inside the blocks */
      top:function(x,z,y){var yy=y-lift(x,z);if(yy<1)return W.hash(Math.floor(x/3),1,Math.floor(z/3))>0.5?P.pave:P.trav2;if(yy<5)return P.pine;var k=blk(x,z);return W.hash(k[0],7,k[1])>0.4?P.roofT:P.roofT2;},
      side:function(x,y,z){var yy=y-lift(x,z),k=blk(x,z),hc=W.hash(k[0],8,k[1]);if(yy<4.5&&W.hash(Math.floor(x/4),5,Math.floor(z/4))>0.5&&W.fbm(x*0.004,z*0.004,2,7)>0.62)return P.pine2;
        var fl=Math.floor(yy/1.5),col=Math.floor((x+z)/1.5);if(fl>=1&&(fl&1)&&!(col&1)){var lw=W.hash(col,fl,k[0]*31+k[1]);if(lw>0.12)return lw>0.55?P.win:P.winD;}
        return hc>0.66?P.wallR:(hc>0.3?P.wallO:P.wallC);},floor:-2});
    var g=B.grid(0.5,{floorY:-3});
    g.fill(-A-1,A+1,-3,49,-BZ-1,BZ+1,colos);
    /* the outer wall all round where it stands (the far side is seen from inside), and the inner ring along the fallen
       side; the parts whose fronts face the camera in quarter-unit blocks */
    var fg=B.grid(0.25,{floorY:0});
    for(var ib=0;ib<N;ib++){var th=(ib+0.5)/N*2*Math.PI,front=Math.cos(Math.atan2(BZ*Math.sin(th),A*Math.cos(th))-THC)>-0.05;
      buildBay(front?fg:g,front?0.25:0.5,ib);buildRing2(front?fg:g,front?0.25:0.5,ib);}
    /* the valley floor between the hill and the Colosseum: gravel squares and lawns */
    g.fill(-150,80,-0.5,0,15,300,function(x,y,z){if(Math.hypot(x/A,z/BZ)<1.3||pal(x,z)>0.05)return -1;var n=W.fbm(x*0.07,z*0.07,3,3),l=W.fbm(x*0.03+5,z*0.03,3,9);if(l>0.56)return n>0.5?P.lawn:P.lawn2;return n>0.56?P.gr3:(n>0.42?P.gr1:P.gr2);});
    /* paving round the amphitheatre */
    g.fill(-A*1.32,A*1.32,0,0.5,-BZ*1.32,BZ*1.32,function(x,y,z){var r=Math.hypot(x/A,z/BZ);return r>1&&r<1.3?(W.hash(Math.floor(x),1,Math.floor(z))>0.5?P.pave:P.trav2):-1;});
    /* a few fallen blocks */
    for(var i=0;i<14;i++){var a=W.hash(i,1,1)*6.283,r=1.06+W.hash(i,2,1)*0.18;var bx=Math.cos(a)*A*r,bz=Math.sin(a)*BZ*r;g.box(bx-0.75,bx+0.75,0.5,1.5,bz-0.5,bz+0.5,P.travD);}
    /* the Palatine under the camera (below the frame: it carries the trees and casts their ground) */
    B.heightfield({x0:-176,z0:190,nx:68,nz:74,cell:2,step:1,h:pal,top:function(x,z){return W.hash(Math.floor(x),4,Math.floor(z))>0.5?P.grass:P.lawn2;},side:function(){return P.dirt;},floor:-1});
    /* ruined tufa walls on the brow, whose tops run along the bottom of the picture: courses of blocks with recessed
       joints, crumbling ends, grass on top. s0: distance ahead, [l0,l1]: across, top: height of the top */
    var rg=B.grid(0.125);
    function ruin(s0,l0,l1,top,sd,openL){var c=[world(s0-0.3,l0),world(s0-0.3,l1),world(s0+1.2,l0),world(s0+1.2,l1)],yb=pal(c[0][0],c[0][1])-1;
      rg.fill(Math.min(c[0][0],c[1][0],c[2][0],c[3][0]),Math.max(c[0][0],c[1][0],c[2][0],c[3][0]),yb,top+0.8,Math.min(c[0][1],c[1][1],c[2][1],c[3][1]),Math.max(c[0][1],c[1][1],c[2][1],c[3][1]),function(x,y,z){
        var q=local(x,z),s=q[0]-s0,l=q[1];if(s<0||s>0.9||l<l0||l>l1)return -1;
        var e=openL?l-l0:l1-l,tp=top+0.3*(W.noise(l*0.9,sd,3)-0.5)-Math.max(0,1.2-e)*0.7-(W.hash(Math.floor(l/0.6),9,sd)>0.8?0.375:0);
        if(y>tp){var tf=W.hash(Math.floor(l*8),Math.floor(s*8),sd);return y<tp+(tf>0.55?0.125*(1+Math.floor(W.hash(Math.floor(l*8),2,sd)*3)):0)?(tf>0.8?P.lawn:P.grass):-1;}
        var row=Math.floor(y/0.375),off=(row&1)*0.3+W.hash(row,1,sd)*0.2,bl=(l+off)/0.6,blk=Math.floor(bl);
        if(s<0.13&&(bl-blk<0.2||y-row*0.375<0.125))return -1;                                     /* joints set back */
        var h=W.hash(blk,row,sd);return y>tp-0.13&&W.hash(Math.floor(l*8),3,sd)>0.6?P.tufaD:(h>0.66?P.tufa3:(h>0.33?P.tufa:P.tufa2));});}
    ruin(22,-9.5,-3.4,25.75,1,false);ruin(26,2.0,9.5,24.25,2,true);
    /* the Arch of Constantine, seen from behind (through W.place, so the trees keep clear of it) */
    W.place(g,function(g){
    g.fill(-52.5,-27.5,0,21,105,112,function(x,y,z){var lx=x+40;
      if(Math.abs(lx)<3.3&&y<8.2+(Math.abs(lx)<3.3?Math.sqrt(Math.max(0,3.3*3.3-lx*lx)):0))return 0;
      if(Math.abs(Math.abs(lx)-8.2)<1.7&&y<5.8+Math.sqrt(Math.max(0,1.7*1.7-(Math.abs(lx)-8.2)*(Math.abs(lx)-8.2))))return 0;
      if(y>15&&y<20&&Math.abs(lx)<8&&z>111.5)return P.travD;
      if(y>14.5&&y<15)return P.trav2;return W.hash(x*2,y*2,z*2)>0.5?P.marble:P.trav;});
    [-11,-5.6,5.6,11].forEach(function(c){g.cyl(-40+c,112.6,0.75,2,14.5,P.marble);g.box(-40+c-1,-40+c+1,0,2,111.6,113.6,P.trav2);});
    },{gap:0});
    /* the trees of the photo, by where they stand in the frame (fraction across, distance ahead): holm oaks dark and
       dense, an umbrella pine behind the arch, a plane tree, umbrella pines to the right */
    var tg25=B.grid(0.25);
    var leafR=WIN?{bare:true,trunk:P.trunk,twig:P.twig}:{trunk:P.trunk,leaf:[P.leafR,P.leafR2]};
    [[0.06,84,'round',2.1,leafR],[0.31,56,'cypress',1.45,{trunk:P.trunk,leaf:[P.oak,P.oak2]}],[0.585,68,'cypress',1.6,{trunk:P.trunk,leaf:[P.oak,P.oak2]}],
     [0.54,92,'umbrella',1.7,null],[0.72,76,'round',2.3,leafR],[0.81,112,'umbrella',1.6,null],[0.91,100,'umbrella',1.5,null],[0.99,126,'umbrella',1.6,null],
     [0.18,150,'umbrella',1.4,null],[0.44,142,'round',1.2,leafR],[-0.03,120,'cypress',1.4,{trunk:P.trunk,leaf:[P.oak,P.oak2]}]].forEach(function(t,j){
      var w=world(t[1],(t[0]-0.5)*2*t[1]*TANH),gy=pal(w[0],w[1]);
      W.place(t[1]<100?tg25:g,function(tg){W.tree(tg,t[2],w[0],gy-0.3,w[1],t[3],j*37+11,t[4]||{trunk:P.trunk,leaf:[P.pine,P.pine2]});});});
    /* gardens round the Colosseum, like the park beside it: lawns with paths, and groves of umbrella pine, holm oak and plane */
    function inRing(x,z){var rr=Math.hypot(x/A,z/BZ),rc=Math.hypot(x/1.2,z);return rr>=1.3&&rc<236&&pal(x,z)<=0.05&&local(x,z)[0]>120;}
    /* would a tree there cover the arcades or the Arch of Constantine? (its top seen above their foot) */
    var AQ=local(-40,112),AF0=0.5+(AQ[1]-14)/(2*AQ[0]*TANH),AF1=0.5+(AQ[1]+14)/(2*AQ[0]*TANH);
    function hidesFace(px,pz,top){var q=local(px,pz),fx=0.5+q[1]/(2*q[0]*TANH),ang=(CAM.pos[1]-top)/q[0];
      if(q[0]<AQ[0]-6&&fx>AF0-0.02&&fx<AF1+0.02&&ang<CAM.pos[1]/AQ[0]+0.01)return true;
      return q[0]<CD-40&&fx>0.1&&fx<0.88&&ang<CAM.pos[1]/CD-0.013;}
    g.fill(-270,270,-0.5,0,-260,300,function(x,y,z){if(!inRing(x,z))return -1;
      if(Math.abs(W.noise(x*0.012,z*0.012,41)-0.5)<0.022)return W.hash(Math.floor(x),2,Math.floor(z))>0.5?P.gr1:P.gr2;   /* paths */
      return W.fbm(x*0.06,z*0.06,2,43)>0.5?P.lawn:P.lawn2;});
    var lr=WIN?{bare:true,trunk:P.trunk,twig:P.twig}:{trunk:P.trunk,leaf:[P.leafR,P.leafR2]};
    for(var ai=0,an=0;ai<900&&an<130;ai++){var aa=W.hash(ai,1,51)*6.283,ar=1.38+W.hash(ai,2,51)*1.7,apx=Math.cos(aa)*A*ar,apz=Math.sin(aa)*BZ*ar;
      if(!inRing(apx,apz)||W.fbm(apx*0.015,apz*0.015,2,53)<0.42)continue;
      var akd=W.hash(ai,3,51),akind=akd<0.5?'umbrella':(akd<0.75?'cypress':'round'),asc=akind==='umbrella'?1.2+W.hash(ai,4,51)*0.5:(akind==='cypress'?1.2+W.hash(ai,4,51)*0.4:1.5+W.hash(ai,4,51)*0.6);
      if(hidesFace(apx,apz,akind==='round'?asc*9:asc*11))continue;
      if(W.place(g,function(t){W.tree(t,akind,apx,0,apz,asc,ai*7+3,akind==='umbrella'?{trunk:P.trunk,leaf:[P.pine,P.pine2]}:(akind==='cypress'?{trunk:P.trunk,leaf:[P.oak,P.oak2]}:lr));}))an++;}
    /* umbrella pines round the far side of the Colosseum */
    /* (W.place: no two grow into each other) */
    for(var n=0,i=0;i<90&&n<16;i++){var pa=W.hash(i,9,3)*6.283,pr=1.45+W.hash(i,8,3)*1.6,px=Math.cos(pa)*A*pr,pz=Math.sin(pa)*BZ*pr;
      if(Math.cos(Math.atan2(pz,px)-THC)>0.1)continue;if(W.place(g,function(t){W.tree(t,'umbrella',px,0,pz,1.1+W.hash(i,7,3)*0.4,i*13,{trunk:P.trunk,leaf:[P.pine,P.pine2]});}))n++;}
  }
});
})();
