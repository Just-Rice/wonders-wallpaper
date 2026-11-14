/* Great Wall of China: the wall snakes along mountain crests between watchtowers, autumn forest on the slopes. */
(function(){
var W=Wonder;
var P=W.pal({
  wall:[0xb1a48e,0.1],wall2:[0x9f937e,0.1],walk:[0x958c7c,0.08],cap:[0xc2b6a0,0.06],tower:[0xa69882,0.1],dark:[0x2e2a26,0.04],roof:[0x4a4d50,0.08],roofR:[0x8a3a2c,0.06],
  rock:[0x77736b,0.12],rock2:[0x8b857a,0.12],f1:[0x3f7430,0.15],f2:[0x4f8736,0.15],f3:[0x609a3c,0.14],f4:[0x74ad45,0.14],f5:[0x86bb52,0.13],grass:[0x8fb454,0.14]});
/* path of the wall: control points [x, z, crest height] joined by a Catmull-Rom spline */
var CP=[[-60,140,26],[-55,80,32],[-75,25,42],[-30,-40,58],[40,-95,46],[105,-150,62],[60,-235,54],[140,-320,86],[260,-395,68],[380,-440,60],[520,-470,72]];
function cr(a,b,c,d,t){var t2=t*t,t3=t2*t;return 0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);}
var PATH=[];(function(){var along=0,prev=null;
  for(var i=0;i<CP.length-1;i++){var p0=CP[Math.max(0,i-1)],p1=CP[i],p2=CP[i+1],p3=CP[Math.min(CP.length-1,i+2)];
    for(var t=0;t<1;t+=0.0015){var x=cr(p0[0],p1[0],p2[0],p3[0],t),z=cr(p0[1],p1[1],p2[1],p3[1],t),h=cr(p0[2],p1[2],p2[2],p3[2],t);
      if(prev){var d=Math.hypot(x-prev.x,z-prev.z);if(d<0.3)continue;along+=d;}var s={x:x,z:z,h:h,a:along};PATH.push(s);prev=s;}}
  for(i=0;i<PATH.length;i++){var A=PATH[Math.max(0,i-3)],B=PATH[Math.min(PATH.length-1,i+3)],l=Math.hypot(B.x-A.x,B.z-A.z)||1;PATH[i].tx=(B.x-A.x)/l;PATH[i].tz=(B.z-A.z)/l;}})();
var COARSE=PATH.filter(function(s,i){return i%10===0;});
var MN=new Map(),MH=new Map();function key(x,z){return Math.round(x*2)*1e6+Math.round(z*2);}
function nearest(x,z){var k=key(x,z),v=MN.get(k);if(v)return v;var best=1e18,bs=COARSE[0];for(var i=0;i<COARSE.length;i++){var s=COARSE[i],dx=s.x-x,dz=s.z-z,d=dx*dx+dz*dz;if(d<best){best=d;bs=s;}}v=[Math.sqrt(best),bs];MN.set(k,v);return v;}
function H(x,z){var k=key(x,z),v=MH.get(k);if(v!==undefined)return v;v=H0(x,z);MH.set(k,v);return v;}
function H0(x,z){var nr=nearest(x,z),d=nr[0],s=nr[1];
  var crest=s.h-0.95*Math.max(0,d-4.5)-0.004*d*d+(W.fbm(x*0.03,z*0.03,3,4)-0.5)*16*W.sm(4,40,d);
  var far=W.sm(40,-420,z),mtn=-14+(45+85*far)*Math.pow(W.ridge(x/210+3.1,z/210+0.4,4,9),1.5)+(W.fbm(x*0.01,z*0.01,2,8)-0.5)*30;
  if(z>60)mtn-=(z-60)*0.5;
  return Math.max(-20,Math.max(crest,mtn));}
function forest(x,z,y){var n=W.fbm(x*0.035,z*0.035,3,21),m=W.noise(x*0.12,z*0.12,33);
  if(n<0.36)return P.f1;if(n<0.46)return m>0.5?P.f2:P.f1;if(n<0.56)return m>0.45?P.f5:P.f2;if(n<0.66)return m>0.5?P.f3:P.f5;return m>0.4?P.f4:P.f3;}
function slope(x,z){var a=H(x+2,z),b=H(x-2,z),c=H(x,z+2),e=H(x,z-2);return Math.max(Math.abs(a-b),Math.abs(c-e))/4;}
function topCol(x,z,y){var nr=nearest(x,z);if(nr[0]<5.5)return P.grass;var sl=slope(x,z);if(sl>1.25)return W.hash(x,1,z)>0.5?P.rock:P.rock2;return forest(x,z,y);}
function sideCol(x,y,z){var h=H(x,z);if(y>h-1.6&&nearest(x,z)[0]>5.5)return forest(x,z,y);return(Math.floor(y/2)+Math.floor(x*0.2))&1?P.rock:P.rock2;}
function hTree(x,z){var nr=nearest(x,z),h=H(x,z);if(nr[0]<6.5||z<-170||slope(x,z)>1.25)return h;return h+(W.hash(Math.floor(x/2),2,Math.floor(z/2))>0.55?1:0);}
var TOWERS=[];(function(){var last=-1e9;PATH.forEach(function(s){if(s.a-last>78&&s.a>20){TOWERS.push(s);last=s.a;}});})();

W.start({
  camera:{pos:[22,68,172],target:[-28,46,-50],fov:50},
  fog:{near:220,far:1500},
  shadow:{center:[-10,40,-40],r:190},
  birds:{n:20,center:[-30,-40],ringR:48,ringH:96,scale:0.9},
  clouds:{n:26,y:[150,215],z:[-900,-120],span:1800,size:1.6,color:0xe8eaee},
  music:{root:62,scale:[0,2,4,7,9],step:0.65,density:0.4,lead:'pluck',tone:{bright:0.7,decay:0.996},pad:true,padLp:600,nature:['wind','birds']},
  sun:{az:[1.1,-0.6],tint:[1,0.88,0.7],amt:0.6,boost:1.25,ambient:1.25},
  loopHour:17.0,
  build:function(B){
    B.heightfield({x0:-330,z0:-520,nx:330,nz:353,cell:2,step:1,h:hTree,top:topCol,side:sideCol,floor:-25,shadow:true});
    B.heightfield({x0:-1600,z0:-2200,nx:267,nz:200,cell:12,step:2,h:function(x,z){var hh=H(x,z);return hh+40*W.sm(-300,-1200,z)*W.ridge(x/400,z/400,3,5);},
      top:function(x,z,y){return y>150?P.rock2:forest(x,z,y);},side:function(x,y,z){return y>150?P.rock:forest(x,z,y);},mask:function(x,z){return!(x>-330&&x<330&&z>-520&&z<185);},floor:-25});
    var g=B.grid(0.5);
    /* the wall: rubble core, walkway, crenellated outer parapet with loopholes, low inner parapet */
    for(var i=0;i<PATH.length;i++){var s=PATH[i],nx=-s.tz,nz=s.tx,top=s.h+7;
      for(var o=-3.4;o<=3.4;o+=0.35){var px=s.x+nx*o,pz=s.z+nz*o,ao=Math.abs(o),yTop=top;
        var col=W.hash(Math.floor(px*2),Math.floor(s.a),Math.floor(pz*2))>0.5?P.wall:P.wall2;
        if(ao>2.7){if(o>0){var mer=Math.floor(s.a/1.25)%2===0;yTop=top+(mer?2.4:1.1);}else yTop=top+1.1;}
        g.box(px-0.2,px+0.2,s.h-7,yTop,pz-0.2,pz+0.2,col);
        if(ao<=2.7)g.box(px-0.2,px+0.2,top-0.5,top,pz-0.2,pz+0.2,P.walk);
        else g.box(px-0.2,px+0.2,yTop-0.5,yTop,pz-0.2,pz+0.2,P.cap);}}
    /* watchtowers: two storeys, arched windows, crenellated roof, a gate passage for the walkway */
    TOWERS.forEach(function(s,k){var cx=s.x,cz=s.z,b=s.h-8,f=s.h+7,top=s.h+17.5;
      g.fill(cx-6.5,cx+6.5,b,top+1.8,cz-6.5,cz+6.5,function(x,y,z){var ax=Math.abs(x-cx),az=Math.abs(z-cz),edge=Math.max(ax,az);
        if(y>top){if(edge<5.9)return -1;var u=ax>az?z:x;return(Math.floor(u*0.8+50)&1)?P.cap:-1;}
        var lat=Math.abs((x-cx)*(-s.tz)+(z-cz)*s.tx);if(lat<1.3&&y>f&&y<f+3.2+W.round(lat,1.3)*0.6)return 0;
        if(edge>6){var u2=ax>az?z-cz:x-cx;for(var w=-3.5;w<=3.5;w+=3.5){if(Math.abs(u2-w)<0.95&&y>f+4&&y<f+6.6+(W.round(u2-w,0.95)>0?W.round(u2-w,0.95):0))return P.dark;}}
        if(Math.abs(y-(f+3.6))<0.26||Math.abs(y-top)<0.26)return P.cap;
        return(Math.floor(y/1.5)+Math.floor((x+z)*0.6))&1?P.tower:P.wall2;});
      if(k%2===0){g.box(cx-3,cx+3,top,top+3.5,cz-2.5,cz+2.5,P.tower);g.fill(cx-4,cx+4,top+3.5,top+6,cz-3.5,cz+3.5,function(x,y,z){return Math.abs(z-cz)<3.5-(y-top-3.5)*1.3?(y>top+5.5?P.roofR:P.roof):-1;});
        g.box(cx-0.8,cx+0.8,top,top+2.6,cz+2.5,cz+2.75,P.dark);}});
  }
});
})();
