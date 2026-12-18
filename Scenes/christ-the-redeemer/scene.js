/* Christ the Redeemer, rebuilt in 0.4.6 from the Wikipedia lead photograph "Christ_the_Redeemer_-_Cristo_Redentor.jpg":
   the statue seen head-on through a long lens from just above head height, the forested ridges of Tijuca filling the
   background, visitors on the terrace at its feet. Camera: 150 away, 44 up, a 20 degree lens, so the figure and its
   pedestal (38 high) fill about 0.7 of the frame as in the photo.
   The statue is built in 1/8-unit blocks from the photograph's proportions: arm span about equal to height, a tall dark
   pedestal, a long pleated robe, the mantle hanging in V folds across the chest, deep sleeves under the outstretched arms.
   The head is smooth soapstone with the features in low relief. Floodlit at night.
   Heights are measured from the terrace (y = 0): pedestal 0..9, robe 9..21.5, arms at 33, top of the head 40. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), Rio de Janeiro (23.0 S; summer is December to February)
     summer: hot and humid: a hazy sky, cloud building low over the mountains, the forest at its deepest green
     autumn: clear, golden light and the first cool evenings
     winter: as before (the reference photo): the dry season's clear blue sky and long views
     spring: the ipe trees in flower, yellow and pink in the Tijuca forest, a soft haze */
var S=W.season(-22.95,-43.21),SUM=S==='summer',SPR=S==='spring',AUT=S==='autumn';
function by(o){return o[S]!==undefined?o[S]:o.winter;}
var P=W.pal({
  ipeY:[0xe8c03a,0.07],ipeP:[0xd87aa8,0.07],
  stone:[0xe6e3d6,0.03,0.34],stoneS:[0xcfcdc0,0.03,0.3],stoneH:[0xdcd9cc,0.03,0.32],stoneD:[0x5d594f,0.04,0.2],ped:[0x4a4742,0.05,0.08],pedT:[0x6a665e,0.05,0.1],
  pav:[0xb4aea1,0.05],pav2:[0xa49e91,0.05],rail:[0x8a857a,0.05],lamp:[0xfff0c8,0,1],
  rkA:[0x4f4c46,0.09],rkB:[0x625e54,0.09],rkC:[0x767164,0.08],f1:[0x244a26,0.13],f2:[0x31602e,0.13],f3:[0x417537,0.11],f4:[0x1d3d22,0.13],f5:[0x53863f,0.1],
  hz1:[0x2d5236,0.08],hz2:[0x24452e,0.08],hz3:[0x3a6240,0.08],trunk:[0x4a3a28,0.06],
  s1:[0xd94a3a,0.02],s2:[0x3a6fd0,0.02],s3:[0xf0e9da,0.02],s4:[0x2f2f38,0.02],s5:[0xe0b030,0.02],skin:[0xc99a7a,0.03]});
function statueC(x,y,z){
  var ax=Math.abs(x),h=y-9;
  if(y<9||y>40.2)return -1;
  /* ---- head: smooth soapstone with the features in low relief (brow, eye sockets, nose, moustache, mouth), a short
          pointed beard, hair parted in the middle and falling in two locks to the shoulders; sloping shoulders ---- */
  if(y>33.6){
    if(y<34.8&&ax<=4.6-(y-33.6)*3.0&&Math.abs(z)<=1.9-(y-33.6)*0.5)return P.stone;                 // shoulders rising to the neck
    if(y<35.9&&ax*ax+z*z<0.74)return P.stone;                                                       // neck
    var v=y-37.5,zc=z-0.25,fx=x/1.22,fy=v/1.75,q=1-fx*fx-fy*fy;
    if(q>0){var zq=1.35*Math.sqrt(q),rel=0;
      if(v>0.55&&v<0.8&&ax<0.95)rel=0.125;else if(v>0.2&&v<=0.55&&ax>0.25&&ax<0.8)rel=-0.125;      // brow ridge, eye sockets
      if(v>-0.45&&v<0.6&&ax<(v<-0.25?0.26:0.16))rel=0.125*(1+2*(0.6-v)/1.05);                       // nose
      else if(v>-0.7&&v<=-0.55&&ax<0.5)rel=0.125;                                                   // moustache
      else if(v>-0.84&&v<=-0.7&&ax<0.36)rel=-0.125;                                                 // mouth
      if(zc<=zq+rel&&zc>=-zq)return P.stone;}
    var bq=1-Math.pow((v+1.3)/1.15,2);if(v<-0.7&&bq>0&&ax<0.95*Math.sqrt(bq)&&zc>-0.3&&zc<0.55+0.75*Math.sqrt(bq))return P.stone;   // beard
    var hx=x/1.6,hy=(v-0.15)/2.0,hz=(zc+0.3)/1.55;if(hx*hx+hy*hy+hz*hz<=1&&!(zc>0.5&&ax<0.98&&v<1.25))return P.stoneH;             // hair round the head
    if(y>33.8&&y<36.8){var lk=(ax-1.3)/0.55,lz=(z+0.35)/1.15;if(lk*lk+lz*lz<=1)return P.stoneH;if(ax<1.75&&z<-0.55&&z>-1.6)return P.stoneH;}   // locks to the shoulders, hair behind the neck
  }
  /* ---- the long pleated robe and torso (elliptical in plan, narrower front to back) ---- */
  var Rt=y<21.5?3.3-(y-9)*0.032:(y<30?2.9+(y-21.5)*0.17:(y<33.6?4.35+(y-30)*0.08:0));
  if(Rt>0){var a=Math.atan2(z,x),r=Math.hypot(x,z/0.62),pl=y<21.5?1+0.05*Math.cos(a*14):1+0.025*Math.cos(a*8);
    if(r<=Rt*pl){if(y>20.9&&y<21.6&&r>Rt*pl-0.35)return P.stoneS;                                  // the belt
      if(y<21.5)return Math.cos(a*14)>0.55?P.stoneS:P.stone;
      var fold=(y-0.9*ax)/1.9;return(z>0&&y>23&&y<32.6&&fold-Math.floor(fold)<0.17)?P.stoneS:P.stone;}}
  /* ---- arms straight out, the sleeves hanging beneath them in deep folds, open hands ---- */
  if(ax>3.2&&ax<13.8){var rr=1.3*(1-0.38*(ax-3.2)/10.6);if((y-33)*(y-33)+z*z<=rr*rr)return P.stone;
    if(ax>3.4&&ax<13.4){var u=(ax-3.4)/10,bot=23.0+u*8.4+0.45*Math.sin(ax*2.1)-0.25*Math.sin(ax*5.0),th=(1.7-0.8*u)+0.25*Math.cos(ax*2.1);
      if(y<33.4&&y>bot&&Math.abs(z)<th*(0.65+0.35*Math.min(1,(33.4-y)/1.2)))return(Math.sin(ax*2.1+0.4)>0.55)?P.stoneS:P.stone;}}
  if(ax>=13.8&&ax<15.7){var q=(ax-13.8)/1.9,w=0.95*(1-q*0.35);if(((y-32.9)/(0.55+0.15*q))*((y-32.9)/(0.55+0.15*q))+(z/w)*(z/w)<=1)return P.stone;
    if(ax<14.9&&z>0.3&&z<1.2&&y>32.5&&y<33.1)return P.stone;}                                                // thumb
  return -1;}
/* the summit of Corcovado: a narrow crest of granite dropping sheer on both sides and in front, the ridge running on
   behind; beyond it the forested ranges of Tijuca */
var MH=new Map();
W.afterBuild(function(){MH.clear();});   /* build-time caches, not needed once the scene is built */
function key(x,z){return Math.round(x*4)*400009+Math.round(z*4);}
function H(x,z){var k=key(x,z),v=MH.get(k);if(v!==undefined)return v;
  var dl=Math.max(0,Math.abs(x)-19),fr=Math.max(0,z-38),bk=Math.max(0,-22-z),o=dl+fr;
  var crest=-0.5-bk*0.22-12*W.sm(30,160,bk)+(W.fbm(x*0.03,z*0.03,3,3)-0.5)*10*W.sm(0,60,bk);
  var h=crest-(dl<34?dl*2.1:71.4+(dl-34)*0.9)*(0.85+0.3*W.noise(z*0.03,x*0.03,7))-(fr<40?fr*1.7:68+(fr-40)*0.8)+(W.ridge(x*0.025,z*0.025,3,5)-0.4)*16*W.sm(6,70,o);
  var far=-250+(210+90*W.sm(500,1500,-z))*Math.pow(W.ridge(x*0.0026+4,z*0.0026,4,6),1.25)*W.sm(170,420,Math.hypot(x,z+30));
  v=Math.max(h,far,-250);MH.set(k,v);return v;}
function veg(x,y,z){if(SPR){var ip=ipe(x,z);if(ip)return ip;}var g=W.noise(x*0.07,z*0.07,4)*0.6+W.noise3(x*0.03,y*0.03,z*0.03,17)*0.4;return g>0.66?P.f5:(g>0.54?P.f3:(g>0.42?P.f2:(g>0.3?P.f1:P.f4)));}
function rock(x,z){var r=Math.floor(W.noise(x*0.31+z*0.11,z*0.31-x*0.11,5)*17)%3;return r===0?P.rkA:(r===1?P.rkB:P.rkC);}
var DX=[1,-1,0,0],DZ=[0,0,1,-1];
/* spring: ipe trees in flower here and there in the forest */
function ipe(x,z){if(!SPR)return 0;var h=W.hash(Math.floor(x/5),11,Math.floor(z/5));return h>0.978?P.ipeY:(h>0.965?P.ipeP:0);}
function mkTop(cell){return function(x,z,y){if(Math.hypot(x,z+30)>430){var ip=ipe(x,z);if(ip)return ip;var n=W.noise(x*0.012,z*0.012,6);return n>0.62?P.hz3:(n>0.36?P.hz1:P.hz2);}
  var dr=(H(x,z)-Math.min(H(x+cell,z),H(x-cell,z),H(x,z+cell),H(x,z-cell)))/cell,st=W.noise(x*0.2+z*0.08,z*0.2-x*0.08,31);return(0.5*W.sm(1.4,3,dr)+0.6*st>(cell>2?1.02:0.95))?rock(x,z):veg(x,y,z);};}
function mkSide(cell){return function(x,y,z,f){if(Math.hypot(x,z+30)>430){var ip=ipe(x,z);if(ip)return ip;return W.noise(x*0.04,z*0.04,31)>0.72?P.rkB:P.hz2;}
  var dr=(H(x,z)-H(x+DX[f]*cell,z+DZ[f]*cell))/cell,st=W.noise(x*0.2+z*0.08,z*0.2-x*0.08,31);return(0.7*W.sm(1.2,2.4,dr)+0.6*st>(cell>2?0.98:0.86))?rock(x,z):veg(x,y,z);};}

W.start({
  camera:{pos:[14,44,150],target:[0,21,0],fov:20,yawSway:0.006,riseSway:0.5},
  fog:by({winter:{near:520,far:3800},summer:{near:300,far:2400},autumn:{near:480,far:3500},spring:{near:380,far:3000}}),
  shadow:{center:[0,15,10],r:80},
  sun:by({winter:{az:[1.2,-0.8],tint:[1,0.86,0.66],amt:0.6,boost:1.25,ambient:1.3},summer:{az:[1.2,-0.8],tint:[1,0.88,0.72],amt:0.55,boost:1.2,ambient:1.35},
    autumn:{az:[1.2,-0.8],tint:[1,0.8,0.56],amt:0.7,boost:1.3,ambient:1.3},spring:{az:[1.2,-0.8],tint:[1,0.86,0.68],amt:0.6,boost:1.2,ambient:1.3}}),
  sky:by({winter:{horizon:'#e6eef2',amt:0.6,zenith:'#5f8fd0',zamt:0.5},summer:{horizon:'#e6e8e4',amt:0.75,zenith:'#8aa2bc',zamt:0.6},
    autumn:{horizon:'#f0dcc0',amt:0.65,zenith:'#4f86cc',zamt:0.55},spring:{horizon:'#eae6dc',amt:0.65,zenith:'#7a9cc4',zamt:0.5}}),
  birds:{kind:'eagle',n:4,center:[0,0],ringR:34,ringH:42,spreadH:7,scale:0.8},
  clouds:by({winter:{n:18,y:[130,330],z:[-2300,-700],span:3000,size:4,seed:12},summer:{n:34,y:[70,260],z:[-2300,-600],span:3000,size:4.6,seed:12},
    autumn:{n:12,y:[150,340],z:[-2300,-700],span:3000,size:4,seed:12},spring:{n:16,y:[130,330],z:[-2300,-700],span:3000,size:4,seed:12}}),
  lamps:{pts:[[-8,1.2,6],[8,1.2,6],[-8,1.2,-6],[8,1.2,-6],[0,1.2,10],[0,1.2,-10],[-15,1.6,30],[15,1.6,30],[-15,1.6,4],[15,1.6,4]],color:0xfff0c8,size:4},
  music:{root:53,scale:[0,2,4,7,9,11],step:0.32,arp:true,tone:{bright:0.45,decay:0.996,lp:3000},pad:true,padLp:700,nature:['wind','birds']},
  loopHour:16.8,
  build:function(B){
    function nearR(x,z){return x>-150&&x<150&&z>-240&&z<90;}
    function midR(x,z){return x>-600&&x<600&&z>-900&&z<150;}
    function inView(x,z,m){var d=150-z;return d>0&&Math.abs(x-14+0.093*d)<0.36*d+m;}       // the long lens only sees a narrow wedge
    B.heightfield({x0:-150,z0:-240,nx:200,nz:220,cell:1.5,step:0.75,h:H,top:mkTop(1.5),side:mkSide(1.5),floor:-260,shadow:true,mask:function(x,z){return!(Math.abs(x)<18&&z>-20&&z<36);}});
    B.heightfield({x0:-600,z0:-900,nx:400,nz:350,cell:3,step:1.5,mask:function(x,z){return!nearR(x,z)&&inView(x,z,50);},h:H,top:mkTop(3),side:mkSide(3),floor:-260});
    B.heightfield({x0:-1560,z0:-3140,nx:390,nz:280,cell:8,step:4,mask:function(x,z){return!midR(x,z)&&inView(x,z,70);},h:H,top:mkTop(8),side:mkSide(8),floor:-260});
    var g=B.grid(0.5),fg=B.grid(0.25),r=W.rng(5),i;
    /* the terrace: paving, a stone balustrade all round, the rounded front with stairs down either side */
    function onT(x,z){return Math.abs(x)<19&&z>-22&&(z<24||Math.hypot(x*0.74,z-24)<14);}
    g.fill(-19,19,-8,0,-22,38,function(x,y,z){if(!onT(x,z))return -1;if(y>-0.5)return((Math.floor(x/2.2)+Math.floor(z/2.2))&1)?P.pav:P.pav2;return P.rkB;});
    fg.fill(-19,19,0,1.25,-22,38,function(x,y,z){if(!onT(x,z)||onT(x*1.035,z>24?24+(z-24)*1.06:z+(z<-21?-0.6:0))&&Math.abs(x)<18.4&&z>-21.4)return -1;return(y>1||((Math.floor((x+z)*1.2))&1))?P.rail:-1;});
    /* the tall dark pedestal with its lighter cap */
    g.fill(-5.2,5.2,0,9,-5.2,5.2,function(x,y,z){var hf=4.7-y*0.055,ax=Math.abs(x),az=Math.abs(z);if(y>8.4)return(ax<5&&az<5)?P.pedT:-1;if(ax>hf||az>hf||ax+az>hf*1.72)return -1;return y<0.8?P.pedT:P.ped;});
    /* the statue itself in 1/8-unit blocks */
    var sg=B.grid(0.125);sg.fill(-16,16,9,40.2,-2.6,2.6,statueC);
    /* visitors on the terrace */
    for(i=0;i<46;i++){var px=-17+r()*34,pz=-4+r()*38;if(!onT(px*1.12,pz+1.5)||(Math.abs(px)<7&&pz<8))continue;var sc=[P.s1,P.s2,P.s3,P.s4,P.s5][Math.floor(r()*5)];
      fg.box(px-0.2,px+0.2,0,0.75,pz-0.2,pz+0.2,P.s4);fg.box(px-0.25,px+0.25,0.75,1.5,pz-0.25,pz+0.25,sc);fg.box(px-0.15,px+0.15,1.5,1.75,pz-0.15,pz+0.15,P.skin);}
    /* trees and scrub clinging to the crest round the terrace */
    for(var n=0,i=0;i<300&&n<56;i++){var a=r()*6.283,d=22+r()*60,tx=Math.cos(a)*d*1.1,tz=Math.sin(a)*d-4;if(onT(tx*0.9,tz*0.9))continue;var hh=H(tx,tz);if(hh<-70)continue;
      var tl=SPR&&W.hash(i,21,4)<0.16?(W.hash(i,22,4)<0.65?[P.ipeY,P.ipeY,P.f3]:[P.ipeP,P.ipeP,P.f3]):[P.f1,P.f2,P.f3,P.f5];   /* spring: some are ipe trees in flower */
      if(W.place(g,function(t){W.tree(t,r()<0.3?'bush':'jungle',tx,hh-0.5,tz,0.9+r()*0.7,i*7,{trunk:P.trunk,leaf:tl});}))n++;}
  }
});
})();
