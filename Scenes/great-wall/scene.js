/* Great Wall of China at Jinshanling, rebuilt in 0.4.3 from the Wikipedia lead photograph (the aerial view from a
   watchtower). Positions were measured in the photo (fractions of the frame, cropped to 16:9) and turned into world units
   with a pinhole camera: eye at the origin, pitched 10 degrees down, 50 degree lens, 1 unit about 2 m.
     watchtower with visitors (0.76, 0.71)            -> (34.5, -31, -80)
     stairway straight up the ridge to (0.745, 0.345) -> (56.8, -4.3, -140), then along the summit to (87, 1, -150)
     wall leaving the frame bottom right (1.0, 0.96)  -> (28, -22, -34)
     wall on the saddle behind (0.44..0.66, 0.42..0.46) -> from (69, -34, -260) to (-30, -31, -300), ruined tower at its end
     the S-curve on the far left hill, towers at (0.175, 0.42) and (0.115, 0.58) -> (-178, -32, -330), (-184, -75, -290)
     far blue range across the frame at 0.18        -> a crest about 230 above the eye, 2000 away
   The wall is a ribbon 3 wide with crenellated parapets and steps, in 1/4-unit blocks near the camera; the ground is a
   ridge that always runs under it, covered in summer scrub with patches of bare earth. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), at Jinshanling (40.7 N), from what the wall is known for through the year:
     spring: pale new green on the slopes, wild apricot in blossom here and there (pink and white), a hazy sky
     summer: as before (the reference photo): the slopes in deep summer green
     autumn: the smoke trees and maples on the ridges red and orange among gold and olive, a clear hard blue sky
     winter: bare brown-grey scrub, patchy snow on the slopes and snow along the walkway, a cold pale sky, fewer birds */
var S=W.season(40.68,117.24),WIN=S==='winter',SPR=S==='spring',AUT=S==='autumn';
var DEF={
  wall:[0xb7a88f,0.05],wall2:[0xa5967e,0.05],wall3:[0xc4b69d,0.05],walk:[0xaea28d,0.04],cap:[0xcabda5,0.04],dark:[0x2e2a26,0.04],
  s1:[0x2c5629,0.11],s2:[0x39692e,0.11],s3:[0x487c35,0.1],s4:[0x5a8f3d,0.1],s5:[0x6ea247,0.09],earth:[0xa3935f,0.07],earth2:[0x8e8054,0.07],trunk:[0x4a3a28,0.06],
  h1:[0x3d6a48,0.07],h2:[0x335c42,0.07],h3:[0x487852,0.07],m1:[0x1a2b42,0.05],m2:[0x142338,0.05],
  p1:[0xd94a3a,0.02],p2:[0x3a6fd0,0.02],p3:[0xf0e9da,0.02],p4:[0xe0b030,0.02],
  sn1:[0xf0f3f6,0.03],sn2:[0xdde3e9,0.03],sn3:[0xc6cfd9,0.04],bl1:[0xf0c4d0,0.05],bl2:[0xf7e6ea,0.04],bl3:[0xe0a2b8,0.05],twig:[0x6a5646,0.07]};
var SEAS={
  s1:{spring:0x416f30,autumn:0x4b5530,winter:0x584c42},s2:{spring:0x538436,autumn:0x7e3825,winter:0x66594c},s3:{spring:0x6b9c40,autumn:0xa85230,winter:0x756656},
  s4:{spring:0x86b24c,autumn:0xbf7e36,winter:0x847460},s5:{spring:0xa0c65c,autumn:0xae9a52,winter:0x92826a},
  earth:{winter:0x9a8c6e},earth2:{winter:0x857862},
  h1:{spring:0x52845a,autumn:0x7a6440,winter:0x7a746a},h2:{spring:0x46744e,autumn:0x6a5638,winter:0x6c665e},h3:{spring:0x5e9264,autumn:0x8c7448,winter:0x888276},
  m1:{winter:0x2a3a52},m2:{winter:0x223248}};
Object.keys(SEAS).forEach(function(k){var v=SEAS[k][S];if(v!=null)DEF[k][0]=v;});
var P=W.pal(DEF);
function snowy(x,z){var h=W.hash(Math.floor(x*0.8),4,Math.floor(z*0.8));return h>0.75?P.sn2:(h>0.2?P.sn1:P.sn3);}
/* winter snow lies in drifts: on the open hills, and in patches on the scrub (none on the far blue range) */
function snowAt(x,z){return W.noise(x*0.035,z*0.035,41)*0.7+W.noise(x*0.2,z*0.2,42)*0.3>0.47;}
/* the wall: waypoints [x, walkway height, z], joined by a Catmull-Rom spline */
var WP=[[22,-14,-14],[28,-22,-34],[27.8,-27,-46.6],[34.5,-31,-80],[56.8,-4.3,-140],[87,1,-150],[100,-12,-190],[92,-28,-235],[69,-34,-260],[23,-36,-280],[-30,-31,-300],
  [-62,-40,-318],[-95,-70,-300],[-111,-87,-290],[-167,-96,-265],[-190,-89,-280],[-184,-75,-290],[-164,-63,-300],[-178,-32,-330],[-230,-25,-385],[-300,-40,-470],[-380,-30,-600],
  [-300,-20,-760],[-120,-35,-900],[60,-10,-1000],[250,-5,-1150],[330,20,-1400]];
function cr(a,b,c,d,t){var t2=t*t,t3=t2*t;return 0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);}
var PX=[],PY=[],PZ=[],PS=[],IW=[];
(function(){var s=0;for(var i=0;i<WP.length-1;i++){var a=WP[Math.max(0,i-1)],b=WP[i],c=WP[i+1],d=WP[Math.min(WP.length-1,i+2)],n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2])/0.125);IW.push(PX.length);
    for(var k=0;k<n;k++){var t=k/n,x=cr(a[0],b[0],c[0],d[0],t),y=cr(a[1],b[1],c[1],d[1],t),z=cr(a[2],b[2],c[2],d[2],t);
      if(PX.length)s+=Math.hypot(x-PX[PX.length-1],z-PZ[PZ.length-1]);PX.push(x);PY.push(y);PZ.push(z);PS.push(s);}}
  IW.push(PX.length-1);})();
/* ridge samples for the ground: every 3 units along the wall, plus two spurs without a wall */
var RX=[],RY=[],RZ=[];
(function(){for(var i=0;i<PX.length;i+=24){RX.push(PX[i]);RY.push(PY[i]-3.4);RZ.push(PZ[i]);}
  [[[56.8,-8,-140],[30,-22,-150],[0,-42,-165],[-40,-64,-185],[-80,-84,-215]],[[34.5,-36,-80],[15,-50,-78],[-10,-66,-70],[-35,-82,-55]]].forEach(function(sp){
    for(var k=0;k<sp.length-1;k++)for(var t=0;t<1;t+=0.12){RX.push(W.lerp(sp[k][0],sp[k+1][0],t));RY.push(W.lerp(sp[k][1],sp[k+1][1],t));RZ.push(W.lerp(sp[k][2],sp[k+1][2],t));}});})();
var MH=new Map(),MD=new Map();
W.afterBuild(function(){MH.clear();MD.clear();});   /* build-time caches, not needed once the scene is built */
function key(x,z){return Math.round(x*4)*400009+Math.round(z*4);}
function H(x,z){var k=key(x,z),v=MH.get(k);if(v!==undefined)return v;
  var base=-122+58*Math.pow(W.ridge(x*0.006+1,z*0.006,3,4),1.1)+14*W.fbm(x*0.02,z*0.02,3,9),best=-1e9,bd=1e9,capW=1e9,capO=1e9;
  if(x>-520&&x<480&&z>-1500){var wob=1+0.4*(W.noise(x*0.03,z*0.03,6)-0.5);
    for(var i=0;i<RX.length;i++){var dx=x-RX[i],dz=z-RZ[i],d=Math.sqrt(dx*dx+dz*dz),h=RY[i]-(d<1.8?0:(d<4?(d-1.8)*0.3:0.66+(d-4)*0.8*wob));if(h>best){best=h;bd=d;}
      var c1=RY[i]+(d>1.6?(d-1.6)*1.6:0),c2=RY[i]+(d>5?(d-5)*0.55:0);if(c1<capW)capW=c1;if(c2<capO)capO=c2;}
    best-=13*W.ridge(x*0.021,z*0.021,2,7)*W.sm(8,80,bd)+(W.fbm(x*0.06,z*0.06,3,5)-0.5)*7*W.sm(4,40,bd);}
  /* layered ranges beyond: rolling hills, then the dark blue range on the horizon */
  var far=-98+(80+70*W.sm(600,1400,-z))*Math.pow(W.ridge(x*0.0035+7,z*0.0035,4,21),1.1)*W.sm(380,640,Math.hypot(x,z+150));
  if(z<-1350)far=Math.max(far,-70+345*Math.pow(W.ridge(x*0.0013+2,z*0.0013,4,33),0.85)*W.sm(1350,1900,-z));
  /* The wall used to sink into the ground and come out again all along its length: the open hills are shaped separately
     from the ridge under the wall, and where the wall drops faster than the ridge's own slope, the ridge of a higher
     stretch buried a lower one. So every stretch of wall now limits the ground around it: none of it may stand above
     the ridge that stretch rests on, rising again only with distance (gently for the open hills, steeply for the ridge). */
  var open=Math.min(Math.max(base,far),capO);
  v=Math.min(Math.max(best,open),capW);MH.set(k,v);MD.set(k,bd);return v;}
function wallDist(x,z){H(x,z);return MD.get(key(x,z));}
/* true distance across the ground to the wall itself (wallDist above is the distance to the ridge sample that set the
   height, which on the steep stairway can be a different ridge, so it let bushes grow on the walkway) */
var PG=new Map();
W.afterBuild(function(){PG.clear();});
(function(){for(var i=0;i<PX.length;i+=2){var k=Math.floor(PX[i]/4)*100003+Math.floor(PZ[i]/4),a=PG.get(k);if(!a)PG.set(k,a=[]);a.push(i);}})();
function pathDist(x,z){var cx=Math.floor(x/4),cz=Math.floor(z/4),best=1e9;
  for(var dx=-2;dx<=2;dx++)for(var dz=-2;dz<=2;dz++){var a=PG.get((cx+dx)*100003+cz+dz);if(!a)continue;
    for(var j=0;j<a.length;j++){var i=a[j],d=Math.hypot(x-PX[i],z-PZ[i]);if(d<best)best=d;}}
  return best;}
function scrub(x,z){var e=W.noise(x*0.05+3,z*0.05,14);if(e>0.75&&W.noise(x*0.37,z*0.37,2)>0.38&&wallDist(x,z)<110)return e>0.81?P.earth:P.earth2;
  var n=W.noise(x*0.09,z*0.09,3)*0.55+W.noise(x*0.33,z*0.33,8)*0.45-0.22*W.sm(-80,-108,H(x,z));return n>0.66?P.s5:n>0.55?P.s4:n>0.44?P.s3:n>0.33?P.s2:P.s1;}
function topC(x,z,y){var c=topPlain(x,z,y);if(WIN&&c!==P.m1&&c!==P.m2&&snowAt(x,z))return snowy(x,z);return c;}
function topPlain(x,z,y){if(z<-1350&&y>-40)return W.noise(x*0.01,z*0.01,4)>0.5?P.m1:P.m2;
  if(Math.hypot(x,z+150)>420){var n=W.noise(x*0.012,z*0.012,6);return n>0.62?P.h3:(n>0.38?P.h1:P.h2);}return scrub(x,z);}
function sideC(x,y,z){if(z<-1350&&y>-40)return P.m2;if(Math.hypot(x,z+150)>420)return P.h2;var c=scrub(x,z);return c===P.s5?P.s4:c===P.s4?P.s3:c===P.s3?P.s2:c===P.s2?P.s1:c===P.earth?P.earth2:c;}

function by(o){return o[S]!==undefined?o[S]:o.summer;}
W.start({
  camera:{pos:[0,0,0],target:[0,-17.6,-100],fov:50,yawSway:0.008,riseSway:0.5},
  fog:by({summer:{near:260,far:3400},spring:{near:220,far:2700},autumn:{near:320,far:4200},winter:{near:240,far:3100}}),
  shadow:{center:[40,-25,-95],r:125},
  sun:by({summer:{az:[1.1,-0.9],tint:[1,0.9,0.76],amt:0.5,boost:1.2,ambient:1.3},spring:{az:[1.1,-0.9],tint:[1,0.88,0.72],amt:0.5,boost:1.1,ambient:1.35},
    autumn:{az:[1.1,-0.9],tint:[1,0.82,0.6],amt:0.6,boost:1.3,ambient:1.25},winter:{az:[1.1,-0.9],tint:[1,0.88,0.74],amt:0.55,boost:1.15,ambient:1.35}}),
  sky:by({summer:{zenith:'#5f81ad',zamt:0.6,horizon:'#dfe7ec',amt:0.6},spring:{zenith:'#7891b0',zamt:0.6,horizon:'#e6e2d6',amt:0.65},
    autumn:{zenith:'#3c6db6',zamt:0.7,horizon:'#e0e6ea',amt:0.55},winter:{zenith:'#7f98b8',zamt:0.65,horizon:'#e8ecef',amt:0.6}}),
  birds:{kind:'eagle',n:WIN?2:5,center:[50,-120],ringR:60,ringH:20,spreadH:9,scale:0.9},
  clouds:{n:by({summer:38,spring:30,autumn:18,winter:24}),y:[250,500],z:[-2700,-800],span:4600,size:4.8,seed:9},
  music:{root:62,scale:[0,2,4,7,9],step:0.65,density:WIN?0.32:0.4,lead:'pluck',tone:{bright:0.7,decay:0.996},pad:true,padLp:600,nature:WIN?['wind']:['wind','birds']},
  loopHour:15.5,
  build:function(B){
    function nearR(x,z){return x>-150&&x<140&&z>-200&&z<10;}
    function near2R(x,z){return x>-230&&x<230&&z>-350&&z<10;}
    function midR(x,z){return x>-430&&x<410&&z>-650&&z<10;}
    /* The ground is drawn in four layers of ever larger blocks. A large block takes one height for its whole area, so on a
       slope it used to swallow the lower end of the wall crossing it, and where its top met the walkway exactly the two
       flickered. Each layer therefore looks up the lowest walkway over or beside each block and stays CLEAR below it. */
    var CLEAR=2.2;
    function layer(o){var M=new Map(),R=1.5+o.cell*0.75,st=Math.max(1,Math.round(o.cell*2));
      for(var i=0;i<PX.length;i+=st)for(var dx=-R;dx<=R+1e-6;dx+=o.cell/2)for(var dz=-R;dz<=R+1e-6;dz+=o.cell/2){
        var k=Math.floor((PX[i]+dx-o.x0)/o.cell)*100003+Math.floor((PZ[i]+dz-o.z0)/o.cell),m=M.get(k);if(m===undefined||PY[i]<m)M.set(k,PY[i]);}
      var base=o.h;o.h=function(x,z){var h=base(x,z),m=M.get(Math.floor((x-o.x0)/o.cell)*100003+Math.floor((z-o.z0)/o.cell));
        return m===undefined?h:Math.min(h,Math.floor((m-CLEAR)/o.step)*o.step);};
      o.top=topC;o.side=sideC;o.floor=-140;B.heightfield(o);return o;}
    var L1=layer({x0:-150,z0:-200,nx:290,nz:210,cell:1,step:0.5,h:function(x,z){var h=H(x,z);return pathDist(x,z)>2.6&&W.hash(x,3,z)>0.55?h+0.5+(W.hash(x,5,z)>0.7?0.5:0):h;},shadow:true});
    var L2=layer({x0:-230,z0:-350,nx:230,nz:180,cell:2,step:1,mask:function(x,z){return!nearR(x,z);},h:function(x,z){var h=H(x,z);return pathDist(x,z)>5?h+(W.hash(x,3,z)>0.5?1:0)+(W.hash(x,5,z)>0.82?1:0):h;},shadow:true});
    var L3=layer({x0:-430,z0:-650,nx:210,nz:165,cell:4,step:2,mask:function(x,z){return!near2R(x,z);},h:H});
    var L4=layer({x0:-2500,z0:-2690,nx:332,nz:186,cell:15,step:5,mask:function(x,z){return!midR(x,z);},h:H});
    /* the top of the ground as it is actually drawn at a point (the block of whichever layer covers it) */
    function groundTop(x,z){var o=nearR(x,z)?L1:near2R(x,z)?L2:midR(x,z)?L3:L4;
      return Math.round(o.h(o.x0+(Math.floor((x-o.x0)/o.cell)+0.5)*o.cell,o.z0+(Math.floor((z-o.z0)/o.cell)+0.5)*o.cell)/o.step)*o.step;}
    W.gwCheck=function(){var bad=0,gap=0,n=0,worst=0;for(var i=0;i<PX.length;i+=8){n++;var t=groundTop(PX[i],PZ[i]),c=PY[i]-t;if(c<1.4){bad++;if(c<worst)worst=c;}}return{samples:n,buried:bad,worstClearance:worst};};
    var fg=B.grid(0.25),g=B.grid(0.5),g1=B.grid(1),r=W.rng(4);
    function brick(s,y,sd){var row=Math.floor(y/0.5),h=W.hash(Math.floor((s+(row&1)*0.6)/1.2),row,sd);return h>0.82?P.wall3:(h>0.4?P.wall:P.wall2);}
    /* the wall between two path samples on a given grid: body down into the ground, paved walkway, parapets with merlons */
    function wall(G,vs,i0,i1,deep){var st=Math.max(1,Math.round(vs*4));
      for(var i=i0;i<i1;i+=st){var a=Math.max(0,i-4),b=Math.min(PX.length-1,i+4),tx=PX[b]-PX[a],tz=PZ[b]-PZ[a],tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;var nx=-tz,nz=tx,yT=Math.round(PY[i]/vs)*vs,s=PS[i];
        for(var w=-1.5;w<=1.5;w+=vs/2){var x=PX[i]+nx*w,z=PZ[i]+nz*w,gy=Math.min(H(x,z)-deep,groundTop(x,z)-vs),edge=Math.abs(w)>1.5-Math.max(vs,0.5);
          for(var y=Math.floor(gy/vs)*vs;y<yT;y+=vs)G.set(x,y+vs/2,z,y>=yT-vs&&!edge?(WIN&&W.hash(Math.floor(x*2),9,Math.floor(z*2))>0.12?snowy(x,z):P.walk):brick(s,y,w>0?2:1));
          if(edge){var mer=(Math.floor(s/(vs>=1?2:0.9))&1)===0?(vs>=1?1:1.25):(vs>=1?0:0.75);for(y=yT;y<yT+mer;y+=vs)G.set(x,y+vs/2,z,y>=yT+mer-vs?(WIN?P.sn1:P.cap):brick(s,y,3));}}}}
    wall(fg,0.25,0,IW[5],2);wall(g,0.5,IW[5],IW[11],4);wall(g1,1,IW[11],PX.length-1,8);
    /* a watchtower astride the wall: solid base, an upper storey with arched windows, a crenellated platform */
    function tower(G,vs,i,half,ruin){var a=Math.max(0,i-6),b=Math.min(PX.length-1,i+6),tx=PX[b]-PX[a],tz=PZ[b]-PZ[a],tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;var nx=-tz,nz=tx,Y=Math.round(PY[i]/vs)*vs,top=Y+4.75;
      for(var u=-half;u<=half;u+=vs/2)for(var w=-half;w<=half;w+=vs/2){var x=PX[i]+tx*u+nx*w,z=PZ[i]+tz*u+nz*w,au=Math.abs(u),aw=Math.abs(w),m=Math.max(au,aw),edge=m>half-Math.max(vs,0.5),lat=au>aw?w:u;
        var hTop=ruin?top-1-3.5*W.noise(u*0.5+ruin,w*0.5,7):top;
        for(var y=Math.floor(Math.min(H(x,z)-3,groundTop(x,z)-vs)/vs)*vs;y<hTop;y+=vs){var c=brick(lat+u*0.3,y,5);
          if(edge&&y>=Y+1.25&&y<Y+3.25&&Math.abs(((lat+half)%2.2)-1.1)<0.5&&Math.abs(lat)<half-0.8&&(y<Y+2.75||Math.abs(((lat+half)%2.2)-1.1)<0.3))c=P.dark;   // arched windows
          if(m<=1.2&&au>aw===false&&y>=Y&&y<Y+2.25&&edge)c=P.dark;                                                                                     // the doorway the walkway passes through
          if(y>=top-vs)c=WIN?P.sn1:(edge?P.cap:P.walk);G.set(x,y+vs/2,z,c);}
        if(edge&&!ruin){var mer=(Math.floor((lat+half)/(vs>=1?2:1))&1)===0?1.25:0.5;for(y=top;y<top+mer;y+=vs)G.set(x,y+vs/2,z,y>=top+mer-vs?(WIN?P.sn1:P.cap):brick(lat,y,6));}}
      return[PX[i],top,PZ[i],tx,tz];}
    var T=tower(fg,0.25,IW[3],3.5,0);
    tower(g,0.5,IW[10],3.5,3);tower(g1,1,IW[16],4,0);tower(g1,1,IW[18],4,0);tower(g1,1,IW[20],4,0);tower(g1,1,IW[12],3,5);tower(g1,1,IW[23],4,0);
    /* visitors on the tower, as in the photo */
    [[-1.6,-1.2,P.p1],[0.4,-2,P.p2],[1.8,0.6,P.p3],[-0.6,1.7,P.p4],[2.1,-1.6,P.p1],[-2.2,0.8,P.p2],[0.9,1.9,P.p3]].forEach(function(q){var x=T[0]+T[3]*q[0]-T[4]*q[1],z=T[2]+T[4]*q[0]+T[3]*q[1];
      fg.box(x-0.2,x+0.2,T[1],T[1]+0.5,z-0.2,z+0.2,P.dark);fg.box(x-0.2,x+0.2,T[1]+0.5,T[1]+0.9,z-0.2,z+0.2,q[2]);fg.box(x-0.12,x+0.12,T[1]+0.9,T[1]+1.15,z-0.12,z+0.12,P.cap);});
    /* scrub and small trees on the near slopes, kept off the wall */
    /* (W.place: no bush grows into another; it keeps trying until there are about as many as before) */
    for(var i=0,n=0;i<1800&&n<600;i++){var x=-145+r()*280,z=-195+r()*200;var big=r()<0.16;if(pathDist(x,z)<(big?5.5:3.6)||Math.hypot(x-PX[IW[3]],z-PZ[IW[3]])<7.5||Math.hypot(x-PX[IW[10]],z-PZ[IW[10]])<7.5)continue;
      var bloom=SPR&&W.hash(i,13,7)<(big?0.55:0.18),col=WIN?{bare:true,trunk:P.twig,twig:P.s3}:{trunk:P.trunk,leaf:bloom?[P.bl1,P.bl2,P.bl3]:(big?[P.s1,P.s2]:[P.s2,P.s3,P.s4,P.s5])};
      if(W.place(g,function(t){W.tree(t,big?'round':'bush',x,H(x,z)-(big?0.5:0.2),z,big?0.42+r()*0.25:0.7+r()*0.7,i*11,col);}))n++;}
  }
});
})();
