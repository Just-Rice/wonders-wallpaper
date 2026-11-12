/* Christ the Redeemer: the statue on the Corcovado summit, seen from behind and to one side, looking out over
   Guanabara Bay, Sugarloaf Mountain and the city of Rio. Clouds drift below the summit; the statue is floodlit
   and the city lights come on at night. */
(function(){
var W=Wonder;
var P=W.pal({
  statue:[0xd9d6c9,0.04,0.32],statue2:[0xc9c7ba,0.04,0.32],ped:[0x9a9488,0.06],pedD:[0x55514a,0.06],plat:[0xa8a092,0.07],rail:[0x7d776c,0.05],
  granite:[0x6c6a64,0.12],granite2:[0x85827a,0.12],f1:[0x2f5a2c,0.14],f2:[0x3f6e34,0.14],f3:[0x52803e,0.12],
  sand:[0xe2d3ac,0.06],road:[0x6a6660,0.05],bw1:[0xe6e2d8,0.08],bw2:[0xcfc8b8,0.08],bw3:[0xb8b2a6,0.08],roof:[0x9a5a3c,0.08],win:[0xd2a660,0.06,1]});
var SEA=-250;
function sugar(x,z){var d=Math.hypot((x-230)/1.0,(z+760)/1.25),h=-1e9;if(d<80)h=SEA+150*Math.pow(1-Math.pow(d/80,2),0.55);
  var d2=Math.hypot(x-165,z+700);if(d2<55)h=Math.max(h,SEA+70*Math.pow(1-Math.pow(d2/55,2),0.6));return h;}
function land(x,z){/* > 0 = land */
  var n=W.fbm(x*0.0022+5,z*0.0022+1,4,3)-0.5;var bay=Math.hypot((x-260)/1.4,(z+900)/1.0)<520?-0.35:0;var ocean=z<-1350?-0.5:0;
  return n+0.12+bay+ocean+0.3*W.sm(-300,100,z);}
function farH(x,z){var L=land(x,z),s=sugar(x,z);if(s>-1e8)return s;if(L<0)return SEA-6;
  var hills=Math.pow(W.ridge(x*0.0035,z*0.0035,4,6),1.6)*W.sm(0.04,0.25,L);var hh=SEA+3+210*hills;
  var city=hills<0.25?(W.hash(Math.floor(x/18),1,Math.floor(z/18))*W.sm(0.02,0.1,L)):0;
  var bx=((x%18)+18)%18,bz=((z%18)+18)%18,street=bx<4||bz<4;
  if(!street&&city>0.15)hh+=4+Math.floor(city*6)*4;
  /* Corcovado itself near the summit */
  var d=Math.hypot(x,z);if(d<420)hh=Math.max(hh,-1-Math.max(0,d-10)*0.9*(0.8+0.4*W.noise(x*0.02,z*0.02,4)));
  return hh;}
function farTop(x,z,y){if(sugar(x,z)>-1e8)return y>SEA+40?P.granite2:P.f2;var L=land(x,z);if(L<0)return P.sand;if(L<0.03)return P.sand;
  if(y>SEA+10&&y<SEA+40&&W.hash(Math.floor(x/18),1,Math.floor(z/18))>0.2&&Math.hypot(x,z)>300)return W.hash(Math.floor(x/18),9,Math.floor(z/18))>0.5?P.roof:P.bw2;
  if(y<SEA+5)return P.road;var n=W.noise(x*0.03,z*0.03,7);return y>SEA+150&&n>0.5?P.granite:(n>0.6?P.f3:n>0.3?P.f2:P.f1);}
function farSide(x,y,z){if(y>SEA+4&&y<SEA+40&&Math.hypot(x,z)>300&&W.hash(Math.floor(x/18),1,Math.floor(z/18))>0.15){var w=W.hash(Math.floor(x/5),Math.floor(y/4),Math.floor(z/5));return w>0.72?P.win:(w>0.4?P.bw1:P.bw3);}
  return y>SEA+120?P.granite:P.f1;}
/* the statue, built in its own fine grid (0.25 blocks) */
function statue(g){
  /* pedestal: tall, dark granite, slightly tapered, with a lighter cornice */
  g.fill(-4.4,4.4,0,9,-4.4,4.4,function(x,y,z){var ax=Math.abs(x),az=Math.abs(z),h=y<0.8?4.3:y>8.4?3.7:3.5-(y-0.8)*0.04;if(ax>h||az>h)return -1;return y>8.4||y<0.8?P.ped:P.pedD;});
  /* the robe: narrow and columnar below the belt with deep vertical pleats, broader through the chest and shoulders */
  g.fill(-4,4,9,32,-3,3,function(x,y,z){var rw;if(y<10)rw=2.25+(10-y)*0.25;else if(y<21.5)rw=2.05+(y-10)*0.012;else if(y<29.5)rw=2.2+(y-21.5)*0.07;else rw=2.75+(y-29.5)*0.15;
    var a=Math.atan2(z/0.66,x),r=Math.hypot(x,z/0.66),pleat=y<21.5?0.07:0.03,rr=rw*(1+pleat*Math.cos(a*14));
    if(y>21.3&&y<21.9)rr+=0.16;if(r>rr)return -1;if(y>21.3&&y<21.9)return P.statue2;
    if(z<-1.2&&y>26.8&&y<27.8&&Math.abs(x)<0.5)return P.statue2;return Math.cos(a*14)>0.75?P.statue2:P.statue;});
  /* arms straight out, with the wide sleeves hanging from them in a broad drape, open hands */
  g.fill(-15,15,23,32.3,-1.4,1.4,function(x,y,z){var ax=Math.abs(x);if(ax<2.3)return -1;
    if(ax<13.7&&Math.hypot(y-31.0,z)<0.85)return P.statue;
    if(ax<12.8){var t=(ax-2.3)/10.5,bot=30.9-6.4*Math.pow(1-t,1.25);if(y<31.0&&y>bot&&Math.abs(z)<0.55-0.15*t)return(Math.floor((ax+y*0.5)*1.4)%3===0)?P.statue2:P.statue;}
    if(ax>=13.5&&ax<14.9&&y>29.6&&y<32.1&&Math.abs(z)<0.45)return P.statue;return -1;});
  g.cyl(0,0,0.62,31.6,32.8,P.statue);
  /* head with long hair falling behind */
  g.ellipsoid(0,34.3,0,1.15,1.5,1.25,P.statue);g.ellipsoid(0,33.4,-0.6,0.7,0.65,0.6,P.statue2);g.ellipsoid(0,34.0,0.45,1.25,1.7,1.0,P.statue2);}

W.start({
  camera:{pos:[-26,46,-66],target:[0,20,0],fov:48,yawSway:0.02,riseSway:1},
  fog:{near:420,far:3200},
  shadow:{center:[0,15,0],r:42},
  water:{y:SEA,rects:[[-4000,-4000,4000,4000]],deep:0x184e64,shallow:0x2f7f94,refl:1,clarity:1,steep:0.07,len:14,dir:1.2},
  birds:{n:12,center:[0,0],ringR:30,ringH:30,spreadR:9,spreadH:7,scale:0.6},
  clouds:{n:16,y:[-170,-90],z:[-1500,-420],span:1800,size:1.7,seed:9},
  music:{root:53,scale:[0,2,4,7,9,11],step:0.32,arp:true,tone:{bright:0.45,decay:0.996,lp:3000},pad:true,padLp:700,nature:['waves','birds']},
  loopHour:17.6,
  build:function(B){
    B.heightfield({x0:-2400,z0:-3000,nx:400,nz:450,cell:12,step:2,h:farH,top:farTop,side:farSide,mask:function(x,z){return!(x>-180&&x<180&&z>-180&&z<180);},floor:SEA-10});
    B.heightfield({x0:-180,z0:-180,nx:240,nz:240,cell:1.5,step:1,shadow:true,
      h:function(x,z){var d=Math.hypot(x,z);if(d<13)return -1;return Math.max(SEA-6,-1-Math.max(0,d-10)*0.9*(0.8+0.4*W.noise(x*0.02,z*0.02,4))+(W.hash(Math.floor(x/1.5),2,Math.floor(z/1.5))>0.5&&d>16?1:0));},
      top:function(x,z,y){var d=Math.hypot(x,z);if(d<14)return P.plat;var s=W.noise(x*0.06,z*0.06,3);return s>0.72?P.granite2:s>0.45?P.f2:s>0.2?P.f1:P.f3;},
      side:function(x,y,z){return W.noise(x*0.05,y*0.05,2)>0.55?P.f1:P.granite;},floor:SEA-10});
    var g=B.grid(0.5);
    /* summit terrace with a railing */
    g.fill(-13,13,-2,1,-13,13,function(x,y,z){var m=Math.max(Math.abs(x),Math.abs(z));if(y>0){return m>12.5&&(Math.floor((x+z)*2)%3!==0)?P.rail:-1;}return P.plat;});
    var s=B.grid(0.25);statue(s);
  }
});
})();
