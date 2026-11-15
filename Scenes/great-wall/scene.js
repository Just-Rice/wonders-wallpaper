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
var P=W.pal({
  wall:[0xb7a88f,0.05],wall2:[0xa5967e,0.05],wall3:[0xc4b69d,0.05],walk:[0xaea28d,0.04],cap:[0xcabda5,0.04],dark:[0x2e2a26,0.04],
  s1:[0x2c5629,0.11],s2:[0x39692e,0.11],s3:[0x487c35,0.1],s4:[0x5a8f3d,0.1],s5:[0x6ea247,0.09],earth:[0xa3935f,0.07],earth2:[0x8e8054,0.07],trunk:[0x4a3a28,0.06],
  h1:[0x3d6a48,0.07],h2:[0x335c42,0.07],h3:[0x487852,0.07],m1:[0x1a2b42,0.05],m2:[0x142338,0.05],
  p1:[0xd94a3a,0.02],p2:[0x3a6fd0,0.02],p3:[0xf0e9da,0.02],p4:[0xe0b030,0.02]});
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
function key(x,z){return Math.round(x*4)*400009+Math.round(z*4);}
function H(x,z){var k=key(x,z),v=MH.get(k);if(v!==undefined)return v;
  var base=-122+58*Math.pow(W.ridge(x*0.006+1,z*0.006,3,4),1.1)+14*W.fbm(x*0.02,z*0.02,3,9),best=-1e9,bd=1e9;
  if(x>-520&&x<480&&z>-1500){var wob=1+0.4*(W.noise(x*0.03,z*0.03,6)-0.5);
    for(var i=0;i<RX.length;i++){var dx=x-RX[i],dz=z-RZ[i],d=Math.sqrt(dx*dx+dz*dz),h=RY[i]-(d<1.8?0:(d<4?(d-1.8)*0.3:0.66+(d-4)*0.8*wob));if(h>best){best=h;bd=d;}}
    best-=13*W.ridge(x*0.021,z*0.021,2,7)*W.sm(8,80,bd)+(W.fbm(x*0.06,z*0.06,3,5)-0.5)*7*W.sm(4,40,bd);}
  /* layered ranges beyond: rolling hills, then the dark blue range on the horizon */
  var far=-98+(80+70*W.sm(600,1400,-z))*Math.pow(W.ridge(x*0.0035+7,z*0.0035,4,21),1.1)*W.sm(380,640,Math.hypot(x,z+150));
  if(z<-1350)far=Math.max(far,-70+345*Math.pow(W.ridge(x*0.0013+2,z*0.0013,4,33),0.85)*W.sm(1350,1900,-z));
  v=Math.max(best,base,far);MH.set(k,v);MD.set(k,bd);return v;}
function wallDist(x,z){H(x,z);return MD.get(key(x,z));}
function scrub(x,z){var e=W.noise(x*0.05+3,z*0.05,14);if(e>0.75&&W.noise(x*0.37,z*0.37,2)>0.38&&wallDist(x,z)<110)return e>0.81?P.earth:P.earth2;
  var n=W.noise(x*0.09,z*0.09,3)*0.55+W.noise(x*0.33,z*0.33,8)*0.45-0.22*W.sm(-80,-108,H(x,z));return n>0.66?P.s5:n>0.55?P.s4:n>0.44?P.s3:n>0.33?P.s2:P.s1;}
function topC(x,z,y){if(z<-1350&&y>-40)return W.noise(x*0.01,z*0.01,4)>0.5?P.m1:P.m2;
  if(Math.hypot(x,z+150)>420){var n=W.noise(x*0.012,z*0.012,6);return n>0.62?P.h3:(n>0.38?P.h1:P.h2);}return scrub(x,z);}
function sideC(x,y,z){if(z<-1350&&y>-40)return P.m2;if(Math.hypot(x,z+150)>420)return P.h2;var n=W.noise(x*0.2,z*0.2,5);return n>0.8?P.earth2:(n>0.45?P.s2:P.s1);}

W.start({
  camera:{pos:[0,0,0],target:[0,-17.6,-100],fov:50,yawSway:0.008,riseSway:0.5},
  fog:{near:260,far:3400},
  shadow:{center:[40,-25,-95],r:125},
  sun:{az:[1.1,-0.9],tint:[1,0.9,0.76],amt:0.5,boost:1.2,ambient:1.3},
  sky:{zenith:'#5f81ad',zamt:0.6,horizon:'#dfe7ec',amt:0.6},
  birds:{kind:'eagle',n:5,center:[50,-120],ringR:60,ringH:20,spreadH:9,scale:0.9},
  clouds:{n:38,y:[250,500],z:[-2700,-800],span:4600,size:4.8,seed:9},
  music:{root:62,scale:[0,2,4,7,9],step:0.65,density:0.4,lead:'pluck',tone:{bright:0.7,decay:0.996},pad:true,padLp:600,nature:['wind','birds']},
  loopHour:15.5,
  build:function(B){
    function nearR(x,z){return x>-70&&x<140&&z>-200&&z<10;}
    function near2R(x,z){return x>-230&&x<230&&z>-350&&z<10;}
    function midR(x,z){return x>-430&&x<410&&z>-650&&z<10;}
    B.heightfield({x0:-70,z0:-200,nx:210,nz:210,cell:1,step:0.5,h:function(x,z){var h=H(x,z);return wallDist(x,z)>2.6&&W.hash(x,3,z)>0.55?h+0.5+(W.hash(x,5,z)>0.7?0.5:0):h;},top:topC,side:sideC,floor:-140,shadow:true});
    B.heightfield({x0:-230,z0:-350,nx:230,nz:180,cell:2,step:1,mask:function(x,z){return!nearR(x,z);},h:H,top:topC,side:sideC,floor:-140,shadow:true});
    B.heightfield({x0:-430,z0:-650,nx:210,nz:165,cell:4,step:2,mask:function(x,z){return!near2R(x,z);},h:H,top:topC,side:sideC,floor:-140});
    B.heightfield({x0:-2500,z0:-2690,nx:332,nz:186,cell:15,step:5,mask:function(x,z){return!midR(x,z);},h:H,top:topC,side:sideC,floor:-140});
    var fg=B.grid(0.25),g=B.grid(0.5),g1=B.grid(1),r=W.rng(4);
    function brick(s,y,sd){var row=Math.floor(y/0.5),h=W.hash(Math.floor((s+(row&1)*0.6)/1.2),row,sd);return h>0.82?P.wall3:(h>0.4?P.wall:P.wall2);}
    /* the wall between two path samples on a given grid: body down into the ground, paved walkway, parapets with merlons */
    function wall(G,vs,i0,i1,deep){var st=Math.max(1,Math.round(vs*4));
      for(var i=i0;i<i1;i+=st){var a=Math.max(0,i-4),b=Math.min(PX.length-1,i+4),tx=PX[b]-PX[a],tz=PZ[b]-PZ[a],tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;var nx=-tz,nz=tx,yT=Math.round(PY[i]/vs)*vs,s=PS[i];
        for(var w=-1.5;w<=1.5;w+=vs/2){var x=PX[i]+nx*w,z=PZ[i]+nz*w,gy=H(x,z)-deep,edge=Math.abs(w)>1.5-Math.max(vs,0.5);
          for(var y=Math.floor(gy/vs)*vs;y<yT;y+=vs)G.set(x,y+vs/2,z,y>=yT-vs&&!edge?P.walk:brick(s,y,w>0?2:1));
          if(edge){var mer=(Math.floor(s/(vs>=1?2:0.9))&1)===0?(vs>=1?1:1.25):(vs>=1?0:0.75);for(y=yT;y<yT+mer;y+=vs)G.set(x,y+vs/2,z,y>=yT+mer-vs?P.cap:brick(s,y,3));}}}}
    wall(fg,0.25,0,IW[5],2);wall(g,0.5,IW[5],IW[11],4);wall(g1,1,IW[11],PX.length-1,8);
    /* a watchtower astride the wall: solid base, an upper storey with arched windows, a crenellated platform */
    function tower(G,vs,i,half,ruin){var a=Math.max(0,i-6),b=Math.min(PX.length-1,i+6),tx=PX[b]-PX[a],tz=PZ[b]-PZ[a],tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;var nx=-tz,nz=tx,Y=Math.round(PY[i]/vs)*vs,top=Y+4.75;
      for(var u=-half;u<=half;u+=vs/2)for(var w=-half;w<=half;w+=vs/2){var x=PX[i]+tx*u+nx*w,z=PZ[i]+tz*u+nz*w,au=Math.abs(u),aw=Math.abs(w),m=Math.max(au,aw),edge=m>half-Math.max(vs,0.5),lat=au>aw?w:u;
        var hTop=ruin?top-1-3.5*W.noise(u*0.5+ruin,w*0.5,7):top;
        for(var y=Math.floor((H(x,z)-3)/vs)*vs;y<hTop;y+=vs){var c=brick(lat+u*0.3,y,5);
          if(edge&&y>=Y+1.25&&y<Y+3.25&&Math.abs(((lat+half)%2.2)-1.1)<0.5&&Math.abs(lat)<half-0.8&&(y<Y+2.75||Math.abs(((lat+half)%2.2)-1.1)<0.3))c=P.dark;   // arched windows
          if(m<=1.2&&au>aw===false&&y>=Y&&y<Y+2.25&&edge)c=P.dark;                                                                                     // the doorway the walkway passes through
          if(y>=top-vs)c=edge?P.cap:P.walk;G.set(x,y+vs/2,z,c);}
        if(edge&&!ruin){var mer=(Math.floor((lat+half)/(vs>=1?2:1))&1)===0?1.25:0.5;for(y=top;y<top+mer;y+=vs)G.set(x,y+vs/2,z,y>=top+mer-vs?P.cap:brick(lat,y,6));}}
      return[PX[i],top,PZ[i],tx,tz];}
    var T=tower(fg,0.25,IW[3],3.5,0);
    tower(g,0.5,IW[10],3.5,3);tower(g1,1,IW[16],4,0);tower(g1,1,IW[18],4,0);tower(g1,1,IW[20],4,0);tower(g1,1,IW[12],3,5);tower(g1,1,IW[23],4,0);
    /* visitors on the tower, as in the photo */
    [[-1.6,-1.2,P.p1],[0.4,-2,P.p2],[1.8,0.6,P.p3],[-0.6,1.7,P.p4],[2.1,-1.6,P.p1],[-2.2,0.8,P.p2],[0.9,1.9,P.p3]].forEach(function(q){var x=T[0]+T[3]*q[0]-T[4]*q[1],z=T[2]+T[4]*q[0]+T[3]*q[1];
      fg.box(x-0.2,x+0.2,T[1],T[1]+0.5,z-0.2,z+0.2,P.dark);fg.box(x-0.2,x+0.2,T[1]+0.5,T[1]+0.9,z-0.2,z+0.2,q[2]);fg.box(x-0.12,x+0.12,T[1]+0.9,T[1]+1.15,z-0.12,z+0.12,P.cap);});
    /* scrub and small trees on the near slopes, kept off the wall */
    for(var i=0;i<420;i++){var x=-65+r()*200,z=-195+r()*200;if(wallDist(x,z)<3.2)continue;var big=r()<0.16;
      W.tree(g,big?'round':'bush',x,H(x,z)-(big?0.5:0.2),z,big?0.42+r()*0.25:0.7+r()*0.7,i*11,{trunk:P.trunk,leaf:big?[P.s1,P.s2]:[P.s2,P.s3,P.s4,P.s5]});}
  }
});
})();
