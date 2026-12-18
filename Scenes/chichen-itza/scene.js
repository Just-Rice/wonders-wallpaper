/* Chichén Itzá: El Castillo (the Temple of Kukulcán), rebuilt in 0.4.1 after the Wikimedia photograph "Chichen Itza 03 2011
   / Pyramid of Kukulkan Chichen Itza 2012" (an oblique view of the north stairway). Measured from the photo: base about 2.4x the
   apparent height at that angle; nine terraces with a sloping talud and a recessed tablero band; temple 12 wide on the summit
   (about a fifth of the base); stair at about 40 degrees with balustrades; serpent heads at the foot. Pyramid, temple and
   serpent heads are built in 1/4-unit blocks so the steps and mouldings read.
   Second pass (0.4.2): the limestone is laid in courses with soft lichen staining instead of speckle, each terrace has
   its row of rectangular sunk panels, and the temple has the flat roof and banded upper wall of the real one.
   Reworked in 0.6.0: the equinox serpent. The loop hour is late afternoon with the sun low in the west-south-west (its
   direction set per season: near the equinoxes in spring and autumn, further north in summer and south in winter), so
   the north face falls into shadow and the terraces' stepped edges cut the light on the north stairway's west
   balustrade into a saw-tooth that runs down to the serpent head (as in "Chichen-Itza-Serpent-Effect", Bjørn Christian
   Tørrissen, CC BY-SA 3.0). Weathered stone: rain streaks, orange lichen along each terrace's foot, projecting
   cornices with a shadow line; a worn plaza; a varied jungle edge (ceibas, palms, scrub); the Temple of the Warriors in
   view. Ambient light lowered so the shadowed faces read. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), Yucatan (20.7 N): a dry season (November to May) and a rainy one (June to October)
     spring: as before (the reference photo is from March): the dry season's olive scrub and pale grass, a clear morning
     summer: the rains: the forest at its greenest, towering cumulus building in the morning heat
     autumn: the end of the rains: green, humid and overcast, with a passing shower
     winter: the start of the dry season: still green, cooler and crisp under a clear blue sky */
var S=W.season(20.68,-88.57),SUM=S==='summer',AUT=S==='autumn',WIN=S==='winter';
function by(o){return o[S]!==undefined?o[S]:o.spring;}
var P=W.pal({
  lime:[0xc2baa7,0.06,0.1],lime2:[0xb3ab98,0.06,0.1],limeD:[0x9c9585,0.07,0.08],lichen:[0x6e6a5e,0.07,0.1],stair:[0xc9c1ad,0.07],dark:[0x2b2723,0.04],
  red:[0x9c3d2c,0.06],lichO:[0xa88a5a,0.08,0.1],streak:[0x5f5b52,0.06,0.08],corn:[0xd9d2c0,0.04,0.12],cornD:[0x7f796c,0.05],
  dirt:[by({spring:0x9f8d6c,summer:0x8a7a5c,autumn:0x86785e,winter:0x988868}),0.09],dry:[by({spring:0x9c9a5a,summer:0x6a8c44,autumn:0x648640,winter:0x7c8a4c}),0.1],
  ceib:[by({spring:0x4f7a3a,summer:0x3f7a34,autumn:0x3c7432,winter:0x4a7838}),0.12],bushL:[by({spring:0x6e7c3e,summer:0x4f8238,autumn:0x4c7c36,winter:0x5e7e3c}),0.12],grass:[by({spring:0x76864a,summer:0x5e8a3e,autumn:0x5a843c,winter:0x6c8a44}),0.1],grass2:[by({spring:0x6b7b42,summer:0x527c36,autumn:0x4e7634,winter:0x607c3e}),0.1],path:[0xa99a7e,0.08],trunk:[0x5a4430,0.08],
  lime3:[0xd6cebb,0.05,0.12],lichen2:[0x8c8677,0.07,0.1],tongue:[0xb04a3c,0.06],j1:[by({spring:0x2e5a2a,summer:0x24602a}),0.14],j2:[by({spring:0x3f7034,summer:0x347a32}),0.14],j3:[by({spring:0x55823c,summer:0x4a923c,winter:0x5e8840}),0.12],j4:[by({spring:0x26492a,summer:0x1e522a}),0.14]});
var LV=2.6,TOP=9*LV,TS=27-9*2.2;
function pyramid(x,y,z){var ax=Math.abs(x),az=Math.abs(z),k=Math.min(8,Math.floor(y/LV)),yk=k*LV,s=27-k*2.2-(y-yk)*0.32,m=Math.max(ax,az);
  /* stairways on all four sides */
  var u=ax>az?az:ax,d=m,onStair=u<=4.6&&d>=TS&&y<=TOP-(d-TS)+0.001;
  if(onStair){var si=Math.floor((d-TS)/0.55);return(si&1)?P.stair:P.lime3;}
  if(u>4.6&&u<=5.7&&d>=TS-0.5&&y<=TOP-(d-TS)+1.0&&d<=TS+TOP+0.5)return(y>TOP-(d-TS)+0.6)?P.lime3:P.limeD;
  var cy=y-yk;if(cy>2.15&&cy<2.6&&k<9&&m<=s+0.3&&!(ax>s-0.2&&az>s-0.2))return m>s-0.3?(cy<2.3?P.cornD:P.corn):P.lime3;   /* cornice */
  if(m>s)return -1;
  if(ax>s-0.5&&az>s-0.5)return -1;
  var corner=ax>s-2.4&&az>s-2.4,wf=ax>az?z:x,panel=y>yk+0.8&&y<yk+2.0&&!corner&&u>6.4&&(((wf+200)%4.4)<3.4);
  if(panel&&m>s-0.5)return -1;
  if(y>yk+2.2)return P.lime3;
  var row=Math.floor(y/0.5),w=W.hash(Math.floor((wf+(row&1)*0.6)/1.2),row,ax>az?1:2),st=W.noise(wf*0.16,y*0.22,ax>az?(x>0?3:4):(z>0?5:6));
  if(st>0.7)return st>0.8?P.lichen:P.lichen2;                                    // weather staining in soft patches
  var dr=W.noise(wf*0.9,y*0.045,ax>az?7:8);if(dr>0.66&&W.noise(wf*0.3,y*0.2,9)>0.4)return P.streak;                  // rain streaks running down the faces
  if(cy<0.9&&W.noise(wf*0.5,y*0.8,10)>0.62)return P.lichO;                         // orange lichen along the foot of each terrace
  return w>0.9?P.limeD:(w>0.45?P.lime:P.lime2);}
function temple(x,y,z){var ax=Math.abs(x),az=Math.abs(z),m=Math.max(ax,az);if(m>6.4)return -1;
  if(y>30.6)return -1;
  if(y>30.0)return m<6.4?P.lime3:-1;                                                // the flat roof slab
  if(y>29.6)return m<6.1?P.lime2:-1;
  if(m<5.2&&y<29.6)return y<TOP+0.01?P.lime:0;
  if(y>27.2&&y<28.4)return((Math.floor((x+z)*2)&1)?P.limeD:P.lime);
  /* doorways: three on the north (+z) side split by serpent columns, one on each other side */
  var u2=az>=ax?x:z,face=az>=ax?(z>0?'n':'s'):(x>0?'e':'w');
  if(y<TOP+3.2){if(face==='n'){if(Math.abs(u2)<4.2&&Math.abs(Math.abs(u2)-1.5)>0.45)return P.dark;}else if(Math.abs(u2)<0.9)return P.dark;}
  if(y>=TOP+3.2&&y<TOP+3.7)return P.lime3;
  if(y>=TOP+3.7&&y<TOP+5.3)return((Math.floor(u2*1.7)+Math.floor(y*2))&1)?P.limeD:P.lime;
  return(W.hash(Math.floor(x*2.5),Math.floor(y*2.5),Math.floor(z*2.5))>0.6)?P.lime:P.lime2;}
function serpentHead(g,cx,cz,dir){/* the great feathered-serpent head at the foot of the north stairway; dir: +1 points the mouth along +z */
  g.fill(cx-1.9,cx+1.9,0,3.9,cz-0.6*dir,cz+5.2*dir,function(x,y,z){var lz=(z-cz)*dir,lx=x-cx,alx=Math.abs(lx);if(lz<0||lz>5.2)return -1;
    var wd=1.9-0.18*lz;if(alx>wd)return -1;
    if(y<1.0)return(lz>1.0&&lz<4.8&&alx<wd-0.4)?(y>0.55?P.tongue:P.lime):(lz>0.4?P.lime2:-1);               // lower jaw and tongue
    if(y<1.5&&lz>1.4)return(alx<wd-0.3&&(Math.floor(lx*2.2)+Math.floor(lz*2.2))%2===0&&lz>1.6)?P.lime3:0;      // open mouth with teeth
    if(y>2.3&&y<3.1&&alx>0.75&&alx<1.35&&lz>1.0&&lz<1.8)return P.dark;                                       // eyes
    if(y>3.2&&lz<4.2-0.4*alx&&lz>0.3)return(alx<0.5)?P.lime3:-1;                                             // crest
    return y<3.6-0.28*lz?((W.hash(Math.floor(x*3),Math.floor(y*3),Math.floor(z*3))>0.7)?P.lime:P.lime2):-1;});}

W.start({
  camera:{pos:[40,8,56],target:[0,17,0],fov:52,yawSway:0.02,riseSway:0.8},
  fog:by({spring:{near:240,far:1500},summer:{near:200,far:1300},autumn:{near:180,far:1100},winter:{near:300,far:1800}}),
  shadow:{center:[10,12,-10],r:95},
  birds:{kind:'swallow',n:12,center:[0,22],ringR:34,rz:28,ringH:16,spreadH:8,scale:1.25},
  music:{root:57,scale:[0,3,5,7,10],step:0.42,density:0.45,lead:'mallet',second:'flute',pad:false,nature:AUT?['rain','birds','wind']:['birds','crickets','wind']},
  sun:by({spring:{az:[-2.475,1.647],tint:[1,0.84,0.62],amt:0.7,boost:1.45,ambient:0.78},summer:{az:[-1.936,0.988],tint:[1,0.86,0.66],amt:0.65,boost:1.45,ambient:0.82},
    autumn:{az:[-2.475,1.647],tint:[1,0.86,0.68],amt:0.6,boost:1.35,ambient:0.95},winter:{az:[-2.748,1.981],tint:[1,0.84,0.62],amt:0.7,boost:1.42,ambient:0.8}}),
  sky:by({spring:undefined,summer:{zenith:'#3f78c4',zamt:0.6,horizon:'#e4ecf0',amt:0.5},autumn:{zenith:'#7c90a8',zamt:0.6,horizon:'#dfe2e2',amt:0.6},winter:{zenith:'#2f72cc',zamt:0.7,horizon:'#dbe8f2',amt:0.5}}),
  clouds:by({spring:undefined,summer:{n:22,y:[110,260],z:[-900,-200],size:2.2,seed:5},autumn:{n:26,y:[100,200],z:[-900,-200],size:1.8,seed:5,stormColor:0xb8bcc0},winter:{n:5}}),
  storm:AUT?{level:0.32,rain:{n:1800,center:[0,26,20],size:[120,52,120]}}:null,
  loopHour:17.0,
  build:function(B){
    B.plane(-3000,3000,-3000,3000,-0.02,by({spring:0x5f7a3c,summer:0x4e7a36,autumn:0x4c7634,winter:0x587a3a}));
    /* jungle canopy all round */
    B.heightfield({x0:-1200,z0:-1200,nx:400,nz:400,cell:6,step:1.5,mask:function(x,z){return Math.hypot(x,z)>150;},
      h:function(x,z){return 9+W.fbm(x*0.02,z*0.02,3,4)*12+(W.hash(Math.floor(x/6),1,Math.floor(z/6))>0.5?1.5:0);},
      top:function(x,z,y){var n=W.noise(x*0.05,z*0.05,3);return n>0.66?P.j3:n>0.4?P.j2:n>0.2?P.j1:P.j4;},side:function(){return P.j4;},floor:-1});
    var g=B.grid(0.5,{floorY:-1}),fg=B.grid(0.25,{floorY:0});
    /* the plaza */
    g.fill(-150,150,-1,0,-150,150,function(x,y,z){var r=Math.hypot(x,z);if(r>150)return -1;var pth=Math.abs(x-z*0.15)<2.2&&z>30,pth2=Math.abs(z-x*0.7+40)<1.6&&x>20;
      if(pth||pth2)return W.hash(Math.floor(x),3,Math.floor(z))>0.85?P.dirt:P.path;
      var m=Math.max(Math.abs(x),Math.abs(z)),wear=W.sm(44,34,m)*0.6+W.fbm(x*0.04,z*0.04,3,11)*0.8-0.35,n=W.fbm(x*0.08,z*0.08,2,6);
      if(wear>0.42)return n>0.5?P.dirt:P.path;if(wear>0.3)return P.dry;return n>0.5?P.grass:P.grass2;});
    g.box(-33,33,0,0.5,-33,33,P.lime2);
    fg.fill(-33,33,0.5,TOP+0.01,-33,33,pyramid);
    fg.fill(-7,7,TOP,31.3,-7,7,temple);
    /* serpent columns at the north door, each with a carved capital */
    [-1.5,1.5].forEach(function(cx){fg.cyl(cx,6.45,0.5,TOP,TOP+3.3,P.lime3);fg.box(cx-0.7,cx+0.7,TOP+3.2,TOP+3.7,5.7,7.2,P.lime);});
    /* Kukulcán: serpent heads at the foot of the north stairway */
    serpentHead(fg,-5.1,TS+TOP-0.4,1);serpentHead(fg,5.1,TS+TOP-0.4,1);
    /* the Temple of the Warriors and the group of a thousand columns */
    var TX=40,TZ=-110;
    /* (drawn through W.place, so that the jungle trees below keep clear of them instead of growing through) */
    W.place(g,function(g){
    g.fill(TX-20,TX+20,0,12,TZ-20,TZ+20,function(x,y,z){var m=Math.max(Math.abs(x-TX),Math.abs(z-TZ)),k=Math.floor(y/3),s=19.5-k*2.6-(y-k*3)*0.3;if(m>s)return -1;
      if(Math.abs(x-TX)<4&&z>TZ&&y<=12-(z-TZ-(19.5-4*2.6))*1.1)return P.stair;return W.hash(x,y,z)>0.5?P.lime:P.limeD;});
    g.fill(TX-9,TX+9,12,17,TZ-9,TZ+9,function(x,y,z){var lx=x-TX,lz=z-TZ,m=Math.max(Math.abs(lx),Math.abs(lz));if(m>8)return -1;if(m<7&&y<16.5)return 0;
      if(lz>7&&y<15&&Math.abs(lx)<6&&(Math.floor(lx+20)%3)!==0)return 0;return y>16?P.lime2:P.lime;});
    for(var cx=TX-30;cx<=TX+28;cx+=4)for(var cz=TZ+26;cz<=TZ+38;cz+=4){var hh=3+W.hash(cx,1,cz)*1.6;g.cyl(cx,cz,0.75,0,hh,P.lime);g.box(cx-0.9,cx+0.9,hh,hh+0.5,cz-0.9,cz+0.9,P.lime2);}
    },{gap:0});
    /* jungle trees ringing the plaza */
    for(var i=0,n=0;i<320&&n<95;i++){var a=W.hash(i,2,9)*6.283,r=92+W.hash(i,3,9)*58,tx=Math.cos(a)*r,tz=Math.sin(a)*r,kd=W.hash(i,4,9);
      if(tx>35&&tz>40&&Math.atan2(tz,tx)>0.6&&Math.atan2(tz,tx)<1.0)continue;
      if(Math.abs(tx-TX)<34&&Math.abs(tz-TZ)<44)continue;
      var kind=kd>0.9?'umbrella':(kd>0.72?'palm':'jungle'),sc=kind==='umbrella'?2.3+W.hash(i,5,9)*0.6:(kind==='palm'?1.0+W.hash(i,5,9)*0.5:0.8+W.hash(i,5,9)*1.3);
      if(W.place(g,function(t){W.tree(t,kind,tx,0,tz,sc,i*17,kind==='umbrella'?{trunk:P.limeD,leaf:[P.ceib,P.j2]}:{trunk:P.trunk,trunk2:P.limeD,leaf:[P.j1,P.j2,P.j3,P.j4]});}))n++;}
    /* scrub in front of the trees */
    for(i=0,n=0;i<200&&n<60;i++){var a2=W.hash(i,6,9)*6.283,r2=84+W.hash(i,7,9)*20,bx=Math.cos(a2)*r2,bz=Math.sin(a2)*r2;if(bx>30&&bz>34&&Math.atan2(bz,bx)>0.55&&Math.atan2(bz,bx)<1.05)continue;
      if(W.place(g,function(t){W.tree(t,'bush',bx,0,bz,1.1+W.hash(i,8,9)*0.9,i*23+5,{trunk:P.trunk,leaf:[P.bushL,P.j3,P.dry]});}))n++;}
  }
});
})();
