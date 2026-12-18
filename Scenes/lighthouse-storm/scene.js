/* Lighthouse in a Storm, after La Jument (Ushant, Brittany): an octagonal granite tower on a square base standing in
   open sea, corbelled gallery, red lantern and dome. Reference: Wikipedia lead image "Breizh-176.JPG", put into the
   kind of storm La Jument is famous for: heaving swell, spray bursting on the base, rain, lightning, a turning beam.
   Reworked in 0.4.6 from the photo's proportions (base 9 high, tower 25, gallery and lantern 11): the tower is built
   in 1/4-unit blocks with lighter quoins at its eight corners, coursed granite with weather stains, five framed
   windows and a door, a corbelled gallery with an iron railing, a glazed lantern with mullions under a ribbed red
   dome; the base is ochre concrete with tide marks, a parapet and a ladder. The sea is a longer, smoother swell on a
   finer mesh, and a low deck of dark cloud covers the sky, as heavy as the rain.
   Reworked in 0.6.0: the sea is the open Atlantic in a gale (engine water.sea): dark green-grey, sharp-crested swell
   (chop), whitecaps breaking along the crests, foam streaks lying down the wind, surf piled round the base and the
   rocks, green light through the wave tops; spray bursts up the base whenever a crest reaches one of its faces (the
   times come from the swell itself, so they loop with it) and spindrift is torn off the crests; the sky is the
   overcast storm deck with no fair-weather clouds; the rocks are dark granite; the keeper's window is lit. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), off Ushant (48.5 N): the storms are fiercest in winter and calmest in summer
     winter: the worst of it: a heavier sea and more foam, driving rain, a darker, colder sky
     spring: a strong blow, a little lighter
     summer: a summer gale: lower swell, lighter rain, more light in the sky, the odd flash of lightning still
     autumn: as before: the storm La Jument is famous for */
var S=W.season(48.47,-5.13),WIN=S==='winter',SPR=S==='spring',SUM=S==='summer';
function by(o){return o[S]!==undefined?o[S]:o.autumn;}
var P=W.pal({
  gran:[0xb0a796,0.07],gran2:[0x9c9483,0.07],granD:[0x7b7467,0.07],granL:[0xc9c1b0,0.06],base:[0xa08a64,0.08],base2:[0x8f7a58,0.08],baseD:[0x6e5f48,0.08],stain:[0x5a5248,0.07],
  red:[0xbf2f28,0.05],redD:[0x8f2420,0.05],glass:[0xfff0b8,0.02,1],rail:[0x4a2c28,0.04],dark:[0x22201d,0.04],
  rock:[0x4d4843,0.1],rock2:[0x3a3632,0.1],weed:[0x33402a,0.1],winL:[0xd9a85e,0.04,1]});
function oct(x,z,r){var ax=Math.abs(x),az=Math.abs(z);return Math.max(ax,az,(ax+az)*0.7071)<=r;}

W.start({
  camera:{pos:[-22,8,70],target:[1,20,0],fov:46,yawSway:0.015,riseSway:1.0},
  fog:by({autumn:{near:120,far:900},winter:{near:90,far:700},spring:{near:140,far:1000},summer:{near:180,far:1300}}),
  shadow:{center:[0,20,0],r:50},
  /* the Atlantic in a gale: dark green-grey, sharp-crested swell with whitecaps along the crests, foam streaks lying
     down the wind, surf round the base and the rocks; green light through the tops of the waves */
  water:{y:0,rects:[[-330,-450,330,130]],deep:0x111d1c,shallow:0x2b3f3a,refl:0.3,clarity:1,steep:by({autumn:0.25,winter:0.29,spring:0.21,summer:0.15}),len:46,dir:2.2,distort:0.05,swell:1,chop:by({autumn:0.75,winter:0.85,spring:0.65,summer:0.45}),
    foam:by({autumn:0.35,winter:0.45,spring:0.3,summer:0.2}),segs:1.5,speed:0.8,
    sea:{caps:by({autumn:0.85,winter:0.95,spring:0.75,summer:0.5}),streaks:by({autumn:0.55,winter:0.7,spring:0.45,summer:0.25}),sss:0x1b3a30,surf:[[0,0,12,0.95],[38,22,5,0.8],[-44,-30,6,0.8],[26,-48,4.5,0.7]]}},
  birds:{kind:'gull',pattern:'hang',storm:true,wind:[-1,-0.2],n:by({autumn:7,winter:4,spring:7,summer:10}),center:[-6,-4],ringR:22,rz:18,ringH:24,spreadH:7,scale:1.0},
  clouds:{n:0,y:[60,120],z:[-1200,-150],span:2600,size:3.0,seed:21,lit:0.25,stormColor:by({autumn:0x3c4249,winter:0x353b42,spring:0x464c53,summer:0x575d64})},
  sun:{az:[0.5,-0.5],ambient:1.8,boost:2.2},
  weather:false,   /* the lighthouse is always in its storm: live weather leaves it alone */
  storm:{level:by({autumn:0.92,winter:1.0,spring:0.8,summer:0.45}),rain:{center:[0,40,30],size:[240,120,200],n:by({autumn:4200,winter:6000,spring:3400,summer:1800})},lightning:true,boltCenter:[80,0,-420]},
  lamps:{pts:[[0,39.5,0]],color:0xfff0b0,size:9},
  music:{root:45,scale:[0,2,3,5,7,8,10],step:1.1,density:0.15,lead:'pluck',tone:{bright:0.3,decay:0.998,lp:1500},pad:true,padLp:400,drone:true,nature:['rain','waves','wind','thunder']},
  loopHour:17.5,
  build:function(B){
    B.plane(-4000,4000,-4000,4000,-3.2,0x1c3038);       /* the far sea beyond the swell mesh, under the troughs */
    var g=B.grid(0.5),fg=B.grid(0.25);
    function corner(x,z){var a=Math.atan2(z,x)/(Math.PI/4)-0.5;return Math.abs(a-Math.round(a))*(Math.PI/4);}      /* angle from the nearest of the eight corners */
    /* the base: a massive block of ochre concrete flaring at the foot, tide-stained, with a parapet and an iron ladder */
    fg.fill(-8,8,-6,9.75,-8,8,function(x,y,z){var flare=y<1.5?1.2*(1.5-y)/7.5:0,r=6.4+flare,m=Math.max(Math.abs(x),Math.abs(z));if(!oct(x,z,r+0.9)||m>r)return -1;
      if(y>9){return(m>r-0.5||!oct(x,z,r+0.4))?P.base2:-1;}                                                     // parapet
      if(z>r-0.25&&Math.abs(x+3)<0.5&&y>0.5&&(Math.abs(Math.abs(x+3)-0.4)<0.13||(Math.floor(y*2)&1)))return P.dark;   // ladder
      if(m<r-1.5&&y<8.5)return P.baseD;
      if(y<1.4+0.8*W.noise(x*0.5+z*0.5,3,2))return W.hash(Math.floor(x*2),Math.floor(y*2),Math.floor(z*2))>0.55?P.weed:P.stain;
      if(W.noise((x+z)*0.9,y*0.12,7)>0.7-(4-Math.min(4,y))*0.06)return P.baseD;                                // dark streaks
      var row=Math.floor(y/1.25);return(y-row*1.25<0.25)?P.base2:(W.hash(Math.floor((x+z)/2.5+row*3),row,2)>0.5?P.base:P.base2);});
    /* the octagonal tower: coursed granite with lighter quoins at the corners, weather stains, five framed windows and the door */
    fg.fill(-4.25,4.25,9,34,-4.25,4.25,function(x,y,z){var r=4.0-(y-9)/25*0.85;if(!oct(x,z,r))return -1;if(oct(x,z,r-1))return P.granD;
      var front=z>r-0.5,ax=Math.abs(x),row=Math.floor(y/0.75);
      if(front&&y<11.9){if(ax<0.63&&y<11.5)return P.dark;if(ax<0.9)return P.granL;}                             // door and its frame
      if(front&&y>12){var wy=((y-12.4)%4.5+4.5)%4.5;if(y<33){if(ax<0.38&&wy<1.25)return(y>16.9&&y<18.2)?P.winL:P.dark;if(ax<0.63&&wy<1.5&&wy>=-0.01)return P.granL;if(ax<0.75&&wy>=1.5&&wy<1.75)return P.granL;}}
      if(corner(x,z)<((row&1)?0.11:0.17))return(y-row*0.75<0.2)?P.gran:P.granL;                                  // quoins
      if(W.noise(Math.atan2(z,x)*7,y*0.1,4)>0.72)return P.stain;
      var c=W.hash(Math.floor(Math.atan2(z,x)*5+row*3),row,1);return c>0.8?P.granD:(c>0.4?P.gran:P.gran2);});
    /* the corbelled gallery: brackets, the deck, an iron railing */
    fg.fill(-5.5,5.5,34,38.5,-5.5,5.5,function(x,y,z){var a=Math.atan2(z,x);
      if(y<36.5){var r=3.15+(y-34)/2.5*1.6,br=Math.cos(a*24)>0;return oct(x,z,br?r:Math.max(3.15,r-0.6))?(br?P.granL:P.gran2):-1;}
      if(y<37)return oct(x,z,5.1)?P.granL:-1;
      if(!oct(x,z,5.0)||oct(x,z,4.7))return -1;return(y>38.2||Math.cos(a*40)>0.55)?P.rail:-1;});
    /* the lantern: red drum, glazing with mullions that glows, cap ring, ribbed red dome, vent ball and lightning rod */
    fg.cyl(0,0,2.15,37,38.7,P.red);
    fg.cyl(0,0,2.0,38.7,41,function(x,y,z){return(Math.cos(Math.atan2(z,x)*16)>0.8||(y>39.75&&y<40))?P.redD:P.glass;});
    fg.cyl(0,0,2.35,41,41.4,P.redD);
    fg.lathe(0,0,41.4,43.9,function(y){return 2.15*Math.sqrt(Math.max(0,1-Math.pow((y-41.4)/2.5,2)));},function(x,y,z){return Math.cos(Math.atan2(z,x)*8)>0.9?P.redD:P.red;});
    fg.sphere(0,44.3,0,0.45,P.redD);fg.box(-0.1,0.1,44.3,46.4,-0.1,0.1,P.dark);
    /* the reef around the base, and a few rocks further out */
    [[-9,-1,5,5,2.6,4],[8,-1,-6,4,2.2,5],[5,-1.5,9,3.5,1.8,3],[-6,-1.5,-9,4,2,3.5],[38,-2,22,5,4.6,4],[-44,-2,-30,6,5.5,5],[26,-2,-48,4.5,4.2,6]].forEach(function(r,i){W.rock(g,r[0],r[1],r[2],r[3],r[4],r[5],[P.rock2,P.rock,P.weed],i*5+3);});
  },
  extras:function(E){var T=E.T;
    /* the beam: two long cones turning once every ten seconds */
    var cg=new T.ConeGeometry(30,320,24,1,true);cg.translate(0,-160,0);cg.rotateZ(Math.PI/2);
    var bm=new T.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:0.07,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
    var beam=new T.Group();var b1=new T.Mesh(cg,bm),b2=new T.Mesh(cg,bm);b2.rotation.y=Math.PI;beam.add(b1,b2);beam.position.set(0,39.5,0);E.scene.add(beam);
    /* spray: sheets bursting up the base when a crest reaches it (times found from the swell itself, so they loop
       with it), and spindrift torn off the crests and blown down the wind */
    var WX=Math.cos(2.2),WZ=Math.sin(2.2),UP=Math.atan2(-WZ,-WX),BT=[];      /* UP: the face the swell comes from */
    [-1.05,0,1.05].forEach(function(da){var an=UP+da,px=Math.cos(an)*7.2,pz=Math.sin(an)*7.2,prev=-9,rise=false;
      for(var t=0;t<60;t+=0.05){var h=E.waveAt(px,pz,t);if(h>prev)rise=true;else{if(rise&&prev>0.5)BT.push([t-0.05,an]);rise=false;}prev=h;}});
    BT.sort(function(p,q){return p[0]-q[0];});if(!BT.length)BT=[[2,UP],[9,UP],[17,UP],[26,UP],[34,UP],[41,UP],[50,UP]];
    var SPR_=by({autumn:1,winter:1.15,spring:0.9,summer:0.6}),NB=Math.round(2400*SPR_),bs=E.points(NB,{size:4.2,color:0xe9eef0,opacity:0.34,soft:true}),NS=700,ds=E.points(NS,{size:1.9,color:0xdfe6ea,opacity:0.45,soft:true});
    /* the j-th most recent burst before t, as [start, face] (the list loops every 60 s) */
    function recent(t,j){var L=-1;for(var k=0;k<BT.length;k++)if(BT[k][0]<=t)L=k;var m=L-j,off=0;while(m<0){m+=BT.length;off-=60;}return[BT[m][0]+off,BT[m][1]];}
    return function(env){beam.rotation.y=env.tt*2*Math.PI/10;bm.opacity=0.025+0.07*Math.min(1,Math.max(0.3,env.night+env.storm*0.6));
      var tw=((env.tt%60)+60)%60,a=bs.pos,i;
      for(i=0;i<NB;i++){var rb=recent(tw,i%3),tb=rb[0],age=tw-tb;if(age>4.5||age<0||W.hash(i,Math.floor(tb*20),9)>1.15-age/4){a[i*3+1]=-50;continue;}   /* the sheet thins as it falls */
        /* round the whole windward half of the base, so the sheets climb its sides as well as its back */
        var k=Math.floor(tb*20),oa=rb[1]+(W.hash(Math.floor(i/22),k,4)-0.5)*1.6,ang=oa+(W.hash(i,k,1)-0.5)*1.1;
        var hv=W.hash(i,k,2),bx=Math.cos(oa)*7.2,bz=Math.sin(oa)*7.2,v=(7+hv*hv*19)*Math.sqrt(SPR_),sp=0.4+W.hash(i,k,3)*2.2,tt=age;
        var y=0.5+v*tt-4.9*tt*tt;if(y<0){a[i*3+1]=-50;continue;}
        a[i*3]=bx+Math.cos(ang)*sp*tt+WX*tt*3.2;a[i*3+1]=y;a[i*3+2]=bz+Math.sin(ang)*sp*tt+WZ*tt*3.2;}
      bs.done();bs.mat.opacity=0.34*(1-0.3*env.night);
      var d=ds.pos;
      for(i=0;i<NS;i++){var c=Math.floor(i/10),per=2.4+W.hash(c,1,7)*1.2,ph=W.hash(c,2,7)*per,cyc=Math.floor((tw+ph)/per),age2=(tw+ph)-cyc*per;
        var hx=(W.hash(c,cyc,8)-0.5)*260,hz=-260+W.hash(c,cyc,9)*300,h0=E.waveAt(hx,hz,tw-age2);
        if(h0<1.1||Math.abs(hx)<12&&Math.abs(hz)<12){d[i*3+1]=-50;continue;}
        var sp2=7+W.hash(i,cyc,5)*6,ox=(W.hash(i,cyc,6)-0.5)*3,oz=(W.hash(i,cyc,7)-0.5)*3;
        d[i*3]=hx+ox+WX*age2*sp2;d[i*3+2]=hz+oz+WZ*age2*sp2;d[i*3+1]=h0+0.3+age2*(1.2+W.hash(i,cyc,4)*1.4)-age2*age2*0.9;}
      ds.done();};}
});
})();
