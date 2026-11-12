/* Lighthouse in a Storm, after La Jument (Ushant, Brittany): an octagonal granite tower on a square base standing in
   open sea, corbelled gallery, red lantern and dome. Reference: Wikipedia lead image "Breizh-176.JPG", put into the
   kind of storm La Jument is famous for: heaving swell, spray bursting on the base, rain, lightning, a turning beam. */
(function(){
var W=Wonder;
var P=W.pal({
  gran:[0xa49b8a,0.09],gran2:[0x8f8778,0.09],granD:[0x6f685c,0.09],base:[0x8a7f6c,0.1],stain:[0x5a5248,0.08],
  red:[0xbf2f28,0.05],redD:[0x8f2420,0.05],glass:[0xfff0b8,0.02,1],rail:[0x3a3a3a,0.04],dark:[0x22201d,0.04],
  rock:[0x6e3c2e,0.1],rock2:[0x5a3428,0.1],weed:[0x3a4a2a,0.1]});
function oct(x,z,r){var ax=Math.abs(x),az=Math.abs(z);return Math.max(ax,az,(ax+az)*0.7071)<=r;}

W.start({
  camera:{pos:[-24,9,92],target:[2,22,0],fov:48,yawSway:0.02,riseSway:1.2},
  fog:{near:120,far:900},
  shadow:{center:[0,20,0],r:50},
  water:{y:0,rects:[[-700,-900,700,500]],deep:0x1a2c34,shallow:0x3b5860,refl:0.45,clarity:1,steep:0.32,len:36,dir:2.2,distort:0.05,swell:1,foam:0.9,segs:4,speed:0.8},
  birds:null,
  clouds:{n:40,y:[95,150],z:[-1000,-140],span:1700,size:1.5,seed:21},
  storm:{level:0.92,rain:{center:[0,40,40],size:[260,120,220],n:3500},lightning:true,boltCenter:[80,0,-420]},
  lamps:{pts:[[0,39.5,0]],color:0xfff0b0,size:9},
  music:{root:45,scale:[0,2,3,5,7,8,10],step:1.1,density:0.15,lead:'pluck',tone:{bright:0.3,decay:0.998,lp:1500},pad:true,padLp:400,drone:true,nature:['rain','waves','wind','thunder']},
  loopHour:17.5,
  build:function(B){
    var g=B.grid(0.5);
    /* the base: a stout block rising from the sea, darker and weed-stained near the water */
    g.fill(-7.5,7.5,-6,9,-7.5,7.5,function(x,y,z){var flare=y<1?1.0*(1-y)/7:0,r=6.2+flare;if(!oct(x,z,r+0.6)||Math.max(Math.abs(x),Math.abs(z))>r)return -1;
      if(y<1.2)return W.hash(x*2,y*2,z*2)>0.5?P.weed:P.stain;if(y>8.5)return P.gran;var row=Math.floor(y/0.75),c=W.hash(Math.floor(x*1.3+row*7),row,Math.floor(z*1.3));return c>0.75?P.granD:(c>0.4?P.base:P.gran2);});
    /* the octagonal tower: dressed granite courses, small windows up the front, door at the base */
    g.fill(-4,4,9,34,-4,4,function(x,y,z){var r=3.6-(y-9)/25*0.6;if(!oct(x,z,r))return -1;
      if(z>r-0.6&&Math.abs(x)<0.5&&((y>9&&y<11.8)||(((y-13)%5+5)%5<1.4&&y>13&&y<32)))return P.dark;
      var row=Math.floor(y/0.75),c=W.hash(Math.floor((x+z)*1.4+row*3),row,1);return c>0.8?P.granD:(c>0.35?P.gran:P.gran2);});
    /* corbelled top, gallery and railing */
    g.fill(-4.5,4.5,34,37.5,-4.5,4.5,function(x,y,z){var r=3.0+(y-34)/3.5*1.3;return oct(x,z,r)?P.gran:-1;});
    g.fill(-4.6,4.6,37.5,38.8,-4.6,4.6,function(x,y,z){if(!oct(x,z,4.5)||oct(x,z,4.0))return -1;return(y>38.5||(Math.floor((x+z)*2)&1))?P.rail:-1;});
    /* the lantern room: red, glazed band that glows, red dome, vent ball and lightning rod */
    g.cyl(0,0,1.9,37.5,41,function(x,y,z){if(y>38.4&&y<40.6)return(Math.cos(Math.atan2(z,x)*8)>0.85)?P.redD:P.glass;return P.red;});
    g.lathe(0,0,41,43.2,function(y){return 2.05*Math.sqrt(Math.max(0,1-Math.pow((y-41)/2.2,2)));},P.red);
    g.sphere(0,43.6,0,0.45,P.redD);g.box(-0.1,0.1,43.6,45.4,-0.1,0.1,P.rail);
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
