/* Norwegian Fjord, rebuilt in 0.4.6 from the Wikipedia lead photograph of the Geirangerfjord ("Geirangerfjord_.jpg",
   the view from the Flydalsjuvet cliff). Positions were measured in the photo and turned into world units with a pinhole
   camera 75 above the water (1 unit about 4 m), tilted 1.6 degrees up, with a 50 degree lens:
     head of the fjord (the village shore) at 0.76 of the frame height -> 370 away; far shore at 0.585 -> 1480 away
     left shore straight along x = -90; right shore from x = 119 widening to 300; anchored ship at (0.495, 0.68) -> (-4, -536)
     left mountain ridge at 0.20..0.36 -> a crest about 230 high, 415 to the left; right mountain summit (0.94, 0.07) -> (306, 255, -420)
     the range beyond the fjord, ridge at 0.33 -> about 435 high, 2300 away, snow on top, a long waterfall down its face
     the village: small houses and bright fields between 230 and 370 away; forest below the viewpoint; the cliff's rock ledge bottom right
   Northern lights at night. */
(function(){
var W=Wonder;
var P=W.pal({
  rock:[0x6a6c66,0.1],rock2:[0x7c7d76,0.1],rockD:[0x54564f,0.09],rockL:[0x8f8f86,0.08],grass:[0x7aa048,0.1],grass2:[0x6a9040,0.1],field:[0x8fba54,0.08],field2:[0xa3c460,0.08],alp:[0x86a552,0.1],alp2:[0x76974a,0.1],
  f1:[0x27502a,0.13],f2:[0x356332,0.13],f3:[0x45763a,0.12],birch:[0x64903f,0.11],snow:[0xeef2f5,0.03],snow2:[0xdfe6ec,0.03],
  red:[0xa3322a,0.05],white:[0xe9e6de,0.04],ochre:[0xc9a24a,0.05],roofD:[0x3d3a38,0.05],roofG:[0x6a7068,0.05],dark:[0x2a2522,0.04],win:[0x8f7c58,0.04,1],road:[0x8a857a,0.05],
  hull:[0xf2f1ec,0.02],hullD:[0x2b3a52,0.04],deck:[0xd8d6d0,0.03],funnel:[0xc23a2a,0.04],lamp:[0xffd08a,0,1],trunk:[0x4a3a28,0.06]});
function shoreL(d){return d<1300?-90-Math.max(0,380-d)*0.15:-90-(d-1300)*1.3;}
function shoreR(d){return 119+Math.max(0,d-423)*0.178-Math.max(0,380-d)*0.2;}
function headD(x){return 372+18*Math.pow((x-15)/105,2);}                       /* the curved shore at the head of the fjord */
function farD(x){return 1480+(x+250)*0.05;}                                    /* the shore under the range beyond */
var MH=new Map();
function key(x,z){return Math.round(x*2)*400009+Math.round(z*2);}
function H(x,z){var k=key(x,z),v=MH.get(k);if(v!==undefined)return v;
  var d=-z,L=shoreL(d),R=shoreR(d),n1=W.fbm(x*0.012,z*0.012,3,5),sp=W.ridge(x*0.006,z*0.009,3,8),hd=headD(x),fl;
  if(d>hd)fl=d<farD(x)?-20:0;                                                   // the fjord itself
  else fl=Math.max(0.8,(d>230?(hd-d)*0.03:(d>70?4.5+(230-d)*0.2:36.5+(70-d)*0.42))+(x+90)*0.03*W.sm(380,200,d)+(W.fbm(x*0.03,z*0.03,3,2)-0.5)*9*W.sm(250,120,d)*W.sm(5,60,d));   // the valley floor rising to the viewpoint
  var eL=L-x,left=eL>0?Math.min(eL*0.69*(0.85+0.3*n1),232+40*sp+(eL-340)*0.08)+(sp-0.5)*76*W.sm(10,140,eL)+(W.ridge(x*0.02,z*0.02,2,14)-0.4)*14*W.sm(6,60,eL):-99;
  var eR=x-R,pk=Math.exp(-Math.pow((d-420)/260,2)),right=eR>0?Math.min(eR<62?eR*1.9:118+(eR-62)*1.1,150+110*pk+30*sp+(eR-190)*0.1)*(0.85+0.3*n1)+(sp-0.5)*40*W.sm(10,100,eR):-99;
  var eB=d-farD(x),back=eB>0?Math.min(eB<120?eB*1.1:132+(eB-120)*0.42,380+130*W.ridge(x*0.0016,z*0.0016,3,3))*(0.85+0.3*W.fbm(x*0.004,z*0.004,3,11))+(W.ridge(x*0.004,z*0.004,3,19)-0.5)*150*W.sm(40,400,eB):-99;
  v=Math.max(fl,left,right,back);if(d>hd&&d<farD(x)&&v<0.6)v=-20;MH.set(k,v);return v;}
function inVillage(x,z){var d=-z,w=10*(W.noise(x*0.05,z*0.05,9)-0.5);return d>234+w&&d<headD(x)-3&&x>shoreL(d)+16+w&&x<shoreR(d)-12+w;}
function forest(x,z){var n=W.noise(x*0.08,z*0.08,4);return n>0.68?P.birch:n>0.42?P.f3:n>0.2?P.f2:P.f1;}
var DX=[1,-1,0,0],DZ=[0,0,1,-1];
function mkTop(cell){return function(x,z,y){
  if(inVillage(x,z)){var fx=Math.floor((x+z*0.3)/9),fz=Math.floor((z-x*0.3)/7),h=W.hash(fx,7,fz);return h>0.55?P.field:(h>0.3?P.field2:(h>0.12?P.grass:P.grass2));}
  if(y>335+30*W.noise(x*0.02,z*0.02,3))return W.hash(x,1,z)>0.5?P.snow:P.snow2;
  var dr=(H(x,z)-Math.min(H(x+cell,z),H(x-cell,z),H(x,z+cell),H(x,z-cell)))/cell,st=W.noise(x*0.12+z*0.05,z*0.12-x*0.05,31);
  if(0.5*W.sm(1.3,2.8,dr)+0.55*st+Math.max(0,y-250)*0.004>0.92)return st>0.75?P.rockL:(st>0.55?P.rock:P.rock2);
  if(y>150+40*W.noise(x*0.01,z*0.01,8))return W.noise(x*0.03,z*0.03,6)>0.5?P.alp:P.alp2;
  return forest(x,z);};}
function mkSide(cell){return function(x,y,z,f){if(y>345)return P.snow2;if(inVillage(x,z))return P.grass2;
  var dr=(H(x,z)-H(x+DX[f]*cell,z+DZ[f]*cell))/cell,st=W.noise(x*0.12+z*0.05,z*0.12-x*0.05,31);
  if(0.7*W.sm(1.1,2.3,dr)+0.55*st>0.85)return st>0.78?P.rockL:((Math.floor(y/6)&1)?P.rock:P.rockD);
  return y>170?P.alp2:forest(x,z);};}

W.start({
  camera:{pos:[0,75,0],target:[0,77.8,-100],fov:50,yawSway:0.01,riseSway:0.8},
  fog:{near:520,far:5400},
  shadow:{center:[20,20,-230],r:260},
  water:{y:0,rects:[[-3000,-3000,3000,-200]],deep:0x2a4d58,shallow:0x6a8f9a,refl:1,clarity:1,steep:0.03,len:7,dir:1.4,distort:0.02},
  sun:{az:[1.3,-1.0],tint:[1,0.88,0.7],amt:0.55,boost:1.25,ambient:1.25},
  sky:{zenith:'#4f86cf',zamt:0.6,horizon:'#dfe9f1',amt:0.6},
  birds:{kind:'eagle',n:3,center:[10,-300],ringR:70,ringH:95,spreadH:12,scale:1.3},
  clouds:{n:30,y:[330,700],z:[-3800,-1100],span:5800,size:9,seed:8},
  aurora:true,
  music:{root:50,scale:[0,2,3,5,7,8,10],step:0.9,density:0.28,lead:'pluck',tone:{bright:0.6,decay:0.998},pad:true,padLp:600,nature:['waterfall','wind','birds']},
  loopHour:17.0,
  build:function(B){
    function nearR(x,z){return x>-160&&x<188&&z>-460&&z<20;}
    function midR(x,z){return x>-700&&x<740&&z>-1600&&z<56;}
    var t2=mkTop(2);
    B.heightfield({x0:-160,z0:-460,nx:174,nz:240,cell:2,step:1,h:function(x,z){var h=H(x,z);return(h>1&&!inVillage(x,z)&&W.hash(x,2,z)>0.5)?h+1:h;},top:t2,side:mkSide(2),floor:-21,shadow:true});
    B.heightfield({x0:-700,z0:-1600,nx:240,nz:276,cell:6,step:2,mask:function(x,z){return!nearR(x,z);},h:H,top:mkTop(6),side:mkSide(6),floor:-21,shadow:true});
    function mid2R(x,z){return x>-1132&&x<1172&&z>-2500&&z<=-1600;}
    B.heightfield({x0:-1132,z0:-2500,nx:256,nz:100,cell:9,step:3,h:H,top:mkTop(9),side:mkSide(9),floor:-21});
    B.heightfield({x0:-3220,z0:-4480,nx:360,nz:252,cell:18,step:6,mask:function(x,z){return!midR(x,z)&&!mid2R(x,z)&&Math.abs(x)<-z*0.9+150;},h:H,top:mkTop(18),side:mkSide(18),floor:-21});
    var g=B.grid(0.5),r=W.rng(12),i;
    /* the village: small wooden houses in red, white and ochre under dark roofs, the white church, a road down to the quay */
    function house(cx,cz,w,dp,col,roof,rot){var y0=Math.round(H(cx,cz)*2)/2,hw=rot?dp/2:w/2,hd=rot?w/2:dp/2;
      g.fill(cx-hw,cx+hw,y0-1,y0+1.5,cz-hd,cz+hd,function(x,y,z){return(y>y0+0.5&&y<y0+1&&(Math.floor((x+z)*2)%3===0)&&(Math.abs(x-cx)>hw-0.5||Math.abs(z-cz)>hd-0.5))?P.win:col;});
      g.fill(cx-hw-0.5,cx+hw+0.5,y0+1.5,y0+3.5,cz-hd-0.5,cz+hd+0.5,function(x,y,z){var e=rot?Math.abs(x-cx):Math.abs(z-cz),top=y0+1.5+((rot?hw:hd)+0.5-e)*0.85;return y<=top?roof:-1;});}
    for(i=0;i<70;i++){var hx=-70+r()*190,hz=-(238+r()*120);if(!inVillage(hx,hz)||Math.abs(hx-25-(hz+300)*0.15)<3)continue;house(hx,hz,2.5+r()*2,2+r(),[P.red,P.white,P.ochre,P.red,P.white][Math.floor(r()*5)],r()<0.6?P.roofD:P.roofG,r()<0.5);}
    (function(){var cx=38,cz=-318,cy=Math.round(H(cx,cz));g.box(cx-1.5,cx+1.5,cy,cy+3,cz-3.5,cz+3.5,P.white);g.fill(cx-2,cx+2,cy+3,cy+5,cz-4,cz+4,function(x,y,z){return Math.abs(x-cx)<2-(y-cy-3)*1.0?P.roofD:-1;});
      g.box(cx-1,cx+1,cy,cy+5.5,cz+3.5,cz+5.5,P.white);g.cone(cx,cz+4.5,cy+5.5,1.2,cy+10,0.1,P.roofD);})();
    for(var t=0;t<1;t+=0.002){var rz=-(236+t*132),rx=25+(rz+300)*0.15+10*Math.sin(t*7);g.box(rx-0.75,rx+0.75,H(rx,rz)-0.5,H(rx,rz)+0.25,rz-0.5,rz+0.5,P.road);}
    g.box(8,22,0,0.75,-374,-369,P.road);
    /* the rock ledge of the cliff viewpoint, bottom right: weathered grey rock in level beds, broken by cracks, turf on top */
    g.fill(22,70,28,72,-80,-22,function(x,y,z){var top=68+2*W.noise(x*0.07,z*0.07,2),dep=(top-y),e=Math.hypot((x-47)/21,(z+50)/27)+0.3*(W.noise(x*0.12,z*0.12,4)-0.5)-0.12*W.noise(x*0.3,y*0.5,z*0.3)-Math.min(0.25,dep*0.006)+(Math.floor(dep/5)&1?0.03:0);
      if(e>1||y>top)return -1;if(y>top-0.5)return W.noise(x*0.2,z*0.2,6)>0.55?P.alp2:P.grass2;
      if(W.noise(x*0.9,z*0.9,3)>0.8&&W.noise(x*0.1,y*0.03,7)>0.5)return P.rockD;                                    // cracks
      var b=Math.floor(y/1.5),hb=W.hash(b,3,1);return hb>0.7?P.rockL:(hb>0.35?P.rock:P.rock2);});
    /* the forest below the viewpoint */
    for(i=0;i<230;i++){var tx=-150+r()*225,tz=-(34+r()*120);if(tx>18&&tx<74&&tz>-84&&tz<-18)continue;var th=H(tx,tz);if(th<8||th>60)continue;
      W.tree(g,r()<0.6?'conifer':'round',tx,th-0.5,tz,0.65+r()*0.4,i*7+2,{trunk:P.trunk,leaf:[P.f1,P.f2,P.f3,P.birch]});}
    for(i=0;i<40;i++){var vx=-70+r()*190,vz=-(236+r()*128);if(!inVillage(vx,vz))continue;W.tree(g,'round',vx,H(vx,vz)-0.3,vz,0.35+r()*0.2,i*5+9,{trunk:P.trunk,leaf:[P.f2,P.f3,P.birch]});}
  },
  extras:function(E){var T=E.T,Mt=new T.Matrix4();
    /* waterfalls: one long fall down the range beyond the fjord, two down the cliffs of the right wall */
    function fall(bx,bz,nx,nz,run,top,bot,wd){var mid=(top+bot)/2,nh=new T.Vector3(nx,0,nz).normalize(),u=new T.Vector3(0,1,0).addScaledVector(nh,-run).normalize(),n=nh.clone().add(new T.Vector3(0,run,0)).normalize(),xa=new T.Vector3().crossVectors(u,n);
      var m=E.waterfall({x:0,z:0,top:top,bottom:bot,width:wd});Mt.makeBasis(xa,u,n);m.quaternion.setFromRotationMatrix(Mt);m.scale.y=Math.hypot(1,run);m.position.set(bx,0,bz).addScaledVector(nh,-mid*run+3).setY(mid);}
    fall(254,-(farD(254)+4),0,1,1/0.5,210,6,9);fall(shoreR(700)+3,-700,-1,0,1/1.9,104,2,5);fall(shoreR(790)+3,-790,-1,0,1/1.9,92,2,4);
    /* the cruise ship lies at anchor off the village, as in the photo; tenders and a far ferry keep to their own loops */
    var ship=E.model(0.5,function(g){g.fill(-4,4,-1.5,4,-24,24,function(x,y,z){var t=z/24,w=3.8*(1-Math.pow(Math.abs(t),3)*(t<0?1:0.3));if(Math.abs(x)>w)return -1;return y<0.5?P.hullD:P.hull;});
      for(var d=0;d<4;d++)g.box(-3.2,3.2,4+d*2,6+d*2,-18+d*2,16-d*3,d%2?P.deck:P.hull);g.box(-1.2,1.2,12,16,2,6,P.funnel);
      for(var w=-16;w<14;w+=2)g.box(-3.3,3.3,5,5.5,w,w+1,P.win);});
    ship.scale.multiplyScalar(0.72);ship.position.set(-4,0,-536);ship.rotation.y=0.25;E.scene.add(ship);
    function small(L){return E.model(0.25,function(g){g.fill(-1,1,-0.3,1.6,-L,L,function(x,y,z){var t=z/L,w=0.95*(1-Math.pow(Math.max(0,-t),2.5));if(Math.abs(x)>w)return -1;if(y<0.7)return P.hull;return(Math.abs(t)<0.5&&y<1.4)?(y>1.1?P.funnel:P.win):-1;});});}
    var LOOPS=[{cx:34,cz:-455,rx:9,rz:62,n:3,ph:0.1,L:3},{cx:110,cz:-1000,rx:38,rz:250,n:3,ph:0.4,L:7}],Bt=[];
    LOOPS.forEach(function(lp){for(var i=0;i<lp.n;i++){var m=small(lp.L);m.userData.lp=lp;m.userData.i=i;E.scene.add(m);Bt.push(m);}});
    return function(env){ship.position.y=0.05*Math.sin(env.tt*2*Math.PI/10);
      Bt.forEach(function(m,k){var lp=m.userData.lp,a=2*Math.PI*((m.userData.i+env.tt/60)/lp.n+lp.ph),vx=-lp.rx*Math.sin(a),vz=lp.rz*Math.cos(a);
        m.position.set(lp.cx+lp.rx*Math.cos(a),0.05+0.05*Math.sin(env.tt*2*Math.PI/4+k),lp.cz+lp.rz*Math.sin(a));m.rotation.y=Math.atan2(-vx,-vz);});};}
});
})();
