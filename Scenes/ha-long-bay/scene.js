/* Ha Long Bay: emerald water among limestone karst towers crowned with jungle, mist in the distance,
   junk boats with rust-red battened sails drifting through. */
(function(){
var W=Wonder;
var P=W.pal({
  lime:[0x9a9a8e,0.1],lime2:[0x85857a,0.1],streak:[0x5f5f57,0.08],notch:[0x55574e,0.08],j1:[0x2f5a2c,0.15],j2:[0x3f6d34,0.15],j3:[0x51803f,0.12],moss:[0x6a7a4a,0.12],
  hull:[0x6b4630,0.08],boatW:[0xf2f0ea,0.03],boatB:[0x2f5f8a,0.05],deck:[0x8a6040,0.08],sail:[0xc4552e,0.06],sail2:[0x9c3f22,0.06],mast:[0x4a3426,0.06],lamp:[0xffc070,0,1],cabin:[0x7a5434,0.08],roofB:[0x3a3a38,0.06]});
/* islands laid out after the Wikipedia lead photograph (Ha_Long_Bay_in_2019.jpg): a big wooded island on the left,
   small islets in the middle, a line of islands across the back, the viewpoint hill under the camera */
var TW=[];(function(){var r=W.rng(31);
  [[-125,-30,52,62],[-40,-10,13,11],[10,-40,16,12],[-70,30,9,9],[60,-10,10,9],[175,-70,44,46],[230,-160,40,40],
   [-260,-200,38,44],[-150,-240,42,48],[-60,-260,30,36],[30,-250,46,44],[110,-270,36,40],[200,-290,44,46],[300,-260,34,38],[-320,-120,30,40],
   [0,205,62,48],[-60,190,40,36],[60,195,42,36]]
    .forEach(function(t){TW.push({x:t[0],z:t[1],h:t[2],r:t[3],s:r()*100});});
  for(var i=0;i<70;i++){var a=r()*6.283,d=420+r()*1200;TW.push({x:Math.cos(a)*d*1.4,z:-Math.abs(Math.sin(a))*d-300,h:30+r()*60,r:30+r()*45,s:r()*100});}})();
var MH=new Map();
function H(x,z){var k=Math.round(x*2)*1e6+Math.round(z*2),v=MH.get(k);if(v!==undefined)return v;var h=-8;
  for(var i=0;i<TW.length;i++){var t=TW[i],dx=x-t.x,dz=z-t.z;if(Math.abs(dx)>t.r*1.5||Math.abs(dz)>t.r*1.5)continue;
    var d=Math.hypot(dx,dz)/t.r*(0.78+0.45*W.fbm(x*0.05+t.s,z*0.05,3,5));if(d>=1)continue;
    var prof=Math.pow(1-Math.pow(d,2.4),0.55)*t.h*(0.8+0.3*W.ridge(x*0.04+t.s,z*0.04,3,7));h=Math.max(h,prof-3);}
  MH.set(k,h);return h;}
function topC(x,z,y){if(y<2)return P.notch;var n=W.noise(x*0.12,z*0.12,3);return n>0.65?P.j3:n>0.35?P.j2:P.j1;}
function sideC(x,y,z){var h=H(x,z);if(y<1.6)return P.notch;if(W.noise(x*0.07,y*0.09,z*0.07)<0.66)return W.hash(Math.floor(x),Math.floor(y/2),Math.floor(z))>0.5?P.j1:P.j2;
  if(W.hash(Math.floor(x),Math.floor(y/2.5),Math.floor(z))>0.88)return P.moss;var st=W.hash(Math.floor(x*0.7),1,Math.floor(z*0.7));
  if(st>0.75&&W.noise(x,y*0.08,3)>0.4)return P.streak;return(Math.floor(y/3)&1)?P.lime:P.lime2;}
function junk(E){return E.model(0.25,function(g){
  g.fill(-2.2,2.2,-0.6,2.4,-7,7,function(x,y,z){var t=z/7,w=2.0*(1-Math.pow(Math.abs(t),2.2)),bot=-0.5+0.6*t*t,top=1.2+(t>0.55?(t-0.55)*2.6:0)+(t<-0.7?(-t-0.7)*1.5:0);
    if(Math.abs(x)>w||y<bot||y>top)return -1;if(Math.abs(x)<w-0.3&&y>0.9&&y<top-0.01&&t>-0.75&&t<0.55)return -1;return y>0.8&&y<1.0?P.deck:P.hull;});
  g.box(-1.3,1.3,1.0,2.6,1.5,4.6,P.cabin);g.box(-1.6,1.6,2.6,2.9,1.2,4.9,P.roofB);g.box(-0.3,0.3,1.4,2.0,4.6,4.75,P.lamp);
  [[-3.2,9.5,4.2],[0.6,12,5.6],[3.8,7,3.4]].forEach(function(m){g.box(-0.15,0.15,0.8,0.8+m[1],m[0]-0.15,m[0]+0.15,P.mast);
    g.fill(-0.2,0.2,2.2,0.9+m[1],m[0]-m[2],m[0]+0.35,function(x,y,z){var ly=y-2.2,hgt=m[1]-1.4,curve=Math.sin(Math.PI*ly/hgt)*0.6;if(z<m[0]-m[2]*(0.55+0.45*ly/hgt)-curve)return -1;
      return(Math.floor(ly*1.6)%3===0)?P.sail2:P.sail;});});});}

W.start({
  camera:{pos:[4,66,168],target:[10,4,-110],fov:58,yawSway:0.015,riseSway:0.8},
  fog:{near:160,far:1250},
  shadow:{center:[0,30,-150],r:200},
  water:{y:0,rects:[[-4000,-4000,4000,4000]],deep:0x1d7666,shallow:0x55b89c,refl:0.75,clarity:1,steep:0.06,len:9,dir:0.9,distort:0.03},
  birds:{n:16,center:[30,-210],ringR:60,ringH:110,spreadH:12,scale:0.8},
  clouds:{n:14,y:[120,190],z:[-900,-300],span:1600},
  music:{root:60,scale:[0,2,5,7,9],step:0.7,density:0.38,lead:'flute',tone:{glide:true},second:'pluck',tone2:{bright:0.6,decay:0.996},nature:['water','birds']},
  loopHour:16.8,
  build:function(B){
    B.heightfield({x0:-420,z0:-620,nx:560,nz:600,cell:1.5,step:1,h:H,top:topC,side:sideC,floor:-10,shadow:true});
    var g=B.grid(0.5);
    /* the viewpoint hill's crown of trees, framing the bottom of the view */
    for(var i=0;i<26;i++){var tx=-70+i*5.6+W.hash(i,1,1)*3,tz=150+W.hash(i,2,1)*8;W.tree(g,'jungle',tx,H(tx,tz),tz,1.3+W.hash(i,3,1)*0.5,i*7,{trunk:P.mast,leaf:[P.j1,P.j2,P.j3]});}
    /* white tour boats moored and anchored between the islands */
    var r=W.rng(9);for(var b=0;b<26;b++){var bx=-160+r()*330,bz=-170+r()*230;if(H(bx,bz)>-2||H(bx+8,bz)>-2||H(bx-8,bz)>-2)continue;var ang=r()*3.14,ca=Math.cos(ang),sa=Math.sin(ang),L=5+r()*4;
      g.fill(bx-L,bx+L,-0.5,3.4,bz-L,bz+L,function(x,y,z){var lx=(x-bx)*ca+(z-bz)*sa,lz=-(x-bx)*sa+(z-bz)*ca;var w=1.8*(1-Math.pow(Math.abs(lx/L),3));if(Math.abs(lz)>w||Math.abs(lx)>L)return -1;
        if(y<0.9)return P.boatB;if(y<2.2)return Math.abs(lx)<L*0.7?P.boatW:(y<1.2?P.boatW:-1);if(y<2.6)return Math.abs(lx)<L*0.55?P.boatB:-1;if(y<3.4)return Math.abs(lx)<L*0.45&&Math.abs(lz)<w*0.8?P.boatW:-1;return -1;});}
    B.heightfield({x0:-2200,z0:-2400,nx:300,nz:260,cell:12,step:3,mask:function(x,z){return!(x>-420&&x<420&&z>-620&&z<220);},h:H,top:topC,side:function(x,y,z){return y<3?P.notch:P.lime2;},floor:-10});
  },
  extras:function(E){var J=[];[[-60,-60,1,0],[70,-100,-1,0.4],[-140,-200,1,0.7],[40,-30,-1,0.2]].forEach(function(o){var m=junk(E);m.userData.o=o;E.scene.add(m);J.push(m);});
    var SPAN=700;return function(env){J.forEach(function(m,i){var o=m.userData.o,s=((env.tt*SPAN/60/(i<2?4:6)+o[3]*SPAN)%SPAN+SPAN)%SPAN,x=o[2]>0?-350+s:350-s;
      m.position.set(x+o[0]*0,0.15+0.12*Math.sin(env.tt*2*Math.PI/5+i),o[1]);m.rotation.y=o[2]>0?Math.PI/2:-Math.PI/2;m.rotation.z=0.03*Math.sin(env.tt*2*Math.PI/6+i);});};}
});
})();
