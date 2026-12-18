/* Ha Long Bay, rebuilt in 0.4.4 from the Wikipedia lead photograph (Ha_Long_Bay_in_2019.jpg, the view from the summit
   of Ti Top island). Positions were measured in the photo (cropped to 16:9, horizon at 0.49) and turned into world units
   with a pinhole camera 66 above the water, level, with a 50 degree lens:
     the big wooded island, left: frame 0.04..0.38, near shore at 0.71   -> centre (-207, -430), 242 across, 79 high
     three islets in front of it: (0.42, 0.58), (0.42, 0.65), (0.51, 0.62) -> (-83, -626), (-52, -391), (7, -404)
     the chain of karst islands along the horizon, tops 0.43..0.46        -> 1000 to 1500 away, 100 to 147 high
     tour boats anchored in groups at (0.17, 0.86), (0.31, 0.74), (0.58, 0.71) -> 160 to 360 away
   Emerald water, towering cumulus, the summit's own trees along the bottom of the view. Junks with red sails drift by. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), Ha Long Bay (20.9 N):
     spring: the winter mist lifting into a soft, milky haze, light warming
     summer: as before (the reference photo): emerald water under towering cumulus
     autumn: the clearest season: a crisp blue sky, fewer clouds, the islands sharp to the horizon
     winter: the bay's famous mist and drizzle: grey sky and grey-green water, the far islands fading out */
var S=W.season(20.91,107.18),WIN=S==='winter',SPR=S==='spring',AUT=S==='autumn';
function by(o){return o[S]!==undefined?o[S]:o.summer;}
var P=W.pal({
  lime:[0xa3a091,0.08],lime2:[0x8e8b7d,0.08],streak:[0x66655c,0.07],notch:[0xb3ab92,0.07],j1:[0x285026,0.13],j2:[0x36642d,0.13],j3:[0x487937,0.11],j4:[0x5d8c41,0.1],moss:[0x6a7a4a,0.1],
  fz1:[0x4f6f63,0.06],fz2:[0x587a6e,0.06],
  hull:[0x6b4630,0.07],boatW:[0xf2f0ea,0.03],boatB:[0x2f6fb0,0.04],boatR:[0xc4453a,0.04],boatG:[0x3f8a5a,0.04],deck:[0x8a6040,0.07],sail:[0xc4552e,0.05],sail2:[0x9c3f22,0.05],mast:[0x4a3426,0.05],
  lamp:[0xffc070,0,1],cabin:[0x7a5434,0.07],roofB:[0x3a3a38,0.05],win:[0x6f6450,0.03,1],foam:[0xf4f8f6,0.02,0.15],
  l1:[0x2a5a26,0.12],l2:[0x39702e,0.12],l3:[0x4c8838,0.11],l4:[0x62a046,0.1],trunk:[0x4a3a28,0.06]});
/* islands: [x, z, height, radius across, radius in depth, karst (1 = steep limestone tower, 0 = rounded wooded hill)] */
var TW=[];(function(){var r=W.rng(31);
  [[-207,-430,79,121,100,0],[-118,-418,36,58,40,0],[-83,-626,40,34,30,1],[-52,-391,20,16,15,1],[7,-404,35,29,24,1],[500,-540,56,82,70,1],
   [-157,-1400,106,70,60,1],[35,-1420,114,128,80,1],[331,-1380,147,157,100,1],[498,-1000,100,132,90,1],[990,-1500,135,250,130,1],[-420,-1350,90,110,80,1],[-700,-1100,84,120,90,1],
   [170,-1750,120,140,90,1],[-60,-1900,110,120,80,1],[640,-1850,128,170,110,1],[-380,-1800,100,150,90,1]]
    .forEach(function(t){TW.push({x:t[0],z:t[1],h:t[2],rx:t[3],rz:t[4],k:t[5],s:r()*100});});
  for(var i=0;i<60;i++){var a=(r()-0.5)*1.9,d=2300+r()*2600;TW.push({x:Math.sin(a)*d,z:-Math.cos(a)*d,h:70+r()*110,rx:120+r()*200,rz:90+r()*100,k:1,s:r()*100});}})();
var MH=new Map();
W.afterBuild(function(){MH.clear();});   /* build-time caches, not needed once the scene is built */
function H(x,z){var k=Math.round(x*2)*1e6+Math.round(z*2),v=MH.get(k);if(v!==undefined)return v;var h=-20;
  /* the summit the camera stands on */
  var dc=Math.hypot(x,z);if(dc<90)h=Math.max(h,63-dc*0.88+(W.fbm(x*0.08,z*0.08,2,3)-0.5)*4);
  for(var i=0;i<TW.length;i++){var t=TW[i],dx=x-t.x,dz=z-t.z;if(Math.abs(dx)>t.rx*1.5||Math.abs(dz)>t.rz*1.5)continue;
    var d=Math.hypot(dx/t.rx,dz/t.rz)*(0.78+0.45*W.fbm(x*0.022+t.s,z*0.022,3,5));if(d>=1)continue;
    var prof=t.k?Math.pow(1-Math.pow(d,2.4),0.55)*(0.78+0.34*W.ridge(x*0.018+t.s,z*0.018,3,7)):Math.pow(1-d*d,0.85)*(0.86+0.2*W.fbm(x*0.02+t.s,z*0.02,3,9));
    h=Math.max(h,prof*t.h-2);}
  MH.set(k,h);return h;}
function jungle(x,z){var n=W.noise(x*0.09,z*0.09,3)*0.6+W.noise(x*0.31,z*0.31,8)*0.4;return n>0.66?P.j4:n>0.52?P.j3:n>0.36?P.j2:P.j1;}
function topC(x,z,y){if(y<1.6)return P.notch;if(z<-2100)return W.noise(x*0.01,z*0.01,2)>0.5?P.fz1:P.fz2;return jungle(x,z);}
function mkSide(cell){return function(x,y,z,f){if(y<1.8)return P.notch;if(z<-2100)return P.fz1;
  var DX=[1,-1,0,0],DZ=[0,0,1,-1],dr=(H(x,z)-H(x+DX[f]*cell,z+DZ[f]*cell))/cell,st=W.noise(x*0.16+z*0.07,z*0.16-x*0.07,31);
  if(cell<8&&0.7*W.sm(1.3,3,dr)+0.55*st>0.96){if(st>0.78)return P.streak;return(Math.floor(y/3)&1)?P.lime:P.lime2;}                   // bare limestone on the steep faces
  return W.hash(Math.floor(x/cell),Math.floor(y/2),Math.floor(z/cell))>0.5?P.j1:P.j2;};}
/* a tour boat: white hull and two decks under a coloured roof */
function tourBoat(g,bx,bz,ang,L,roof){var ca=Math.cos(ang),sa=Math.sin(ang);
  g.fill(bx-L,bx+L,-0.5,5,bz-L,bz+L,function(x,y,z){var lx=(x-bx)*ca+(z-bz)*sa,lz=-(x-bx)*sa+(z-bz)*ca,w=2.4*(1-Math.pow(Math.abs(lx/L),3.2));if(Math.abs(lz)>w||Math.abs(lx)>L)return -1;
    if(y<1.0)return y<0.35?P.boatB:P.boatW;var cab=Math.abs(lx+L*0.08)<L*0.68&&Math.abs(lz)<w-0.25;
    if(y<2.6)return cab?((y>1.5&&y<2.3&&Math.abs(((lx+40)%1.6)-0.8)<0.5)?P.win:P.boatW):-1;
    if(y<2.9)return Math.abs(lx+L*0.08)<L*0.72?P.boatW:-1;
    if(y<4.1)return(Math.abs(lx+L*0.15)<L*0.45&&Math.abs(lz)<w-0.5)?((y>3.2&&y<3.8&&Math.abs(((lx+40)%1.6)-0.8)<0.5)?P.win:P.boatW):-1;
    if(y<4.45)return Math.abs(lx+L*0.15)<L*0.5&&Math.abs(lz)<w-0.2?roof:-1;return -1;});}
function junk(E){return E.model(0.25,function(g){
  g.fill(-2.2,2.2,-0.6,2.4,-7,7,function(x,y,z){var t=z/7,w=2.0*(1-Math.pow(Math.abs(t),2.2)),bot=-0.5+0.6*t*t,top=1.2+(t>0.55?(t-0.55)*2.6:0)+(t<-0.7?(-t-0.7)*1.5:0);
    if(Math.abs(x)>w||y<bot||y>top)return -1;if(Math.abs(x)<w-0.3&&y>0.9&&y<top-0.01&&t>-0.75&&t<0.55)return -1;return y>0.8&&y<1.0?P.deck:P.hull;});
  g.box(-1.3,1.3,1.0,2.6,1.5,4.6,P.cabin);g.box(-1.6,1.6,2.6,2.9,1.2,4.9,P.roofB);g.box(-0.3,0.3,1.4,2.0,4.6,4.75,P.lamp);
  [[-3.2,9.5,4.2],[0.6,12,5.6],[3.8,7,3.4]].forEach(function(m){g.box(-0.15,0.15,0.8,0.8+m[1],m[0]-0.15,m[0]+0.15,P.mast);
    g.fill(-0.2,0.2,2.2,0.9+m[1],m[0]-m[2],m[0]+0.35,function(x,y,z){var ly=y-2.2,hgt=m[1]-1.4,curve=Math.sin(Math.PI*ly/hgt)*0.6;if(z<m[0]-m[2]*(0.55+0.45*ly/hgt)-curve)return -1;
      return(Math.floor(ly*1.6)%3===0)?P.sail2:P.sail;});});});}
/* a speedboat towing its white wake */
function speedboat(E){return E.model(0.25,function(g){
  g.fill(-1.1,1.1,-0.3,1.4,-3.2,3.2,function(x,y,z){var t=z/3.2,w=1.0*(1-Math.pow(Math.max(0,-t),2.5));if(Math.abs(x)>w)return -1;if(y<0.7)return P.boatW;return(t>-0.2&&t<0.6&&y<1.3)?P.win:-1;});
  g.fill(-7,7,-0.12,0.13,3,44,function(x,y,z){var d=z-3,half=0.6+d*0.14,ax=Math.abs(x);if(ax>half)return -1;var edge=ax>half-0.7-d*0.012;
    return(edge||d<5)&&W.hash(Math.floor(x*2),1,Math.floor(z*2))>d/60?P.foam:-1;});});}

W.start({
  camera:{pos:[0,66,0],target:[0,66.7,-100],fov:50,yawSway:0.012,riseSway:0.6},
  fog:by({summer:{near:500,far:5200},spring:{near:300,far:2900},autumn:{near:700,far:6800},winter:{near:120,far:1500}}),
  shadow:{center:[-60,20,-400],r:330},
  water:{y:0,rects:[[-6000,-6000,6000,400]],deep:by({summer:0x1c6e44,winter:0x2e5a4c,spring:0x286a50}),shallow:by({summer:0x52b678,winter:0x638c7e,spring:0x5aa686}),refl:0.6,clarity:1,steep:0.05,len:9,dir:0.9,distort:0.03},
  sun:by({summer:{az:[1.2,-1.0],tint:[1,0.86,0.66],amt:0.6,boost:1.2,ambient:1.25},spring:{az:[1.2,-1.0],tint:[1,0.88,0.72],amt:0.55,boost:1.1,ambient:1.35},
    autumn:{az:[1.2,-1.0],tint:[1,0.84,0.62],amt:0.6,boost:1.3,ambient:1.2},winter:{az:[1.2,-1.0],tint:[1,0.9,0.8],amt:0.5,boost:0.9,ambient:1.45}}),
  sky:by({summer:{zenith:'#6a7ebb',zamt:0.75,horizon:'#e2eaf0',amt:0.6},spring:{zenith:'#8a9cb8',zamt:0.7,horizon:'#e8ecee',amt:0.7},
    autumn:{zenith:'#3c74c4',zamt:0.75,horizon:'#dce8f2',amt:0.5},winter:{zenith:'#a4adb6',zamt:0.85,horizon:'#d8dcdc',amt:0.85}}),
  storm:WIN?{level:0.3}:null,
  birds:{kind:'kite',n:WIN?5:10,center:[-60,-400],ringR:70,ringH:95,spreadH:12,scale:2.3},
  clouds:{n:by({summer:22,spring:18,autumn:9,winter:26}),y:WIN?[260,700]:[380,1100],z:[-4200,-1500],span:7600,size:14,seed:6,stormColor:0xd2d6d8},
  music:{root:60,scale:[0,2,5,7,9],step:0.7,density:0.38,lead:'flute',tone:{glide:true},second:'pluck',tone2:{bright:0.6,decay:0.996},nature:['water','birds']},
  loopHour:14.5,
  build:function(B){
    function nearR(x,z){return x>-140&&x<140&&z>-140&&z<60;}
    function midR(x,z){return x>-440&&x<640&&z>-760&&z<60;}
    function farR(x,z){return x>-1640&&x<1840&&z>-2200&&z<60;}
    B.heightfield({x0:-140,z0:-140,nx:280,nz:200,cell:1,step:1,h:H,top:function(x,z,y){return y<1.6?P.notch:jungle(x,z);},side:mkSide(1),floor:-20,shadow:true});
    B.heightfield({x0:-440,z0:-760,nx:540,nz:410,cell:2,step:1,mask:function(x,z){return!nearR(x,z);},h:function(x,z){var h=H(x,z);return h>3&&W.hash(x,4,z)>0.55?h+1+(W.hash(x,6,z)>0.7?1:0):h;},top:topC,side:mkSide(2),floor:-20,shadow:true});
    B.heightfield({x0:-1640,z0:-2200,nx:435,nz:240,cell:8,step:2,mask:function(x,z){return!midR(x,z)&&z<-600;},h:H,top:topC,side:mkSide(8),floor:-20});
    B.heightfield({x0:-5240,z0:-5200,nx:437,nz:126,cell:24,step:6,mask:function(x,z){return!farR(x,z);},h:H,top:topC,side:mkSide(24),floor:-20});
    var g=B.grid(0.5),fg=B.grid(0.25),r=W.rng(9);
    /* the summit's own trees along the bottom of the view, one taller on the right as in the photo */
    for(var i=0;i<64;i++){var tx=-36+i*1.15+r()*1.5,tz=-14-r()*8;W.tree(fg,r()<0.25?'bush':'jungle',tx,H(tx,tz)-0.5,tz,0.6+r()*0.38,i*7+1,{trunk:P.trunk,leaf:[P.l1,P.l2,P.l3,P.j2]});}
    W.tree(fg,'jungle',11,H(11,-20)-0.5,-20,1.5,77,{trunk:P.trunk,leaf:[P.l1,P.l2,P.l3]});
    for(var n=0,i=0;i<240&&n<24;i++){var a=r()*6.283,d=26+r()*50,bx0=Math.cos(a)*d,bz0=Math.sin(a)*d;if(bz0>-8)continue;
      if(W.place(g,function(t){W.tree(t,'jungle',bx0,H(bx0,bz0)-0.5,bz0,1.1+r()*0.8,i*13+5,{trunk:P.trunk,leaf:[P.j1,P.j2,P.j3,P.l2]});}))n++;}
    /* a few boats stay at anchor close under the islands; the rest are under way (see extras) */
    var roofs=[P.boatB,P.boatR,P.boatG,P.boatW,P.boatB];
    [[-196,-296],[-168,-304],[-142,-298],[44,-346],[343,-492],[-10,-560]].forEach(function(q,k){tourBoat(g,q[0],q[1],r()*3.14,6.5+r()*3,roofs[k%5]);});
  },
  extras:function(E){
    /* traffic keeps to its own water so nothing ever meets: five junks on a long loop far out, tour boats circling on two
       separate loops nearer in, a speedboat on a loop of its own below the summit. Boats on a loop are evenly timed and move
       one place a minute, so the one-minute loop is seamless. fwd tells which way a model's bow points (0 = +x, 1 = -z). */
    function boat(L,roof){return E.model(0.25,function(g){tourBoat(g,0,0,0,L,roof);});}
    var LOOPS=[{cx:20,cz:-220,rx:160,rz:40,n:5,ph:0.2,dir:1,mk:function(){return boat(8,P.boatB);},fwd:0},
               {cx:235,cz:-470,rx:125,rz:118,n:4,ph:0.55,dir:-1,mk:function(){return boat(9.5,P.boatR);},fwd:0},
               {cx:0,cz:-780,rx:700,rz:80,n:5,ph:0.1,dir:1,mk:function(){var m=junk(E);m.scale.multiplyScalar(1.8);return m;},fwd:1},
               {cx:0,cz:-132,rx:150,rz:26,n:1,ph:0,dir:1,mk:function(){return speedboat(E);},fwd:1}],T=[];
    LOOPS.forEach(function(lp){for(var i=0;i<lp.n;i++){var m=lp.mk();m.userData.lp=lp;m.userData.i=i;E.scene.add(m);T.push(m);}});
    return function(env){T.forEach(function(m,k){var lp=m.userData.lp,a=lp.dir*2*Math.PI*((m.userData.i+env.tt/60)/lp.n+lp.ph),x=lp.cx+lp.rx*Math.cos(a),z=lp.cz+lp.rz*Math.sin(a),vx=-lp.rx*Math.sin(a)*lp.dir,vz=lp.rz*Math.cos(a)*lp.dir;
        m.position.set(x,0.1+0.08*Math.sin(env.tt*2*Math.PI/5+k),z);m.rotation.y=lp.fwd?Math.atan2(-vx,-vz):Math.atan2(vx,vz)-Math.PI/2;m.rotation.z=0.02*Math.sin(env.tt*2*Math.PI/6+k);});};
  }
});
})();
