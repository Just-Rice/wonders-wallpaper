/* Lighthouse in a Storm, after La Jument (Ushant, Brittany): an octagonal granite tower on a square base standing in
   open sea, corbelled gallery, red lantern and dome. Reference: Wikipedia lead image "Breizh-176.JPG", put into the
   kind of storm La Jument is famous for: heaving swell, spray bursting on the base, rain, lightning, a turning beam.
   Reworked in 0.4.6 from the photo's proportions (base 9 high, tower 25, gallery and lantern 11): the tower is built
   in 1/4-unit blocks with lighter quoins at its eight corners, coursed granite with weather stains, five framed
   windows and a door, a corbelled gallery with an iron railing, a glazed lantern with mullions under a ribbed red
   dome; the base is ochre concrete with tide marks, a parapet and a ladder. The sea is a longer, smoother swell on a
   finer mesh, and a low deck of dark cloud covers the sky, as heavy as the rain. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), off Ushant (48.5 N): the storms are fiercest in winter and calmest in summer
     winter: the worst of it: a heavier sea and more foam, driving rain, a darker, colder sky
     spring: a strong blow, a little lighter
     summer: a summer gale: lower swell, lighter rain, more light in the sky, the odd flash of lightning still
     autumn: as before: the storm La Jument is famous for */
var S=W.season(48.47),WIN=S==='winter',SPR=S==='spring',SUM=S==='summer';
function by(o){return o[S]!==undefined?o[S]:o.autumn;}
var P=W.pal({
  gran:[0xb0a796,0.07],gran2:[0x9c9483,0.07],granD:[0x7b7467,0.07],granL:[0xc9c1b0,0.06],base:[0xa08a64,0.08],base2:[0x8f7a58,0.08],baseD:[0x6e5f48,0.08],stain:[0x5a5248,0.07],
  red:[0xbf2f28,0.05],redD:[0x8f2420,0.05],glass:[0xfff0b8,0.02,1],rail:[0x4a2c28,0.04],dark:[0x22201d,0.04],
  rock:[0x6e3c2e,0.1],rock2:[0x5a3428,0.1],weed:[0x3a4a2a,0.1]});
function oct(x,z,r){var ax=Math.abs(x),az=Math.abs(z);return Math.max(ax,az,(ax+az)*0.7071)<=r;}

W.start({
  camera:{pos:[-22,8,70],target:[1,20,0],fov:46,yawSway:0.015,riseSway:1.0},
  fog:by({autumn:{near:120,far:900},winter:{near:90,far:700},spring:{near:140,far:1000},summer:{near:180,far:1300}}),
  shadow:{center:[0,20,0],r:50},
  water:{y:0,rects:[[-330,-450,330,130]],deep:0x14242b,shallow:0x3a5a5e,refl:0.45,clarity:1,steep:by({autumn:0.22,winter:0.27,spring:0.18,summer:0.12}),len:52,dir:2.2,distort:0.05,swell:1,foam:by({autumn:0.6,winter:0.8,spring:0.5,summer:0.35}),segs:2,speed:0.8},
  birds:{kind:'gull',pattern:'hang',storm:true,wind:[-1,-0.2],n:by({autumn:7,winter:4,spring:7,summer:10}),center:[-6,-4],ringR:22,rz:18,ringH:24,spreadH:7,scale:1.0},
  clouds:{n:by({autumn:120,winter:140,spring:110,summer:80}),y:[110,185],z:[-1400,-50],span:2600,size:3.4,seed:21,stormColor:by({autumn:0x4a5058,winter:0x3e444c,spring:0x545a62,summer:0x646a72})},
  sun:{az:[0.5,-0.5],ambient:1.8,boost:2.2},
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
      if(front&&y>12){var wy=((y-12.4)%4.5+4.5)%4.5;if(y<33){if(ax<0.38&&wy<1.25)return P.dark;if(ax<0.63&&wy<1.5&&wy>=-0.01)return P.granL;if(ax<0.75&&wy>=1.5&&wy<1.75)return P.granL;}}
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
    [[-9,-1,5,5,2.6,4],[8,-1,-6,4,2.2,5],[5,-1.5,9,3.5,1.8,3],[-6,-1.5,-9,4,2,3.5],[38,-1,22,6,2.5,4],[-44,-1,-30,7,3,5],[26,-1,-48,5,2.4,6]].forEach(function(r,i){W.rock(g,r[0],r[1],r[2],r[3],r[4],r[5],[P.rock2,P.rock,P.weed],i*5+3);});
  },
  extras:function(E){var T=E.T;
    /* the beam: two long cones turning once every ten seconds */
    var cg=new T.ConeGeometry(30,320,24,1,true);cg.translate(0,-160,0);cg.rotateZ(Math.PI/2);
    var bm=new T.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:0.07,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
    var beam=new T.Group();var b1=new T.Mesh(cg,bm),b2=new T.Mesh(cg,bm);b2.rotation.y=Math.PI;beam.add(b1,b2);beam.position.set(0,39.5,0);E.scene.add(beam);
    /* spray bursting against the base */
    var N=420,sp=E.points(N,{size:1.4,color:0xe8eef2,opacity:0.75,soft:true});
    return function(env){beam.rotation.y=env.tt*2*Math.PI/10;bm.opacity=0.025+0.07*Math.min(1,Math.max(0.3,env.night+env.storm*0.6));
      var a=sp.pos;for(var i=0;i<N;i++){var burst=i%12,per=5,t=((env.tt/per+burst/12)%1+1)%1,win=Math.floor(env.tt/per+burst/12);
        var ang=W.hash(win,burst,3)*6.283,sx=Math.cos(ang)*7.2,sz=Math.sin(ang)*7.2;var v=12+W.hash(i,win,1)*16,hz=(W.hash(i,win,2)-0.5)*1.6,tt=t*3.2;
        var y=v*tt-9.8*tt*tt*0.9;if(y<0||t>0.85){a[i*3+1]=-50;continue;}a[i*3]=sx+Math.cos(ang)*tt*(3+hz*3)+hz*2;a[i*3+1]=y;a[i*3+2]=sz+Math.sin(ang)*tt*(3+hz*3);}sp.done();};}
});
})();
