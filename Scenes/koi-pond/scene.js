/* Koi Pond, after Kenroku-en (Kanazawa): the two-legged Kotoji stone lantern standing in the water, a mossy maple,
   clipped azalea mounds, a teahouse on stilts across the still pond, koi under the surface, maple leaves drifting down.
   Reference: Wikipedia lead image of Kenroku-en, "Stone_lantern_Kenrokuen.jpg". Blocks are 0.25 units here. */
(function(){
var W=Wonder;
var P=W.pal({
  stone:[0x9a978c,0.08],stone2:[0x84827a,0.08],stoneD:[0x6a6862,0.08],moss:[0x5f7a3a,0.12],moss2:[0x6f8a42,0.12],grass:[0x6a8a3e,0.12],
  shrub:[0x46703a,0.12],shrub2:[0x557f42,0.12],azalea:[0xd88a92,0.08],flowerY:[0xe6c840,0.08],bed:[0x2a3328,0.1],pebble:[0x5a5a50,0.1],
  bark:[0x6a5a4a,0.1],barkM:[0x6f7a4c,0.1],m1:[0x7aa04a,0.12],m2:[0x93b456,0.12],m3:[0xc46a3a,0.1],m4:[0xd88a4a,0.1],
  pine:[0x2f4f2e,0.12],pine2:[0x3d5f38,0.12],wood:[0x6b4a32,0.08],wood2:[0x8a6646,0.08],plaster:[0xe8e2d6,0.04],roof:[0x4a4a48,0.06],shoji:[0xf0e8cf,0.04,1],lamp:[0xffc070,0,1],
  koiO:[0xe8682a,0.05],koiW:[0xf2efe8,0.04],koiB:[0x222222,0.04],koiY:[0xe8c040,0.05]});
function pond(x,z){var e=Math.hypot(x/44,(z+7)/24)+0.12*(W.fbm(x*0.05,z*0.05,2,4)-0.5);return e<1;}
function ground(x,z){if(pond(x,z))return -1.6;return 0.25+0.6*W.fbm(x*0.04,z*0.04,2,7)+Math.max(0,z-24)*0.03;}
var LX=-6.5,LZ=15.5;   /* the lantern */
var KOI=[];(function(){var r=W.rng(3);for(var i=0;i<9;i++)KOI.push({ax:5+r()*10,az:2+r()*4,cx:-2+r()*10,cz:6+r()*6,kx:1+Math.floor(r()*2),kz:1+Math.floor(r()*3),ph:r()*6.28,y:-0.25-r()*0.3,col:Math.floor(r()*4)});})();

W.start({
  camera:{pos:[-2,4.6,32],target:[3,2.2,-14],fov:52,yawSway:0.01,riseSway:0.2},
  fog:{near:70,far:420},
  shadow:{center:[0,4,0],r:42},
  water:{y:0,rects:[[-60,-40,60,22]],deep:0x1b3a30,shallow:0x3d6650,refl:0.95,clarity:0.6,steep:0.012,len:2.2,dir:0.8,distort:0.012},
  birds:null,
  clouds:{n:8,y:[110,150],z:[-500,-150],span:800},
  lamps:{pts:[[LX,3.55,LZ],[10,3.4,-26.5],[14,3.4,-26.5]],color:0xffc070,size:1.6},
  music:{root:62,scale:[0,1,5,7,8],step:0.8,density:0.32,lead:'pluck',tone:{bright:0.55,decay:0.997},second:'flute',nature:['water','birds','crickets']},
  loopHour:16.6,
  build:function(B){
    B.plane(-3000,3000,-3000,3000,-0.05,0x557a35);
    var g=B.grid(0.25,{floorY:-2});
    /* banks, moss, pond bed with pebbles */
    g.fill(-80,80,-2,2.6,-80,60,function(x,y,z){var h=ground(x,z);if(y>h)return -1;if(h<-1){return W.hash(x*4,1,z*4)>0.85?P.pebble:P.bed;}
      if(y>h-0.3){var n=W.noise(x*0.3,z*0.3,5);return n>0.6?P.moss2:(n>0.25?P.moss:P.grass);}return P.stoneD;});
    /* stones along the water's edge */
    for(var i=0;i<34;i++){var a=W.hash(i,1,7)*6.283,x=Math.cos(a)*44*1.0,z=-7+Math.sin(a)*24*1.0;if(z>16&&Math.abs(x-LX)<6)continue;W.rock(g,x,0.2,z,1+W.hash(i,2,7)*1.6,0.7+W.hash(i,3,7),1+W.hash(i,4,7)*1.4,[P.stone2,P.stone,P.moss],i);}
    /* the Kotoji lantern: two splayed legs (one standing in the water), base, fire box with windows, wide cap and finial */
    g.line(LX-2.1,-1.6,LZ-1.2,LX-0.7,1.7,LZ,0.42,P.stone2);g.line(LX+1.9,0.2,LZ+0.7,LX+0.6,1.7,LZ,0.42,P.stone2);W.rock(g,LX+2.2,0.3,LZ+0.9,1.2,0.6,1.1,[P.stone2,P.moss],77);
    g.box(LX-1.3,LX+1.3,1.7,2.2,LZ-1.3,LZ+1.3,P.stone);g.box(LX-1.0,LX+1.0,2.2,2.5,LZ-1.0,LZ+1.0,P.stone2);
    g.fill(LX-0.85,LX+0.85,2.5,4.1,LZ-0.85,LZ+0.85,function(x,y,z){var lx=Math.abs(x-LX),lz=Math.abs(z-LZ);if(y>2.9&&y<3.8&&((lx<0.35&&lz>0.6)||(lz<0.35&&lx>0.6)))return P.lamp;return P.stone;});
    g.fill(LX-2.2,LX+2.2,4.1,5.0,LZ-2.2,LZ+2.2,function(x,y,z){var r=Math.max(Math.abs(x-LX),Math.abs(z-LZ))*0.8+Math.hypot(x-LX,z-LZ)*0.2,top=5.0-r*0.35;return y<=top&&r<2.15?P.stone:-1;});
    g.sphere(LX,5.2,LZ,0.4,P.stone);g.box(LX-0.15,LX+0.15,5.5,5.9,LZ-0.15,LZ+0.15,P.stone);
    /* the old maple behind the lantern: mossy leaning trunk, spreading branches, mostly green with a turn of red */
    var tx=LX+3,tz=LZ+1.5;g.line(tx,0.4,tz,tx+1.2,6,tz-0.6,0.75,P.barkM);g.line(tx+1.2,6,tz-0.6,tx-5,9.5,tz-2,0.3,P.bark);g.line(tx+1.2,6,tz-0.6,tx+7,10,tz-3,0.3,P.bark);g.line(tx+1,6.5,tz-0.6,tx+2,11,tz+2,0.28,P.bark);
    [[tx-5,10,tz-2,3.4],[tx+7,10.5,tz-3,3.8],[tx+2,11.5,tz+1.5,3.2],[tx+1,12.3,tz-2,3.0]].forEach(function(c,k){g.fill(c[0]-c[3],c[0]+c[3],c[1]-c[3]*0.5,c[1]+c[3]*0.5,c[2]-c[3],c[2]+c[3],function(x,y,z){
      var dx=(x-c[0])/c[3],dy=(y-c[1])/(c[3]*0.45),dz=(z-c[2])/c[3];if(dx*dx+dy*dy+dz*dz>0.8+0.4*W.noise3(x,y,z,k))return -1;var h=W.hash(x*4,y*4,z*4);if(h>0.6)return -1;
      return k===1&&W.noise3(x*0.5,y*0.5,z*0.5,9)>0.55?(h>0.3?P.m3:P.m4):(h>0.3?P.m1:P.m2);});});
    /* clipped azalea mounds and yellow flowers in the foreground */
    [[9,19.5,2.8,1.4],[13,22,2.4,1.2],[16.5,18.5,2.8,1.4],[2.5,22.5,1.5,0.8],[19.5,22.5,2.2,1.1]].forEach(function(s,k){g.ellipsoid(s[0],ground(s[0],s[1])+s[3]*0.5,s[1],s[2],s[3],s[2]*0.8,function(x,y,z){return k===2&&W.hash(x*4,y*4,z*4)>0.4?P.azalea:(W.hash(x*4,y,z)>0.5?P.shrub:P.shrub2);});});
    for(i=0;i<30;i++){var fx=10+W.hash(i,5,5)*9,fz=16.5+W.hash(i,6,5)*2;g.box(fx,fx+0.25,ground(fx,fz),ground(fx,fz)+0.5,fz,fz+0.25,P.flowerY);}
    /* the teahouse on stilts across the pond */
    var HX=12,HZ=-27;for(var sx=-4;sx<=4;sx+=2)for(var sz=-2;sz<=2;sz+=4)g.box(HX+sx-0.15,HX+sx+0.15,-1.6,1.5,HZ+sz-0.15,HZ+sz+0.15,P.wood);
    g.box(HX-4.6,HX+4.6,1.5,1.8,HZ-2.6,HZ+2.6,P.wood2);
    g.fill(HX-4.2,HX+4.2,1.8,4.4,HZ-2.2,HZ+2.2,function(x,y,z){var lx=Math.abs(x-HX),lz=Math.abs(z-HZ);if(lx<3.9&&lz<1.9)return -1;if(Math.abs(((x-HX+20)%2.1)-1.05)<0.15||y>4.1||y<2.0)return P.wood;return z>HZ?P.shoji:P.plaster;});
    g.fill(HX-5.6,HX+5.6,4.4,6.6,HZ-3.6,HZ+3.6,function(x,y,z){var lz=Math.abs(z-HZ),lx=Math.abs(x-HX),top=4.4+(3.6-lz)*0.62;if(lx>5.6-(y-4.4)*0.5)return -1;return y<=top&&y>top-0.4?P.roof:-1;});
    /* the far bank: lawn, Japanese black pines and maples, a dark wall of trees behind */
    for(i=0;i<16;i++){var px=-48+i*6.5+W.hash(i,1,3)*3,pz=-36-W.hash(i,2,3)*10;W.tree(g,i%3?'umbrella':'round',px,ground(px,pz),pz,0.55+W.hash(i,3,3)*0.25,i*7+1,{trunk:P.bark,leaf:i%3?[P.pine,P.pine2]:[P.m1,P.m2,P.shrub]});}
    for(i=0;i<10;i++){var qx=-62+W.hash(i,8,3)*20,qz=-14+W.hash(i,9,3)*30;W.tree(g,'round',qx,ground(qx,qz),qz,0.8,i*11+5,{trunk:P.bark,leaf:[P.pine,P.shrub,P.m1]});}
    B.heightfield({x0:-200,z0:-200,nx:100,nz:60,cell:4,step:1,mask:function(x,z){return z<-50;},h:function(x,z){return 10+8*W.fbm(x*0.03,z*0.03,2,3)+(W.hash(Math.floor(x/4),1,Math.floor(z/4))>0.5?2:0);},
      top:function(x,z){return W.noise(x*0.05,z*0.05,2)>0.5?P.pine:P.pine2;},side:function(){return P.pine;},floor:-1});
  },
  extras:function(E){
    var cols=[[P.koiO,P.koiW],[P.koiW,P.koiO],[P.koiY,P.koiY],[P.koiW,P.koiB]];
    var fish=KOI.map(function(k){var c=cols[k.col];var m=E.model(0.1,function(g){g.fill(-0.5,0.5,-0.4,0.4,-0.9,0.9,function(x,y,z){var t=z/0.9,w=0.32*(1-t*t)*(t<0?1:0.85);
        if(Math.abs(x)>w||Math.abs(y)>w*0.8)return -1;return W.noise3(x*6,y*6,z*6,k.col)>0.5?c[0]:c[1];});
      g.fill(-0.4,0.4,-0.3,0.3,0.8,1.4,function(x,y,z){return Math.abs(x)<(z-0.8)*0.6&&Math.abs(y)<0.06?c[0]:-1;});});m.scale.setScalar(1.7);E.scene.add(m);return m;});
    var lv=E.points(70,{size:0.35,color:0xd0602a,opacity:0.95}),lv2=E.points(50,{size:0.35,color:0xe0a040,opacity:0.95});
    var T2=2*Math.PI/60;
    return function(env){
      KOI.forEach(function(k,i){var t=env.tt*T2,x=k.cx+k.ax*Math.sin(k.kx*t+k.ph),z=k.cz+k.az*Math.sin(k.kz*t+k.ph*1.3),
        dx=k.ax*k.kx*Math.cos(k.kx*t+k.ph),dz=k.az*k.kz*1.3/1.3*Math.cos(k.kz*t+k.ph*1.3);var m=fish[i];m.position.set(x,k.y,z);m.rotation.y=Math.atan2(-dx,-dz)+0.15*Math.sin(env.tt*6+i);});
      [lv,lv2].forEach(function(L,s){var a=L.pos,n=a.length/3;for(var j=0;j<n;j++){var seed=j+s*100,per=60/(2+Math.floor(W.hash(seed,1,1)*3)),t=((env.tt/per+W.hash(seed,2,1))%1+1)%1;
        var sx=-8+W.hash(seed,3,1)*18,sz=6+W.hash(seed,4,1)*14,fall=Math.min(1,t/0.55);var y=11-fall*11.05,drift=Math.sin(t*20+j)*0.8*(1-fall*0.5);
        a[j*3]=sx+drift+(t>0.55?(t-0.55)*3:0);a[j*3+1]=Math.max(0.03,y);a[j*3+2]=sz-fall*8+(t>0.55?(t-0.55)*2:0);}L.done();});};}
});
})();
