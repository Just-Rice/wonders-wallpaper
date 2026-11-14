/* Colosseum, rebuilt in 0.4.1 after the Wikimedia photograph "Colosseum in Rome, Italy - April 2007" (warm light glowing
   through the arches at dusk). Measured from the photo: three arcades of round arches (Doric, Ionic, Corinthian engaged
   half-columns between them) plus an attic with square windows and mast corbels; the tiers are nearly equal in height
   (about 10.4 units each, attic 10.7), separated by strongly projecting cornices; 80 bays round the oval; the outer wall
   survives on the near-left and is broken away towards the right, showing the stepped inner ring. The outer facade is
   built bay by bay in 1/4-unit blocks on the side facing the camera. */
(function(){
var W=Wonder;
var P=W.pal({
  trav:[0xdcb898,0.08],trav2:[0xcca786,0.08],travD:[0xb38f70,0.08],brick:[0xa9694c,0.1],brick2:[0x8f573f,0.1],marble:[0xe8e2d4,0.04],
  glowS:[0xcf9a68,0.08,0.9],travM:[0xc9a47e,0.08],travL:[0xe8cfa6,0.06],
  dirt:[0x8d7258,0.1],plank:[0x7a5838,0.08],grassT:[0x6e8a48,0.12],pave:[0xb9ab90,0.08],gr1:[0xd9c08e,0.06],gr2:[0xc9ac7c,0.06],gr3:[0xe4d0a4,0.06],lawn:[0x6f8f45,0.12],lawn2:[0x5f8039,0.12],dark:[0x3a332c,0.04],
  roofT:[0xb5653f,0.1],roofT2:[0xa45736,0.1],wallC:[0xdcc9a6,0.08],wallC2:[0xcfb68e,0.08],win:[0xa8804c,0.06,1],
  pine:[0x3f5f33,0.14],pine2:[0x4d6e3a,0.14],trunk:[0x6a5038,0.08],grass:[0x6d8a4a,0.12]});
var A=78,BZ=64,L=71,N=80,BAY=5.59,PHC=Math.atan2(165,125),PHB=-0.3,AHW=1.75,TOPY=43.4;
var SHELL=1-3.2/L;
function outerLimit(phi,c){var t=W.sm(0.3,0.62,c),stub=3+8*W.noise(phi*7,3,4);
  return W.lerp(TOPY,stub,t)+(W.noise(phi*30,1,6)-0.5)*14*t*(1-t)*3;}
function colos(x,y,z){
  var ex=x/A,ez=z/BZ,rho=Math.sqrt(ex*ex+ez*ez);if(rho>1.012)return -1;
  var th=Math.atan2(ez,ex),f=th/(2*Math.PI)*N,k=Math.floor(f),fr=f-k,u=(fr-0.5)*BAY,au=Math.abs(u),phi=Math.atan2(z,x),c=Math.cos(phi-PHB);
  var trav=W.hash(x*2,y*2,z*2)>0.5?P.trav:P.trav2;
  if(rho>=SHELL)return -1;   /* the outer facade is built bay by bay below */
  /* ---- ambulatory floors between the outer and second rings ---- */
  if(rho>0.888){if((y>11&&y<12)||(y>21.5&&y<22.5)){if(c<0.1||W.noise(phi*9,rho*20,y)>0.45)return P.travD;}return -1;}
  /* ---- second ring: two storeys of arches, broken towards the camera ---- */
  if(rho>=0.855){var hl2=33-W.sm(0.35,0.95,c)*(4+14*W.noise(phi*12,2,8));if(y>hl2)return -1;
    if(y<11){if(au<=2.0&&y>0.5&&(y<7.6||y<7.6+Math.sqrt(4-u*u)))return 0;}
    else if(y>12&&y<21.5){if(au<=2.0&&(y<18.6||y<18.6+Math.sqrt(4-u*u)))return 0;}
    return(y>10.5&&y<12)||(y>21&&y<22.5)?P.travD:P.brick;}
  /* ---- seating (cavea) over brick radial walls ---- */
  var ys=5+(rho-0.585)/0.27*25;
  if(rho>=0.585){
    var hole=c>0.15&&W.noise(phi*8,rho*14,5)>0.55;
    if(y>ys)return -1;
    if(y>ys-2.5&&!hole){if(c>0.1)return W.hash(x,y,z)>0.4?P.brick:P.travD;return(Math.floor(ys)&1)?P.trav:P.trav2;}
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
function bayC(u,y,d,ib,ymax,ph){var au=Math.abs(u),pier=BAY/2-au;
  if(y>ymax||d<-3.4||d>1.3)return -1;
  var st=W.hash(ib,Math.floor(y*0.5),3),tone=(W.noise(u*0.9+ib*3.1,y*0.35,5)>0.55)?P.travM:((W.hash(Math.floor(u*3)+ib*7,Math.floor(y*3),2)>0.5)?P.trav:P.trav2);
  if(y<0.6)return d<=0.15?P.travD:-1;
  /* cornices between the tiers and the crowning cornice: strong projecting bands */
  var cb=[[10.4,11.2],[21.2,22.0],[32.0,33.2]];
  for(var q=0;q<3;q++)if(y>=cb[q][0]&&y<cb[q][1]){var pr=0.55+0.25*(y-cb[q][0])/(cb[q][1]-cb[q][0]);if(q===2)pr=0.9;return d<=pr?(y-cb[q][0]<0.25?P.travD:P.travL):-1;}
  if(y>=33.2){                                           /* attic: wall, Corinthian pilasters, square windows, mast corbels */
    if(d>0.4||(d>0&&pier>0.5))return(pier<=0.5&&d<=0.4)?P.trav:(y>40.2&&y<41.8&&au<0.35&&d<=0.75?P.travL:-1);
    if(ib%2===0&&au<0.75&&y>35.4&&y<38.2)return(d<-2.2)?P.glowS:0;
    return tone;}
  for(var t=0;t<3;t++){var T=TI[t];if(y>=T.y0&&y<T.y1){
    var inArch=au<=AHW&&(y<T.sp||y<T.sp+Math.sqrt(Math.max(0,AHW*AHW-u*u)));
    if(inArch)return(d<-2.9)?(t===0?P.glowS:P.glowS):0;                          // through the arch to the lit inner wall
    var cx=Math.hypot(u,y-T.sp),ring=cx>AHW&&cx<AHW+0.42&&y>=T.sp&&d<=0.3;
    if(y>T.sp+AHW-0.02&&y<T.sp+AHW+0.8&&au<0.38&&d<=0.5)return P.travL;           // keystone
    if(ring)return P.travL;
    if(pier<=0.55&&d<=0.55)return(y>T.y1-1.1)?P.travL:P.trav;                      // engaged half-column
    if(d>0)return -1;return tone;}}
  return d<=0?tone:-1;}
function buildBay(g,vs,ib){var th=(ib+0.5)/N*2*Math.PI,cx=A*Math.cos(th),cz=BZ*Math.sin(th),nxr=Math.cos(th)/A,nzr=Math.sin(th)/BZ,nl=Math.hypot(nxr,nzr),nx=nxr/nl,nz=nzr/nl,tx=-nz,tz=nx;
  var ymax=outerLimit(th,Math.cos(th-PHB)),sp=vs*0.5;
  for(var u=-BAY/2;u<BAY/2;u+=sp)for(var d=-3.4;d<1.3;d+=sp)for(var y=vs*0.5;y<TOPY+1;y+=vs){
    var c=bayC(u,y,d,ib,ymax+(W.noise(ib*1.7+u*0.4,y*0.2,9)-0.5)*1.6,th);if(c<0)continue;g.set(cx+tx*u+nx*d,y,cz+tz*u+nz*d,c);}}

var LAMPS=[];(function(){for(var k=0;k<N;k++){var th=(k+0.5)/N*2*Math.PI,x=Math.cos(th)*A*1.01,z=Math.sin(th)*BZ*1.01,phi=Math.atan2(z,x);
  if(Math.cos(phi-PHB)>0.3||Math.cos(phi-PHC)<-0.25)continue;[6,17,28].forEach(function(y){LAMPS.push([x,y,z]);});LAMPS.push([x,39,z]);}})();

W.start({
  camera:{pos:[84,6,100],target:[-8,25,0],fov:52,yawSway:0.015,riseSway:0.5},
  fog:{near:260,far:1700},
  shadow:{center:[0,20,0],r:118},
  sun:{az:[1.2,-0.55],tint:[1,0.76,0.5],amt:0.9,boost:1.35,ambient:1.3},
  sky:{horizon:'#f4c8a2',amt:0.7},
  birds:{n:26,center:[0,0],ringR:74,ringH:62},
  lamps:{pts:LAMPS,color:0xffc070,size:4.2},
  music:{root:57,scale:[0,2,3,5,7,9,10],step:0.75,density:0.35,lead:'pluck',tone:{bright:0.5,decay:0.997},pad:true,padLp:800,nature:['birds','crickets']},
  loopHour:17.6,
  build:function(B){
    B.plane(-3000,3000,-3000,3000,-0.02,0x6d8a4a);
    /* Rome beyond: blocks of buildings with lit windows at night */
    B.heightfield({x0:-900,z0:-900,nx:300,nz:300,cell:6,step:3,mask:function(x,z){return Math.hypot(x/1.2,z)>230;},
      h:function(x,z){var bx=((x%22)+22)%22,bz=((z%22)+22)%22;if(bx<4||bz<4)return 0;var hh=W.hash(Math.floor(x/22),3,Math.floor(z/22));
        var park=W.fbm(x*0.004,z*0.004,2,7)>0.62;return park?(W.hash(Math.floor(x/4),5,Math.floor(z/4))>0.5?3:0):5+Math.floor(hh*4)*3;},
      top:function(x,z,y){if(y<1)return P.grass;if(y<4)return P.pine;return W.hash(Math.floor(x/22),7,Math.floor(z/22))>0.4?P.roofT:P.roofT2;},
      side:function(x,y,z){if(y<4&&y>0.5)return P.pine2;var w=W.hash(Math.floor(x/6),Math.floor(y/3),Math.floor(z/6));return w>0.78?P.win:(w>0.4?P.wallC:P.wallC2);},floor:-2});
    var g=B.grid(0.5,{floorY:-3});
    g.fill(-A-1,A+1,-3,47,-BZ-1,BZ+1,colos);
    var fg=B.grid(0.25,{floorY:0}),thc=Math.atan2(128/BZ,104/A);
    for(var ib=0;ib<N;ib++){var th=(ib+0.5)/N*2*Math.PI,dth=Math.abs(Math.atan2(Math.sin(th-thc),Math.cos(th-thc)));buildBay(dth<1.45?fg:g,dth<1.45?0.25:0.5,ib);}
    /* the gravel square in front, as in the photograph */
    g.fill(-130,260,-0.5,0,36,300,function(x,y,z){if(Math.hypot(x/A,z/BZ)<1.3)return -1;var n=W.fbm(x*0.07,z*0.07,3,3),l=W.fbm(x*0.03+5,z*0.03,3,9);if(l>0.55&&z>70&&x<60)return n>0.5?P.lawn:P.lawn2;return n>0.56?P.gr3:(n>0.42?P.gr1:P.gr2);});
    /* paving round the amphitheatre */
    g.fill(-A*1.32,A*1.32,0,0.5,-BZ*1.32,BZ*1.32,function(x,y,z){var r=Math.hypot(x/A,z/BZ);return r>1&&r<1.3?(W.hash(Math.floor(x),1,Math.floor(z))>0.5?P.pave:P.trav2):-1;});
    /* a few fallen blocks */
    for(var i=0;i<14;i++){var a=W.hash(i,1,1)*6.283,r=1.06+W.hash(i,2,1)*0.18;var bx=Math.cos(a)*A*r,bz=Math.sin(a)*BZ*r;g.box(bx-0.75,bx+0.75,0.5,1.5,bz-0.5,bz+0.5,P.travD);}
    /* umbrella pines, kept out of the line of sight */
    for(i=0;i<34;i++){var pa=W.hash(i,9,3)*6.283,pr=1.45+W.hash(i,8,3)*1.6,px=Math.cos(pa)*A*pr,pz=Math.sin(pa)*BZ*pr;
      if(Math.cos(Math.atan2(pz,px)-PHC)>0.55&&pr<2.6)continue;W.tree(g,'umbrella',px,0,pz,1.1+W.hash(i,7,3)*0.4,i*13,{trunk:P.trunk,leaf:[P.pine,P.pine2]});}
    /* the Arch of Constantine */
    g.fill(-52.5,-27.5,0,21,105,112,function(x,y,z){var lx=x+40;
      if(Math.abs(lx)<3.3&&y<8.2+(Math.abs(lx)<3.3?Math.sqrt(Math.max(0,3.3*3.3-lx*lx)):0))return 0;
      [-8.2,8.2].forEach(function(c){});
      if(Math.abs(Math.abs(lx)-8.2)<1.7&&y<5.8+Math.sqrt(Math.max(0,1.7*1.7-(Math.abs(lx)-8.2)*(Math.abs(lx)-8.2))))return 0;
      if(y>15&&y<20&&Math.abs(lx)<8&&z>111.5)return P.travD;
      if(y>14.5&&y<15)return P.trav2;return W.hash(x*2,y*2,z*2)>0.5?P.marble:P.trav;});
    [-11,-5.6,5.6,11].forEach(function(c){g.cyl(-40+c,112.6,0.75,2,14.5,P.marble);g.box(-40+c-1,-40+c+1,0,2,111.6,113.6,P.trav2);});
    /* ruined colonnade of the Temple of Venus and Roma: column stumps on a platform */
    g.box(-34,6,0,1,64,96,P.travD);for(var cx=-31;cx<=4;cx+=5)for(var cz=67;cz<=93;cz+=13){var hh=2+W.hash(cx,2,cz)*9;g.cyl(cx,cz,0.9,1,1+hh,P.marble);if(hh>8)g.box(cx-1.2,cx+1.2,1+hh,1.6+hh,cz-1.2,cz+1.2,P.trav);}
    for(i=0;i<10;i++){var tx=-95+W.hash(i,4,4)*45,tz=70+W.hash(i,5,4)*60;W.tree(g,'umbrella',tx,0,tz,1.15,i*29+3,{trunk:P.trunk,leaf:[P.pine,P.pine2]});}
  }
});
})();
