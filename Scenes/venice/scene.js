/* Venice at Dusk, after the view down the Grand Canal from the Rialto Bridge (Wikipedia lead image of the Grand Canal,
   "View_of_the_Grand_Canal_from_Rialto_to_Ca'Foscari.jpg"): the canal curving away between palazzi, a roofscape of
   red tiles and chimneys, moored boats, gondolas and a vaporetto. Windows and lamps light up as the sun goes down. */
(function(){
var W=Wonder;
var P=W.pal({
  c1:[0xb5583f,0.06],c2:[0xd09a4e,0.06],c3:[0xd88a7c,0.06],c4:[0xe2d3b4,0.05],c5:[0xd27a5a,0.06],c6:[0x9e4436,0.06],c7:[0xc9b08a,0.06],c8:[0xe8dcc6,0.05],
  trim:[0xe8e2d4,0.04],stone:[0xcfc8b8,0.05],algae:[0x4a5a44,0.08],winDark:[0x2c2a2a,0.04],winLit:[0xffc779,0.04,1],shutter:[0x3f6a4a,0.06],
  roof:[0xa9573a,0.1],roof2:[0x93492f,0.1],chim:[0xd8cfc0,0.05],brick:[0x9a4a36,0.08],green:[0x6f8f78,0.06],gold:[0xd9a640,0.04],
  pole1:[0xc23b2e,0.03],pole2:[0xf0ece2,0.03],pole3:[0x2c4f8a,0.03],boat:[0x161616,0.03],seat:[0x8a2a2a,0.04],steel:[0xc8ccd0,0.03],lamp:[0xffd08a,0,1],skin:[0xc99a7a,0.04],
  blueB:[0x2f5f9a,0.05],white:[0xf0eee8,0.03],awn:[0xb83a34,0.04],deckW:[0x8a6a4a,0.06],vapY:[0xd8c06a,0.04]});
var HW=22,DEPTH=15;
function xc(z){return 0.00042*z*z;}
function xcd(z){return 0.00084*z;}
var WALLS=[P.c1,P.c2,P.c3,P.c4,P.c5,P.c6,P.c7,P.c8];
var BLD=[];(function(){var r=W.rng(21);[1,-1].forEach(function(sx){var z=40;while(z>-470){var w=7+Math.floor(r()*10);
  BLD.push({sx:sx,z1:z,z0:z-w,ox:xc(z-w/2),h:13+Math.floor(r()*4)*3.6,col:WALLS[Math.floor(r()*WALLS.length)],seed:Math.floor(r()*1e6)});z-=w+(r()<0.1?3:0);}});})();
var LAMPS=[],POLES=[];(function(){var r=W.rng(4);BLD.forEach(function(b){if(r()<0.5)POLES.push([b.ox+b.sx*(HW-1.6),(b.z0+b.z1)/2+(r()-0.5)*3,Math.floor(r()*3)]);
  if(r()<0.35)LAMPS.push([b.ox+b.sx*(HW-0.4),4.6,(b.z0+b.z1)/2]);});})();
function building(g,b){var sx=b.sx,h=b.h,z0=b.z0,z1=b.z1,wid=z1-z0,r=W.rng(b.seed),nw=Math.max(2,Math.floor((wid-1.5)/2.3)),sp=(wid-1.5)/nw,ox=b.ox,X0=HW,X1=HW+DEPTH;
  var lit=[];for(var i=0;i<60;i++)lit.push(r()<0.35);
  function bx(a,c){return sx>0?[ox+a,ox+c]:[ox-c,ox-a];}
  var R=bx(X0,X1);
  g.fill(R[0],R[1],-2,h+0.01,z0,z1,function(x,y,z){var ax=Math.abs(x-ox),d=ax-X0,fac=d<0.5,sideW=z<z0+0.5||z>z1-0.5,back=ax>X1-0.5;
    if(!(fac||sideW||back)&&y<h-0.5)return -1;
    if(y<0.4)return y<-0.6?P.stone:P.algae;
    if(y>h-0.5)return d<0.5||sideW||back?P.trim:P.roof;
    if(!fac)return b.col;
    var u=z-z0-0.75,wi=Math.floor(u/sp),du=u-(wi+0.5)*sp;
    if(y<4){if(Math.abs((z-z0)-wid/2)<1.3&&(y<2.8||y<2.8+W.round(z-z0-wid/2,1.3)))return lit[59]?P.winLit:P.winDark;return y>3.6?P.trim:b.col;}
    var k=Math.floor((y-4)/3.6),yk=4+k*3.6,ly=y-yk;
    if(ly<0.3)return P.trim;
    if(wi>=0&&wi<nw&&u>=0){var hw=k===0?0.62:0.5,spring=2.35,a=W.pointed(du,hw,1.25);
      if(Math.abs(du)<=hw&&ly>0.8&&(ly<spring||(a>=0&&ly<spring+a)))return lit[(k*7+wi)%59]?P.winLit:P.winDark;
      if(Math.abs(du)<=hw+0.3&&ly>0.6&&(ly<spring+0.5||(W.pointed(du,hw+0.3,1.25)>=0&&ly<spring+0.3+W.pointed(du,hw+0.3,1.25))))return P.trim;
      if(k>0&&Math.abs(Math.abs(du)-hw-0.55)<0.25&&ly>0.8&&ly<spring+0.3&&lit[(wi*3+k)%59])return P.shutter;}
    return b.col;});
  var bz0=z0+wid*0.25,bz1=z1-wid*0.25,BR=bx(X0-1,X0);
  g.fill(BR[0],BR[1],4,5.5,bz0,bz1,function(x,y,z){if(y<4.3||y>5.2)return P.trim;return(Math.floor(z*2)&1)?P.trim:-1;});
  var CR=bx(X0-0.5,X0);g.box(CR[0],CR[1],h-1,h-0.5,z0,z1,P.trim);
  g.fill(R[0],R[1],h,h+3.5,z0,z1,function(x,y,z){var ax=Math.abs(x-ox),ins=(y-h)*1.6;if(ax-X0<ins||ax>X1-ins||z<z0+ins||z>z1-ins)return -1;return W.hash(x*2,y*2,z*2)>0.5?P.roof:P.roof2;});
  var nc=1+Math.floor(r()*2);for(var c=0;c<nc;c++){var cx=ox+sx*(X0+3+r()*8),cz=z0+1.5+r()*(wid-3),cy=h+2;g.cyl(cx,cz,0.45,cy-2,cy+1.5,P.chim);g.cone(cx,cz,cy+1.5,0.5,cy+3,1.2,P.chim);}
  /* the block behind: walls and a hipped roof, to make the roofscape seen from the bridge */
  var h2=Math.max(9,h+(r()-0.5)*8),RB=bx(X1,X1+14),col2=WALLS[Math.floor(r()*WALLS.length)];
  g.fill(RB[0],RB[1],0,h2,z0+0.5,z1-0.5,function(x,y,z){var ax=Math.abs(x-ox);if(ax>X1+0.5&&ax<X1+13.5&&z>z0+1&&z<z1-1&&y<h2-0.5)return -1;return col2;});
  g.fill(RB[0],RB[1],h2,h2+3.5,z0+0.5,z1-0.5,function(x,y,z){var ax=Math.abs(x-ox),ins=(y-h2)*1.6;if(ax-X1<ins||ax>X1+14-ins||z<z0+0.5+ins||z>z1-0.5-ins)return -1;return W.hash(x*2,y*2,z*2)>0.5?P.roof2:P.roof;});}
function gondola(E,lit){return E.model(0.25,function(g){
  g.fill(-1,1,-0.5,3,-6,6,function(x,y,z){var t=z/6,wid=0.75*(1-Math.pow(Math.abs(t),3))*(t<0?1:0.95),bottom=0.35*t*t*3,top=0.75+(t<-0.6?(-t-0.6)*3.6:0)+(t>0.7?(t-0.7)*2.2:0);
    if(Math.abs(x)>wid+0.05||y<bottom||y>top)return -1;if(Math.abs(x)<wid-0.25&&y>bottom+0.25&&t>-0.55&&t<0.65)return y<0.55?(Math.abs(t)<0.2?P.seat:P.boat):-1;return P.boat;});
  g.box(-0.1,0.1,1.9,2.9,-5.9,-5.6,P.steel);for(var i=0;i<5;i++)g.box(-0.1,0.1,2.0+i*0.2,2.1+i*0.2,-6.2,-5.9,P.steel);
  g.box(-0.3,0.3,0.6,2.0,3.6,4.2,P.winDark);g.box(-0.35,0.35,2.0,2.8,3.55,4.25,P.c4);g.box(-0.2,0.2,2.8,3.1,3.7,4.1,P.skin);g.box(-0.45,0.45,3.1,3.2,3.45,4.35,P.c2);
  g.line(0.3,2.4,3.9,0.9,-0.2,2.2,0.12,P.c7);if(lit)g.box(-0.2,0.2,1.2,1.6,-4.6,-4.2,P.lamp);});}
function vaporetto(E){return E.model(0.25,function(g){
  g.fill(-2.2,2.2,-0.6,1.2,-8,8,function(x,y,z){var t=z/8,w=2.1*(1-Math.pow(Math.abs(t),4));return Math.abs(x)<w?(y>0.6?P.white:P.boat):-1;});
  g.fill(-2,2,1.2,3.6,-6,5,function(x,y,z){if(y>3.2)return P.white;if(y>1.8&&y<3.0&&(Math.floor(z*1.2)&1))return P.winDark;return P.vapY;});g.box(-0.6,0.6,3.6,4.2,-4.5,-3,P.white);});}

W.start({
  camera:{pos:[0,17,32],target:[16,2,-180],fov:56,yawSway:0.012,riseSway:0.6},
  fog:{near:220,far:700},
  shadow:{center:[30,15,-120],r:190},
  water:{y:0,rects:[[-300,-1400,400,90]],deep:0x22483e,shallow:0x3f7564,refl:1,clarity:0.94,steep:0.05,len:3.5,dir:1.5,distort:0.03},
  birds:{n:14,center:[20,-140],ringR:40,ringH:40,spreadR:10,spreadH:8,scale:0.6},
  clouds:{n:12,y:[110,160],z:[-800,-250],span:1100},
  lamps:{pts:LAMPS,color:0xffc070,size:3.2},
  music:{root:55,scale:[0,2,4,5,7,9,11],step:0.36,density:0.5,lead:'pluck',tone:{bright:0.8,decay:0.994},pad:true,padLp:1100,nature:['water','birds']},
  loopHour:18.25,
  build:function(B){
    B.plane(-3000,3000,-3000,-1400,0.5,0x55606a);
    var g=B.grid(0.5,{floorY:-2});
    BLD.forEach(function(b){building(g,b);});
    POLES.forEach(function(p){var cols=[[P.pole1,P.pole2],[P.pole3,P.pole2],[P.pole1,P.trim]][p[2]];g.cyl(p[0],p[1],0.32,-1.5,4.5,function(x,y,z){return(Math.floor(y*1.5)&1)?cols[0]:cols[1];});g.sphere(p[0],4.7,p[1],0.4,P.gold);});
    LAMPS.forEach(function(l){var sx=l[0]>xc(l[2])?1:-1;g.box(l[0]-0.15+sx*0.2,l[0]+0.15+sx*0.2,3.5,4.2,l[2]-0.15,l[2]+0.15,P.winDark);g.box(l[0]-0.3,l[0]+0.3,4.2,5.0,l[2]-0.3,l[2]+0.3,P.lamp);});
    /* moored boats: blue launches along the right bank, a row of covered gondolas on the left, a jetty with red awnings */
    for(var z=-20;z>-200;z-=7){var ox=xc(z)+HW-3.2;g.fill(ox-1.4,ox+1.4,-0.4,1.0,z-3,z+3,function(x,y,zz){var t=(zz-z)/3,w=1.3*(1-Math.pow(Math.abs(t),3));if(Math.abs(x-ox)>w)return -1;
      if(Math.abs(x-ox)<w-0.4&&y>0.2)return Math.abs(t)<0.4?P.white:-1;return y>0.6?P.white:P.blueB;});}
    for(z=-10;z>-120;z-=3.2){var lx=xc(z)-HW+2.6;g.fill(lx-0.8,lx+0.8,-0.3,0.9,z-0.6,z+0.6,function(x,y,zz){return Math.abs(x-lx)<0.75-Math.abs(zz-z)*0.1?(y>0.6?P.blueB:P.boat):-1;});}
    var jz=-70,jx=xc(jz)-HW;g.box(jx+0.5,jx+6,0,1,jz-10,jz+10,P.deckW);g.fill(jx+0.5,jx+6,3.2,4,jz-10,jz+10,function(x,y,z){return(Math.floor(z)&1)?P.awn:P.white;});
    [jx+1,jx+5.5].forEach(function(px){[jz-9,jz,jz+9].forEach(function(pz){g.box(px-0.2,px+0.2,1,3.2,pz-0.2,pz+0.2,P.trim);});});
    /* Santa Maria della Salute and the Campanile of San Marco where the canal opens out */
    var SX=xc(-500)-60,SZ=-540;g.fill(SX-15,SX+15,0,18,SZ-15,SZ+15,function(x,y,z){var dx=x-SX,dz=z-SZ,r=Math.max(Math.abs(dx),Math.abs(dz),(Math.abs(dx)+Math.abs(dz))*0.7071);if(r>14)return -1;
      if(r>13.5&&y>3&&y<9&&(Math.floor(Math.atan2(dz,dx)*8)&1))return P.winDark;return y>17?P.trim:P.stone;});
    g.cyl(SX,SZ,11.5,18,23,P.trim);g.lathe(SX,SZ,23,37,function(y){var t=(y-23)/14;return 12*Math.sqrt(Math.max(0,1-t*t));},function(x,y,z){return y>36.5?P.trim:(W.hash(x,y,z)>0.5?P.green:P.stone);});
    g.cyl(SX,SZ,2.6,36,42,P.trim);g.onion(SX,SZ,42,2.4,4.5,P.green);g.cyl(SX,SZ,0.3,46,48.5,P.gold);
    [-1,1].forEach(function(s){g.box(SX-20-1.6,SX-20+1.6,0,30,SZ-16+s*8-1.6,SZ-16+s*8+1.6,P.stone);g.onion(SX-20,SZ-16+s*8,30,1.8,4,P.green);});
    var CX=xc(-560)+70,CZ=-600;g.box(CX-4,CX+4,0,52,CZ-4,CZ+4,function(x,y,z){var e=Math.max(Math.abs(x-CX),Math.abs(z-CZ));return e>3.6&&(Math.floor((x+z)*1.5)%4===0)?P.c6:P.brick;});
    g.fill(CX-4.4,CX+4.4,52,60,CZ-4.4,CZ+4.4,function(x,y,z){var lx=x-CX,lz=z-CZ,e=Math.max(Math.abs(lx),Math.abs(lz));if(e>4.2)return -1;if(e<3.4)return y>58.5?P.trim:-1;var u=Math.abs(lx)>Math.abs(lz)?lz:lx;if(y>53&&y<57.5&&Math.abs(((u+20)%2.4)-1.2)<0.6)return -1;return P.trim;});
    g.box(CX-3.6,CX+3.6,60,64,CZ-3.6,CZ+3.6,P.brick);g.fill(CX-3.6,CX+3.6,64,79,CZ-3.6,CZ+3.6,function(x,y,z){var ins=(y-64)/15*3.6;return Math.max(Math.abs(x-CX),Math.abs(z-CZ))<=3.6-ins?P.green:-1;});g.cyl(CX,CZ,0.4,79,82,P.gold);
  },
  extras:function(E){
    var G=[];[[-9,1,0,true],[-4,-1,0.3,false],[5,1,0.55,true],[10,-1,0.8,false],[-7,-1,0.15,true]].forEach(function(o){var m=gondola(E,o[3]);m.userData.lane=o;E.scene.add(m);G.push(m);});
    var vap=vaporetto(E);E.scene.add(vap);
    var SPAN=525,Z0=-470,Z1=55;
    function place(m,lane,s,dir,i,bob){var z=dir>0?Z0+s:Z1-s;m.position.set(xc(z)+lane,bob,z);m.rotation.y=(dir>0?Math.PI:0)-Math.atan(xcd(z))*(dir>0?1:1);}
    return function(env){G.forEach(function(m,i){var o=m.userData.lane,s=((env.tt*SPAN/60/(i%2?2:1)+o[2]*SPAN)%SPAN+SPAN)%SPAN;
        place(m,o[0],s,o[1],i,0.05+0.06*Math.sin(env.tt*2*Math.PI/3+i));m.rotation.z=0.03*Math.sin(env.tt*2*Math.PI/4+i);});
      var sv=((env.tt*SPAN/60/3)%SPAN+SPAN)%SPAN;place(vap,2,sv,-1,9,0.1);};
  }
});
})();
