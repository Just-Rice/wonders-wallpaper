/* Chichén Itzá: El Castillo (the Temple of Kukulcán), nine terraces, four stairways, serpent heads at the foot
   of the north stair, the temple on top. Grass plaza, the Temple of the Warriors and its columns, jungle all round. */
(function(){
var W=Wonder;
var P=W.pal({
  lime:[0xbdb5a2,0.09],lime2:[0xaba390,0.09],limeD:[0x8f887a,0.09],lichen:[0x5c584e,0.08],stair:[0xc9c1ad,0.07],dark:[0x2b2723,0.04],
  red:[0x9c3d2c,0.06],grass:[0x7a9a4c,0.12],grass2:[0x6b8a40,0.12],path:[0xc2b294,0.08],trunk:[0x5a4430,0.08],
  j1:[0x2e5a2a,0.14],j2:[0x3f7034,0.14],j3:[0x55823c,0.12],j4:[0x26492a,0.14]});
var LV=2.6,TOP=9*LV,TS=27-9*2.2;
function pyramid(x,y,z){var ax=Math.abs(x),az=Math.abs(z),k=Math.min(8,Math.floor(y/LV)),yk=k*LV,s=27-k*2.2-(y-yk)*0.32,m=Math.max(ax,az);
  /* stairways on all four sides */
  var u=ax>az?az:ax,d=m,onStair=u<=4.6&&d>=TS&&y<=TOP-(d-TS)+0.001;
  if(onStair)return P.stair;
  if(u>4.6&&u<=5.7&&d>=TS-0.5&&y<=TOP-(d-TS)+1.0&&d<=TS+TOP+0.5)return P.limeD;
  if(m>s)return -1;
  if(ax>s-0.5&&az>s-0.5)return -1;
  var corner=ax>s-2.4&&az>s-2.4,panel=y>yk+0.9&&y<yk+2.1&&!corner&&u>5.7;
  if(panel&&m>s-0.5)return -1;
  if(y>yk+2.3)return P.lime2;
  var w=W.hash(x*2,y*2,z*2);return w>0.93?P.lichen:(w>0.5?P.lime:P.limeD);}
function temple(x,y,z){var ax=Math.abs(x),az=Math.abs(z),m=Math.max(ax,az);if(m>6.4)return -1;
  if(y>30.2){if(m<5.6)return -1;var u=ax>az?z:x;return(Math.floor(u+20)&1)?P.lime:-1;}
  if(y>29.6)return P.lime2;
  if(m<5.2&&y<29.6)return y<TOP+0.01?P.lime:0;
  if(y>27.2&&y<28.4)return((Math.floor((x+z)*2)&1)?P.limeD:P.lime);
  /* doorways: three on the north (+z) side split by serpent columns, one on each other side */
  var u2=az>=ax?x:z,face=az>=ax?(z>0?'n':'s'):(x>0?'e':'w');
  if(y<TOP+3.2){if(face==='n'){if(Math.abs(u2)<4.2&&Math.abs(Math.abs(u2)-1.5)>0.45)return P.dark;}else if(Math.abs(u2)<0.9)return P.dark;}
  return P.lime;}
function serpentHead(g,cx,cz,dir){/* dir: +1 head points +z */
  g.fill(cx-1.6,cx+1.6,0,2.8,cz-0.5*dir,cz+3.6*dir,function(x,y,z){var lz=(z-cz)*dir,lx=x-cx;if(lz<0||lz>3.6)return -1;
    if(y>0.9&&y<1.5&&lz>1.2)return 0;
    if(lz>2.8&&y>1.5&&y<1.9&&Math.abs(lx)<1.2&&W.hash(x*2,0,z*2)>0.5)return P.stair;
    if(y>2.0&&Math.abs(Math.abs(lx)-0.9)<0.3&&lz>1.4&&lz<2.0)return P.dark;
    if(y<0.9&&lz>1.4&&lz<3.4&&Math.abs(lx)<1.0)return y>0.6?P.red:P.lime;
    return y<2.6-0.25*lz?P.lime2:-1;});}

W.start({
  camera:{pos:[48,9,66],target:[0,17,0],fov:56},
  fog:{near:240,far:1500},
  shadow:{center:[10,12,-10],r:95},
  birds:{n:14,center:[0,0],ringR:40,ringH:48,scale:0.9},
  music:{root:57,scale:[0,3,5,7,10],step:0.42,density:0.45,lead:'mallet',second:'flute',pad:false,nature:['birds','crickets','wind']},
  sun:{az:[1.15,-0.7],tint:[1,0.86,0.66],amt:0.6,boost:1.25,ambient:1.2},
  loopHour:9.0,
  build:function(B){
    B.plane(-3000,3000,-3000,3000,-0.02,0x5d7f3a);
    /* jungle canopy all round */
    B.heightfield({x0:-1200,z0:-1200,nx:400,nz:400,cell:6,step:1.5,mask:function(x,z){return Math.hypot(x,z)>150;},
      h:function(x,z){return 9+W.fbm(x*0.02,z*0.02,3,4)*12+(W.hash(Math.floor(x/6),1,Math.floor(z/6))>0.5?1.5:0);},
      top:function(x,z,y){var n=W.noise(x*0.05,z*0.05,3);return n>0.66?P.j3:n>0.4?P.j2:n>0.2?P.j1:P.j4;},side:function(){return P.j4;},floor:-1});
    var g=B.grid(0.5,{floorY:-1});
    /* the plaza */
    g.fill(-150,150,-1,0,-150,150,function(x,y,z){var r=Math.hypot(x,z);if(r>150)return -1;var pth=Math.abs(x-z*0.15)<2.2&&z>30;return pth?P.path:(W.fbm(x*0.05,z*0.05,2,6)>0.5?P.grass:P.grass2);});
    g.fill(-36,36,0,TOP+0.01,-36,36,pyramid);
    g.fill(-7,7,TOP,31.3,-7,7,temple);
    /* serpent columns at the north door */
    [-1.5,1.5].forEach(function(cx){g.box(cx-0.45,cx+0.45,TOP,TOP+3.2,6.0,6.9,P.lime2);});
    /* Kukulcán: serpent heads at the foot of the north stairway */
    serpentHead(g,-5.1,TS+TOP-0.4,1);serpentHead(g,5.1,TS+TOP-0.4,1);
    /* the Temple of the Warriors and the group of a thousand columns */
    var TX=92,TZ=-62;
    g.fill(TX-20,TX+20,0,12,TZ-20,TZ+20,function(x,y,z){var m=Math.max(Math.abs(x-TX),Math.abs(z-TZ)),k=Math.floor(y/3),s=19.5-k*2.6-(y-k*3)*0.3;if(m>s)return -1;
      if(Math.abs(x-TX)<4&&z>TZ&&y<=12-(z-TZ-(19.5-4*2.6))*1.1)return P.stair;return W.hash(x,y,z)>0.5?P.lime:P.limeD;});
    g.fill(TX-9,TX+9,12,17,TZ-9,TZ+9,function(x,y,z){var lx=x-TX,lz=z-TZ,m=Math.max(Math.abs(lx),Math.abs(lz));if(m>8)return -1;if(m<7&&y<16.5)return 0;
      if(lz>7&&y<15&&Math.abs(lx)<6&&(Math.floor(lx+20)%3)!==0)return 0;return y>16?P.lime2:P.lime;});
    for(var cx=60;cx<=118;cx+=4)for(var cz=-36;cz<=-24;cz+=4){var hh=3+W.hash(cx,1,cz)*1.6;g.cyl(cx,cz,0.75,0,hh,P.lime);g.box(cx-0.9,cx+0.9,hh,hh+0.5,cz-0.9,cz+0.9,P.lime2);}
    /* jungle trees ringing the plaza */
    for(var i=0;i<90;i++){var a=W.hash(i,2,9)*6.283,r=95+W.hash(i,3,9)*55,tx=Math.cos(a)*r,tz=Math.sin(a)*r;
      if(tx>35&&tz>40&&Math.atan2(tz,tx)>0.6&&Math.atan2(tz,tx)<1.0)continue;
      W.tree(g,W.hash(i,4,9)>0.8?'palm':'jungle',tx,0,tz,1.1+W.hash(i,5,9)*0.6,i*17,{trunk:P.trunk,trunk2:P.limeD,leaf:[P.j1,P.j2,P.j3,P.j4]});}
  }
});
})();
