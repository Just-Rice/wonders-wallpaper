/* Petra: Al-Khazneh (the Treasury) carved into a rose-red cliff, seen from the plaza at the end of the Siq.
   Camels rest in the sand; at night the plaza fills with candles ("Petra by Night"). */
(function(){
var W=Wonder;
var P=W.pal({
  /* the facade and cliffs glow faintly after dark, as they do under the floodlights and candles of Petra by Night */
  face:[0xd49d84,0.05,0.34],face2:[0xc68c73,0.05,0.34],shade:[0xb27a63,0.06,0.3],dark:[0x3a2622,0.04],
  r1:[0xc68b72,0.08,0.14],r2:[0xd39c82,0.08,0.14],r3:[0xbb7f68,0.08,0.14],r4:[0xdcb396,0.07,0.14],r5:[0xab6c5a,0.08,0.14],
  sand:[0xd8b48c,0.08],sand2:[0xcaa37a,0.08],pebble:[0xa98a6c,0.1],
  camel:[0xb08a5c,0.06],camel2:[0x9c7748,0.06],blanketR:[0xa83228,0.05],blanketY:[0xd9a33a,0.05],candle:[0xead6ae,0.04,1]});
function strata(x,y,z){var b=Math.floor(y*0.14+2.2*W.noise3(x*0.02,y*0.02,z*0.02,3)+0.5*W.noise3(x*0.12,y*0.04,z*0.12,8));
  return[P.r1,P.r2,P.r1,P.r3,P.r2,P.r4,P.r1,P.r5][((b%8)+8)%8];}
var Z0=-15;   /* back plane of the carved facade */
function cliffFront(x,y){var ax=Math.abs(x);return -13+1.0*W.noise(x*0.015,y*0.015,5)+0.3*W.noise(x*0.06,y*0.06,9)-6*W.sm(28,22,ax)*W.sm(96,72,y)-4*W.sm(40,20,ax)*W.sm(130,80,y);}
function canyonIn(z,y){return 41+1.4*W.noise(z*0.012,y*0.012,7)+0.3*W.noise(z*0.05,y*0.05,3)+Math.max(0,z-35)*0.12+y*0.04;}
/* local tests return a colour or -1 */
function capsule(px,py,pz,ax,ay,az,bx,by,bz,r){var abx=bx-ax,aby=by-ay,abz=bz-az,t=((px-ax)*abx+(py-ay)*aby+(pz-az)*abz)/(abx*abx+aby*aby+abz*abz);t=t<0?0:t>1?1:t;
  var dx=px-ax-abx*t,dy=py-ay-aby*t,dz=pz-az-abz*t;return dx*dx+dy*dy+dz*dz<=r*r;}
function ell(px,py,pz,cx,cy,cz,rx,ry,rz){var a=(px-cx)/rx,b=(py-cy)/ry,c=(pz-cz)/rz;return a*a+b*b+c*c<=1;}
function camelAt(g,x,z,rot,lying,blanket){var ca=Math.cos(rot),sa=Math.sin(rot),dy=lying?-1.6:0;
  g.fill(x-6,x+6,0,7,z-6,z+6,function(wx,wy,wz){var lx=(wx-x)*ca+(wz-z)*sa,lz=-(wx-x)*sa+(wz-z)*ca,ly=wy-dy;
    if(blanket&&ell(lx,ly,lz,0.1,3.5,0,1.5,0.9,1.0)&&ly>3.0)return blanket;
    if(ell(lx,ly,lz,0,3.2,0,2.4,1.1,0.95)||ell(lx,ly,lz,0.2,4.2,0,1.05,0.85,0.75))return P.camel;
    if(capsule(lx,ly,lz,2.0,3.5,0,3.25,5.3,0,0.45)||ell(lx,ly,lz,3.65,5.35,0,0.8,0.42,0.36))return P.camel2;
    if(!lying){for(var i=0;i<4;i++){var fx=i<2?1.5:-1.5,fz=(i%2)?0.5:-0.5;if(capsule(lx,ly,lz,fx,2.5,fz,fx+0.1,0.2,fz,0.27))return P.camel2;}}
    else if(ly>=0&&ly<1.3&&Math.abs(lz)<1.4&&Math.abs(lx)<2.6&&ell(lx,ly,lz,0,0.6,0,2.6,0.8,1.4))return P.camel2;
    return -1;});}
var CANDLES=[];for(var cz=4;cz<=56;cz+=4)for(var cx=-24;cx<=24;cx+=4){if(Math.abs(cx)<4&&cz<20)continue;CANDLES.push([cx+(W.hash(cx*7,1,cz*7)-0.5)*0.8,0.6,cz+(W.hash(cx*7,2,cz*7)-0.5)*0.8]);}

W.start({
  camera:{pos:[-26,6,74],target:[4,34,-14],fov:54,yawSway:0.015,riseSway:1},
  fog:{near:200,far:900},
  shadow:{center:[0,40,20],r:115},
  birds:{n:14,center:[0,10],ringR:26,ringH:84,spreadR:8,spreadH:6,scale:0.7},
  clouds:{n:8,y:[150,200],z:[-300,0],span:900},
  lamps:{pts:CANDLES,color:0xffb060,size:1.6,flicker:true},
  music:{root:50,scale:[0,1,4,5,7,8,10],step:0.5,density:0.38,lead:'pluck',tone:{bright:0.35,decay:0.995,lp:2400},drone:true,nature:['wind','crickets']},
  loopHour:16.4,
  build:function(B){
    B.plane(-3000,3000,-3000,3000,-0.5,0xc9a57c);
    var g=B.grid(0.5,{floorY:-1});
    /* sand plaza */
    g.box(-60,60,-1,0,-20,140,function(x,y,z){var n=W.fbm(x*0.08,z*0.08,2,3);return W.hash(x*2,0,z*2)>0.97?P.pebble:(n>0.52?P.sand:P.sand2);});
    /* the cliff around and above the Treasury: a thick shell of banded sandstone */
    g.fill(-95,95,0,135,-34,-6,function(x,y,z){var f=cliffFront(x,y);if(z>f||z<f-12)return -1;return strata(x,y,z);});
    /* the canyon walls that frame the plaza */
    [-1,1].forEach(function(sx){g.fill(sx>0?36:-90,sx>0?90:-36,0,150,-18,140,function(x,y,z){var ax=Math.abs(x),xi=canyonIn(z,y),top=118+22*W.noise(z*0.03,x*0.03,9);
      if(ax<xi||ax>xi+11||y>top)return -1;return strata(x,y,z);});});
    /* clear the recess the facade is carved into */
    g.fill(-24.5,24.5,0,75,Z0,-6,function(x,y,z){var edge=74-3*W.noise(x*0.3,1,9);return y<edge?0:-1;});
    g.fill(-24.5,24.5,0,75,Z0-2,Z0,function(x,y,z){return y<74?P.face2:-1;});
    var F=function(x0,x1,y0,y1,z0,z1,c){g.box(x0,x1,y0,y1,z0,z1,c);};
    /* steps */
    for(var k=0;k<3;k++)F(-17,17,k*0.7,(k+1)*0.7,Z0,-9-k*1.3,P.face2);
    /* lower order: six columns, capitals, portico with the doorway */
    [-17.5,-10.5,-3.5,3.5,10.5,17.5].forEach(function(cx){g.cyl(cx,-11,1.8,2,3,P.face2);g.cyl(cx,-11,1.35,3,25.5,function(x,y,z){return Math.cos(Math.atan2(z+11,x-cx)*8)>0.6?P.face2:P.face;});
      g.cyl(cx,-11,1.9,25.5,27,P.face);F(cx-2.1,cx+2.1,27,27.6,-13.2,-8.9,P.face2);});
    g.fill(-7,7,2,25.5,Z0-5,Z0,function(x,y,z){return 0;});
    g.fill(-7,7,2,25.5,Z0-5.5,Z0-5,function(x,y,z){if(Math.abs(x)<3&&y<16)return P.dark;return P.shade;});
    g.fill(-3,3,2,16,Z0-12,Z0-5,function(){return 0;});
    /* reliefs between the outer columns: eroded rider figures */
    [-14,14].forEach(function(cx){g.box(cx-2.6,cx+2.6,4,22,Z0-0.8,Z0+0.2,0);g.box(cx-2.6,cx+2.6,4,22,Z0-1.3,Z0-0.8,P.shade);
      g.ellipsoid(cx,13,Z0-0.6,1.3,4.5,0.9,P.face2);g.sphere(cx,18.6,Z0-0.5,0.9,P.face2);g.ellipsoid(cx+(cx>0?-1.4:1.4),9.5,Z0-0.5,2.0,1.4,0.8,P.face2);});
    /* entablature with a frieze of rosettes and a deep cornice */
    g.fill(-21.5,21.5,27.5,31.6,Z0,-9,function(x,y,z){if(y>31&&z<=-8.9)return P.face;if(y>28.4&&y<30.6&&z>-9.6){var m=((x+50)%3.5+3.5)%3.5;return(m>1.2&&m<2.3&&Math.abs(y-29.5)<0.6)?P.face:P.shade;}return z>-9.6?P.face2:P.face2;});
    F(-22,22,31,31.6,-10,-8.4,P.face);
    /* pediment over the four central columns */
    g.fill(-12.5,12.5,31.6,39,Z0,-10,function(x,y,z){var top=31.6+(12.5-Math.abs(x))*0.58;if(y>top)return -1;if(y>top-0.75)return z>-10.6?P.face:P.face2;return z>-10.5?(W.hash(x*2,y*2,1)>0.9?P.face2:P.shade):P.face2;});
    /* upper order: attic band, side pavilions with columns and broken half-pediments */
    F(-21.5,21.5,31.6,34,Z0,-12.5,P.face2);
    [-1,1].forEach(function(sx){[13.6,20.4].forEach(function(c){var cx=sx*c;g.cyl(cx,-12.4,1.1,34,54.5,P.face);g.cyl(cx,-12.4,1.5,54,55.5,P.face2);});
      g.box(sx>0?12.4:-21.6,sx>0?21.6:-12.4,34,54,Z0,Z0+0.5,P.shade);
      g.fill(sx>0?12.4:-21.6,sx>0?21.6:-12.4,55.5,64,Z0,-11.2,function(x,y,z){var ax=Math.abs(x),top=58+(21.6-ax)*0.58;if(y>top)return -1;return y>top-0.7?P.face:P.face2;});
      g.ellipsoid(sx*17,42,Z0+0.8,1.2,4,0.8,P.face2);g.sphere(sx*17,47,Z0+0.8,0.85,P.face2);});
    /* the tholos: round temple with columns, conical roof and the urn */
    g.cyl(0,Z0+1,6,34,56,function(x,y,z){return z>Z0+1.5?P.shade:P.face2;});
    for(var a=-1.25;a<=1.26;a+=0.5){var px=Math.sin(a)*7.3,pz=Z0+1+Math.cos(a)*7.3;g.cyl(px,pz,0.9,34,54.5,P.face);g.cyl(px,pz,1.25,53.5,55,P.face2);}
    [-0.75,0,0.75].forEach(function(a){var px=Math.sin(a)*6.4,pz=Z0+1+Math.cos(a)*6.4;g.ellipsoid(px,42,pz,1.1,4.2,0.7,P.face2);g.sphere(px,47,pz,0.8,P.face2);});
    g.cyl(0,Z0+1,7.9,55,57,function(x,y,z){return z>Z0+1?P.face:-1;});
    g.cone(0,Z0+1,57,7.6,64,1.3,function(x,y,z){return z<Z0-1?-1:((Math.floor(y*1.5)+Math.floor(Math.atan2(z-Z0-1,x)*6))&1)?P.face:P.face2;});
    g.cyl(0,Z0+1,1.4,64,65.2,P.face2);g.sphere(0,66.8,Z0+1,2.0,P.face);g.cyl(0,Z0+1,0.6,68.5,70,P.face2);
    /* weathering: chip the facade surface here and there */
    g.fill(-22,22,2,70,Z0,-6,function(x,y,z){return g.get(x,y,z)&&W.hash(x*2,y*2,z*2)>0.985?0:-1;});
    /* camels */
    camelAt(g,-15,22,0.6,true,P.blanketR);camelAt(g,-23,31,2.3,true,0);camelAt(g,14,27,-0.4,false,P.blanketY);camelAt(g,24,36,2.9,true,P.blanketR);
    /* candle bags for Petra by Night */
    CANDLES.forEach(function(c){g.box(c[0]-0.25,c[0]+0.25,0,0.5,c[2]-0.25,c[2]+0.25,P.candle);});
  }
});
})();
