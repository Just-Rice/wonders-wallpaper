/* Christ the Redeemer, after the Wikipedia lead image "Christ_the_Redeemer_-_Cristo_Redentor.jpg" (a frontal view):
   the statue built in 1/8-unit blocks from the photograph's proportions (arm span about equal to height, a tall dark
   tapered pedestal, a long pleated robe, deep sleeves hanging from the outstretched arms, bearded face with long hair),
   seen from the viewing terrace below the summit platform against the sky. Floodlit at night.
   Heights are measured from the platform (y = 0): pedestal 0..9, robe 9..21.5, arms at 33, head top at 40. */
(function(){
var W=Wonder;
var P=W.pal({
  stone:[0xe6e3d6,0.03,0.34],stoneS:[0xcfcdc0,0.03,0.3],stoneD:[0x5d594f,0.04,0.2],ped:[0x4a4742,0.05],pedT:[0x6a665e,0.05],
  pav:[0xb4aea1,0.06],pav2:[0xa49e91,0.06],rail:[0x6f6a60,0.05],lamp:[0xfff0c8,0,1],
  rock:[0x77746c,0.12],rock2:[0x8c887d,0.12],f1:[0x2c5429,0.14],f2:[0x3a6a33,0.14],f3:[0x4b7d3b,0.12],f4:[0x25492a,0.14],grass:[0x6a9140,0.12]});
function statueC(x,y,z){
  var ax=Math.abs(x),h=y-9;
  if(y<9||y>40.2)return -1;
  /* ---- head, hair, face (the photo shows a bearded face, hair falling to the shoulders) ---- */
  if(y>33.6){
    var ex=x/1.42,ey=(y-37.7)/2.1,ez=z/1.45;
    if(ex*ex+ey*ey+ez*ez<=1){
      if(z>1.2){if(ax<0.2&&y>36.7&&y<38.4&&z<2.05)return P.stone;                       // nose
        if(ax>0.4&&ax<0.8&&y>38.0&&y<38.35)return P.stoneD;                              // eyes
        if(y>38.55&&y<39.0&&ax<1.15)return P.stoneS;                                      // brow
        if(y>36.4&&y<36.6&&ax<0.5)return P.stoneD;}                                       // mouth
      return P.stone;}
    var hx=x/1.85,hy=(y-36.7)/3.1,hz=(z+1.0)/1.55;                                          // hair behind and beside the face
    if(hx*hx+hy*hy+hz*hz<=1&&z<0.55)return P.stoneS;
    var bx=x/0.85,by=(y-35.9)/1.15,bz=(z-0.75)/0.75;if(bx*bx+by*by+bz*bz<=1)return P.stoneS;  // beard
    if(y<35.4&&ax<1.3&&ax*ax+z*z<1.7)return P.stone;                                       // neck
    if(y<36.2&&ax>0.9&&ax<2.2&&z<0.5&&z>-1.3&&Math.abs(y-35.0-ax*0.2)<1.3)return P.stoneS;  // hair on the shoulders
  }
  /* ---- the long pleated robe and torso (elliptical in plan, narrower front to back) ---- */
  var Rt=y<21.5?3.3-(y-9)*0.032:(y<30?2.9+(y-21.5)*0.17:(y<33.6?4.35+(y-30)*0.08:0));
  if(Rt>0){var a=Math.atan2(z,x),r=Math.hypot(x,z/0.62),pl=y<21.5?1+0.05*Math.cos(a*14):1+0.025*Math.cos(a*8);
    if(r<=Rt*pl){if(y>20.9&&y<21.6&&r>Rt*pl-0.35)return P.stoneS;                                  // the belt
      return(y<21.5&&Math.cos(a*14)>0.55)?P.stoneS:P.stone;}}
  /* ---- arms straight out, the sleeves hanging beneath them in deep folds, open hands ---- */
  if(ax>3.2&&ax<13.8){var rr=1.3*(1-0.38*(ax-3.2)/10.6);if((y-33)*(y-33)+z*z<=rr*rr)return P.stone;
    if(ax>3.4&&ax<13.4){var u=(ax-3.4)/10,bot=23.0+u*8.4+0.45*Math.sin(ax*2.1)-0.25*Math.sin(ax*5.0),th=(1.7-0.8*u)+0.25*Math.cos(ax*2.1);
      if(y<33.4&&y>bot&&Math.abs(z)<th*(0.65+0.35*Math.min(1,(33.4-y)/1.2)))return(Math.sin(ax*2.1+0.4)>0.55)?P.stoneS:P.stone;}}
  if(ax>=13.8&&ax<15.7){var q=(ax-13.8)/1.9,w=0.95*(1-q*0.35);if(((y-32.9)/(0.55+0.15*q))*((y-32.9)/(0.55+0.15*q))+(z/w)*(z/w)<=1)return P.stone;
    if(ax<14.9&&z>0.3&&z<1.2&&y>32.5&&y<33.1)return P.stone;}                                                // thumb
  return -1;}
function H(x,z){var dl=Math.max(0,Math.abs(x)-17),fr=Math.max(0,z-34),bk=Math.max(0,-18-z);
  /* the summit falls steeply to the sides and in front (towards the bay); behind it the forest rises into hazy ridges */
  var h=-2.5-dl*0.42-Math.pow(dl/70,1.5)*20-fr*0.5-Math.pow(fr/60,1.5)*22+(W.fbm(x*0.04,z*0.04,3,3)-0.5)*16*W.sm(0,50,dl+fr+bk);
  h+=bk*0.1*W.sm(0,40,bk)+55*Math.pow(W.ridge(x*0.007+2,z*0.007,3,5),1.4)*W.sm(40,260,bk)-0.2*dl*W.sm(0,200,bk);
  if(z>34&&Math.abs(x)<48){var t=W.sm(48,34,Math.abs(x));h=W.lerp(h,-5.4,t*W.sm(34,40,z));}return h;}
function topC(x,z,y){if(z>36&&Math.abs(x)<44&&y<-5)return(Math.abs(x)<26&&z<86)?((Math.floor(x/2)+Math.floor(z/2))&1?P.pav:P.pav2):P.grass;
  var n=W.noise(x*0.09,z*0.09,5),s=Math.abs(H(x+2,z)-H(x-2,z))+Math.abs(H(x,z+2)-H(x,z-2));if(s>8.5&&y>-30&&n>0.45)return n>0.6?P.rock:P.rock2;return n>0.66?P.f3:n>0.36?P.f2:n>0.14?P.f1:P.f4;}
function sideC(x,y,z){return W.noise(x*0.06,y*0.1,z*0.06)>0.6?P.rock:(W.hash(Math.floor(x),Math.floor(y/2),Math.floor(z))>0.45?P.f1:P.f4);}

W.start({
  camera:{pos:[-16,23,92],target:[0,20,0],fov:46,yawSway:0.012,riseSway:0.6},
  fog:{near:300,far:2400},
  shadow:{center:[0,12,10],r:90},
  sun:{az:[1.25,-0.7],tint:[1,0.86,0.66],amt:0.6,boost:1.25,ambient:1.3},
  sky:{horizon:'#f3c9a2',amt:0.65},
  birds:{n:10,center:[0,0],ringR:32,ringH:30,spreadR:9,spreadH:6,scale:0.8},
  clouds:{n:14,y:[30,110],z:[-420,-120],span:1100,size:1.0,seed:12},
  lamps:{pts:[[-8,1.2,6],[8,1.2,6],[-8,1.2,-6],[8,1.2,-6],[0,1.2,10],[0,1.2,-10]],color:0xfff0c8,size:5},
  music:{root:53,scale:[0,2,4,7,9,11],step:0.32,arp:true,tone:{bright:0.45,decay:0.996,lp:3000},pad:true,padLp:700,nature:['waves','birds']},
  loopHour:16.8,
  build:function(B){
    B.heightfield({x0:-240,z0:-260,nx:200,nz:220,cell:2.5,step:1.25,h:H,top:topC,side:sideC,floor:-300,shadow:true,mask:function(x,z){return!(Math.abs(x)<17&&z>-18&&z<34);}});
    B.heightfield({x0:-1800,z0:-2200,nx:300,nz:300,cell:12,step:3,mask:function(x,z){return!(x>-240&&x<260&&z>-260&&z<290);},
      h:function(x,z){return Math.max(H(x,z),-60+240*Math.pow(W.ridge(x*0.0024+4,z*0.0024,4,6),1.4)*W.sm(-240,-1000,z));},top:topC,side:sideC,floor:-300});
    var g=B.grid(0.5),i;
    /* summit platform with its railing, the front wall and the stairs down to the terrace */
    g.fill(-17,17,-6,0,-18,34,function(x,y,z){if(y>-0.5)return((Math.floor(x/2.2)+Math.floor(z/2.2))&1)?P.pav:P.pav2;return P.rock2;});
    g.fill(-17,17,0,1.4,-18,34,function(x,y,z){var ax=Math.abs(x),e=Math.max(ax-16.4,z-33.4,-17.4-z);if(e<0)return -1;return(Math.floor((x+z)*1.6)%3===0||y>1.1)?P.rail:-1;});
    g.fill(-17,17,-5.4,0,34,35,function(x,y,z){return P.rock2;});
    for(i=0;i<10;i++){g.box(-6,6,-5.4,-5.4+0.55*(10-i),35+i*1.0,36+i*1.0,i&1?P.pav:P.pav2);}
    /* the tall tapered dark pedestal, with a lighter cap */
    g.fill(-5.2,5.2,0,9,-5.2,5.2,function(x,y,z){var hf=4.7-y*0.055,ax=Math.abs(x),az=Math.abs(z);if(y>8.4)return(ax<5&&az<5)?P.pedT:-1;if(ax>hf||az>hf)return -1;
      if(y<0.8)return P.pedT;return(az>hf-0.3&&ax<2.2&&y>1.2&&y<6.5)?P.ped:P.ped;});
    /* the statue itself in 1/8-unit blocks */
    var sg=B.grid(0.125);sg.fill(-16,16,9,40.2,-2.6,2.6,statueC);
    /* trees on the slopes near the summit, and a few on the terrace edge */
    for(i=0;i<60;i++){var a=W.hash(i,1,1)*6.283,r=24+W.hash(i,2,1)*70,tx=Math.cos(a)*r*1.1,tz=Math.sin(a)*r*0.9-6;if(tz>20&&Math.abs(tx)<46)continue;if(Math.abs(tx)<19&&tz>-20&&tz<36)continue;
      W.tree(g,'round',tx,H(tx,tz),tz,1.4+W.hash(i,3,1)*0.8,i*7,{trunk:P.ped,leaf:[P.f1,P.f2,P.f3]});}
  }
});
})();
