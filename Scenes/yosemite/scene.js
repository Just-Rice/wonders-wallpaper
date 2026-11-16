/* Yosemite Valley (replaces the Norwegian fjord, 0.4.7). Composed from the user's photographs: the main view is Valley
   View on the Merced River (El Capitan on the left, Cathedral Rocks on the right, tall pines along a golden meadow, the
   river running towards the camera over rounded boulders, a tuft of grass on the near bank); Bridalveil Fall and Half
   Dome are taken from the Tunnel View photograph, Half Dome standing far up the valley in the gap between the walls.
   Measured from the Valley View photo (16:9 crop): El Capitan from the left edge to 0.38 of the width, summit at 0.05 of
   the height; the right-hand cliffs from 0.59, tops at 0.10 to 0.20; the foot of the trees at 0.66. With the eye 3 units
   above the water, a 42 degree lens tilted up 6 degrees, and 1 unit about 4 m, that puts the prow of El Capitan 470 away
   (summit 225 high), the face of Cathedral Rocks 380 away (about 160 high) and Half Dome 2700 up the valley. */
(function(){
var W=Wonder;
var P=W.pal({
  g1:[0xcfc9bb,0.05],g2:[0xbdb6a6,0.05],g3:[0xe0dbcf,0.04],gD:[0x8d877b,0.06],gW:[0xa89e8a,0.05],
  f1:[0x1d3923,0.1],f2:[0x274628,0.1],f3:[0x325431,0.1],f4:[0x3e6337,0.1],f5:[0x4d7140,0.09],
  m1:[0xbba95c,0.08],m2:[0xa69852,0.08],m3:[0x8f9a4a,0.08],gr:[0x6f8a3e,0.09],gr2:[0x93a24c,0.08],
  r1:[0x9a9284,0.08],r2:[0x7f786c,0.08],r3:[0xb4ac9c,0.07],r4:[0x6a645a,0.08],w1:[0x4f4a42,0.08],w2:[0x625b50,0.08],w3:[0x3e3a34,0.08],pn1:[0x1b3322,0.1],pn2:[0x23402a,0.1],pn3:[0x2d4d31,0.1],
  b1:[0x6e5a3e,0.08],b2:[0x8a7450,0.08],b3:[0x5a4a34,0.08],
  s1:[0xf0f3f6,0.03],s2:[0xdde4ea,0.03],trunk:[0x4a3a28,0.06],trunk2:[0x6a4a30,0.06]});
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
function farWalls(x,z){if(z>-560)return 0;var zc=-z-560,xc=40*Math.sin(z*0.0011),w=230-0.035*zc,e=Math.abs(x-xc)-w;if(e<=0)return 0;
  return Math.min(e*2.6,(170+0.05*zc)*(0.85+0.3*W.fbm(x*0.005,z*0.005,3,12)))+(W.ridge(x*0.01,z*0.01,3,15)-0.4)*30*W.sm(20,120,e);}
function halfDome(x,z){var dz=z+2750;if(dz>-6)return 0;var r=Math.hypot(x-60,dz*1.15);if(r>190)return 0;return 30+380*Math.sqrt(Math.max(0,1-Math.pow(r/180,2)));}
function peaks(x,z){if(z>-3000)return 0;return 260+(320+120*W.sm(-3000,-4200,z))*Math.pow(W.ridge(x*0.0016+2,z*0.0016,4,21),1.15)*W.sm(-3000,-3500,z);}
var BED=-2.6;
function riverBed(x,z){return z>-24+2.2*Math.sin(x*0.05)+1.5*W.noise(x*0.1,1,2);}
var MH=new Map();
function key(x,z){return Math.round(x*4)*400009+Math.round(z*4);}
function H(x,z){var k=key(x,z),v=MH.get(k);if(v!==undefined)return v;
  var h=0.6+0.5*W.fbm(x*0.02,z*0.02,3,1)+Math.max(0,-z-30)*0.004,rock=Math.max(elcap(x,z),cathedral(x,z),farWalls(x,z),halfDome(x,z),peaks(x,z));
  /* the river bed has to stay well under the water surface (y 0) on every terrain layer: the rock functions return 0 away
     from the cliffs, and a bed left at 0 lies in the water's own plane, where the two flicker against each other */
  v=(riverBed(x,z)&&rock<=0)?BED:Math.max(h,rock);MH.set(k,v);return v;}
function floorZone(x,z){return H(x,z)<4;}
var DX=[1,-1,0,0],DZ=[0,0,1,-1];
function granite(x,y,z){var s=W.noise((x+z)*0.07,y*0.005,4)*0.6+W.noise((x-z)*0.21,y*0.012,9)*0.4;if(s>0.64)return P.gD;if(s<0.3)return P.gW;
  var h=W.hash(Math.floor(x/2),Math.floor(y/3),Math.floor(z/2));return h>0.66?P.g3:(h>0.33?P.g1:P.g2);}
function forest(x,z){var n=W.noise(x*0.09,z*0.09,4)*0.6+W.noise(x*0.3,z*0.3,8)*0.4;return n>0.66?P.f5:n>0.54?P.f4:n>0.42?P.f3:n>0.3?P.f2:P.f1;}
function mkTop(cell){return function(x,z,y){
  if(y>470+30*W.noise(x*0.01,z*0.01,3))return W.hash(x,1,z)>0.5?P.s1:P.s2;
  if(riverBed(x,z)&&z>-30){var b=W.noise(x*0.15,z*0.15,5);return b>0.62?P.b1:P.b3;}
  if(z>-31){var g=W.hash(Math.floor(x*1.5),6,Math.floor(z*1.5));return g>0.66?P.r3:(g>0.33?P.r1:P.r2);}       /* the gravel bar */
  if(z>-50&&y<3){var m=W.noise(x*0.12,z*0.4,10);return m>0.6?P.m1:(m>0.35?P.m2:P.m3);}                        /* the golden meadow */
  var dr=(H(x,z)-Math.min(H(x+cell,z),H(x-cell,z),H(x,z+cell),H(x,z-cell)))/cell;
  if(dr>1.6||(y>120&&W.noise(x*0.03,z*0.03,7)>0.62))return granite(x,y,z);return forest(x,z);};}
function mkSide(cell){return function(x,y,z,f){var dr=(H(x,z)-H(x+DX[f]*cell,z+DZ[f]*cell))/cell;
  if(dr>1.2&&y>8)return granite(x,y,z);if(y<0)return P.b3;if(z>-31)return P.r2;return W.hash(Math.floor(x),Math.floor(y),Math.floor(z))>0.5?P.f1:P.f2;};}
function hBump(x,z){var h=H(x,z);if(h<1||h>140||riverBed(x,z)||z>-60)return h;var dr=Math.abs(H(x+3,z)-H(x-3,z))+Math.abs(H(x,z+3)-H(x,z-3));if(dr>12)return h;
  return h+(W.hash(Math.floor(x/3),2,Math.floor(z/3))>0.45?3:1)+(W.hash(Math.floor(x/3),7,Math.floor(z/3))>0.8?2:0);}   /* the forest canopy */

W.start({
  camera:{pos:[0,3,40],target:[-4,61,-500],fov:42,near:2,yawSway:0.008,riseSway:0.3},
  fog:{near:700,far:6200},
  shadow:{center:[0,10,-60],r:140},
  water:{y:0,rects:[[-420,-28,420,320]],deep:0x22384a,shallow:0x51707a,refl:1.1,clarity:0.9,steep:0.025,len:3.2,dir:1.6,distort:0.02},
  sun:{az:[1.2,-0.35],tint:[1,0.8,0.52],amt:0.85,boost:1.3,ambient:1.2},
  sky:{zenith:'#2d6fc4',zamt:0.7,horizon:'#d9e6ee',amt:0.5},
  birds:{kind:'eagle',n:3,center:[-10,-520],ringR:120,ringH:150,spreadH:20,scale:1.6},
  clouds:{n:10,y:[420,600],z:[-3200,-1200],span:4200,size:6,seed:11},
  music:{root:50,scale:[0,2,4,7,9],step:0.9,density:0.3,lead:'pluck',tone:{bright:0.6,decay:0.998},pad:true,padLp:600,nature:['water','wind','birds']},
  loopHour:17.2,
  build:function(B){
    function nearR(x,z){return x>-120&&x<120&&z>-200&&z<60;}
    function cliffR(x,z){return x>-760&&x<560&&z>-920&&z<60;}
    function midR(x,z){return x>-1400&&x<1400&&z>-2000&&z<60;}
    function view(x,z,m){return Math.abs(x)<(40-z)*0.72+m;}
    B.heightfield({x0:-120,z0:-200,nx:240,nz:260,cell:1,step:0.5,h:hBump,top:mkTop(1),side:mkSide(1),floor:-3,shadow:true});
    B.heightfield({x0:-760,z0:-920,nx:330,nz:245,cell:4,step:2,mask:function(x,z){return!nearR(x,z)&&view(x,z,60);},h:hBump,top:mkTop(4),side:mkSide(4),floor:-3,shadow:true});
    B.heightfield({x0:-1400,z0:-2000,nx:350,nz:258,cell:8,step:4,mask:function(x,z){return!cliffR(x,z)&&view(x,z,120);},h:H,top:mkTop(8),side:mkSide(8),floor:-3});
    B.heightfield({x0:-5000,z0:-6000,nx:500,nz:200,cell:20,step:5,mask:function(x,z){return!midR(x,z)&&view(x,z,300);},h:H,top:mkTop(20),side:mkSide(20),floor:-3});
    var fg=B.grid(0.25),g=B.grid(0.5),r=W.rng(23),i;
    /* boulders in the river: big rounded ones near the camera, smaller ones scattered upstream, some half under water */
    var ROCKS=[[1,30,1.25,0.75,1.05],[6.5,26,1.1,0.65,0.95],[-2.5,22,0.9,0.55,0.8],[10,20,0.8,0.5,0.7],[-7,16,0.75,0.45,0.7],[3,13,0.7,0.45,0.65],[14,10,0.75,0.45,0.65]];
    for(i=0;i<150;i++){var rx=-70+r()*140,rz=-27+r()*52;if(Math.hypot(rx,rz-40)<9)continue;var rs=(0.22+r()*0.5)*(1+Math.max(0,rz)/40);ROCKS.push([rx,rz,rs*1.2,rs*0.6,rs]);}
    for(i=0;i<60;i++){var gx=-90+r()*180,gz=-26-r()*4;ROCKS.push([gx,gz,0.4+r()*0.6,0.4+r()*0.3,0.4+r()*0.5]);}           /* stones along the gravel bar */
    ROCKS.forEach(function(q,k){W.rock(fg,q[0],q[3]*0.35-0.1,q[1],q[2],q[3],q[4],k%3?[P.w1,P.w3,P.w2]:[P.w2,P.w1,P.r4],k*7+1);});
    /* the tuft of grass on the near bank, bottom left, as in the photo */
    var tg=B.grid(0.125),TX=-4.2,TZ=34.5;fg.fill(TX-1.8,TX+1.8,-1.6,0.1,TZ-1.3,TZ+1.3,function(x,y,z){return Math.hypot((x-TX)/1.7,(z-TZ)/1.2)<1?(y>-0.15?P.gr:P.w1):-1;});
    for(i=0;i<220;i++){var a=r()*6.283,d=Math.sqrt(r())*1.4,bx=TX+Math.cos(a)*d*1.2,bz=TZ+Math.sin(a)*d*0.9,len=0.7+r()*1.1,lean=0.4+r()*0.7;
      tg.line(bx,0.05,bz,bx+Math.cos(a)*lean*len*0.7,0.05+len,bz+Math.sin(a)*lean*len*0.7,0.06,r()<0.3?P.gr2:P.gr);}
    /* slender pines along the meadow (tiers of short drooping branches round a straight trunk), shorter in the middle so
       the gap to Half Dome stays open, and the forest canopy behind */
    function pine(G,x,y,z,h,sd){var rr=W.rng(sd),rmax=h*(0.11+rr()*0.03),base=y+h*(0.22+rr()*0.12),cols=[P.pn1,P.pn2,P.pn3];
      G.box(x-0.3,x+0.3,y,y+h,z-0.3,z+0.3,rr()<0.5?P.trunk:P.trunk2);
      for(var yy=base;yy<y+h;yy+=0.5){var t=(yy-base)/(y+h-base),rad=rmax*(1-t)*(0.75+0.25*Math.sin(yy*2.3+sd))+0.4,ph=rr()*6.28;
        G.fill(x-rad,x+rad,yy,yy+0.5,z-rad,z+rad,function(px,py,pz){var dx=px-x,dz=pz-z,dd=Math.hypot(dx,dz);if(dd>rad)return -1;var a=Math.atan2(dz,dx);
          return(Math.cos(a*5+ph+yy)>-0.2||dd<rad*0.5)&&W.hash(Math.floor(px*2),Math.floor(py*2),Math.floor(pz*2))>0.18?cols[(Math.floor(dd*1.5)+Math.floor(yy))%3]:-1;});}}
    for(i=0;i<240;i++){var tx=-150+r()*300,tz=-50-r()*140,ax=Math.abs(tx+8),th=H(tx,tz);if(th>5||riverBed(tx,tz))continue;
      var hgt=(ax<35?9:(ax<75?15:24))*(0.72+r()*0.5)*(tz>-80?1.1:1);pine(g,tx,th-0.3,tz,hgt,i*11+3);}
    for(i=0;i<16;i++){var dx2=-60+r()*120,dz2=-42-r()*8;W.tree(g,'round',dx2,H(dx2,dz2)-0.3,dz2,0.35+r()*0.25,i*5+77,{trunk:P.trunk,leaf:[P.f4,P.f5,P.m3]});}
  },
  extras:function(E){var T=E.T,Mt=new T.Matrix4();
    /* Bridalveil Fall: a long ribbon down the face of Cathedral Rocks below the notch, with spray at its foot */
    function fall(bx,bz,nx,nz,run,top,bot,wd){var mid=(top+bot)/2,nh=new T.Vector3(nx,0,nz).normalize(),u=new T.Vector3(0,1,0).addScaledVector(nh,-run).normalize(),n=nh.clone().add(new T.Vector3(0,run,0)).normalize(),xa=new T.Vector3().crossVectors(u,n);
      var m=E.waterfall({x:0,z:0,top:top,bottom:bot,width:wd});Mt.makeBasis(xa,u,n);m.quaternion.setFromRotationMatrix(Mt);m.scale.y=Math.hypot(1,run);m.position.set(bx,0,bz).addScaledVector(nh,-mid*run+2).setY(mid);return m;}
    var FZ0=-472,FX0=50+0.3*(-340-FZ0);fall(FX0,FZ0,-1,0.3,0.06,124,16,7);
    var mist=E.points(50,{size:9,color:0xffffff,opacity:0.18,soft:true});
    return function(env){var a=mist.pos;for(var j=0;j<50;j++){var t=((env.tt/7+j/50)%1+1)%1;a[j*3]=FX0-4-t*(6+W.hash(j,1,1)*10);a[j*3+1]=16+t*(10+W.hash(j,2,1)*16);a[j*3+2]=FZ0+(W.hash(j,3,1)-0.5)*16*t+2;}mist.done();};}
});
})();
