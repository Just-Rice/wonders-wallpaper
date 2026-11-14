/* Norwegian Fjord, after the Geirangerfjord (Wikipedia lead image "Geirangerfjord_.jpg"): seen from high above the
   village at the head of the fjord, green forested slopes falling to the water, snowy peaks behind, a cruise ship,
   waterfalls on the far slopes, and the northern lights at night reflected in the fjord. */
(function(){
var W=Wonder;
var P=W.pal({
  rock:[0x6a6c66,0.12],rock2:[0x7c7d76,0.12],rockD:[0x54564f,0.1],grass:[0x7aa048,0.12],grass2:[0x6a9040,0.12],field:[0x8db552,0.1],
  f1:[0x2f5a2c,0.14],f2:[0x3d6b34,0.14],f3:[0x4d7c3a,0.12],birch:[0x6f9442,0.12],snow:[0xeef2f5,0.03],snow2:[0xdfe6ec,0.03],
  red:[0xa3322a,0.05],white:[0xe9e6de,0.04],ochre:[0xc9a24a,0.05],turf:[0x5a7a36,0.12],roofD:[0x3d3a38,0.06],dark:[0x2a2522,0.04],win:[0xffcf86,0.04,1],road:[0x8a857a,0.05],
  hull:[0xf2f1ec,0.02],hullD:[0x2b3a52,0.04],deck:[0xd8d6d0,0.03],funnel:[0xc23a2a,0.04],lamp:[0xffd08a,0,1]});
function xc(z){return 38*Math.sin(z*0.004)-0.00008*z*z;}
function xcd(z){var e=0.5;return(xc(z+e)-xc(z-e))/(2*e);}
function wd(z){return 62+45*W.sm(110,-260,z);}
var HEAD=105;   /* the fjord ends here; the village sits on the flat ground beyond */
var MH=new Map();
function H(x,z){var k=Math.round(x*2)*1e6+Math.round(z*2),v=MH.get(k);if(v!==undefined)return v;
  var zc=Math.min(z,HEAD),dx=x-xc(zc),ax=Math.abs(dx),w=wd(zc),side=dx>0?1:-1,h;
  if(z<=HEAD&&ax<w){MH.set(k,-20);return -20;}
  var valley=z>HEAD?Math.max(0,(z-HEAD))*0.06+1.5:-20,e=Math.max(0,ax-(z>HEAD?w+30:w));
  /* walls: steepness changes along the fjord; spurs and gullies run down them; crags step the upper slopes; high peaks stand behind */
  var sl=0.5+0.55*W.fbm(z*0.012,side*3+5,3,2),spur=W.ridge(x*0.017+side,z*0.028,3,8);
  h=e*sl+(spur-0.5)*60*W.sm(8,80,e)+(W.fbm(x*0.03,z*0.03,3,5)-0.5)*34*W.sm(0,40,e);
  h+=Math.floor(h/28)*4*W.sm(40,150,e);
  h+=Math.pow(W.ridge(x*0.0055+side*3,z*0.0055,4,9),2.1)*300*W.sm(90,430,e);
  if(z>HEAD)h=Math.max(h,valley+e*0.0);
  if(z>HEAD+40)h=Math.max(h,(z-HEAD-40)*0.45+e*0.4-10);
  var plat=300+90*W.fbm(x*0.006,z*0.006,3,9);if(h>plat)h=plat+(h-plat)*0.3;
  h=Math.max(h,valley);MH.set(k,h);return h;}
function forest(x,z){var n=W.noise(x*0.08,z*0.08,4);return n>0.66?P.birch:n>0.4?P.f3:n>0.18?P.f2:P.f1;}
function steep(x,z){return Math.abs(H(x+2.5,z)-H(x-2.5,z))+Math.abs(H(x,z+2.5)-H(x,z-2.5));}
function topC(x,z,y){if(y>240+25*W.noise(x*0.05,z*0.05,3))return W.hash(x,1,z)>0.5?P.snow:P.snow2;
  if(z>HEAD&&y<14){var fx=Math.floor(x/14),fz=Math.floor(z/11);return W.hash(fx,7,fz)>0.25?(W.hash(fx,8,fz)>0.5?P.field:P.grass):P.grass2;}
  var s=steep(x,z),n=W.noise(x*0.05,z*0.05,6);
  if(y>190||(s>14&&n>0.42))return W.noise(x*0.2,y*0.2,z*0.2)>0.55?P.rock:P.rock2;
  if(y>110&&n>0.55)return P.grass;
  return forest(x,z);}
function sideC(x,y,z){if(y>240)return P.snow2;var h=H(x,z);if(y>h-2&&y<190)return forest(x,z);var n=W.noise(x*0.08,y*0.1,z*0.08);
  return n>0.6?P.rockD:(Math.floor(y/5)&1)?P.rock:P.rock2;}
function hTree(x,z){var h=H(x,z);if(h<15&&z>HEAD)return h;if(h<0||h>200)return h;return h+(W.hash(Math.floor(x/2),2,Math.floor(z/2))>0.5?1:0);}
var FALLS=[-290,-302,-314,-326];

W.start({
  camera:{pos:[40,170,300],target:[-6,12,-190],fov:58,yawSway:0.012,riseSway:1},
  fog:{near:300,far:1900},
  shadow:{center:[0,40,40],r:220},
  water:{y:0,rects:[[-2000,-2000,2000,HEAD+2]],deep:0x2a4d55,shallow:0x5a8088,refl:1,clarity:1,steep:0.03,len:7,dir:1.4,distort:0.02},
  birds:{n:8,center:[0,-80],ringR:60,ringH:120,spreadR:12,spreadH:12,scale:1.2},
  clouds:{n:18,y:[300,380],z:[-1200,-150],span:1600,size:1.7},
  aurora:true,
  music:{root:50,scale:[0,2,3,5,7,8,10],step:0.9,density:0.28,lead:'pluck',tone:{bright:0.6,decay:0.998},pad:true,padLp:600,nature:['waterfall','wind','birds']},
  loopHour:17.2,
  build:function(B){
    B.heightfield({x0:-320,z0:-760,nx:256,nz:448,cell:2.5,step:1,h:hTree,top:topC,side:sideC,floor:-22,shadow:true});
    B.heightfield({x0:-2400,z0:-3000,nx:300,nz:280,cell:16,step:4,mask:function(x,z){return!(x>-320&&x<320&&z>-760&&z<360);},
      h:function(x,z){var b=H(x,z);return z<-600||Math.abs(x)>320?Math.max(b,-20+(300+200*W.fbm(x*0.002,z*0.002,2,4))*Math.pow(W.ridge(x/700,z/700,3,4),1.3)):b;},top:topC,side:sideC,floor:-22});
    var g=B.grid(0.5);
    /* the village at the head of the fjord: houses with turf or dark roofs, a white church, the road */
    var r=W.rng(12),HOUSE=[];
    for(var i=0;i<46;i++){var hx=xc(HEAD)-70+r()*140,hz=HEAD+8+r()*70;if(Math.abs(hx-xc(HEAD))<6)continue;HOUSE.push([hx,hz,4+r()*4,3+r()*2.5,[P.red,P.white,P.ochre,P.red][Math.floor(r()*4)],r()<0.5]);}
    HOUSE.forEach(function(h){var cx=h[0],cz=h[1],hw=h[2]/2,hd=h[3]/2,y0=Math.round(H(cx,cz)),col=h[4];
      g.fill(cx-hw,cx+hw,y0-1,y0+3,cz-hd,cz+hd,function(x,y,z){var lx=x-cx,lz=z-cz;if(Math.abs(lx)<hw-0.5&&Math.abs(lz)<hd-0.5&&y>y0)return -1;
        if(y>y0+1&&y<y0+2.2&&Math.abs(lz)>hd-0.5&&(Math.floor(lx+20)%2===0))return P.win;return col;});
      g.fill(cx-hw-0.5,cx+hw+0.5,y0+3,y0+5.5,cz-hd-0.5,cz+hd+0.5,function(x,y,z){var lz=Math.abs(z-cz),top=y0+3+(hd+0.5-lz)*0.8;return y<=top&&y>top-0.8?(h[5]?P.turf:P.roofD):-1;});});
    var cx=xc(HEAD)+22,cz=HEAD+30,cy=Math.round(H(cx,cz));g.box(cx-3,cx+3,cy,cy+5,cz-5,cz+5,P.white);g.fill(cx-3.5,cx+3.5,cy+5,cy+8,cz-5.5,cz+5.5,function(x,y,z){return Math.abs(x-cx)<3.5-(y-cy-5)*1.15?P.roofD:-1;});
    g.box(cx-1.5,cx+1.5,cy,cy+10,cz+5,cz+8,P.white);g.cone(cx,cz+6.5,cy+10,1.6,cy+15,0.1,P.roofD);
    for(var t=0;t<1;t+=0.003){var rz=HEAD+2+t*150,rx=xc(HEAD)+30*Math.sin(t*9);g.box(rx-1,rx+1,H(rx,rz)-0.5,H(rx,rz)+0.25,rz-0.5,rz+0.5,P.road);}
  },
  extras:function(E){var T=E.T,Mt=new T.Matrix4();
    FALLS.forEach(function(z,i){var top=160+W.hash(i,1,1)*30,bot=0,mid=(top+bot)/2,slope=1/1.5;
      var nh=new T.Vector3(-1,0,xcd(z)).normalize(),u=new T.Vector3(0,1,0).addScaledVector(nh,-slope).normalize(),n=nh.clone().add(new T.Vector3(0,slope,0)).normalize(),xa=new T.Vector3().crossVectors(u,n);
      var m=E.waterfall({x:0,z:0,top:top,bottom:bot,width:5+W.hash(i,2,1)*3});Mt.makeBasis(xa,u,n);m.quaternion.setFromRotationMatrix(Mt);m.scale.y=Math.hypot(1,slope);
      var base=new T.Vector3(xc(z)+wd(z),0,z);m.position.copy(base).addScaledVector(nh,-mid*slope+2.5).setY(mid);});
    var ship=E.model(0.5,function(g){g.fill(-4,4,-1.5,4,-24,24,function(x,y,z){var t=z/24,w=3.8*(1-Math.pow(Math.abs(t),3)*(t<0?1:0.3));if(Math.abs(x)>w)return -1;return y<0.5?P.hullD:P.hull;});
      for(var d=0;d<4;d++)g.box(-3.2,3.2,4+d*2,6+d*2,-18+d*2,16-d*3,d%2?P.deck:P.hull);g.box(-1.2,1.2,12,16,2,6,P.funnel);
      for(var w=-16;w<14;w+=2)g.box(-3.3,3.3,5,5.5,w,w+1,P.dark);});
    E.scene.add(ship);
    var mist=E.points(FALLS.length*30,{size:4,color:0xffffff,opacity:0.22,soft:true});
    return function(env){var s=((env.tt*700/60/6)%700+700)%700,bz=60-s;ship.position.set(xc(bz)-8,0,bz);ship.rotation.y=Math.atan(xcd(bz));
      var a=mist.pos,n=0;FALLS.forEach(function(z,i){var x0=xc(z)+wd(z)-3;for(var j=0;j<30;j++){var t=((env.tt/6+j/30)%1+1)%1;
        a[n*3]=x0-t*(4+W.hash(i,j,1)*6);a[n*3+1]=1+t*(6+W.hash(i,j,2)*8);a[n*3+2]=z+(W.hash(i,j,3)-0.5)*8*t;n++;}});mist.done();};}
});
})();
