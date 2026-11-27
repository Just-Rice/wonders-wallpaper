/* Colosseum, rebuilt in 0.4.1 after the Wikimedia photograph "Colosseum in Rome, Italy - April 2007" (warm light glowing
   through the arches at dusk). Measured from the photo: three arcades of round arches (Doric, Ionic, Corinthian engaged
   half-columns between them) plus an attic with square windows and mast corbels; the tiers are nearly equal in height
   (about 10.4 units each, attic 10.7), separated by strongly projecting cornices; 80 bays round the oval; the outer wall
   survives on the near-left and is broken away towards the right, showing the stepped inner ring. The outer facade is
   built bay by bay in 1/4-unit blocks on the side facing the camera.
   Second pass (0.4.2): pale travertine laid in ashlar courses with soot staining high up, round engaged columns with
   capitals and bases, deep arches that read dark by day and glow at night, a taller attic with flat pilasters, windows
   and mast corbels, the sloping brick buttress that props the broken end, and the exposed second ring as three storeys
   of weathered travertine and tufa instead of red brick. The camera stands back so the whole oval fits, as in the photo. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), Rome (41.9 N):
     spring: the lawns and parks fresh green, a clear spring sky, swifts back over the arches
     summer: the grass burnt to straw, a hot hazy sky, swifts screaming round the walls at dusk
     autumn: as before (the reference): warm dusk light, the starlings' murmurations beginning
     winter: green lawns again after the rains, a cool grey-blue sky, the great starling murmurations Rome is known for */
var S=W.season(41.89),WIN=S==='winter',SPR=S==='spring',SUM=S==='summer';
function by(o){return o[S]!==undefined?o[S]:o.autumn;}
var P=W.pal({
  trav:[0xdccdb2,0.06],trav2:[0xcfbfa2,0.06],travD:[0xa3927a,0.07],brick:[0xb39474,0.08],brick2:[0x9a7d62,0.08],marble:[0xe8e2d4,0.04],
  glowS:[0x7a6248,0.06,1],revS:[0x8a7a60,0.06,1],travM:[0xbdac8e,0.07],travL:[0xeadfc8,0.05],soot:[0x9a8f7c,0.08],brickA:[0xa98568,0.07],brickB:[0x9c785c,0.07],brickC:[0xb89174,0.07],
  dirt:[0x8d7258,0.1],plank:[0x7a5838,0.08],grassT:[0x6e8a48,0.12],pave:[0xb9ab90,0.08],gr1:[0xd9c08e,0.06],gr2:[0xc9ac7c,0.06],gr3:[0xe4d0a4,0.06],lawn:[by({autumn:0x6f8f45,spring:0x6e9c44,summer:0xa8975a,winter:0x648c42}),0.12],lawn2:[by({autumn:0x5f8039,spring:0x5e8c3a,summer:0x9a874e,winter:0x557d38}),0.12],dark:[0x3a332c,0.04],
  roofT:[0xb5653f,0.1],roofT2:[0xa45736,0.1],wallC:[0xdcc9a6,0.08],wallC2:[0xcfb68e,0.08],win:[0xa8804c,0.06,1],
  pine:[0x3f5f33,0.14],pine2:[0x4d6e3a,0.14],trunk:[0x6a5038,0.08],grass:[by({autumn:0x6d8a4a,spring:0x6c9446,summer:0x9c8e58,winter:0x648a46}),0.12]});
var A=78,BZ=64,L=71,N=80,BAY=5.59,PHC=Math.atan2(124,104),PHB=-0.15,AHW=1.75,TOPY=45.4,DIN=-4.6;
var SHELL=1-3.2/L;
function dph(phi){return Math.atan2(Math.sin(phi-PHB),Math.cos(phi-PHB));}
/* how high the outer wall still stands at a bearing: whole on the left, the clean diagonal of the brick buttress at the
   near end, nothing along the missing stretch, a ragged break at the far end */
function outerLimit(phi){var d=dph(phi);if(d>0)return d>=1.27?TOPY:(d>1.1?TOPY*(d-1.1)/0.17:0);
  var t=W.sm(0.3,0.62,Math.cos(d));return W.lerp(TOPY,3+8*W.noise(phi*7,3,4),t)+(W.noise(phi*30,1,6)-0.5)*14*t*(1-t)*3;}
function colos(x,y,z){
  var ex=x/A,ez=z/BZ,rho=Math.sqrt(ex*ex+ez*ez);if(rho>1.012)return -1;
  var th=Math.atan2(ez,ex),f=th/(2*Math.PI)*N,k=Math.floor(f),fr=f-k,u=(fr-0.5)*BAY,au=Math.abs(u),phi=Math.atan2(z,x),c=Math.cos(phi-PHB);
  var trav=W.hash(x*2,y*2,z*2)>0.5?P.trav:P.trav2;
  if(rho>=SHELL)return -1;   /* the outer facade is built bay by bay below */
  /* ---- ambulatory floors between the outer and second rings ---- */
  if(rho>0.888){if(((y>11&&y<12)||(y>21.5&&y<22.5))&&c<0.25)return P.travD;return -1;}
  /* ---- second ring: two storeys of arches, broken towards the camera ---- */
  if(rho>=0.855){var hl2=33.5-W.sm(0.2,0.95,c)*(2+9*W.noise(phi*12,2,8))-(W.hash(k,3,9)>0.7?3:0);if(y>hl2)return -1;
    if(y<11){if(au<=1.9&&y>0.5&&(y<7.4||y<7.4+Math.sqrt(3.61-u*u)))return 0;}
    else if(y>12&&y<21.5){if(au<=1.9&&(y<18.2||y<18.2+Math.sqrt(3.61-u*u)))return 0;}
    else if(y>23&&y<30&&k%2===0&&au<1.1&&y<28.2)return 0;
    if((y>10.5&&y<12)||(y>21&&y<22.5))return P.travD;
    var row2=Math.floor(y/1.0),hb=W.hash(Math.floor((u+k*BAY+(row2&1))/2),row2,4);
    if(au>1.9&&y<21)return(rho<0.876&&au<2.5&&c>0.2)?P.revS:(hb>0.5?P.trav2:P.travM);   // travertine piers, their inner flanks lit after dark
    return hb>0.7?P.brick2:(hb>0.25?P.brick:P.travM);}                      // tufa and brick above
  if(rho>=0.836&&y<21&&y>0.5&&c>0.2)return P.glowS;                           // the lit passage behind the exposed arches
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
  if(dd>1.1&&dd<1.27){                                   /* the sloping brick buttress that props the broken end */
    if(y>ymax||d>0.5-y*0.004)return -1;var rb=Math.floor(y/0.5),bh=W.hash(Math.floor((U+(rb&1)*0.5)/1.0),rb,8);return bh>0.6?P.brickB:(bh>0.2?P.brickA:P.brickC);}
  if(y>ymax+(dd<0?(W.noise(ib*1.7+u*0.4,y*0.2,9)-0.5)*1.6:0))return -1;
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
    if(ib%2===0&&au<0.8&&y>36.4&&y<39.6)return d<-2.6?P.glowS:0;
    return tone;}
  for(var t=0;t<3;t++){var T=TI[t];if(y>=T.y0&&y<T.y1){
    var inArch=au<=AHW&&(y<T.sp||y<T.sp+Math.sqrt(Math.max(0,AHW*AHW-u*u)));
    if(inArch)return d<DIN+0.5?P.glowS:0;                                           // a deep arch: dark by day, the lit inner wall glows at night
    if(d>0){var cr=Math.hypot(u,y-T.sp);
      if(y>=T.sp&&cr<AHW+0.45&&d<=0.25)return P.travL;                              // archivolt
      if(y>T.sp+AHW-0.02&&y<T.sp+AHW+0.85&&au<0.38&&d<=0.5)return P.travL;          // keystone
      if(y>=T.sp-0.45&&y<T.sp&&au<AHW+0.5&&d<=0.3)return P.travL;                   // impost
      var hc=y>T.y1-1.0?0.8:(y<T.y0+0.5?0.75:0.6);                                    // capital, base, shaft of the engaged column
      if(pier<hc&&d<=hc*Math.sqrt(1-(pier/hc)*(pier/hc))+0.05)return(y>T.y1-1.0||y<T.y0+0.5)?P.travL:tone;
      return -1;}
    return(d<=-0.5&&d>DIN+0.5)?P.revS:tone;}}                                        // the tunnel linings are lit from inside after dark
  return d<=0?tone:-1;}
function buildBay(g,vs,ib){var th=(ib+0.5)/N*2*Math.PI,cx=A*Math.cos(th),cz=BZ*Math.sin(th),nxr=Math.cos(th)/A,nzr=Math.sin(th)/BZ,nl=Math.hypot(nxr,nzr),nx=nxr/nl,nz=nzr/nl,tx=-nz,tz=nx,sp=vs*0.5;
  if(outerLimit(Math.atan2(cz,cx)+0.05)<0.6&&outerLimit(Math.atan2(cz,cx)-0.05)<0.6)return;
  for(var u=-BAY/2;u<BAY/2;u+=sp)for(var d=DIN;d<1.3;d+=sp)for(var y=vs*0.5;y<TOPY+0.5;y+=vs){
    var c=bayC(u,y,d,ib,th);if(c<0)continue;g.set(cx+tx*u+nx*d,y,cz+tz*u+nz*d,c);}}

var LAMPS=[];(function(){for(var k=0;k<N;k++){var th=(k+0.5)/N*2*Math.PI,x=Math.cos(th)*A*1.01,z=Math.sin(th)*BZ*1.01,phi=Math.atan2(z,x);
  if(Math.cos(phi-PHC)<-0.2)continue;var dd=dph(phi);
  if(dd>1.27||dd<-1.27)[6,17,28].forEach(function(y){LAMPS.push([x*0.97,y,z*0.97]);});
  }})();

W.start({
  camera:{pos:[80,4.5,96],target:[-6,24,0],fov:54,yawSway:0.012,riseSway:0.5},
  fog:by({autumn:{near:260,far:1700},spring:{near:300,far:2000},summer:{near:220,far:1400},winter:{near:240,far:1600}}),
  shadow:{center:[20,20,30],r:130},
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
    /* Rome beyond: blocks of buildings with lit windows at night */
    B.heightfield({x0:-900,z0:-900,nx:300,nz:300,cell:6,step:3,mask:function(x,z){var r=Math.hypot(x/1.2,z);return r>230&&r<760&&(x-80)*-0.64+(z-96)*-0.77>70;},
      h:function(x,z){var bx=((x%22)+22)%22,bz=((z%22)+22)%22;if(bx<4||bz<4)return 0;var hh=W.hash(Math.floor(x/22),3,Math.floor(z/22));
        var park=W.fbm(x*0.004,z*0.004,2,7)>0.62;return park?(W.hash(Math.floor(x/4),5,Math.floor(z/4))>0.5?3:0):5+Math.floor(hh*4)*3;},
      top:function(x,z,y){if(y<1)return P.grass;if(y<4)return P.pine;return W.hash(Math.floor(x/22),7,Math.floor(z/22))>0.4?P.roofT:P.roofT2;},
      side:function(x,y,z){if(y<4&&y>0.5)return P.pine2;var w=W.hash(Math.floor(x/6),Math.floor(y/3),Math.floor(z/6));return w>0.78?P.win:(w>0.4?P.wallC:P.wallC2);},floor:-2});
    var g=B.grid(0.5,{floorY:-3});
    g.fill(-A-1,A+1,-3,49,-BZ-1,BZ+1,colos);
    var fg=B.grid(0.25,{floorY:0}),thc=Math.atan2(124/BZ,104/A)+0.25;
    for(var ib=0;ib<N;ib++){var th=(ib+0.5)/N*2*Math.PI;if(Math.cos(Math.atan2(BZ*Math.sin(th),A*Math.cos(th))-PHC)<-0.2)continue;var dth=Math.abs(Math.atan2(Math.sin(th-thc),Math.cos(th-thc)));buildBay(dth<1.25?fg:g,dth<1.25?0.25:0.5,ib);}
    /* the gravel square in front, as in the photograph */
    g.fill(-130,260,-0.5,0,36,300,function(x,y,z){if(Math.hypot(x/A,z/BZ)<1.3)return -1;var n=W.fbm(x*0.07,z*0.07,3,3),l=W.fbm(x*0.03+5,z*0.03,3,9);if(l>0.55&&z>70&&x<60)return n>0.5?P.lawn:P.lawn2;return n>0.56?P.gr3:(n>0.42?P.gr1:P.gr2);});
    /* paving round the amphitheatre */
    g.fill(-A*1.32,A*1.32,0,0.5,-BZ*1.32,BZ*1.32,function(x,y,z){var r=Math.hypot(x/A,z/BZ);return r>1&&r<1.3?(W.hash(Math.floor(x),1,Math.floor(z))>0.5?P.pave:P.trav2):-1;});
    /* a few fallen blocks */
    for(var i=0;i<14;i++){var a=W.hash(i,1,1)*6.283,r=1.06+W.hash(i,2,1)*0.18;var bx=Math.cos(a)*A*r,bz=Math.sin(a)*BZ*r;g.box(bx-0.75,bx+0.75,0.5,1.5,bz-0.5,bz+0.5,P.travD);}
    /* umbrella pines, kept out of the line of sight */
    /* (W.place: no two grow into each other; it keeps trying until there are as many as before) */
    for(var n=0,i=0;i<90&&n<27;i++){var pa=W.hash(i,9,3)*6.283,pr=1.45+W.hash(i,8,3)*1.6,px=Math.cos(pa)*A*pr,pz=Math.sin(pa)*BZ*pr;
      if(Math.cos(Math.atan2(pz,px)-PHC)>0.55&&pr<2.6)continue;if(W.place(g,function(t){W.tree(t,'umbrella',px,0,pz,1.1+W.hash(i,7,3)*0.4,i*13,{trunk:P.trunk,leaf:[P.pine,P.pine2]});}))n++;}
    /* the Arch of Constantine (through W.place, so that the umbrella pines below keep clear of it) */
    W.place(g,function(g){
    g.fill(-52.5,-27.5,0,21,105,112,function(x,y,z){var lx=x+40;
      if(Math.abs(lx)<3.3&&y<8.2+(Math.abs(lx)<3.3?Math.sqrt(Math.max(0,3.3*3.3-lx*lx)):0))return 0;
      [-8.2,8.2].forEach(function(c){});
      if(Math.abs(Math.abs(lx)-8.2)<1.7&&y<5.8+Math.sqrt(Math.max(0,1.7*1.7-(Math.abs(lx)-8.2)*(Math.abs(lx)-8.2))))return 0;
      if(y>15&&y<20&&Math.abs(lx)<8&&z>111.5)return P.travD;
      if(y>14.5&&y<15)return P.trav2;return W.hash(x*2,y*2,z*2)>0.5?P.marble:P.trav;});
    [-11,-5.6,5.6,11].forEach(function(c){g.cyl(-40+c,112.6,0.75,2,14.5,P.marble);g.box(-40+c-1,-40+c+1,0,2,111.6,113.6,P.trav2);});
    },{gap:0});
    /* ruined colonnade of the Temple of Venus and Roma: column stumps on a platform */
    g.box(-34,6,0,1,64,96,P.travD);for(var cx=-31;cx<=4;cx+=5)for(var cz=67;cz<=93;cz+=13){var hh=2+W.hash(cx,2,cz)*9;g.cyl(cx,cz,0.9,1,1+hh,P.marble);if(hh>8)g.box(cx-1.2,cx+1.2,1+hh,1.6+hh,cz-1.2,cz+1.2,P.trav);}
    for(i=0,n=0;i<40&&n<10;i++){var tx=-95+W.hash(i,4,4)*45,tz=70+W.hash(i,5,4)*60;if(W.place(g,function(t){W.tree(t,'umbrella',tx,0,tz,1.15,i*29+3,{trunk:P.trunk,leaf:[P.pine,P.pine2]});}))n++;}
  }
});
})();
