/* Yosemite Falls from Cook's Meadow, looking north across the flooded meadow (the user's photograph, 4:3).
   The 16:9 frame keeps the photo's full height and widens the view, so a photo point (xp, yp) lands at
   x = 0.125 + 0.75 xp, y = yp in the frame. Measured in the photo (fractions, x from left, y from top):
   rim 0.15 at the left edge, 0.19 from 0.20 to 0.35, down to the notch 0.316 at 0.54; Upper Fall lip 0.29 at 0.605,
   the fall white to 0.45 above an alcove, mist 0.43-0.52 from 0.42 to 0.60; the summit right of the fall 0.152 at 0.73,
   a second knob 0.165 at 0.88; Lower Fall 0.555-0.615 at 0.44; foot of the cliffs (behind the trees) 0.62-0.64; tree
   tops 0.53-0.58 (conifers) and 0.59-0.63 (oaks); foot of the trees 0.70; far edge of the pond 0.77 (left) to 0.87 (right).
   The heights of the two falls against their distances fit a 51 degree (vertical) lens with eye level at 0.675, so the
   camera is tilted up 9.5 degrees, the eye 2.5 units (1 unit about 4 m) above the pond; the tree line then stands 75-110
   away, the Lower Fall cliff about 235, the Upper Fall about 290 and the rim 100-250 units high. The north wall is built
   column by column: each column climbs from its foot as cliff (slope 3-10) or forest ramp (slope 0.6-1) as the photo
   shows at that height, solving for the height that puts every step at its measured place on screen. */
(function(){
var W=Wonder;
var P=W.pal({
  g1:[0xc3c4c0,0.05],g2:[0xafb0ac,0.05],g3:[0xd5d5cf,0.04],gD:[0x777a78,0.06],gD2:[0x8e908c,0.05],gW:[0xa29c90,0.05],gA:[0x84878a,0.06],gL:[0xdcdbd4,0.04],
  f1:[0x1f3420,0.1],f2:[0x283f25,0.1],f3:[0x324b2c,0.1],f4:[0x3d5833,0.1],f5:[0x4a663b,0.09],
  m1:[0x5f8434,0.06],m2:[0x6c903a,0.06],m3:[0x54782f,0.06],m4:[0x7b9a42,0.05],mw:[0x45602b,0.06],mt:[0x3b5626,0.08],
  b1:[0x2a2c22,0.08],b2:[0x22261c,0.08],soil:[0x4a4632,0.08],
  pn1:[0x1a3021,0.1],pn2:[0x213c28,0.1],pn3:[0x2a4a30,0.1],
  o1:[0x3a6c2b,0.08],o2:[0x467a30,0.08],o3:[0x528836,0.08],o4:[0x60953c,0.07],o5:[0x2c5523,0.08],
  n1:[0x16231a,0.1],n2:[0x1d2c1f,0.1],n3:[0x111a14,0.1],
  trunk:[0x4a3a28,0.06],trunk2:[0x3a3026,0.06]});

/* ---- the camera, and photo <-> frame <-> world ---- */
var EYE=2.5,FOV=51,FF=0.5/Math.tan(FOV*Math.PI/360),AS=16/9,TH=Math.atan((0.675-0.5)/FF),CT=Math.cos(TH),ST=Math.sin(TH);
function pl(a,x){if(x<=a[0][0])return a[0][1];for(var i=1;i<a.length;i++)if(x<=a[i][0]){var p=a[i-1],q=a[i];return p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0]);}return a[a.length-1][1];}
function rx(xp){return 0.125+0.75*xp;}
function px(xr){return (xr-0.125)/0.75;}
function eAt(al,yr){var b=(0.5-yr)/FF;return Math.cos(al)*(ST+b*CT)/(CT-b*ST);}          /* rise per unit of distance of the ray through frame height yr at bearing al */
function scr(al,E){var d=E*ST+Math.cos(al)*CT;return[0.5+Math.sin(al)/d*FF/AS,0.5-(E*CT-Math.cos(al)*ST)/d*FF];}
function alAt(xr,yr){var a=(xr-0.5)*AS/FF,b=(0.5-yr)/FF;return Math.atan2(a,CT-b*ST);}
function scrW(x,y,z){return scr(Math.atan2(x,-z),(y-EYE)/Math.hypot(x,z));}
function at(xr,yr,D){var al=alAt(xr,yr);return[Math.sin(al)*D,EYE+eAt(al,yr)*D,-Math.cos(al)*D];}

/* ---- the north wall, traced from the photo ---- */
var RIM=[[-0.2,0.14],[-0.08,0.146],[0,0.149],[0.05,0.157],[0.07,0.169],[0.1,0.177],[0.15,0.186],[0.2,0.19],[0.25,0.187],[0.3,0.189],[0.35,0.191],[0.375,0.194],
  [0.39,0.212],[0.42,0.229],[0.45,0.25],[0.47,0.263],[0.5,0.285],[0.52,0.303],[0.539,0.316],[0.55,0.302],[0.56,0.292],[0.58,0.288],[0.6,0.29],[0.607,0.292],
  [0.615,0.28],[0.62,0.265],[0.64,0.236],[0.66,0.214],[0.68,0.19],[0.7,0.168],[0.71,0.159],[0.72,0.154],[0.74,0.152],[0.75,0.15],[0.76,0.155],[0.78,0.17],
  [0.8,0.185],[0.82,0.195],[0.84,0.199],[0.85,0.195],[0.86,0.181],[0.87,0.169],[0.88,0.165],[0.9,0.168],[0.95,0.172],[1.0,0.172],[1.08,0.176],[1.2,0.186]];
function rimY(xp){return pl(RIM,xp)+0.005*(W.fbm(xp*55,0.5,3,41)-0.5);}
/* forested ledges and ramps: [centre line, half thickness, seed] */
var BANDS=[
  [[[-0.2,0.25],[0,0.252],[0.08,0.258],[0.14,0.263],[0.2,0.269],[0.26,0.276],[0.31,0.285],[0.345,0.29]],0.03,1],   /* the big forested bench high on the left */
  [[[-0.2,0.395],[0.05,0.403],[0.15,0.41],[0.25,0.418],[0.335,0.426]],0.009,2],
  [[[0.33,0.43],[0.37,0.465],[0.4,0.5],[0.43,0.535]],0.007,3],                                                     /* the rib left of the mist */
  [[[-0.2,0.47],[0,0.474],[0.1,0.48],[0.2,0.494],[0.3,0.505],[0.36,0.515]],0.011,4],
  [[[0.45,0.545],[0.5,0.508],[0.55,0.488],[0.6,0.468],[0.65,0.443],[0.7,0.418],[0.75,0.398],[0.8,0.39],[0.84,0.385]],0.016,5],   /* the diagonal ramp under the big face */
  [[[0.53,0.553],[0.6,0.55],[0.7,0.552]],0.006,6],
  [[[0.74,0.335],[0.85,0.31],[0.95,0.315],[1.2,0.305]],0.013,7],
  [[[0.72,0.465],[0.85,0.455],[1,0.445],[1.2,0.44]],0.016,8],
  [[[0.7,0.52],[0.85,0.53],[1.2,0.52]],0.012,9],
  [[[0.78,0.24],[0.9,0.235],[1.2,0.245]],0.01,10]];
var MLOW=[[0.415,0.53],[0.45,0.545],[0.5,0.51],[0.55,0.49],[0.6,0.47],[0.612,0.462]];
var FOOT=[[-0.2,0.6],[0.3,0.605],[0.4,0.615],[0.45,0.64],[0.72,0.64],[0.78,0.615],[1.2,0.6]];
/* type codes: 1 cliff, 2 forest ramp, 3 the misty slope between the falls, 4 talus, 5 the alcove behind the Upper Fall, 7 rim forest */
function bandType(xp,yp){
  for(var b=0;b<BANDS.length;b++){var L=BANDS[b][0],x0=L[0][0],x1=L[L.length-1][0];if(xp<x0||xp>x1)continue;
    var tp=(x0<-0.19?1:W.sm(x0,x0+0.025,xp))*(x1>1.19?1:W.sm(x1,x1-0.025,xp)),hw=BANDS[b][1]*tp*(0.55+0.9*W.noise(xp*35,0.5,BANDS[b][2]));
    if(Math.abs(yp-pl(L,xp))<hw)return 2;}
  if(yp>pl(FOOT,xp))return 4;
  if(xp>0.415&&xp<0.612&&yp>0.455&&yp<pl(MLOW,xp))return 3;
  if(xp>0.535&&xp<0.6&&yp<0.456)return 5;
  var sheer=xp>0.6&&xp<0.72&&yp<0.44;
  if(!sheer){var thr=xp>0.72?0.74:(xp<0.36?0.8:0.85);if(W.noise(xp*42,yp*170,21)*0.75+W.noise(xp*130,yp*150,22)*0.25>thr)return 2;}
  return 1;}
function slopeOf(t,xp,yp){if(t===2)return 0.95;if(t===3)return 0.62;if(t===4)return 0.8;if(t===5)return 7;
  if(xp>0.6&&xp<0.72&&yp<0.44)return 10;return 3.2+4.5*W.noise(xp*18,yp*9,31);}
function footDist(xp){return pl([[-0.2,265],[0.2,262],[0.36,250],[0.42,236],[0.5,232],[0.62,236],[0.72,248],[0.85,262],[1.2,272]],xp)+10*(W.noise(xp*12,3,51)-0.5);}

var A0=-0.82,A1=0.82,NC=1641,DA=(A1-A0)/(NC-1),NS=330,NY=460;
var PROF=new Float32Array(NC*NS),TYP=new Uint8Array(NC*NY),RB=new Float32Array(NC);
(function(){var ps=[],ys=[];
  for(var j=0;j<NC;j++){var al=A0+j*DA,R=footDist(px(scr(al,eAt(al,0.4))[0]))/Math.cos(al);RB[j]=R;
    var xr0=px(scr(al,eAt(al,0.2))[0]),yrim=rimY(px(scr(al,eAt(al,rimY(xr0)))[0]));
    var s=0,Y=0,y=scr(al,-EYE/R)[1],shelf=false,o=j*NY;ps.length=0;ys.length=0;ps.push(0);ys.push(0);
    while(y>yrim+1e-6){var yn=Math.max(yrim,y-0.0012),ym=(y+yn)/2,E=eAt(al,yn),xpm=px(scr(al,eAt(al,ym))[0]),t=bandType(xpm,ym),m=slopeOf(t,xpm,ym);
      if(!shelf&&ym<0.456&&xpm>0.53&&xpm<0.615){shelf=true;s+=20*W.sm(0.53,0.55,xpm)*W.sm(0.615,0.6,xpm);ps.push(s);ys.push(Y);}   /* the alcove: a hidden shelf, the fall's face set back behind its lip */
      m=Math.max(m,E*1.35);
      var Yn=(EYE+E*(R+s)-E*Y/m)/(1-E/m);if(Yn<Y)Yn=Y;var sn=s+(Yn-Y)/m;
      for(var q=Math.max(0,Math.floor(Y));q<Math.min(NY,Math.ceil(Yn));q++)TYP[o+q]=t;
      s=sn;Y=Yn;y=yn;ps.push(s);ys.push(Y);}
    for(q=Math.max(0,Math.ceil(Y));q<NY;q++)TYP[o+q]=7;
    var k=0,sr=s,Yr=Y;o=j*NS;
    for(var i=0;i<NS;i++){if(i>=sr){PROF[o+i]=Yr+0.07*(i-sr);continue;}while(k<ps.length-2&&ps[k+1]<i)k++;var u=(i-ps[k])/Math.max(1e-6,ps[k+1]-ps[k]);PROF[o+i]=ys[k]+(ys[k+1]-ys[k])*W.clamp(u,0,1);}}
})();
function colH(j,r){var s=r-RB[j];if(s<=0)return 0;if(s>=NS-1)return PROF[j*NS+NS-1]+0.07*(s-NS+1);var i=s|0,u=s-i,o=j*NS+i;return PROF[o]+(PROF[o+1]-PROF[o])*u;}
function wallAt(x,z){if(z>-100)return 0;var f=(Math.atan2(x,-z)-A0)/DA;if(f<0)f=0;if(f>NC-1.001)f=NC-1.001;var j=f|0,t=f-j,r=Math.hypot(x,z);return colH(j,r)*(1-t)+colH(j+1,r)*t;}
function colOf(x,z){var f=Math.round((Math.atan2(x,-z)-A0)/DA);return f<0?0:f>NC-1?NC-1:f;}
function typeAt(x,z,y){var q=Math.floor(y);return q<0?4:q>=NY?7:TYP[colOf(x,z)*NY+q];}
/* the valley floor: the meadow, then the forest canopy back to the foot of the wall */
function floorFar(x,z){if(z>-112)return 0.25;var c=5.5+3.5*W.fbm(x*0.025,z*0.025,3,61),b=W.hash(Math.floor(x/3),2,Math.floor(z/3));return c+(b>0.5?2.5:b>0.2?1:0);}
function hFar(x,z){var f=floorFar(x,z),w=wallAt(x,z);if(w<=f)return f;
  w+=0.9*(W.noise(x*0.35,z*0.35,62)-0.5);var t=typeAt(x,z,w);
  if(t===2||t===7||(t===3&&W.noise(x*0.1,z*0.1,63)>0.45)){var b=W.hash(Math.floor(x/4),5,Math.floor(z/4));w+=b>0.5?2.4:b>0.2?1.2:0;}
  return Math.max(f,w);}
function granite(x,y,z,dark){var u=x*0.8-z*0.6,s=W.noise(u*0.07,y*0.006,4)*0.6+W.noise(u*0.21,y*0.012,9)*0.4,st=W.noise(u*0.45,y*0.018,13);
  if(st>0.76||s>0.68)return P.gD;if(dark&&s>0.45)return P.gA;if(s>0.6)return P.gD2;if(s<0.27)return P.gW;
  var h=W.hash(Math.floor(x/2),Math.floor(y/3),Math.floor(z/2));if(dark)return h>0.5?P.gA:P.g2;return h>0.7?P.gL:(h>0.4?P.g1:(h>0.15?P.g2:P.g3));}
function forest(x,y,z){var n=W.noise(x*0.09+y*0.05,z*0.09,4)*0.6+W.noise(x*0.3,z*0.3+y*0.2,8)*0.4;return n>0.66?P.f5:n>0.54?P.f4:n>0.42?P.f3:n>0.3?P.f2:P.f1;}
var lastX=1e9,lastZ=1e9,lastWall=false;
function farSide(x,y,z,f){
  if(x!==lastX||z!==lastZ){lastX=x;lastZ=z;lastWall=wallAt(x,z)>floorFar(x,z);}
  if(!lastWall)return y<1.2?P.mt:forest(x,y,z);
  var t=typeAt(x,z,y);
  if(t===1)return granite(x,y,z,false);
  if(t===5)return granite(x,y,z,true);
  if(t===2||t===7)return W.noise(x*0.2,y*0.2+z*0.1,65)>0.78?granite(x,y,z,false):forest(x,y,z);
  if(t===3)return W.noise(x*0.12,y*0.15,66)>0.5?forest(x,y,z):granite(x,y,z,false);
  return W.hash(Math.floor(x/2),Math.floor(y/2),Math.floor(z/2))>0.55?forest(x,y,z):granite(x,y,z,true);}
function farTop(x,z,y){if(y<1)return P.mt;var t=wallAt(x,z)>floorFar(x,z)?typeAt(x,z,y-0.5):2;return t===1||t===5?granite(x,y,z,false):forest(x,y,z);}

/* ---- the meadow and the flooded pond, its shore traced in the photo ---- */
var SHORE=[[-0.2,0.786],[0,0.78],[0.1,0.778],[0.2,0.775],[0.3,0.77],[0.35,0.766],[0.4,0.775],[0.5,0.781],[0.6,0.79],[0.65,0.8],[0.7,0.81],[0.75,0.83],[0.8,0.84],[0.9,0.858],[1,0.87],[1.2,0.885]];
function inPond(x,z){if(z>-3)return true;var p=scrW(x,0.25,z),xp=px(p[0]);
  var ys=pl(SHORE,xp)+0.007*(W.noise(xp*40,1,81)-0.5)+0.004*(W.noise(xp*170,2,82)-0.5);if(p[1]>ys)return true;
  if(xp>0.36&&xp<0.6){var c=pl([[0.36,0.756],[0.45,0.746],[0.52,0.742],[0.6,0.752]],xp),hw=0.0065*W.sm(0.36,0.4,xp)*W.sm(0.6,0.56,xp)*(0.7+0.6*W.noise(xp*30,3,83));if(Math.abs(p[1]-c)<hw)return true;}   /* the flooded lane in the meadow */
  return false;}
function hNear(x,z){if(inPond(x,z))return -1.25;return 0.25;}
function nearTop(x,z,y){if(y<0)return W.hash(Math.floor(x),3,Math.floor(z))>0.5?P.b1:P.b2;
  if(inPond(x+0.6,z)||inPond(x-0.6,z)||inPond(x,z+0.6)||inPond(x,z-0.6))return P.mw;
  if(z<-70)return W.noise(x*0.2,z*0.2,74)>0.5?P.m3:P.mt;
  var n=W.noise(x*0.12,z*0.35,71)*0.6+W.noise(x*0.6,z*0.9,72)*0.4;return n>0.62?P.m4:n>0.47?P.m2:n>0.32?P.m1:P.m3;}
function nearSide(x,y,z,f){return y<0?P.b2:P.mw;}

W.start({
  camera:{pos:[0,EYE,0],target:[0,EYE+600*Math.tan(TH),-600],fov:FOV,near:2,yawSway:0.006,riseSway:0.2},
  fog:{near:320,far:3800},
  shadow:{center:[0,30,-160],r:220},
  water:{y:0,rects:[[-45,-62,45,-2]],deep:0x0d1a14,shallow:0x22332a,refl:1.3,clarity:0.95,steep:0.004,len:2.5,dir:1.6,distort:0.004},
  sun:{az:[1.3,-0.75],tint:[1,0.8,0.52],amt:0.85,boost:1.3,ambient:1.2},
  sky:{zenith:'#4f86cc',zamt:0.6,horizon:'#e2eaef',amt:0.6},
  birds:{kind:'eagle',n:3,center:[20,-260],ringR:70,ringH:150,spreadH:20,scale:1.6},
  clouds:{n:7,y:[950,1250],z:[-2300,-1700],span:3600,size:7,seed:11},
  music:{root:50,scale:[0,2,4,7,9],step:0.9,density:0.3,lead:'pluck',tone:{bright:0.6,decay:0.998},pad:true,padLp:600,nature:['waterfall','wind','birds']},
  loopHour:17.2,
  build:function(B){
    function nearR(x,z){return x>-130&&x<130&&z>-110;}
    B.heightfield({x0:-130,z0:-110,nx:520,nz:216,cell:0.5,step:0.25,mask:function(x,z){return Math.abs(x)<(-z)*1.05+6;},h:hNear,top:nearTop,side:nearSide,floor:-3,shadow:true});
    B.heightfield({x0:-600,z0:-760,nx:600,nz:325,cell:2,step:1,mask:function(x,z){return!nearR(x,z)&&Math.abs(x)<(-z)*1.02+30;},h:hFar,top:farTop,side:farSide,floor:-3,shadow:true});
    var g=B.grid(0.5),r=W.rng(23),i;
    /* slender pines (tiers of short drooping branches round a straight trunk), as in Valley View */
    function pine(G,x,y,z,h,sd){var rr=W.rng(sd),rmax=h*(0.11+rr()*0.03),base=y+h*(0.22+rr()*0.12),cols=[P.pn1,P.pn2,P.pn3];
      G.box(x-0.3,x+0.3,y,y+h,z-0.3,z+0.3,rr()<0.5?P.trunk:P.trunk2);
      for(var yy=base;yy<y+h;yy+=0.5){var t=(yy-base)/(y+h-base),rad=rmax*(1-t)*(0.75+0.25*Math.sin(yy*2.3+sd))+0.4,ph=rr()*6.28;
        G.fill(x-rad,x+rad,yy,yy+0.5,z-rad,z+rad,function(px2,py,pz){var dx=px2-x,dz=pz-z,dd=Math.hypot(dx,dz);if(dd>rad)return -1;var a=Math.atan2(dz,dx);
          return(Math.cos(a*5+ph+yy)>-0.2||dd<rad*0.5)&&W.hash(Math.floor(px2*2),Math.floor(py*2),Math.floor(pz*2))>0.18?cols[(Math.floor(dd*1.5)+Math.floor(yy))%3]:-1;});}}
    /* black oaks: a short trunk and a lumpy crown of several leafy blobs, lighter on top */
    function oak(G,x,y,z,h,w,sd){var rr=W.rng(sd),cols=[P.o5,P.o1,P.o2,P.o3,P.o4],th=h*0.42,nb=5+(rr()*3|0),cy=y+h-w*0.36;
      G.box(x-0.3,x+0.3,y,y+th+1,z-0.3,z+0.3,P.trunk);
      for(var k=0;k<nb;k++){var a=rr()*6.283,d=k?(0.3+rr()*0.4)*w*0.5:0,bx=x+Math.cos(a)*d,bz=z+Math.sin(a)*d*0.6,by=cy-(k?rr()*h*0.2:0),R=w*(k?0.26+rr()*0.12:0.4);
        if(k)G.line(x,y+th*0.8,z,bx,by,bz,0.25,P.trunk);
        (function(cx,cy2,cz,R){G.fill(cx-R,cx+R,cy2-R*0.85,cy2+R*0.85,cz-R,cz+R,function(qx,qy,qz){var dx=(qx-cx)/R,dy=(qy-cy2)/(R*0.85),dz=(qz-cz)/R;
          if(dx*dx+dy*dy+dz*dz>0.8+0.35*W.noise3(qx*0.9,qy*0.9,qz*0.9,sd))return -1;
          return cols[Math.floor(W.clamp(0.5+dy*0.45+(W.hash(Math.floor(qx*2),Math.floor(qy*2),Math.floor(qz*2))-0.5)*0.5,0,0.999)*5)];});})(bx,by,bz,R);}}
    /* the tree line across the meadow, placed in the frame: [photo x, top y, distance] */
    function place(xp,top,D){var al=alAt(rx(xp),0.62);return[Math.sin(al)*D,-Math.cos(al)*D,EYE+eAt(al,top)*D-0.25];}
    for(var xp=-0.2;xp<1.2;xp+=0.012+r()*0.02){var left=xp<0.31,right=xp>0.72,cprob=left?0.75:(right?0.4:0.2);
      if(r()<cprob){var top=(left?0.53:0.565)+r()*0.04,q=place(xp,top,98+r()*26);pine(g,q[0],0,q[1],q[2],Math.floor(xp*1000)+7);}}
    for(xp=-0.2;xp<1.2;xp+=0.028+r()*0.025){var top2=0.592+r()*0.036,q2=place(xp,top2,78+r()*16);
      if(Math.abs(xp-0.55)<0.02){q2=place(0.55,0.592,76);}
      oak(g,q2[0],0,q2[1],q2[2],6+r()*3.5,Math.floor(xp*1000)+3);}
    /* the tall pine at the right edge of the frame */
    var rt=at(0.985,0.62,47);pine(g,rt[0],0,rt[2],EYE+eAt(alAt(0.985,0.05),0.05)*47-0.25,991);
    /* the bough hanging into the top-left corner, needle tufts along drooping branches */
    var tg=B.grid(0.125),nr=W.rng(77);
    function bough(pts,D,sd){var ws=pts.map(function(p){return at(p[0],p[1],D);}),rr=W.rng(sd);
      for(var k=0;k<ws.length-1;k++){var a=ws[k],b=ws[k+1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);tg.line(a[0],a[1],a[2],b[0],b[1],b[2],0.09,P.trunk2);
        for(var u=0;u<L;u+=0.22){var f=u/L,cx=a[0]+(b[0]-a[0])*f,cy=a[1]+(b[1]-a[1])*f,cz=a[2]+(b[2]-a[2])*f;
          for(var n=0;n<5;n++){var an=rr()*6.283,ln=0.35+rr()*0.55,dy=-0.25-rr()*0.6;tg.line(cx,cy,cz,cx+Math.cos(an)*ln*0.7,cy+dy*ln,cz+Math.sin(an)*ln*0.7,0.05,[P.n1,P.n2,P.n3][(rr()*3)|0]);}}}}
    var tk=at(-0.06,0.3,14);tg.box(tk[0]-0.5,tk[0]+0.5,0,16,tk[2]-0.5,tk[2]+0.5,P.trunk2);
    bough([[-0.06,0.055],[0.03,0.035],[0.1,0.045],[0.16,0.07],[0.2,0.1]],13,5);
    bough([[-0.06,0.14],[0.02,0.15],[0.07,0.18],[0.1,0.22]],13.5,6);
    bough([[-0.06,0.27],[0.0,0.28],[0.05,0.31],[0.08,0.35]],14,7);
    bough([[-0.06,0.38],[0.02,0.4],[0.05,0.44]],14,8);
  },
  extras:function(E){var T=E.T,Mt=new T.Matrix4();
    /* find the wall's face at a point of the photo: walk up the column until it reaches that height on screen */
    function face(xp,yp){var al=alAt(rx(xp),yp),j=colOf(Math.sin(al)*300,-Math.cos(al)*300),best=null;
      for(var s=0;s<NS-1;s+=0.5){var r=RB[j]+s,Y=colH(j,r),y=scr(al,(Y-EYE)/r)[1];if(y<=yp){best={al:al,r:r,Y:Y};break;}}return best;}
    /* a ribbon of falling water down a face that leans back by 'run' per unit of height */
    function fall(al,r0,Ybot,Ytop,run,wd,off){var nh=new T.Vector3(-Math.sin(al),0,Math.cos(al)),u=new T.Vector3(0,1,0).addScaledVector(nh,-run).normalize(),n=nh.clone().add(new T.Vector3(0,run,0)).normalize(),xa=new T.Vector3().crossVectors(u,n);
      var mid=(Ytop+Ybot)/2,m=E.waterfall({x:0,z:0,top:Ytop,bottom:Ybot,width:wd});Mt.makeBasis(xa,u,n);m.quaternion.setFromRotationMatrix(Mt);m.scale.y=Math.hypot(1,run);
      var rb=r0-Ybot*run;m.position.set(Math.sin(al)*rb,0,-Math.cos(al)*rb).addScaledVector(nh,-mid*run+off).setY(mid);return m;}
    var ut=face(0.604,0.292),ub=face(0.598,0.44),UR=0.0;
    if(ut&&ub){UR=(ut.r-ub.r)/Math.max(1,ut.Y-ub.Y);fall(ut.al,ub.r,ub.Y-6,ut.Y,UR,10,2.5);fall(ub.al,ub.r,ub.Y-8,ub.Y+(ut.Y-ub.Y)*0.45,UR,16,3);}
    var lt=face(0.44,0.556),lb=face(0.44,0.62);
    if(lt&&lb){fall(lt.al,lb.r,lb.Y-2,lt.Y,(lt.r-lb.r)/Math.max(1,lt.Y-lb.Y),5,2);}
    /* the mist rising from the Upper Fall's alcove and drifting west over the slope between the falls */
    var NM=90,mist=E.points(NM,{size:30,color:0xffffff,opacity:0.14,soft:true}),mb=ub||{al:0.1,r:290,Y:100};
    var mx=Math.sin(mb.al)*(mb.r-8),mz=-Math.cos(mb.al)*(mb.r-8),lw=lt||{al:0,r:240,Y:30};
    return function(env){var a=mist.pos;for(var k=0;k<NM;k++){var t=((env.tt/9+k/NM)%1+1)%1,h1=W.hash(k,1,1),h2=W.hash(k,2,1),h3=W.hash(k,3,1);
      a[k*3]=mx-t*(30+h1*40);a[k*3+1]=mb.Y-6+t*(8+h2*14)-t*t*(18+h3*10);a[k*3+2]=mz+t*(14+h3*20);}mist.done();};}
});
})();
