/* Petra: Al-Khazneh (the Treasury), rebuilt in 0.4.1 from the measured proportions of the Wikimedia photograph
   "Al-Khazneh Treasury Rock-cut Facade at Petra Jordan.jpg" and the Wikipedia lead image (candlelit "Petra by Night").
   Measured from the photo (relative to the facade's own width, 43 units here = about 25 m):
     lower order: six Corinthian columns, the middle pair set wider apart around the door (door 5 wide, 13.3 high);
       column height 21 incl. capital, entablature 22.2..29, central pediment over the four middle columns, apex 35.6.
     upper order, set back: central tholos (radius 7.3, six columns, cone roof, urn) between two pavilions whose
       broken half-pediments rise towards the centre; urn top at about 63. The whole thing sits in a niche cut
       into the cliff, under a rock overhang, with a platform and three steps in front.
   Fine details (capitals, urn, reliefs, dentils) are on 1/8-unit blocks, the facade on 1/4, the rock on 1/2.
   Second pass (0.4.2): the cliff is bedded sandstone (soft tilted layers of rose, salmon and cream with grooves eroded
   along the bedding and dark desert varnish in streaks), the two uncarved attic blocks stand above the half-pediments,
   camels and candle bags are built in 1/4-unit blocks. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), Petra (30.3 N):
     spring: after the winter rains, green tufts and red poppies at the foot of the cliffs, oleanders in pink flower
     summer: a hard, bleached light and heat haze, hardly a cloud, the oleanders still flowering
     autumn: as before (the reference): clear morning light on the Treasury
     winter: a cool, cloudy sky and softer light, green tufts after the rain, the oleanders in leaf only */
var S=W.season(30.33,35.44),WIN=S==='winter',SPR=S==='spring',SUM=S==='summer';
function by(o){return o[S]!==undefined?o[S]:o.autumn;}
var P=W.pal({
  ol1:[0x4c6a3a,0.1],ol2:[0x5d7c44,0.1],olF:[0xe27ea2,0.06],olF2:[0xf2a8c0,0.05],pop:[0xd4302a,0.05],tuft:[0x6c8a3c,0.1],tuft2:[0x58763a,0.1],
  /* the carved stone glows faintly after dark, like the facade under the floodlights and candles of Petra by Night */
  face:[0xe0ac8e,0.05,0.3],faceL:[0xeabf9f,0.05,0.34],faceS:[0xc98f74,0.05,0.28],faceD:[0xa9725a,0.06,0.2],dark:[0x2a1c16,0.04],relief:[0xf0c8aa,0.04,0.36],
  r1:[0xcd9479,0.05,0.1],r2:[0xd5a085,0.05,0.1],r3:[0xc48a70,0.05,0.1],r4:[0xdcab8f,0.05,0.1],r5:[0xbb7f67,0.05,0.1],v1:[0x94786c,0.06,0.05],v2:[0xa38577,0.06,0.05],v3:[0xa0897b,0.07,0.05],
  sand:[0xd8b48c,0.07],sand2:[0xcaa37a,0.07],pebble:[0xa98a6c,0.1],
  camel:[0xb08a5c,0.06],camel2:[0x9c7748,0.06],blanketR:[0xa83228,0.05],blanketY:[0xd9a33a,0.05],candle:[0xc9ad84,0.04,1]});
function bed(x,y,z){return(y*0.2+x*0.03+1.2*W.noise3(x*0.018,y*0.02,z*0.018,4)+0.4*W.noise3(x*0.07,y*0.05,z*0.07,7))*2.2;}
function rockCol(x,y,z){var k=Math.floor(bed(x,y,z)),v=W.sm(-14,-44,x)+0.6*W.sm(75,115,y);
  if(v>0.1&&W.noise(x*0.45+z*0.4,y*0.025,6)>0.72-0.2*Math.min(1,v))return W.hash(Math.floor(x*0.7),1,Math.floor(z*0.7))>0.5?P.v1:P.v2;   // desert varnish in streaks
  return[P.r1,P.r2,P.r3,P.r4,P.r2,P.r1,P.r5,P.r2][Math.floor(W.hash(k,5,1)*8)];}
function groove(x,y,z){var b=bed(x,y,z),k=Math.floor(b);return((k%3===0&&b-k<0.3)?1:0)+(y>78&&W.noise3(x*0.16,y*0.16,z*0.16,3)>0.72?1.5:0);}
function canyonIn(z,y){return 41+1.4*W.noise(z*0.012,y*0.012,7)+0.3*W.noise(z*0.05,y*0.05,3)+Math.max(0,z-35)*0.12+y*0.04;}
function ell(px,py,pz,cx,cy,cz,rx,ry,rz){var a=(px-cx)/rx,b=(py-cy)/ry,c=(pz-cz)/rz;return a*a+b*b+c*c<=1;}
function capsule(px,py,pz,ax,ay,az,bx,by,bz,r){var abx=bx-ax,aby=by-ay,abz=bz-az,t=((px-ax)*abx+(py-ay)*aby+(pz-az)*abz)/(abx*abx+aby*aby+abz*abz);t=t<0?0:t>1?1:t;
  var dx=px-ax-abx*t,dy=py-ay-aby*t,dz=pz-az-abz*t;return dx*dx+dy*dy+dz*dz<=r*r;}
function camelAt(g,x,z,rot,lying,blanket){var ca=Math.cos(rot),sa=Math.sin(rot),dy=lying?-1.6:0;
  g.fill(x-6,x+6,0,7,z-6,z+6,function(wx,wy,wz){var lx=(wx-x)*ca+(wz-z)*sa,lz=-(wx-x)*sa+(wz-z)*ca,ly=wy-dy;
    if(blanket&&ell(lx,ly,lz,0.1,3.5,0,1.5,0.9,1.0)&&ly>3.0)return blanket;
    if(ell(lx,ly,lz,0,3.2,0,2.4,1.1,0.95)||ell(lx,ly,lz,0.2,4.2,0,1.05,0.85,0.75))return P.camel;
    if(capsule(lx,ly,lz,2.0,3.5,0,3.25,5.3,0,0.45)||ell(lx,ly,lz,3.65,5.35,0,0.8,0.42,0.36))return P.camel2;
    if(!lying){for(var i=0;i<4;i++){var fx=i<2?1.5:-1.5,fz=(i%2)?0.5:-0.5;if(capsule(lx,ly,lz,fx,2.5,fz,fx+0.1,0.2,fz,0.27))return P.camel2;}}
    else if(ly>=0&&ly<1.3&&Math.abs(lz)<1.4&&Math.abs(lx)<2.6&&ell(lx,ly,lz,0,0.6,0,2.6,0.8,1.4))return P.camel2;
    return -1;});}
var CANDLES=[];for(var cz=4;cz<=56;cz+=4)for(var cx=-24;cx<=24;cx+=4){if(Math.abs(cx)<4&&cz<20)continue;CANDLES.push([cx+(W.hash(cx*7,1,cz*7)-0.5)*0.8,0.6,cz+(W.hash(cx*7,2,cz*7)-0.5)*0.8]);}
var ZB=-16.8,ZC=-9.6,ZF=-4;     /* back wall of the niche, column axis, front of the cliff */
var COLS=[-17.6,-11.3,-5.9,5.9,11.3,17.6];

W.start({
  camera:{pos:[0,3.6,74],target:[0,34,-14],fov:50,yawSway:0.012,riseSway:0.8},
  shadow:{center:[0,34,10],r:95},
  sun:by({autumn:{az:[1.0,-1.0],tint:[1,0.82,0.62],amt:0.6,boost:1.25,ambient:1.35},spring:{az:[1.0,-1.0],tint:[1,0.86,0.7],amt:0.55,boost:1.2,ambient:1.35},
    summer:{az:[1.0,-1.0],tint:[1,0.86,0.68],amt:0.5,boost:1.45,ambient:1.3},winter:{az:[1.0,-1.0],tint:[1,0.86,0.72],amt:0.55,boost:1.05,ambient:1.4}}),
  sky:by({autumn:undefined,spring:{horizon:'#eadfd0',amt:0.5},summer:{horizon:'#f0dcc0',amt:0.75,zenith:'#7ea6cc',zamt:0.6},winter:{horizon:'#dedad6',amt:0.6,zenith:'#7d98b8',zamt:0.6}}),
  fog:by({autumn:{near:240,far:900},summer:{near:170,far:720},winter:{near:220,far:850},spring:{near:240,far:900}}),
  birds:{kind:'swallow',n:WIN?6:12,center:[0,22],ringR:24,rz:18,ringH:24,spreadH:12,scale:1.25},
  clouds:{n:by({autumn:8,spring:12,summer:2,winter:20}),y:[150,210],z:[-300,-30],span:900,stormColor:0xd8d6d2},
  storm:WIN?{level:0.22}:null,
  lamps:{pts:CANDLES,color:0xffb060,size:1.6,flicker:true},
  music:{root:50,scale:[0,1,4,5,7,8,10],step:0.5,density:0.38,lead:'pluck',tone:{bright:0.35,decay:0.995,lp:2400},drone:true,nature:WIN?['wind']:['wind','crickets']},
  loopHour:10.5,
  build:function(B){
    B.plane(-3000,3000,-3000,3000,-0.5,0xc9a57c);
    var g=B.grid(0.5,{floorY:-1}),fg=B.grid(0.25),xg=B.grid(0.125),i,k;
    /* sandy plaza at the end of the Siq */
    g.box(-60,60,-1,0,-20,140,function(x,y,z){var n=W.fbm(x*0.08,z*0.08,2,3);return W.hash(x*2,0,z*2)>0.97?P.pebble:(n>0.52?P.sand:P.sand2);});
    /* the cliff, with the niche for the facade cut into it and an overhang above */
    g.fill(-110,110,0,130,-46,0.5,function(x,y,z){var f0=ZF+(y>74?5*W.sm(74,86,y):0)+2.4*(W.noise(x*0.035,y*0.035,5)-0.5);if(z>f0)return -1;
      if(z<f0-3&&!(Math.abs(x)<25&&z>ZB-2&&y<76))return P.r2;                       // hidden interior: no need to texture it
      if(z>f0-groove(x,y,z)*0.5)return -1;
      if(Math.abs(x)<23&&y<72+1.5*W.noise(x*0.2,1,3)&&z>ZB-0.2)return 0;return rockCol(x,y,z);});
    [-1,1].forEach(function(sx){g.fill(sx>0?36:-90,sx>0?90:-36,0,150,-18,140,function(x,y,z){var ax=Math.abs(x),xi=canyonIn(z,y),top=118+22*W.noise(z*0.03,x*0.03,9);
      if(y>top||ax>xi+11)return -1;var x1=xi+1.6*(W.noise(z*0.04,y*0.04,11)-0.5);if(ax<x1-0.5)return -1;if(ax>x1+3)return P.r2;if(ax<x1-groove(x,y,z)*0.5)return -1;return rockCol(x,y,z);});});
    /* platform and steps */
    fg.box(-23,23,0,1.2,ZB,-2.4,P.faceS);for(k=0;k<3;k++)fg.box(-8-k*0.6,8+k*0.6,0,1.2-k*0.4,-2.4,-2.4+(k+1)*0.9,P.faceL);
    /* the back wall of the portico: door with moulded frame, panels with relief figures, pilasters at the niche edges */
    fg.fill(-23,23,1.2,33.5,ZB,ZB+2.2,function(x,y,z){var ax=Math.abs(x),h=y-1.2;
      if(ax<2.6&&h<13.3)return 0;
      if(ax<3.7&&h<15.3&&(ax>2.6||h>13.3))return P.faceL;
      if(ax>8.6&&ax<20.6&&h>2.4&&h<17&&z>ZB+1.4)return -1;
      if(h>29)return P.faceS;return(Math.floor(h*1.3)%7===0)?P.faceS:P.face;});
    fg.box(-2.6,2.6,1.2,14.5,ZB-5,ZB+0.2,P.dark);
    [-1,1].forEach(function(s){var fx=s*14.4;xg.fill(fx-3,fx+3,3,17,ZB+0.8,ZB+1.9,function(x,y,z){var dx=x-fx,h=y-3;
        if(ell(dx,h,0,0,6.2,0,1.0,3.0,1)||ell(dx,h,0,0,10.6,0,0.7,0.8,1))return P.relief;
        if(ell(dx,h,0,s*-1.6,4.6,0,1.1,1.4,1)||ell(dx,h,0,s*-2.4,2.6,0,0.35,1.1,1))return P.relief;return -1;});
      fg.fill(Math.min(s*22,s*22.9),Math.max(s*22,s*22.9),1.2,33.5,ZB,-5.6,function(x,y,z){return(y>31?P.faceL:P.face);});});
    /* six Corinthian columns: stepped base, shaft with drum joints, flared capital with leaves, abacus */
    COLS.forEach(function(cx){
      xg.lathe(cx,ZC,1.2,2.5,function(y){return 1.95-0.2*Math.min(1,(y-1.2)/1.3);},P.faceL);
      fg.cyl(cx,ZC,1.45,2.5,19.2,function(x,y,z){var h=y-2.5;return(Math.abs((h%3.1)-1.5)>1.45||Math.cos(Math.atan2(z-ZC,x-cx)*7)>0.97)?P.faceS:((Math.floor(h/3.1)&1)?P.face:P.faceL);});
      xg.lathe(cx,ZC,19.2,22.0,function(y){var t=(y-19.2)/2.8;return 1.45+1.0*Math.pow(t,1.3);},function(x,y,z){var a=Math.atan2(z-ZC,x-cx),t=(y-19.2)/2.8;
        return(Math.cos(a*8)>0.25&&t<0.72)?P.faceL:(t>0.72?P.faceS:P.face);});
      xg.box(cx-2.5,cx+2.5,22.0,22.4,ZC-2.5,ZC+2.5,P.faceL);});
    /* entablature: architrave, patterned frieze, projecting cornice with dentils */
    fg.fill(-22.5,22.5,22.4,29,ZB,-5.3,function(x,y,z){var h=y-22.4;
      if(h<2.2)return(Math.abs(h-1.1)<0.15)?P.faceS:P.faceL;
      if(h<4.3){if(z>-7.2)return -1;return((Math.floor(x*1.6)+Math.floor(h*3))%3===0)?P.faceS:P.relief;}
      if(h<4.9&&z>-5.6)return -1;if(h>=4.9&&h<5.5)return(Math.floor(x*1.9)&1)?P.faceL:-1;return P.faceL;});
    /* central pediment over the four middle columns, with a carved tympanum and raking cornice */
    fg.fill(-14.8,14.8,29,35.8,ZB,-5.2,function(x,y,z){var ax=Math.abs(x),top=29+6.5*(1-ax/14.8);if(y>top)return -1;
      if(y>top-1.0)return P.faceL;if(z>-7.6)return -1;return(ell(x,y,0,0,31.4,0,3,1.6,1)||ell(Math.abs(x),y,0,8.8,30.6,0,1.5,0.9,1))?P.relief:P.faceS;});
    /* upper order, set back: podium, the round tholos, two pavilions with half-pediments */
    fg.box(-22,22,29,33.6,ZB,-11.2,function(x,y,z){return y>32.9?P.faceL:P.face;});
    var TZ=-13.8;
    fg.cyl(0,TZ,7.2,33.6,36.2,P.faceL);fg.cyl(0,TZ,5.5,36.2,47.2,function(x,y,z){return(Math.floor((y-36)*1.3)%9===0)?P.faceS:P.face;});
    for(k=0;k<7;k++){var a=(-72+k*24)*Math.PI/180,px=6.5*Math.sin(a),pz=TZ+6.5*Math.cos(a);
      fg.cyl(px,pz,0.62,36.2,46.8,function(x,y,z){return(Math.abs(((y-36.2)%3.5)-1.7)>1.6)?P.faceS:P.faceL;});xg.lathe(px,pz,46.8,47.8,function(y){return 0.62+0.45*(y-46.8);},P.faceL);}
    fg.ring(0,TZ,5.3,7.9,47.8,50.2,function(x,y,z){return(y>49.4)?P.faceL:((Math.floor(Math.atan2(z-TZ,x)*8)&1)?P.face:P.faceL);});
    xg.lathe(0,TZ,50.2,58.5,function(y){var t=(y-50.2)/8.3;return 7.2*Math.pow(Math.max(0,1-t),0.95)+0.7*(1-t);},function(x,y,z){return(Math.floor((y-50.2)*1.7)&1)?P.faceS:P.face;});
    xg.lathe(0,TZ,58.5,63.8,function(y){var t=(y-58.5)/5.3;return t<0.12?1.1:(t<0.5?0.6+1.1*Math.sin(Math.PI*(t-0.12)/0.76):(t<0.86?0.55+0.7*Math.sin(Math.PI*(t-0.4)/0.9):0.45*(1-t)/0.14+0.1));},P.relief);
    [-1,1].forEach(function(s){
      [10.4,17.6].forEach(function(cx){var px=s*cx;fg.cyl(px,-12.6,0.62,33.6,47,function(x,y,z){return(Math.abs(((y-33.6)%3.4)-1.7)>1.6)?P.faceS:P.faceL;});xg.lathe(px,-12.6,46.6,47.8,function(y){return 0.62+0.5*(y-46.6);},P.faceL);});
      fg.box(Math.min(s*8.4,s*21),Math.max(s*8.4,s*21),47.8,50.4,ZB,-11.4,P.faceL);
      fg.fill(Math.min(s*9,s*21),Math.max(s*9,s*21),50.4,56.8,ZB,-11.4,function(x,y,z){var u=(Math.abs(x)-9)/12,top=50.4+6.2*(1-u);if(y>top)return -1;if(y>top-0.9)return P.faceL;return z>-13.6?-1:P.faceS;});
      xg.fill(s*21.1-0.9,s*21.1+0.9,50.4,53.2,-16,-12,function(){return P.faceL;});
      fg.fill(Math.min(s*9.4,s*20),Math.max(s*9.4,s*20),34.4,47.6,ZB+2.2,ZB+2.9,function(x,y,z){var dx=Math.abs(x)-14.7,h=y-34.4;
        if(ell(dx,h,0,0,6.2,0,0.9,2.6,1)||ell(dx,h,0,0,9.4,0,0.6,0.7,1)||ell(dx,h,0,-1.6,5.8,0,0.5,2.0,1))return P.relief;return P.faceS;});});
    /* the two uncarved attic blocks above the half-pediments */
    [-1,1].forEach(function(s){fg.fill(Math.min(s*10.6,s*19.4),Math.max(s*10.6,s*19.4),56.2,72.5,ZB,ZB+3.6,function(x,y,z){return(Math.floor(y*0.8)%6===0)?P.faceS:P.face;});});
    /* camels resting in the plaza, and the candles of Petra by Night */
    camelAt(fg,-15,22,0.6,true,P.blanketR);camelAt(fg,-23,31,2.3,true,0);camelAt(fg,14,27,-0.4,false,P.blanketY);camelAt(fg,24,36,2.9,true,P.blanketR);
    CANDLES.forEach(function(c){fg.box(c[0]-0.25,c[0]+0.25,0,0.5,c[2]-0.25,c[2]+0.25,P.candle);});
    /* oleanders at the sides of the plaza, in flower from spring to autumn */
    var olf=SPR||SUM?[P.ol1,P.olF,P.ol2,P.olF2]:S==='autumn'?[P.ol1,P.ol2,P.ol1,P.olF]:[P.ol1,P.ol2];
    [[-37,16],[-35,30],[-38,46],[36,20],[37,38],[35,54]].forEach(function(q,k){W.place(g,function(t){W.tree(t,'bush',q[0],0,q[1],1.7+0.3*W.hash(k,1,9),k*17+3,{trunk:P.camel2,leaf:olf});},{gap:0});});
    /* after the rains: green tufts at the foot of the cliffs and round the plaza's edges, and in spring red poppies */
    if(SPR||WIN)for(i=0;i<160;i++){var tx=(W.hash(i,1,5)-0.5)*84,tz=1+W.hash(i,2,5)*56;if(Math.abs(tx)<26&&tz>3)continue;var th=0.25+W.hash(i,3,5)*0.5;
      fg.box(tx-0.25,tx+0.25,0,th,tz-0.25,tz+0.25,W.hash(i,4,5)>0.5?P.tuft:P.tuft2);if(SPR&&W.hash(i,6,5)>0.55)fg.box(tx-0.125,tx+0.125,th,th+0.25,tz-0.125,tz+0.125,P.pop);}
  }
});
})();
