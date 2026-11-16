/* Yosemite from Tunnel View (the user's photograph): the classic panorama from the west end of the valley, the eye well
   above the forest. Measured in the photo (16:9 crop, x from the left, y from the top): a forested granite shoulder
   falling from the top-left corner to the middle; El Capitan's lit south-west face from 0.2, its prow at 0.385 between
   0.2 and 0.55, the snowy summit plateau at 0.13 to 0.2; Half Dome small at (0.545, 0.40) under the snowy high country;
   Cathedral Rocks from 0.75 to the right edge with tops at 0.2, Bridalveil Fall at 0.76 from 0.48 to 0.63; forest over the
   whole valley floor and the foreground, and one tall pine close on the right, 0.8 to 0.93, rising to 0.36.
   Those heights and bearings fit a 35 degree lens with eye level at 0.59 of the frame height, the eye 40 units up
   (1 unit about 4 m): El Capitan's prow 800 away and 100 left of the axis, Bridalveil Fall 640 away and 185 right,
   Half Dome 3100 away. The cliffs are the Valley View scene's, moved to those places. */
(function(){
var W=Wonder;
var P=W.pal({
  g1:[0xcfc9bb,0.05],g2:[0xbdb6a6,0.05],g3:[0xe0dbcf,0.04],gD:[0x8d877b,0.06],gW:[0xa89e8a,0.05],
  f1:[0x1d3923,0.1],f2:[0x274628,0.1],f3:[0x325431,0.1],f4:[0x3e6337,0.1],f5:[0x4d7140,0.09],
  m1:[0xbba95c,0.08],m2:[0xa69852,0.08],m3:[0x8f9a4a,0.08],gr:[0x6f8a3e,0.09],gr2:[0x93a24c,0.08],
  r1:[0x9a9284,0.08],r2:[0x7f786c,0.08],r3:[0xb4ac9c,0.07],r4:[0x6a645a,0.08],w1:[0x4f4a42,0.08],w2:[0x625b50,0.08],w3:[0x3e3a34,0.08],pn1:[0x1b3322,0.1],pn2:[0x23402a,0.1],pn3:[0x2d4d31,0.1],
  b1:[0x6e5a3e,0.08],b2:[0x8a7450,0.08],b3:[0x5a4a34,0.08],
  s1:[0xf0f3f6,0.03],s2:[0xdde4ea,0.03],trunk:[0x4a3a28,0.06],trunk2:[0x6a4a30,0.06]});
var NX=-82,NZ=-428,FX=-0.94,FZ=0.34,IX=-0.34,IZ=-0.94;     /* El Capitan: its prow, the direction along its south face, the direction into the rock */
function elcap(x,z){var dx=x-NX,dz=z-NZ,u=dx*FX+dz*FZ,v=dx*IX+dz*IZ;
  u+=10*(W.noise(v*0.012,3,3)-0.5);v+=16*(W.noise(u*0.011,5,5)-0.5)+6*(W.noise(u*0.05,2,7)-0.5);
  var d=Math.min(u,v),top=210+18*W.sm(0,260,v)-40*Math.pow(1-W.sm(0,130,u),2)+8*(W.fbm(x*0.01,z*0.01,3,4)-0.5);
  if(d<=0)return Math.max(0,32+d*0.85)*(0.7+0.3*W.noise(x*0.05,z*0.05,6));     /* the talus apron at the foot */
  return Math.max(top*(0.86*W.sm(0,11,d)+0.14*W.sm(0,110,d)),32*(1-Math.min(1,d/40)));}
function cathedral(x,z){var a=(x-62)-0.3*(-370-z),b=(-345-z)-0.2*(x-62);
  a+=9*(W.noise(z*0.013,8,8)-0.5);b+=12*(W.noise(x*0.012,9,9)-0.5);var d=Math.min(a,b);
  var top=124+14*(W.fbm(x*0.012,z*0.012,3,6)-0.5)+30*Math.exp(-Math.pow((x-122)/30,2)-Math.pow((z+410)/44,2))+46*Math.exp(-Math.pow((x-205)/36,2)-Math.pow((z+440)/54,2))
    -26*Math.exp(-Math.pow((z+502)/22,2))*W.sm(70,100,x)*(1-W.sm(150,200,x));                                      /* the notch Bridalveil Creek falls from */
  if(d<=0)return Math.max(0,28+d*0.8)*(0.7+0.3*W.noise(x*0.05,z*0.05,7));
  return Math.max(top*(0.7*W.sm(0,10,d)+0.3*W.sm(0,80,d)),28*(1-Math.min(1,d/36)));}
function farWalls(x,z){if(z>-560)return 0;var zc=-z-560,xc=40*Math.sin(z*0.0011),w=230-0.035*zc,e=Math.abs(x-xc)-w;if(e<=0)return 0;
  return Math.min(e*2.6,(170+0.05*zc)*(0.85+0.3*W.fbm(x*0.005,z*0.005,3,12)))+(W.ridge(x*0.01,z*0.01,3,15)-0.4)*30*W.sm(20,120,e);}
function halfDome(x,z){var dz=z+2750;if(dz>-6)return 0;var r=Math.hypot(x-60,dz*1.15);if(r>190)return 0;return 30+380*Math.sqrt(Math.max(0,1-Math.pow(r/180,2)));}
function peaks(x,z){if(z>-3000)return 0;return 260+(320+120*W.sm(-3000,-4200,z))*Math.pow(W.ridge(x*0.0016+2,z*0.0016,4,21),1.15)*W.sm(-3000,-3500,z);}

var EYE=40,FOV=35,FF=0.5/Math.tan(FOV*Math.PI/360),YE=0.59;
/* the cliffs of the Valley View scene, moved to where this photo puts them */
/* beyond El Capitan the valley closes in between forested walls and climbs to the snowy high country, which hides all but
   the top of Half Dome (kept at its height but narrowed to its size in the photo) */
function upValley(x,z){if(z>-900)return 0;var zc=-z-900,e=Math.abs(x-45-30*Math.sin(z*0.0013))-(175-0.03*zc);
  var wall=e<=0?0:Math.min(e*0.95,(190+0.04*zc)*(0.8+0.4*W.fbm(x*0.004,z*0.004,3,12)))+(W.ridge(x*0.008,z*0.008,3,15)-0.4)*26*W.sm(10,90,e);
  var back=W.sm(-1500,-2600,z)*(215+90*(W.ridge(x*0.0022+1,z*0.0022,3,17)-0.5));
  return Math.max(wall,back);}
function rock(x,z){return Math.max(elcap(x+20,z+372)*1.22,cathedral(x-95,z+168)*1.1,upValley(x,z),halfDome((x-155)*1.45+60,(z+3100)*1.45-2750)*0.93,peaks(x,z+350)*(1-0.6*Math.exp(-Math.pow((x-170)/380,2))));}
function pl(a,x){if(x<=a[0][0])return a[0][1];for(var i=1;i<a.length;i++)if(x<=a[i][0]){var p=a[i-1],q=a[i];return p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0]);}return a[a.length-1][1];}
/* the granite shoulder on the left: a crest running away from the camera towards the foot of El Capitan, its line and
   height taken from the photo's skyline, falling steeply to the valley on the right and rising on to the left */
var CX=[[40,-30],[-60,-48],[-120,-68],[-300,-102],[-500,-88],[-640,-70],[-760,-66]],CH=[[40,46],[-60,54],[-120,70],[-300,86],[-500,70],[-640,52],[-760,24]];
function shoulder(x,z){if(z<-800)return 0;var xc=pl(CX.slice().reverse().map(function(p){return[p[0],p[1]];}),z),hc=pl(CH.slice().reverse().map(function(p){return[p[0],p[1]];}),z);
  hc*=0.9+0.2*W.fbm(z*0.012,x*0.012,3,31);var d=x-xc+8*(W.noise(z*0.03,x*0.03,32)-0.5);
  return d>0?Math.max(0,hc-d*(1.25+0.5*W.noise(z*0.02,4,33))):hc+Math.min(32,-d*0.3);}
/* the slope the viewpoint stands on, dropping away to the valley floor in front, and the right-hand wall below Cathedral Rocks */
function foreground(x,z){var d=Math.hypot(x*0.7,z);return Math.max(0,(EYE-7)-Math.max(0,d-8)*0.36+4*(W.fbm(x*0.03,z*0.03,3,34)-0.5)*W.sm(10,40,d));}
function rightWall(x,z){if(z<-560)return 0;var e=x-(0.5*(-z)+70);return e<=0?0:Math.min(e*0.9,130)*(0.85+0.3*W.fbm(x*0.01,z*0.01,3,35));}
var MH=new Map();
function key(x,z){return Math.round(x*4)*400009+Math.round(z*4);}
function H(x,z){var k=key(x,z),v=MH.get(k);if(v!==undefined)return v;
  v=Math.max(0.6+0.5*W.fbm(x*0.02,z*0.02,3,1),rock(x,z),shoulder(x,z),foreground(x,z),rightWall(x,z));MH.set(k,v);return v;}
var DX=[1,-1,0,0],DZ=[0,0,1,-1];
function granite(x,y,z){var s=W.noise((x+z)*0.07,y*0.005,4)*0.6+W.noise((x-z)*0.21,y*0.012,9)*0.4;if(s>0.64)return P.gD;if(s<0.3)return P.gW;
  var h=W.hash(Math.floor(x/2),Math.floor(y/3),Math.floor(z/2));return h>0.66?P.g3:(h>0.33?P.g1:P.g2);}
function forest(x,z){var n=W.noise(x*0.09,z*0.09,4)*0.6+W.noise(x*0.3,z*0.3,8)*0.4;return n>0.66?P.f5:n>0.54?P.f4:n>0.42?P.f3:n>0.3?P.f2:P.f1;}
function slopeAt(x,z,c){return(H(x,z)-Math.min(H(x+c,z),H(x-c,z),H(x,z+c),H(x,z-c)))/c;}
function isRock(x,z){return rock(x,z)>Math.max(shoulder(x,z),foreground(x,z),rightWall(x,z),1);}
function snowy(x,y,z){if(z<-1500)return y>105+60*W.noise(x*0.006,z*0.006,41);if(y>232)return W.noise(x*0.05,z*0.05,45)>0.25;            /* the high country behind Half Dome */
  return y>118+20*W.noise(x*0.02,z*0.02,42)&&W.noise(x*0.035,z*0.035,43)>0.42;}            /* a dusting on the rims */
/* bare granite slabs showing through the trees on the left shoulder, more of them higher up */
function slab(x,y,z){var sh=shoulder(x,z);if(sh<10||sh<y-7||z<-800)return false;
  return W.noise(x*0.03+y*0.02,z*0.045,44)*0.65+W.noise(x*0.13,z*0.13+y*0.1,46)*0.35>0.56-0.1*W.sm(30,90,y);}
function mkTop(cell){return function(x,z,y){
  var dr=slopeAt(x,z,cell);
  if(isRock(x,z)){if(dr<1.3&&snowy(x,y,z))return W.hash(x,1,z)>0.5?P.s1:P.s2;
    if(dr>1.6||(y>120&&W.noise(x*0.03,z*0.03,7)>0.62))return granite(x,y,z);return forest(x,z);}
  if(slab(x,y,z))return granite(x,y,z);   /* slabs showing through the trees on the shoulder */
  return forest(x,z);};}
function mkSide(cell){return function(x,y,z,f){var dr=(H(x,z)-H(x+DX[f]*cell,z+DZ[f]*cell))/cell;
  if(dr>1.2&&y>8&&(isRock(x,z)||dr>2.6))return granite(x,y,z);if(slab(x,y,z))return granite(x,y,z);return W.hash(Math.floor(x),Math.floor(y),Math.floor(z))>0.5?P.f1:P.f2;};}
/* the forest canopy: bumps of two sizes over everything that is not bare rock or snow */
function hBump(x,z){var h=H(x,z);if(h>150)return h;var dr=Math.abs(H(x+3,z)-H(x-3,z))+Math.abs(H(x,z+3)-H(x,z-3));if(dr>12)return h;
  return h+(W.hash(Math.floor(x/3),2,Math.floor(z/3))>0.45?3:1)+(W.hash(Math.floor(x/3),7,Math.floor(z/3))>0.8?2:0);}

W.start({
  camera:{pos:[0,EYE,0],target:[0,EYE+1000*(YE-0.5)/FF,-1000],fov:FOV,near:2,far:9000,yawSway:0.004,riseSway:0.3},
  fog:{near:500,far:5600},
  shadow:{center:[0,30,-90],r:170},
  sun:{az:[1.25,-0.55],tint:[1,0.8,0.52],amt:0.85,boost:1.3,ambient:1.2},
  sky:{zenith:'#2a6ac4',zamt:0.75,horizon:'#d5e3ee',amt:0.5},
  birds:{kind:'eagle',n:3,center:[20,-420],ringR:110,ringH:120,spreadH:25,scale:2.2},
  clouds:{n:16,y:[520,760],z:[-4200,-1500],span:5200,size:9,seed:5},
  music:{root:50,scale:[0,2,4,7,9],step:0.9,density:0.3,lead:'pluck',tone:{bright:0.6,decay:0.998},pad:true,padLp:600,nature:['wind','birds']},
  loopHour:17.2,
  build:function(B){
    function nearR(x,z){return x>-150&&x<150&&z>-300&&z<40;}
    function midR(x,z){return x>-900&&x<900&&z>-1500&&z<40;}
    function farR(x,z){return x>-1800&&x<1800&&z>-3400&&z<40;}
    function view(x,z,m){return Math.abs(x)<(20-z)*0.64+m;}
    B.heightfield({x0:-150,z0:-300,nx:300,nz:340,cell:1,step:0.5,mask:function(x,z){return view(x,z,14);},h:hBump,top:mkTop(1),side:mkSide(1),floor:-3,shadow:true});
    B.heightfield({x0:-900,z0:-1500,nx:450,nz:385,cell:4,step:2,mask:function(x,z){return!nearR(x,z)&&view(x,z,60);},h:hBump,top:mkTop(4),side:mkSide(4),floor:-3,shadow:true});
    B.heightfield({x0:-1800,z0:-3400,nx:450,nz:430,cell:8,step:4,mask:function(x,z){return!midR(x,z)&&view(x,z,120);},h:H,top:mkTop(8),side:mkSide(8),floor:-3});
    B.heightfield({x0:-5400,z0:-7400,nx:540,nz:372,cell:20,step:5,mask:function(x,z){return!farR(x,z)&&view(x,z,300);},h:H,top:mkTop(20),side:mkSide(20),floor:-3});
    var g=B.grid(0.5),fg=B.grid(0.25),r=W.rng(23),i;
    function pine(G,x,y,z,h,sd){var rr=W.rng(sd),rmax=h*(0.11+rr()*0.03),base=y+h*(0.22+rr()*0.12),cols=[P.pn1,P.pn2,P.pn3];
      G.box(x-0.3,x+0.3,y,y+h,z-0.3,z+0.3,rr()<0.5?P.trunk:P.trunk2);
      for(var yy=base;yy<y+h;yy+=0.5){var t=(yy-base)/(y+h-base),rad=rmax*(1-t)*(0.75+0.25*Math.sin(yy*2.3+sd))+0.4,ph=rr()*6.28;
        G.fill(x-rad,x+rad,yy,yy+0.5,z-rad,z+rad,function(px,py,pz){var dx=px-x,dz=pz-z,dd=Math.hypot(dx,dz);if(dd>rad)return -1;var a=Math.atan2(dz,dx);
          return(Math.cos(a*5+ph+yy)>-0.2||dd<rad*0.5)&&W.hash(Math.floor(px*2),Math.floor(py*2),Math.floor(pz*2))>0.18?cols[(Math.floor(dd*1.5)+Math.floor(yy))%3]:-1;});}}
    /* conifers standing out of the canopy on the slope below the viewpoint, thinning with distance */
    for(i=0;i<520;i++){var d=27+Math.pow(r(),1.6)*230,a=(r()-0.5)*1.3,tx=Math.sin(a)*d,tz=-Math.cos(a)*d,th=H(tx,tz);if(shoulder(tx,tz)>th-1&&W.noise(tx*0.05,tz*0.05,44)>0.6)continue;
      if(Math.abs(tx-13)<7&&tz>-45)continue;var hh=Math.min(7+r()*8,EYE-0.05*d-th-1);if(hh<4)continue;var G=d<60?fg:g;pine(G,tx,th-0.5,tz,hh,i*11+3);G.box(tx-0.3,tx+0.3,th+hh-2.5,th+hh,tz-0.3,tz+0.3,P.pn2);}
    /* the tall pine close on the right */
    pine(fg,12.5,H(12.5,-30)-2,-30,EYE+((YE-0.345)/FF)*30-(H(12.5,-30)-2),991);
  },
  extras:function(E){var T=E.T,Mt=new T.Matrix4();
    /* Bridalveil Fall: a ribbon down the face of Cathedral Rocks below the notch, with spray at its foot */
    function fall(bx,bz,nx,nz,run,top,bot,wd){var mid=(top+bot)/2,nh=new T.Vector3(nx,0,nz).normalize(),u=new T.Vector3(0,1,0).addScaledVector(nh,-run).normalize(),n=nh.clone().add(new T.Vector3(0,run,0)).normalize(),xa=new T.Vector3().crossVectors(u,n);
      var m=E.waterfall({x:0,z:0,top:top,bottom:bot,width:wd});Mt.makeBasis(xa,u,n);m.quaternion.setFromRotationMatrix(Mt);m.scale.y=Math.hypot(1,run);m.position.set(bx,0,bz).addScaledVector(nh,-mid*run+2).setY(mid);return m;}
    var FZ0=-472-168,FX0=50+0.3*(-340+472)+95;fall(FX0,FZ0,-1,0.3,0.06,104,18,9);
    var mist=E.points(50,{size:12,color:0xffffff,opacity:0.18,soft:true});
    return function(env){var a=mist.pos;for(var j=0;j<50;j++){var t=((env.tt/7+j/50)%1+1)%1;a[j*3]=FX0-4-t*(6+W.hash(j,1,1)*10);a[j*3+1]=18+t*(10+W.hash(j,2,1)*16);a[j*3+2]=FZ0+(W.hash(j,3,1)-0.5)*16*t+2;}mist.done();};}
});
})();
