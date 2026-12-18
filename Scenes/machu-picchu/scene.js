/* Machu Picchu, rebuilt in 0.4.2 from the Wikimedia photograph "Machu Picchu1.jpg" (the classic view from the guardhouse).
   Everything is placed from positions measured in the photo (fractions of the 16:9 frame), turned into world units with a
   pinhole camera: eye 25.5 above the main plaza, pitched 3 degrees down, 42 degree lens (1 unit is about 3 m).
     Huayna Picchu apex (0.515, 0.11)        -> (5, 92, -270): a dark fang, steep on the left, gentler on the right
     the cliffed shoulder (0.66..0.86, 0.31..0.40) -> a ridge from (61, 52, -280) to (137, 33, -280)
     Huchuy Picchu apex (0.235, 0.39)        -> (-69, 32, -190), with two small knobs towards Huayna Picchu
     main plaza from (0.52, 0.92) to (0.31, 0.62) -> ground from (2, 0, -68) to (-46, 0, -179): the citadel's long axis
   The citadel is laid out along that axis (s along it, t across, + towards the east): the upper town in rows on the west
   terraces, the Intihuatana pyramid, the lawns of the plaza, the dense eastern quarter stepping down, then farming
   terraces dropping to the gorge. Buildings are roofless gabled stone houses in 1/4-unit blocks. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), Machu Picchu (13.2 S): the rains from November to March, the dry season from May to September
     (southern seasons: summer is December to February)
     summer: the rains: cloud wrapping the peaks and drifting below Huayna Picchu, a light rain, the terraces lush
     autumn: the rains ending: green terraces, cloud still clinging low in the morning
     winter: as before (the reference photo): the dry season's clear blue sky and sharp light
     spring: dry and warm before the rains: a hazy sky, the grass on the terraces yellowing */
var SEA=W.season(-13.16,-72.55),SUM=SEA==='summer',AUT=SEA==='autumn',SPR=SEA==='spring';
function by(o){return o[SEA]!==undefined?o[SEA]:o.winter;}
var P=W.pal({
  plaza:[by({winter:0x86ad4c,summer:0x6fae44,autumn:0x7cb04a,spring:0x9cac58}),0.07],plaza2:[by({winter:0x79a144,summer:0x62a03e,autumn:0x70a444,spring:0x8e9e50}),0.07],
  terr:[by({winter:0x73994a,summer:0x5e9a40,autumn:0x689e46,spring:0x8a9650}),0.09],terr2:[by({winter:0x668b40,summer:0x528c3a,autumn:0x5c903e,spring:0x7c8848}),0.09],dry:[0x98a058,0.08],path:[0xb3a482,0.06],
  stone:[0x9c9484,0.07,0.07],stone2:[0x857e70,0.07,0.07],stone3:[0xb1a998,0.06,0.08],stoneD:[0x6b665b,0.08],floor:[0x5f5749,0.07],
  fD:[0x1c3221,0.12],f1:[0x264229,0.12],f2:[0x32562f,0.12],f3:[0x446a37,0.11],
  rkA:[0x4a4640,0.09],rkB:[0x5c574c,0.09],rkC:[0x716a5c,0.08],hz1:[0x35503a,0.08],hz2:[0x2a4331,0.08],hzR:[0x5a5a55,0.08],
  thatch:[0x9a7a45,0.1],thatch2:[0x83652f,0.1],trunk:[0x4f3d2a,0.06],
  llama:[0xe8e0d0,0.05],llamaB:[0x7a5a3c,0.05],dark:[0x2a2622,0.04]});
var AX=2,AZ=-68,UX=-0.3967,UZ=-0.9174,VX=0.9174,VZ=-0.3967;
function S(x,z){return(x-AX)*UX+(z-AZ)*UZ;}
function Tt(x,z){return(x-AX)*VX+(z-AZ)*VZ;}
function q(v,st){return Math.round(v/st)*st;}
/* the terraced ground of the citadel, in site coordinates */
function siteLevel(s,t){var rise=s<0?Math.floor(-s/5)*1.5:0,y;
  if(t<-9)y=Math.min(9,Math.floor((-t-9)/7)*1.5+1.5);                  // west: terraces climbing to the upper town
  else if(t<=9)y=s>62?-1.5:0;                                           // the main plaza, two lawns
  else if(t<45)y=-Math.floor((t-9)/7)*1.5;                              // east: the lower town stepping down
  else y=-7.5-Math.floor((t-45)/3.2)*3;                                 // farming terraces dropping to the gorge
  var d=Math.max(Math.abs(s-80)/1.25,Math.abs(t+28)),hh=Math.min(13.5,q(16.5-d*0.75,1.5));if(hh>y)y=hh;   // the Intihuatana pyramid
  return y+rise;}
function inSite(s,t){return s>-85&&s<150&&t>-44&&t<85;}
function ridgeH(x,z){var s=S(x,z),t=Tt(x,z),sc=W.clamp(s,-85,150),tc=W.clamp(t,-44,85);
  var dW=Math.max(0,-44-t),dE=Math.max(0,t-85),dN=Math.max(0,s-150),dS=Math.max(0,-85-s),o=dW+dE+dN;
  return siteLevel(sc,tc)-1.5*dW-1.4*dE-1.3*dN+0.4*dS+(W.fbm(x*0.045,z*0.045,3,7)-0.5)*14*W.sm(0,30,o);}
function seg(x,z,ax,az,bx,bz){var dx=bx-ax,dz=bz-az,k=W.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);return[Math.hypot(x-ax-dx*k,z-az-dz*k),k];}
function huayna(x,z){var dx=x-5,dz=z+270,d=Math.hypot(dx*(dx<0?1.75:0.95),dz*(dz>0?1.55:1.3)),a=Math.atan2(dz,dx);
  return 92-d+((W.ridge(x*0.03,z*0.03,3,41)-0.4)*26+8*Math.sin(a*5+1.3)+4*Math.sin(a*11))*W.sm(3,45,d);}
function shoulder(x,z){if(x<25)return -999;var c=x<55?54-(55-x)*1.0:(x<140?54-(x-55)*0.25:32.75-(x-140)*1.7),dz=z+285;
  var f=dz>0?(dz<18?dz*2.9:52.2+(dz-18)*1.0):-dz*0.9;return c-f+(W.ridge(x*0.035,z*0.035,3,23)-0.4)*14;}
function cone(x,z,cx,cz,top,k,sd){var d=Math.hypot(x-cx,z-cz);return top-d*k*(0.85+0.3*W.noise(x*0.07,z*0.07,sd))+(W.ridge(x*0.06,z*0.06,2,sd)-0.4)*10*W.sm(2,16,d);}
var MH=new Map(),MK=new Map();
W.afterBuild(function(){MH.clear();MK.clear();});   /* build-time caches, not needed once the scene is built */
function key(x,z){return Math.round(x*8)*400009+Math.round(z*8);}
function H(x,z){var k=key(x,z),v=MH.get(k);if(v!==undefined)return v;
  var r=ridgeH(x,z),sd=seg(x,z,-47,-194,-25,-238),m=Math.max(Math.max(huayna(x,z),shoulder(x,z))-11*Math.exp(-Math.pow((x-51)/5,2))*W.sm(-300,-284,z),cone(x,z,-69,-190,32,1.25,3),cone(x,z,-47,-230,24.5,1.3,5),cone(x,z,-28,-235,21,1.3,8),
    7+2*sd[1]-Math.max(0,sd[0]-7)*1.5,-150+6*W.fbm(x*0.02,z*0.02,2,9));
  var s=S(x,z),t=Tt(x,z),site=r>=m&&inSite(s,t);MK.set(k,site?1:0);v=Math.max(r,m);MH.set(k,v);return v;}
function isSite(x,z){H(x,z);return MK.get(key(x,z))===1;}
/* forest and rock on the mountains: tall exposed faces are rock in vertical streaks, ledges and gentle slopes hold forest */
function veg(x,y,z){var g=W.noise(x*0.07,z*0.07,4)*0.6+W.noise3(x*0.028,y*0.028,z*0.028,17)*0.4;return g>0.62?P.f3:(g>0.47?P.f2:(g>0.33?P.f1:P.fD));}
function rock(x,z){var r=Math.floor(W.noise(x*0.31+z*0.11,z*0.31-x*0.11,5)*17)%3;return r===0?P.rkA:(r===1?P.rkB:P.rkC);}
var DX=[1,-1,0,0],DZ=[0,0,1,-1];
function mkTop(cell){return function(x,z,y){if(isSite(x,z))return siteTop(x,z);
  var h=H(x,z),dr=h-Math.min(H(x+cell,z),H(x-cell,z),H(x,z+cell),H(x,z-cell)),st=W.noise(x*0.2+z*0.08,z*0.2-x*0.08,31);
  return(0.5*W.sm(1.2,2.6,dr/cell)+0.6*st+Math.max(0,y-76)*0.03>0.9)?rock(x,z):veg(x,y,z);};}
function mkSide(cell){return function(x,y,z,f){if(isSite(x,z)){var c=W.hash(Math.floor(x/1.5),Math.floor(y/0.75),Math.floor(z/1.5));return c>0.72?P.stone3:(c>0.3?P.stone:P.stone2);}
  var dr=H(x,z)-H(x+DX[f]*cell,z+DZ[f]*cell),st=W.noise(x*0.2+z*0.08,z*0.2-x*0.08,31);
  return(0.7*W.sm(0.9,1.9,dr/cell)+0.6*st>0.8)?rock(x,z):veg(x,y,z);};}
function siteTop(x,z){var s=S(x,z),t=Tt(x,z),n=W.fbm(x*0.09,z*0.09,2,5);
  if(Math.abs(t)<=9&&s>=0&&s<=124)return n>0.5?P.plaza:P.plaza2;
  if(Math.abs(s-8)<1.2&&t<-9&&t>-44)return P.path;                                              // the long stairway
  if(t>-44&&t<45&&s>-4&&s<120&&Math.abs(t)>9){var b=((t-9)%7+7)%7;if((t<0?b<1.6:b>5.2)&&b>0.2&&(t<0||s>12))return W.hash(Math.floor(x/1.5),7,Math.floor(z/1.5))>0.35?P.dry:P.path;}   // lanes along the house rows
  return n>0.5?P.terr:P.terr2;}
/* the ranges beyond the gorge, shaped after the photo: a dark range on the left, a far peak behind it, a great hazy massif on the right */
function band(r,a,b){return W.sm(a-150,a+100,r)*(1-W.sm(b,b+400,r));}
function farH(x,z){var r=Math.hypot(x,z),th=Math.atan2(x,-z);
  var amp=275*W.sm(-0.1,-0.32,th)*band(r,520,1000)+450*W.sm(0.02,0.25,th)*band(r,1000,1800)+400*Math.exp(-Math.pow((th+0.2)/0.22,2))*band(r,1250,1900)+170*W.sm(900,1300,r);
  return Math.max(H(x,z),-150+amp*(0.45+0.55*Math.pow(W.ridge(x*0.003+3,z*0.003,4,12),1.2)));}
function farTop(x,z,y){var n=W.noise(x*0.012,z*0.012,6);if(y>170&&W.noise(x*0.02,z*0.02,2)>0.66)return P.hzR;return n>0.5?P.hz1:P.hz2;}
function farSide(x,y,z){var st=W.noise(x*0.04,z*0.04,31);return st>0.7?P.hzR:(st>0.4?P.hz1:P.hz2);}
function llama(g,x,z,rot,col,sc){var y=H(x,z),ca=Math.cos(rot),sa=Math.sin(rot);
  g.fill(x-2,x+2,y,y+2.6,z-2,z+2,function(wx,wy,wz){var lx=((wx-x)*ca+(wz-z)*sa)/sc,lz=(-(wx-x)*sa+(wz-z)*ca)/sc,ly=(wy-y)/sc;
    function e(cx,cy,cz,rx,ry,rz){var a=(lx-cx)/rx,b=(ly-cy)/ry,c=(lz-cz)/rz;return a*a+b*b+c*c<=1;}
    if(e(0,1.9,0,1.3,0.62,0.55)||e(1.1,2.9,0,0.32,0.95,0.3)||e(1.38,3.7,0,0.5,0.3,0.28))return col;
    if(ly>3.9&&ly<4.35&&Math.abs(lx-1.2)<0.16&&Math.abs(Math.abs(lz)-0.16)<0.12)return col;
    for(var i=0;i<4;i++){var fx=i<2?0.8:-0.8,fz=(i%2)?0.3:-0.3;if(Math.abs(lx-fx)<0.2&&Math.abs(lz-fz)<0.2&&ly<1.5)return col;}
    return -1;});}

W.start({
  camera:{pos:[0,25.5,0],target:[0,20.3,-100],fov:42,yawSway:0.01,riseSway:0.5},
  fog:by({winter:{near:200,far:1900},summer:{near:90,far:900},autumn:{near:150,far:1400},spring:{near:160,far:1300}}),
  shadow:{center:[-8,4,-112],r:150},
  sun:by({winter:{az:[2.4,-0.7],tint:[1,0.9,0.74],amt:0.5,boost:1.3,ambient:1.3},summer:{az:[2.4,-0.7],tint:[1,0.92,0.82],amt:0.45,boost:1.0,ambient:1.45},
    autumn:{az:[2.4,-0.7],tint:[1,0.9,0.76],amt:0.5,boost:1.2,ambient:1.35},spring:{az:[2.4,-0.7],tint:[1,0.86,0.68],amt:0.55,boost:1.25,ambient:1.3}}),
  sky:by({winter:{zenith:'#3c7fd6',zamt:0.6,horizon:'#dfeaf2',amt:0.6},summer:{zenith:'#9aa6b2',zamt:0.8,horizon:'#dfe2e2',amt:0.8},
    autumn:{zenith:'#5a8cc8',zamt:0.6,horizon:'#e2e8ec',amt:0.6},spring:{zenith:'#7c9cc0',zamt:0.6,horizon:'#ecdcc6',amt:0.7}}),
  storm:SUM?{level:0.35,rain:{n:2200,center:[0,40,-40],size:[160,80,180]}}:null,
  birds:{kind:'eagle',n:3,center:[-12,-140],ringR:70,ringH:48,spreadH:12,scale:1.2},
  /* in the wet months the clouds come down among the peaks (Huayna Picchu's top is at 92) */
  clouds:by({winter:{n:20,y:[240,400],z:[-1700,-600],span:2600,size:3.2,seed:5},summer:{n:34,y:[55,170],z:[-900,-330],span:1600,size:3.4,seed:5,stormColor:0xd8dcdf},
    autumn:{n:26,y:[70,220],z:[-1100,-340],span:1800,size:3.2,seed:5},spring:{n:10,y:[260,420],z:[-1700,-600],span:2600,size:3,seed:5}}),
  music:{root:64,scale:[0,2,4,7,9],step:0.7,density:0.38,lead:'flute',second:'pluck',tone2:{bright:0.7,decay:0.995},pad:true,padLp:500,nature:SUM?['rain','wind','birds']:['wind','birds']},
  loopHour:9.5,
  build:function(B){
    function nearR(x,z){return x>-132&&x<204&&z>-348&&z<12;}
    function midR(x,z){return x>-520&&x<632&&z>-900&&z<60;}
    function coreR(x,z){return x>-102&&x<90&&z>-204&&z<12;}
    B.heightfield({x0:-102,z0:-204,nx:256,nz:288,cell:0.75,step:0.75,h:H,top:mkTop(0.75),side:mkSide(0.75),floor:-170,shadow:true});
    B.heightfield({x0:-132,z0:-348,nx:224,nz:240,cell:1.5,step:0.75,mask:function(x,z){return!coreR(x,z);},h:H,top:mkTop(1.5),side:mkSide(1.5),floor:-170,shadow:true});
    var t4=mkTop(4),s4=mkSide(4);
    B.heightfield({x0:-520,z0:-900,nx:288,nz:240,cell:4,step:2,mask:function(x,z){return!nearR(x,z);},h:farH,
      top:function(x,z,y){return y<=H(x,z)+1?t4(x,z,y):farTop(x,z,y);},side:function(x,y,z,f){return y<=H(x,z)+1?s4(x,y,z,f):farSide(x,y,z);},floor:-170});
    B.heightfield({x0:-1704,z0:-2308,nx:213,nz:163,cell:16,step:4,mask:function(x,z){return!midR(x,z);},h:farH,top:farTop,side:farSide,floor:-170});
    var g=B.grid(0.5),rg=B.grid(0.25),r=W.rng(11);
    function put(s,t,y,c){rg.set(AX+s*UX+t*VX,y+0.125,AZ+s*UZ+t*VZ,c);}
    function stoneC(a,b,c,sd){var h=W.hash(Math.floor(a*2)+sd*7,Math.floor(b*2.67),Math.floor(c*2));return h>0.78?P.stone3:(h>0.34?P.stone:P.stone2);}
    /* a roofless Inca room: walls of fitted stone, a trapezoid doorway towards the plaza, sometimes gable ends, a dark earth floor */
    function house(sc,tc,L,D,o){o=o||{};var y0=siteLevel(sc,tc),hl=L/2,hd=D/2,wh=o.wh||1.9,gp=o.gable!=null?o.gable:1.5,th=0.5,sd=o.seed||1,door=o.door||1,ds=(W.hash(sd,3,1)-0.5)*(L-2.6);
      function pt(u,v,y,c){if(o.r)put(sc+v,tc+u,y,c);else put(sc+u,tc+v,y,c);}
      for(var u=-hl;u<=hl;u+=0.125)for(var v=-hd;v<=hd;v+=0.125){var au=Math.abs(u),av=Math.abs(v),we=au>hl-th,ws=av>hd-th;
        if(o.thatch){var rh=wh+gp*(1-av/(hd+0.01))+0.25,tc2=W.hash(Math.floor(u*3),sd,Math.floor(v*3))>0.5?P.thatch:P.thatch2;pt(u,v,y0+rh,tc2);pt(u,v,y0+rh-0.25,P.thatch2);}
        if(!we&&!ws){pt(u,v,y0,P.floor);continue;}
        var top=(we?wh+gp*(1-av/hd):wh)-(o.thatch?0:0.25*Math.floor(2.2*W.hash(Math.floor(u/0.9)+sd,Math.floor(v/0.9),9)));
        for(var y=-0.75;y<top;y+=0.25){
          if(ws&&!we&&v*door>0&&y>=0&&y<1.5&&Math.abs(u-ds)<0.6-y*0.1)continue;
          if(we&&gp>0&&y>=0.9&&y<1.4&&av<0.3)continue;
          pt(u,v,y0+y,stoneC(sc+u,y,tc+v,sd));}}}
    function wall(s0,s1,t0,t1,h,sd,flat){var y0=siteLevel((s0+s1)/2,(t0+t1)/2);for(var s=s0;s<=s1;s+=0.125)for(var t=t0;t<=t1;t+=0.125)for(var y=-0.75;y<h-(flat?0:0.25*Math.floor(2*W.hash(Math.floor(s/0.9),sd,Math.floor(t/0.9))));y+=0.25)put(s,t,y0+y,stoneC(s,y,t,sd));}
    var n=0;
    /* compounds of two to four rooms sharing walls along each terrace; rowT is the terrace centre, dr the side the doors face
       (+1 east, -1 west), gb the share of rooms that keep their gables */
    function row(rowT,s0,s1,dr,gb){var s=s0+r()*2;while(s<s1){var k=2+Math.floor(r()*2.6),D=3.3+r()*0.6;
        for(var j=0;j<k&&s<s1;j++){var L=r()<0.15?6.6:4.0+r()*1.5;n++;
          if(r()<0.08)house(s+D/2,rowT-0.6*dr,3.6,D,{seed:n,door:dr,r:1,gable:r()<gb?1.3:0});
          else{var gab=r()<gb;house(s+L/2,rowT-0.7*dr,L,D+(dr>0&&r()<0.3?1.6:0),{seed:n,door:dr,gable:gab?1.5:0,wh:gab&&dr>0&&r()<0.5?2.6:(1.6+r()*0.6)});}
          s+=L-0.5;}
        if(r()<0.5)wall(s+0.5,s+2.6,rowT-0.7*dr+D/2-0.5,rowT-0.7*dr+D/2,1.0,n);
        s+=2.2+r()*2.2;}}
    [-12.5,-19.5,-26.5,-33.5,-40.5].forEach(function(t,i){row(t,-3+i*1.5,i===0?13:46,1,0.6);if(i===0)row(t,29,46,1,0.6);});     // the upper town
    [12.5,19.5,26.5,33.5,40.5].forEach(function(t,i){row(t,13+i*2,118-i*4,-1,0.25);});                                    // the lower town
    [[-12.5,98,118],[-19.5,102,116]].forEach(function(a){row(a[0],a[1],a[2],1,0.3);});
    for(var cw=0;cw<14;cw++){var ws=2+r()*42,wt=-44+7*Math.floor(r()*4);if(Math.abs(ws-8)<2.5)continue;wall(ws,ws+0.5,wt+0.5,wt+6.5,1.25,300+cw);}
    /* the Temple of the Sun: a curved tower of fine masonry on the terrace by the plaza, with its window */
    (function(){var sc=21.5,tc=-12.5,y0=siteLevel(sc,tc);for(var a=-1.9;a<=1.9;a+=0.012)for(var rr=2.5;rr<=3.1;rr+=0.125)for(var y=-0.75;y<3.4;y+=0.25){
        if(Math.abs(a-0.5)<0.14&&y>1.5&&y<2.4)continue;put(sc+Math.sin(a)*rr*-1,tc+Math.cos(a)*rr,y0+y,y>2.9?P.stone3:stoneC(a*6,y,rr,3));}
      wall(18.4,24.6,-16.2,-15.7,2.6,5);wall(18.4,18.9,-16.2,-12,2.6,6);wall(24.1,24.6,-16.2,-12,2.6,7);})();
    /* the Sacred Plaza: the Principal Temple and the Temple of the Three Windows, three-sided halls of great blocks */
    (function(){var y0=siteLevel(56,-19.5);function hall(s0,s1,t0,t1,open){for(var s=s0;s<=s1;s+=0.125)for(var t=t0;t<=t1;t+=0.125){var e=s<s0+0.75||s>s1-0.75||t<t0+0.75||t>t1-0.75;if(!e)continue;
          if(open===1&&t>t1-0.75&&s>s0+0.75&&s<s1-0.75)continue;if(open===2&&s<s0+0.75&&t>t0+0.75&&t<t1-0.75)continue;
          for(var y=-0.75;y<3.0;y+=0.25){if(open===2&&s>s1-0.75&&y>1&&y<2.2&&Math.abs(((t-t0)%2.4)-1.2)<0.45)continue;
            put(s,t,y0+y,W.hash(Math.floor(s/1.5),Math.floor(y/1.0),Math.floor(t/1.5))>0.5?P.stone3:P.stone);}}}
      hall(50,58,-22,-17.5,1);hall(60,64.5,-22,-14,2);})();
    /* the Intihuatana stone on its pyramid, and the Sacred Rock with two thatched shelters at the far end of the plaza */
    (function(){var y0=siteLevel(80,-28);wall(79,81,-29,-27,0.75,3);wall(79.9,80.5,-28.3,-27.7,1.9,4);
      var y1=siteLevel(128,0);for(var t=-3.5;t<=3.5;t+=0.125)for(var s=128;s<=128.8;s+=0.125)for(var y=0;y<3.2-Math.abs(t)*0.5-0.8*Math.abs(Math.sin(t*1.3));y+=0.25)put(s,t,y1+y,P.rkC);
      house(121,-6.5,4.6,3.4,{seed:91,door:1,thatch:1,r:1});house(121,6.5,4.6,3.4,{seed:92,door:-1,thatch:1,r:1});
      house(6,13.5,5,3.6,{seed:93,door:-1,thatch:1});house(-10,-33.5,5.4,3.6,{seed:94,door:1,thatch:1});})();
    /* low walls edging the plaza and the terraces of the upper town */
    wall(0,116,-9.4,-8.9,0.5,21,1);wall(0,62,8.9,9.4,0.5,22,1);
    /* llamas on the lawns, the lone tree of the plaza, scrub on the slopes round the citadel */
    function xz(s,t){return[AX+s*UX+t*VX,AZ+s*UZ+t*VZ];}
    [[30,-3,0.5,P.llama],[44,4,2.2,P.llamaB],[70,-2,1.1,P.llama],[84,5,-0.7,P.llama],[16,2,2.9,P.llamaB]].forEach(function(l){var p=xz(l[0],l[1]);llama(rg,p[0],p[1],l[2],l[3],0.5);});
    (function(){var p=xz(52,3);W.place(g,function(t){W.tree(t,'round',p[0],H(p[0],p[1]),p[1],0.55,3,{trunk:P.trunk,leaf:[P.f2,P.f3]});});})();
    for(var i=0,n=0;i<400&&n<106;i++){var s=-70+r()*230,t=r()<0.5?-46-r()*26:87+r()*30,p=xz(s,t);if(r()<0.25){s=128+r()*40;t=-50+r()*100;p=xz(s,t);}
      if(isSite(p[0],p[1]))continue;if(W.place(g,function(gg){W.tree(gg,r()<0.3?'bush':'round',p[0],H(p[0],p[1])-0.5,p[1],0.5+r()*0.5,i*7,{trunk:P.trunk,leaf:[P.fD,P.f1,P.f2]});}))n++;}
  }
});
})();
