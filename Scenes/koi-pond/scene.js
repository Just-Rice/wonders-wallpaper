/* Koi Pond, after Kenroku-en (Kanazawa): the two-legged Kotoji stone lantern standing in the water, a mossy maple,
   clipped azalea mounds, a teahouse on stilts across the still pond, koi under the surface, maple leaves drifting down.
   Reference: Wikipedia lead image of Kenroku-en, "Stone_lantern_Kenrokuen.jpg". Blocks are 0.25 units here.
   Reworked in 0.4.6: the view is from higher on the bank and off to the right, looking down into the pond, so the
   lantern sits in the left third, the maple frames the top left corner and the water is open in front. The koi are
   proper fish now (head, deep body, dorsal fin, pectoral fins, a tail that beats) in the classic varieties, each
   circling its own loop at its own depth so they never swim through one another. Behind the far bank the garden rises
   into a wooded hill in autumn colour with a five-storey pagoda. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), at Kenroku-en in Kanazawa (36.6 N), from what the garden is known for through the year:
     spring: cherry blossom on the far bank and the hill, fresh green on the old maple, petals drifting down, azaleas out
     summer: the garden in deep green, the azaleas still in flower, no falling leaves, crickets at night
     autumn: as before (the reference): the maple turning red, red and gold among the pines on the hill, leaves falling
     winter: snow on the banks, rocks, lanterns and roofs; the maples bare; yukitsuri (the rope cones Kenroku-en ties
       over its pines so heavy snow doesn't break their branches) on the far bank; snow falling; quiet */
var S=W.season(36.56,136.66),WIN=S==='winter',SPR=S==='spring',SUM=S==='summer';
var DEF={
  stone:[0x9a978c,0.08],stone2:[0x84827a,0.08],stoneD:[0x6a6862,0.08],moss:[0x5f7a3a,0.12],moss2:[0x6f8a42,0.12],grass:[0x6a8a3e,0.12],lawn:[0x7a9a46,0.1],lawn2:[0x6c8c3e,0.1],
  shrub:[0x46703a,0.12],shrub2:[0x557f42,0.12],azalea:[0xd88a92,0.08],flowerY:[0xe6c840,0.08],bed:[0x2a3328,0.1],pebble:[0x5a5a50,0.1],
  bark:[0x6a5a4a,0.1],barkM:[0x6f7a4c,0.1],m1:[0x7aa04a,0.12],m2:[0x93b456,0.12],m3:[0xc46a3a,0.1],m4:[0xd88a4a,0.1],m5:[0xb8402e,0.1],m6:[0xd9b24a,0.1],
  pine:[0x2f4f2e,0.12],pine2:[0x3d5f38,0.12],pine3:[0x4a6e40,0.12],wood:[0x6b4a32,0.08],wood2:[0x8a6646,0.08],plaster:[0xe8e2d6,0.04],roof:[0x4a4a48,0.06],shoji:[0x9a8c68,0.04,1],lamp:[0xffc070,0,1],
  red:[0x8f3527,0.06],redD:[0x742a20,0.06],gold:[0xd9b24e,0.04],
  koiO:[0xe8682a,0.05],koiW:[0xf2efe8,0.04],koiB:[0x222222,0.04],koiY:[0xe8c040,0.05],koiR:[0xd8402a,0.05],koiBl:[0x5f7f9a,0.05],
  sn1:[0xf0f3f6,0.03],sn2:[0xdde4ea,0.03],sn3:[0xc8d1db,0.04],ch1:[0xf3c4d2,0.05],ch2:[0xf9e2e8,0.04],ch3:[0xe6a4bc,0.05],rope:[0xcdbb84,0.05]};
/* the maple's colours by season (m1, m2 its green; m3-m6 the red and gold) */
var SEAS={m1:{spring:0x8fbe5a,summer:0x4f7c34},m2:{spring:0xa8ce6c,summer:0x5f8c3c},m3:{spring:0x9ac65e,summer:0x48743a},m4:{spring:0xb2d274,summer:0x5c863e},
  m5:{spring:0x84b04e,summer:0x406a32},m6:{spring:0xbcd880,summer:0x6a9444}};
Object.keys(SEAS).forEach(function(k){var v=SEAS[k][S];if(v!=null)DEF[k][0]=v;});
var P=W.pal(DEF);
function snowy(x,z){var h=W.hash(Math.floor(x*2),5,Math.floor(z*2));return h>0.8?P.sn2:(h>0.12?P.sn1:P.sn3);}
function by(o){return o[S]!==undefined?o[S]:o.autumn;}
function pond(x,z){var e=Math.hypot(x/44,(z+7)/24)+0.12*(W.fbm(x*0.05,z*0.05,2,4)-0.5);return e<1;}
function ground(x,z){if(pond(x,z))return -1.6;return 0.25+0.6*W.fbm(x*0.04,z*0.04,2,7)+Math.max(0,z-24)*0.03+Math.max(0,-38-z)*0.14;}
var LX=-6.5,LZ=15.5;   /* the lantern */
var TX=-17,TZ=17.5;    /* the maple */
/* the koi: loop centre, radii, how many share the loop, direction, depth. Loops at one depth never cross. */
var LOOPS=[{cx:2,cz:10,rx:9,rz:3.2,n:3,dir:1,y:-0.38,laps:1},{cx:16,cz:4,rx:6,rz:4,n:2,dir:-1,y:-0.38,laps:2},
           {cx:4,cz:6,rx:15,rz:6.5,n:4,dir:-1,y:-0.82,laps:1},{cx:-14,cz:2,rx:7,rz:5,n:2,dir:1,y:-1.24,laps:2},{cx:8,cz:-6,rx:12,rz:4,n:3,dir:1,y:-1.24,laps:1}];

W.start({
  camera:{pos:[13,9,34],target:[-1,0,0],fov:47,yawSway:0.01,riseSway:0.25},
  fog:by({autumn:{near:90,far:520},spring:{near:80,far:480},summer:{near:100,far:560},winter:{near:60,far:400}}),
  shadow:{center:[0,4,2],r:52},
  water:{y:0,rects:[[-60,-40,60,22]],deep:WIN?0x1a2e2e:0x1b3a30,shallow:WIN?0x37524e:0x3d6650,refl:0.9,clarity:0.45,steep:0.012,len:2.2,dir:0.8,distort:0.012},
  sun:by({autumn:{az:[1.2,-0.9],tint:[1,0.84,0.62],amt:0.6,boost:1.2,ambient:1.25},spring:{az:[1.2,-0.9],tint:[1,0.88,0.72],amt:0.55,boost:1.15,ambient:1.3},
    summer:{az:[1.2,-0.9],tint:[1,0.86,0.66],amt:0.55,boost:1.25,ambient:1.2},winter:{az:[1.2,-0.9],tint:[1,0.88,0.76],amt:0.5,boost:1.0,ambient:1.35}}),
  sky:by({autumn:undefined,spring:{zenith:'#6e92bf',zamt:0.5,horizon:'#e2e6ea',amt:0.5},summer:{zenith:'#3f76c2',zamt:0.6,horizon:'#d8e6ee',amt:0.5},winter:{zenith:'#8a9db5',zamt:0.7,horizon:'#e4e8ec',amt:0.6}}),
  birds:{kind:'egret',n:WIN?2:3,center:[-1,0],ringH:9,spreadH:2,scale:0.7},
  clouds:{n:by({autumn:12,spring:16,summer:10,winter:20}),y:[110,170],z:[-520,-150],span:900,size:1.4,stormColor:0xe0e4ea},
  storm:WIN?{level:0.25}:null,
  snow:WIN?{n:3000,center:[0,9,0],size:[90,20,80],flake:0.05,sway:0.4}:null,
  lamps:{pts:[[LX,3.55,LZ],[10,3.4,-26.5],[14,3.4,-26.5],[-24,3.0,-35]],color:0xffc070,size:1.6},
  music:{root:62,scale:[0,1,5,7,8],step:0.8,density:WIN?0.26:0.32,lead:'pluck',tone:{bright:0.55,decay:0.997},second:'flute',
    nature:by({autumn:['water','birds','crickets'],spring:['water','birds'],summer:['water','birds','crickets'],winter:['water']})},
  loopHour:16.6,
  build:function(B){
    B.plane(-3000,3000,-3000,3000,-2.1,0x557a35);   /* below the pond bed: a plane just under the surface would hide the fish */
    var g=B.grid(0.25,{floorY:-2}),h5=B.grid(0.5),i;
    /* banks, moss, pond bed with pebbles; the far bank is a lawn rising to the trees */
    g.fill(-80,80,-2,4.6,-66,60,function(x,y,z){var h=ground(x,z);if(y>h)return -1;if(h<-1){return W.hash(x*4,1,z*4)>0.85?P.pebble:P.bed;}
      if(y>h-0.3){if(WIN)return snowy(x,z);var n=W.noise(x*0.3,z*0.3,5);if(z<-33)return n>0.5?P.lawn:P.lawn2;return n>0.6?P.moss2:(n>0.25?P.moss:P.grass);}return P.stoneD;});
    /* stones along the water's edge */
    for(i=0;i<34;i++){var a=W.hash(i,1,7)*6.283,x=Math.cos(a)*44*1.0,z=-7+Math.sin(a)*24*1.0;if(z>16&&Math.abs(x-LX)<6)continue;W.rock(g,x,0.2,z,1+W.hash(i,2,7)*1.6,0.7+W.hash(i,3,7),1+W.hash(i,4,7)*1.4,[P.stone2,P.stone,WIN?P.sn1:P.moss],i);}
    /* the Kotoji lantern: two splayed legs (one standing in the water), base, fire box with windows, wide cap and finial */
    g.line(LX-2.1,-1.6,LZ-1.2,LX-0.7,1.7,LZ,0.42,P.stone2);g.line(LX+1.9,0.2,LZ+0.7,LX+0.6,1.7,LZ,0.42,P.stone2);W.rock(g,LX+2.2,0.3,LZ+0.9,1.2,0.6,1.1,[P.stone2,WIN?P.sn1:P.moss],77);
    g.box(LX-1.3,LX+1.3,1.7,2.2,LZ-1.3,LZ+1.3,P.stone);g.box(LX-1.0,LX+1.0,2.2,2.5,LZ-1.0,LZ+1.0,P.stone2);
    g.fill(LX-0.85,LX+0.85,2.5,4.1,LZ-0.85,LZ+0.85,function(x,y,z){var lx=Math.abs(x-LX),lz=Math.abs(z-LZ);if(y>2.9&&y<3.8&&((lx<0.35&&lz>0.6)||(lz<0.35&&lx>0.6)))return P.lamp;return P.stone;});
    g.fill(LX-2.2,LX+2.2,4.1,5.0,LZ-2.2,LZ+2.2,function(x,y,z){var r=Math.max(Math.abs(x-LX),Math.abs(z-LZ))*0.8+Math.hypot(x-LX,z-LZ)*0.2,top=5.0-r*0.35;return y<=top&&r<2.15?(WIN&&y>top-0.3?P.sn1:P.stone):-1;});
    if(WIN)g.ellipsoid(LX,5.15,LZ,2.0,0.35,2.0,P.sn1);     /* the lantern's cap under a cushion of snow */
    g.sphere(LX,5.2,LZ,0.4,P.stone);g.box(LX-0.15,LX+0.15,5.5,5.9,LZ-0.15,LZ+0.15,P.stone);
    /* the old maple on the left of the bank: a mossy leaning trunk, branches reaching over the lantern, green turning red */
    g.line(TX,0.3,TZ,TX+2.5,6.5,TZ-1,0.8,P.barkM);
    var BR=[[TX+11,10.5,TZ-3.5,3.9,1],[TX-5,10,TZ-2.5,3.4,0],[TX+4,12.3,TZ+2.5,3.3,0],[TX+8,12.6,TZ-8.5,3.2,2],[TX+2,13.2,TZ-3,3.0,0]];
    BR.forEach(function(c){g.line(TX+2.5,6.5,TZ-1,c[0],c[1]-0.6,c[2],0.3,P.bark);});
    if(WIN)BR.forEach(function(c,k){for(var q=0;q<5;q++){var a=q*1.26+k,L=c[3]*0.9;g.line(c[0],c[1]-0.6,c[2],c[0]+Math.cos(a)*L,c[1]+0.5+W.hash(k,q,3)*1.2,c[2]+Math.sin(a)*L,0.12,P.bark);}});
    else BR.forEach(function(c,k){g.fill(c[0]-c[3],c[0]+c[3],c[1]-c[3]*0.5,c[1]+c[3]*0.5,c[2]-c[3],c[2]+c[3],function(x,y,z){
      var dx=(x-c[0])/c[3],dy=(y-c[1])/(c[3]*0.45),dz=(z-c[2])/c[3];if(dx*dx+dy*dy+dz*dz>0.8+0.4*W.noise3(x,y,z,k))return -1;var h=W.hash(x*4,y*4,z*4);if(h>0.6)return -1;
      var red=c[4]===1?W.noise3(x*0.5,y*0.5,z*0.5,9)>0.45:(c[4]===2?W.noise3(x*0.5,y*0.5,z*0.5,4)>0.6:false);return red?(h>0.3?P.m3:P.m4):(h>0.3?P.m1:P.m2);});});
    /* clipped azalea mounds and yellow flowers on the near bank, kept to the corners of the view */
    [[23,19.5,2.8,1.4],[27,22,2.4,1.2],[30,18.5,2.8,1.4],[2,21.5,1.6,0.8],[33,23,2.2,1.1],[-28,20,2.6,1.3]].forEach(function(s,k){var cy=ground(s[0],s[1])+s[3]*0.5;
      g.ellipsoid(s[0],cy,s[1],s[2],s[3],s[2]*0.8,function(x,y,z){if(WIN&&y>cy+s[3]*0.15)return snowy(x,z);
        var bloom=SPR||SUM?(k===2||k%2===0):k===2;return bloom&&W.hash(x*4,y*4,z*4)>0.4?P.azalea:(W.hash(x*4,y,z)>0.5?P.shrub:P.shrub2);});});
    if(!WIN)for(i=0;i<30;i++){var fx=20+W.hash(i,5,5)*11,fz=16.8+W.hash(i,6,5)*2;g.box(fx,fx+0.25,ground(fx,fz),ground(fx,fz)+0.5,fz,fz+0.25,P.flowerY);}
    for(i=0;i<7;i++){var sx2=9+i*0.9+1.6*Math.sin(i*1.1),sz2=31-i*2.1,sy=ground(sx2,sz2);g.fill(sx2-1,sx2+1,sy-0.2,sy+0.2,sz2-0.8,sz2+0.8,function(x,y,z){return Math.hypot((x-sx2)/1.0,(z-sz2)/0.75)<1?(WIN&&y>sy?P.sn2:(W.hash(x*4,i,z*4)>0.6?P.stone:P.stone2)):-1;});}
    /* the teahouse on stilts across the pond */
    var HX=12,HZ=-27;for(var sx=-4;sx<=4;sx+=2)for(var sz=-2;sz<=2;sz+=4)g.box(HX+sx-0.15,HX+sx+0.15,-1.6,1.5,HZ+sz-0.15,HZ+sz+0.15,P.wood);
    g.box(HX-4.6,HX+4.6,1.5,1.8,HZ-2.6,HZ+2.6,P.wood2);
    g.fill(HX-4.2,HX+4.2,1.8,4.4,HZ-2.2,HZ+2.2,function(x,y,z){var lx=Math.abs(x-HX),lz=Math.abs(z-HZ);if(lx<3.9&&lz<1.9)return -1;if(Math.abs(((x-HX+20)%2.1)-1.05)<0.15||y>4.1||y<2.0)return P.wood;return z>HZ?P.shoji:P.plaster;});
    g.fill(HX-5.6,HX+5.6,4.4,6.6,HZ-3.6,HZ+3.6,function(x,y,z){var lz=Math.abs(z-HZ),lx=Math.abs(x-HX),top=4.4+(3.6-lz)*0.62;if(lx>5.6-(y-4.4)*0.5)return -1;return y<=top&&y>top-0.4?(WIN&&y>top-0.2?P.sn1:P.roof):-1;});
    /* the far bank: clipped shrubs along the water, a snow-viewing lantern, black pines and maples in autumn colour */
    for(i=0;i<16;i++){var cx=-40+i*5.4+W.hash(i,4,2)*2,cz=-7-24*Math.sqrt(Math.max(0,1-(cx/44)*(cx/44)))-2.2-W.hash(i,5,2)*2;if(Math.abs(cx-HX)<8)continue;var rr=1.3+W.hash(i,6,2)*1.1;
      var gy=ground(cx,cz)+rr*0.45;g.ellipsoid(cx,gy,cz,rr,rr*0.62,rr*0.9,function(x,y,z){return WIN&&y>gy+rr*0.1?snowy(x,z):(W.hash(x*4,y*2,z*4)>0.5?P.shrub:P.shrub2);});}
    (function(){var x=-24,z=-35,y=ground(x,z);g.box(x-0.25,x+0.25,y,y+1.6,z-0.25,z+0.25,P.stone2);g.box(x-0.7,x+0.7,y+1.6,y+1.9,z-0.7,z+0.7,P.stone);
      g.fill(x-0.55,x+0.55,y+1.9,y+2.8,z-0.55,z+0.55,function(px,py,pz){return(Math.abs(px-x)<0.2||Math.abs(pz-z)<0.2)&&py>y+2.1&&py<y+2.6?P.lamp:P.stone;});
      g.fill(x-1.5,x+1.5,y+2.8,y+3.5,z-1.5,z+1.5,function(px,py,pz){var r=Math.hypot(px-x,pz-z);return r<1.5-(py-y-2.8)*1.6?(WIN&&py>y+3.05?P.sn1:P.stone):-1;});})();
    /* each goes in with W.place so that no two grow into each other; one that has no room steps back (or, at the sides,
       sideways) up to three times, then is left out */
    for(i=0;i<20;i++){var px=-56+i*5.8+W.hash(i,1,3)*3,pz=-38-W.hash(i,2,3)*14,kind=i%3;
      var tsc=0.6+W.hash(i,3,3)*0.3,tcol=kind?{trunk:P.bark,leaf:WIN?[P.sn1,P.pine,P.sn2]:[P.pine,P.pine2,P.pine3]}:
        (WIN?{bare:true,trunk:P.bark,twig:P.bark}:{trunk:P.bark,leaf:SPR?[P.ch1,P.ch2,P.ch3]:(i%2?[P.m3,P.m4,P.m5]:[P.m6,P.m4,P.m2])});
      for(var k=0;k<4;k++){var pz2=pz-k*5;if(W.place(g,function(t){W.tree(t,kind?'umbrella':'round',px,ground(px,pz2),pz2,tsc,i*7+1,tcol);if(WIN&&kind)yukitsuri(t,px,ground(px,pz2),pz2,tsc,i*7+1);}))break;}}
    /* yukitsuri: a pole rising from the middle of the pine's crown, with straw ropes fanned out from its top to the branches
       (the same random draws as the umbrella pine itself, to find its crown) */
    function yukitsuri(t,x,y,z,s,seed){var rr=W.rng((seed|0)+7),h=(8+rr()*3)*s,lx=(rr()-0.5)*2*s,lz=(rr()-0.5)*2*s,R=(4.5+rr())*s,cx=x+lx,cz=z+lz,top=y+h+1.8*s+7.5*s;
      t.box(cx-0.12,cx+0.12,y+h,top,cz-0.12,cz+0.12,P.bark);
      for(var q=0;q<28;q++){var a=q/28*6.283;t.line(cx,top,cz,cx+Math.cos(a)*R*0.92,y+h+0.9*s,cz+Math.sin(a)*R*0.92,0.06,P.rope);}}
    for(i=0;i<12;i++){var qx=(i<6?-66:44)+W.hash(i,8,3)*20,qz=-22+W.hash(i,9,3)*40;
      var scol=WIN?(i%3?{trunk:P.bark,leaf:[P.sn1,P.pine,P.shrub]}:{bare:true,trunk:P.bark,twig:P.bark}):{trunk:P.bark,leaf:i%3?[P.pine,P.shrub,P.m1]:(SPR?[P.ch1,P.ch2,P.ch3]:[P.m3,P.m4,P.m6])};
      for(k=0;k<4;k++){var qx2=qx+(i<6?-1:1)*k*4;if(W.place(g,function(t){W.tree(t,'round',qx2,ground(qx2,qz),qz,0.8,i*11+5,scol);}))break;}}
    /* the wooded hill behind the garden: a canopy of pines and maples, green, gold and red */
    function hill(x,z){return 6+Math.max(0,-56-z)*0.16+7*W.fbm(x*0.02,z*0.02,3,3);}
    B.heightfield({x0:-260,z0:-360,nx:347,nz:203,cell:1.5,step:0.75,mask:function(x,z){return z<-56;},h:function(x,z){return hill(x,z)+1.5*W.noise(x*0.45,z*0.45,6)+(W.hash(Math.floor(x/1.5),1,Math.floor(z/1.5))>0.6?0.75:0);},
      top:function(x,z){var n=W.noise(x*0.3,z*0.3,2),c=W.noise(x*0.11,z*0.11,3)+0.25*(W.hash(Math.floor(x/1.5),3,Math.floor(z/1.5))-0.5);
        if(WIN)return W.hash(Math.floor(x/1.5),7,Math.floor(z/1.5))>0.35?snowy(x,z):(n>0.5?P.pine:P.pine2);
        if(SPR&&c>0.66)return n>0.45?P.ch1:(n>0.25?P.ch2:P.ch3);
        if(c>0.74)return n>0.5?P.m3:P.m5;if(c>0.64)return n>0.5?P.m6:P.m4;return n>0.62?P.pine3:(n>0.35?P.pine2:P.pine);},
      side:function(x,y,z){if(WIN&&W.hash(Math.floor(x/1.5),Math.floor(y/0.75),Math.floor(z/1.5))>0.4)return W.hash(Math.floor(x),9,Math.floor(z))>0.5?P.sn2:P.sn3;   /* snow-laden trees */
        return W.noise(x*0.3,z*0.3,2)>0.5?P.pine:P.pine2;},floor:-1});
    /* the pagoda above the trees: five storeys, upturned eaves, a gilded finial */
    (function(){var cx=-16,cz=-92,y0=Math.round(hill(cx,cz))+2;h5.box(cx-4.5,cx+4.5,y0-8,y0,cz-4.5,cz+4.5,P.stone2);
      for(var k=0;k<5;k++){var bw=3.4-k*0.45,yb=y0+k*4.4;
        h5.fill(cx-bw,cx+bw,yb,yb+3,cz-bw,cz+bw,function(x,y,z){var m=Math.max(Math.abs(x-cx),Math.abs(z-cz)),u=Math.abs(x-cx)>Math.abs(z-cz)?z-cz:x-cx;return m>bw-0.5?((Math.abs(u)<bw-0.9&&y>yb+0.5&&y<yb+2.5&&(Math.floor(u+20)&1))?P.plaster:P.red):P.redD;});
        h5.fill(cx-bw-2.4,cx+bw+2.4,yb+3,yb+4.6,cz-bw-2.4,cz+bw+2.4,function(x,y,z){var ax=Math.abs(x-cx),az=Math.abs(z-cz),m=Math.max(ax,az),e=bw+2.3-(y-yb-3)*1.9,corner=Math.min(ax,az)>bw+0.9;
          if(y<yb+3.5)return m<=e+(corner?0:0)&&m>e-2.6?(corner&&m>bw+1.6?-1:P.roof):-1;return m<=e?(m>e-1.1?P.roof:-1):((corner&&m<=bw+2.3&&y<yb+4.1)?P.roof:-1);});}
      h5.box(cx-0.25,cx+0.25,y0+22,y0+27.5,cz-0.25,cz+0.25,P.gold);for(var q=0;q<4;q++)h5.box(cx-0.75,cx+0.75,y0+23+q*1,y0+23.5+q*1,cz-0.75,cz+0.75,P.gold);})();
  },
  extras:function(E){var T=E.T;
    /* varieties: kohaku (white and red), sanke (white, red, black flecks), showa (black, red, white), ogon (gold), asagi (blue-grey, orange fins), tancho (white with one red spot) */
    function koiCol(kind,x,y,z,sd,fin){var n=W.noise3(x*2.2+sd,y*2.2,z*1.6,sd),m=W.noise3(x*5+sd*3,y*5,z*5,sd+7);
      if(kind===0)return n>0.52?P.koiR:P.koiW;if(kind===1)return m>0.74?P.koiB:(n>0.55?P.koiR:P.koiW);if(kind===2)return n>0.6?P.koiR:(n>0.4?P.koiW:P.koiB);
      if(kind===3)return m>0.7?P.koiO:P.koiY;if(kind===4)return fin||y<-0.05?P.koiO:(m>0.5?P.koiBl:P.koiW);return(z<-0.75&&z>-1.25&&Math.abs(x)<0.2&&y>0)?P.koiR:P.koiW;}
    function koi(kind,sd,sc){var grp=new T.Group();
      var body=E.model(0.08,function(g){g.fill(-0.8,0.8,-0.3,0.42,-1.5,1.25,function(x,y,z){var t=(z+1.45)/2.65,w=0.3*Math.pow(Math.sin(Math.PI*Math.pow(t,0.62)),0.8)*(1-0.55*t*t)+0.03,ax=Math.abs(x);
          if(t<0||t>1)return -1;
          if(ax*ax/(w*w)+y*y/(w*w*0.52)<=1)return(t<0.1&&ax>w*0.55&&y>0.02)?P.koiB:koiCol(kind,x,y,z,sd,false);                 // body, with eyes
          if(ax<0.045&&y>0&&y<w*0.72+0.13*Math.sin(Math.PI*W.clamp((t-0.3)/0.4,0,1))&&t>0.3&&t<0.7)return koiCol(kind,x,y,z,sd,true);   // dorsal fin
          var pf=(t-0.22)/0.16;if(pf>0&&pf<1&&Math.abs(y+0.02)<0.045&&ax>w*0.8&&ax<w*0.8+0.42*Math.sin(Math.PI*pf)*(0.5+pf*0.5))return koiCol(kind,x,y,z,sd,true);   // pectoral fins
          var vf=(t-0.6)/0.12;if(vf>0&&vf<1&&Math.abs(y+0.03)<0.045&&ax>w*0.7&&ax<w*0.7+0.2*Math.sin(Math.PI*vf))return koiCol(kind,x,y,z,sd,true);                     // pelvic fins
          return -1;});});
      var tail=E.model(0.08,function(g){g.fill(-0.5,0.5,-0.06,0.1,0,0.95,function(x,y,z){var t=z/0.95,ax=Math.abs(x),w=0.06+0.42*Math.pow(t,1.3);if(ax>w)return -1;if(t>0.7&&ax<(t-0.7)*0.9)return -1;return koiCol(kind,x,0.2,z+1.3,sd,true);});});
      tail.position.set(0,0,1.2);grp.add(body);grp.add(tail);grp.scale.setScalar(sc);grp.userData.tail=tail;E.scene.add(grp);return grp;}
    var FISH=[],r=W.rng(3),nk=0;
    LOOPS.forEach(function(lp){for(var i=0;i<lp.n;i++){var m=koi(nk%6,nk*13+2,0.82+r()*0.28);m.userData.lp=lp;m.userData.ph=(i+0.12*(r()-0.5))/lp.n+r()*0.0;m.userData.k=nk;nk++;FISH.push(m);}});
    var NL=by({autumn:[70,50],spring:[90,70],summer:[0,0],winter:[0,0]}),LC=SPR?[0xf2bccb,0xfae6ec]:[0xd0602a,0xe0a040];
    var lv=E.points(Math.max(1,NL[0]),{size:SPR?0.28:0.35,color:LC[0],opacity:NL[0]?0.95:0}),lv2=E.points(Math.max(1,NL[1]),{size:SPR?0.28:0.35,color:LC[1],opacity:NL[1]?0.95:0});
    return function(env){
      FISH.forEach(function(m){var lp=m.userData.lp,a=lp.dir*2*Math.PI*(env.tt/60*lp.laps+m.userData.ph),vx=-lp.rx*Math.sin(a)*lp.dir,vz=lp.rz*Math.cos(a)*lp.dir,wag=Math.sin(env.tt*2*Math.PI*1.5+m.userData.k*1.7);
        m.position.set(lp.cx+lp.rx*Math.cos(a),lp.y,lp.cz+lp.rz*Math.sin(a));m.rotation.y=Math.atan2(-vx,-vz)+0.07*wag;m.userData.tail.rotation.y=-0.45*wag;});
      [lv,lv2].forEach(function(L,s){var a=L.pos,n=a.length/3;for(var j=0;j<n;j++){var seed=j+s*100,per=60/(2+Math.floor(W.hash(seed,1,1)*3)),t=((env.tt/per+W.hash(seed,2,1))%1+1)%1;
        var sx=TX-6+W.hash(seed,3,1)*22,sz=TZ-12+W.hash(seed,4,1)*14,fall=Math.min(1,t/0.55);var y=11-fall*11.05,drift=Math.sin(t*20+j)*0.8*(1-fall*0.5);
        a[j*3]=sx+drift+(t>0.55?(t-0.55)*3:0);a[j*3+1]=Math.max(0.03,y);a[j*3+2]=sz-fall*4+(t>0.55?(t-0.55)*2:0);}L.done();});};}
});
})();
