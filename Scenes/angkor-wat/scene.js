/* Angkor Wat, rebuilt in 0.4.3 from the Wikipedia lead photograph "Angkor_Wat.jpg" (the view across the north pond).
   The camera position was solved from the photo: the five towers stand in a quincunx 27 m out from the centre, and the
   way the far pair sits inside the near pair (screen offsets -0.13, -0.095, +0.08, +0.135 from the central tower) puts
   the eye about 350 m west of the centre and 77 m north of the axis, with a 40 degree horizontal field (24 vertical).
   Heights follow the real temple, 1 unit = 1 m: outer gallery roof 10.6, second enclosure 17, the upper level (Bakan)
   floor 23, corner towers 52, central tower 65. Towers are lotus buds of seven or nine diminishing storeys with
   cornices and antefixes; galleries have pillars, a half-gallery in front and ribbed vault roofs.
   +z is west (towards the camera), +x is south (right of frame). The sun rises behind the towers and sets behind the camera. */
(function(){
var W=Wonder;
/* ---- seasons (0.5.0), Siem Reap (13.4 N): a dry season (November to April) and the monsoon (May to October)
     spring: the end of the dry season: the pond low with a muddy margin, a few brown lotus pads and no flowers, the grass
       burnt yellow, a hazy, smoky sunrise
     summer: the monsoon: the lotus in full flower, the lawns lush, big clouds lit by the sunrise
     autumn: as before (the reference): the pond full under its pads and flowers after the rains
     winter: the cool dry season: the pond still full, the lotus fading, a clear, crisp sunrise */
var S=W.season(13.41,103.87),SPR=S==='spring',SUM=S==='summer',WIN=S==='winter';
function by(o){return o[S]!==undefined?o[S]:o.autumn;}
var P=W.pal({
  mud:[0x6e5c42,0.08],mud2:[0x5f5038,0.08],
  st:[0x837b69,0.07],st2:[0x736c5c,0.07],stL:[0x9d937f,0.06],stD:[0x575246,0.07],stK:[0x433f36,0.07],moss:[0x6a6e52,0.08],
  roof:[0x56524a,0.06],roof2:[0x646056,0.06],dark:[0x25221d,0.04],
  later:[0xb5683c,0.08],later2:[0xa45a32,0.08],grass:[by({autumn:0x7d9a45,spring:0xa8a058,summer:0x6e9a40,winter:0x86984a}),0.1],grass2:[by({autumn:0x6d8a3c,spring:0x98904e,summer:0x5e8a38,winter:0x768a42}),0.1],grass3:[by({autumn:0x8da44c,spring:0xb8ac62,summer:0x7caa48,winter:0x94a252}),0.09],
  pad:[0x4f7c3a,0.1],pad2:[0x5f8c44,0.1],pad3:[0x7a6a42,0.1],pad4:[0x8a5a40,0.09],lotus:[0xe58aaa,0.05],
  trunk:[0x5e5040,0.07],palm:[0x41652f,0.11],palm2:[0x557a3a,0.11],leaf:[0x34582c,0.12],leaf2:[0x456c33,0.12],leaf3:[0x2a4a27,0.12]});
function stone(x,y,z){var n=W.noise3(x*0.11,y*0.07,z*0.11,5);if(n>0.64)return P.stL;if(n<0.3)return P.stK;return W.hash(Math.floor(x/1.5),Math.floor(y),Math.floor(z/1.5))>0.5?P.st:P.st2;}
/* a prasat: a square cella with redented corners and a pedimented porch on each face, under a lotus bud of n storeys */
function prasat(g,cx,cz,y0,yc,yt,W0,n,ruin){var hh=yt-yc,th=hh/n,top=ruin?yc+hh*ruin:yt;
  g.fill(cx-W0-3,cx+W0+3,y0,yt+2.5,cz-W0-3,cz+W0+3,function(x,y,z){var dx=Math.abs(x-cx),dz=Math.abs(z-cz),m=Math.max(dx,dz),mn=Math.min(dx,dz);
    if(y<yc){                                                                       // the cella and its porches
      var ped=yc-1.2-(mn/(0.46*W0))*(yc-y0)*0.42;
      if(mn<0.46*W0&&m<=W0+2&&y<ped+2.2)return(mn<0.9&&y<y0+3&&m>W0)?P.dark:(y>ped+1.4||m>W0+1.4?P.stL:stone(x,y,z));
      if(m>W0||dx+dz>W0*1.7)return -1;return(y>yc-0.8)?P.stL:stone(x,y,z);}
    if(y>=top)return(!ruin&&m<0.5&&y<yt+2)?P.stD:-1;
    var k=Math.floor((y-yc)/th),f=(y-yc)/th-k,w=W0*Math.pow(1-Math.pow(k/n,1.9),0.72)*(1-0.07*f),lip=f>0.76?0.5:0,ante=(f<0.34&&k>0&&(mn<0.6||dx+dz>w*1.52))?0.5:0,wl=w+lip+ante;
    if(ruin&&y>top-2.5*W.noise(x*0.4,z*0.4,9))return -1;
    if(m>wl*(mn<0.4*w?1.08:1)||dx+dz>wl*1.68)return -1;
    if(lip)return P.stL;if(f<0.14)return P.stK;return stone(x,y,z);});}
/* a roofed gallery along one axis. Local coords: L along its length, d across (+ towards the front it faces).
   Back wall, a row of square pillars, a ribbed vault roof with a crest; optionally a lower half-gallery in front. */
function gallery(g,o){var alongX=o.along==='x',y0=o.y0,half=o.half?1:0;
  g.fill(alongX?o.a0:o.c-6,alongX?o.a1:o.c+6,y0,y0+7,alongX?o.c-6:o.a0,alongX?o.c+6:o.a1,function(x,y,z){var Lc=alongX?x:z,d=((alongX?z:x)-o.c)*o.face,h=y-y0;
    if(d<-2.75||d>(half?5.25:2.75))return -1;
    if(h>=3.2&&d<=2.75){var rt=3.2+2.3*Math.sqrt(Math.max(0,1-(d/2.95)*(d/2.95)));                       // the main vault
      if(h<rt)return(h<3.7&&d>2.2)?P.stL:((Math.floor(Lc)&1)?P.roof:P.roof2);
      if(Math.abs(d)<0.3&&h<rt+0.6&&(Math.floor(Lc*1.0)&1))return P.roof2;return -1;}                    // crest stones along the ridge
    if(half&&d>2.75){var hr=3.3-(d-2.75)*0.42;if(h>=hr-0.6)return h<hr?((Math.floor(Lc)&1)?P.roof:P.roof2):-1;      // the half-gallery roof
      if(d>4.4&&d<=5.0)return(((Lc%2)+2)%2<0.6)?P.stL:-1;return -1;}
    if(d<-1.9)return(h>1.2&&h<2.4&&((Lc%4)+4)%4<1.2&&!half)?P.dark:stone(x,y,z);                          // back wall (with balustered windows when it is the facade)
    if(d>1.9&&d<=2.5)return(((Lc%2)+2)%2<0.6||h>2.8)?P.stL:-1;                                             // pillars under the eave
    return h<0.3?P.st2:-1;});}
function sugarPalm(g,x,z,h,sd){var lean=(W.hash(sd,2,1)-0.5)*0.1,tx=x+lean*h;g.line(x,0,z,tx,h,z,0.4,P.trunk);
  for(var k=0;k<46;k++){var a=k*2.4+sd,el=(k/46-0.3)*2.3,L=3.4+W.hash(k,sd,3)*1.4,dx=Math.cos(a)*Math.cos(el),dy=Math.sin(el),dz=Math.sin(a)*Math.cos(el);
    g.line(tx,h,z,tx+dx*L,h+dy*L-(el<0.2?0.8:0),z+dz*L,0.3,k&1?P.palm:P.palm2);}}

W.start({
  camera:{pos:[-77,1.7,350],target:[-9,9.5,0],fov:24,yawSway:0.004,riseSway:0.25},
  shadow:{center:[-10,20,70],r:175},
  /* spring: the pond lower (between the bed's top at -0.5 and the pads' at -0.25, so nothing lies in the water's plane) */
  water:{y:SPR?-0.42:-0.3,rects:[[-150,280,-18,366]],deep:0x2f3d36,shallow:0x5b6a5a,refl:1.05,clarity:0.97,steep:0.02,len:3,dir:0.4,distort:0.015},
  birds:{kind:'egret',n:7,center:[0,0],ringH:18,spreadH:9,scale:0.6,depth:[0.2,0.6]},
  clouds:{n:by({autumn:26,spring:10,summer:34,winter:12}),y:[120,330],z:[-1300,-350],span:2400,size:SUM?3.8:3.2,seed:4},
  music:{root:52,scale:[0,1,3,7,8],step:0.5,density:0.45,lead:'gamelan',drone:true,nature:SPR?['birds','wind']:['birds','crickets']},
  sun:by({autumn:{az:[2.95,0.3],tint:[1,0.76,0.48],amt:0.85,boost:1.3,ambient:1.6},spring:{az:[2.95,0.3],tint:[1,0.7,0.42],amt:0.9,boost:1.2,ambient:1.6},
    summer:{az:[2.95,0.3],tint:[1,0.74,0.48],amt:0.85,boost:1.25,ambient:1.6},winter:{az:[2.95,0.3],tint:[1,0.8,0.56],amt:0.8,boost:1.3,ambient:1.6}}),
  sky:by({autumn:{horizon:'#f6c79e',amt:0.7,zenith:'#3d78c8',zamt:0.6},spring:{horizon:'#eec4a0',amt:0.85,zenith:'#9aa8b8',zamt:0.6},
    summer:{horizon:'#f2c6a2',amt:0.7,zenith:'#5a80b8',zamt:0.6},winter:{horizon:'#f4d0a8',amt:0.7,zenith:'#2f74cc',zamt:0.7}}),
  fog:by({autumn:{near:520,far:2800},spring:{near:300,far:1800},summer:{near:460,far:2500},winter:{near:600,far:3200}}),
  loopHour:6.5,
  build:function(B){
    B.plane(-4000,4000,-4000,4000,-1.4,by({autumn:0x6e8a3c,spring:0x98904e,summer:0x5e8a38,winter:0x768a42}));
    /* the forest all round the temple enclosure */
    B.heightfield({x0:-1500,z0:-1700,nx:300,nz:230,cell:10,step:2,mask:function(x,z){return Math.abs(x)>170||z<-170;},h:function(x,z){return 12+12*W.fbm(x*0.012,z*0.012,3,4);},
      top:function(x,z,y){var n=W.noise(x*0.03,z*0.03,2);return n>0.6?P.leaf2:(n>0.35?P.leaf:P.leaf3);},side:function(){return P.leaf3;},floor:-1});
    var g=B.grid(0.5,{floorY:-1}),pg=B.grid(0.25),i;
    /* lawn between the pond and the temple, the laterite bank at the pond's edge */
    g.fill(-260,180,-0.5,0,-170,380,function(x,y,z){if(x>-150&&x<-18&&z>280&&z<366)return -1;if(Math.abs(x)<104&&z<96&&z>-110)return -1;var n=W.fbm(x*0.04,z*0.04,3,8);
      if(z>276&&x<-14&&x>-154&&z<370)return n>0.5?P.later:P.later2;return n>0.6?P.grass3:(n>0.42?P.grass:P.grass2);});
    g.fill(-156,-12,-1,-0.5,276,370,function(){return P.stD;});
    /* lotus pads over the far three quarters of the pond; open water nearest the camera holds the reflection */
    pg.fill(-150,-18,-0.5,-0.25,280,340,function(x,y,z){if(z>333-W.fbm(x*0.05,3,2,5)*14)return -1;var c=W.hash(Math.floor(x/1.25),1,Math.floor(z/1.25)),dx=((x%1.25)+1.25)%1.25-0.62,dz=((z%1.25)+1.25)%1.25-0.62;
      if(c<(SPR?0.78:SUM?0.2:0.3)||dx*dx+dz*dz>0.3)return -1;var t=W.noise(x*0.06,z*0.06,7);
      if(SPR)return c>0.88?P.pad4:P.pad3;if(WIN&&t>0.45)return c>0.6?P.pad3:P.pad4;           /* dry: few pads, brown; cool season: fading */
      return c>0.93?P.pad4:(t>0.62?(c>0.6?P.pad3:P.pad4):(c>0.62?P.pad2:P.pad));});
    /* spring: the low water leaves a muddy margin round the pond (its top at -0.25, clear of the water at -0.42) */
    if(SPR)pg.fill(-152,-16,-0.5,-0.25,278,368,function(x,y,z){var e=Math.min(x+150,-18-x,z-280,366-z)+2*W.noise(x*0.1,z*0.1,4);return e<3.2?(W.hash(Math.floor(x*2),3,Math.floor(z*2))>0.5?P.mud:P.mud2):-1;});
    for(i=0;i<by({autumn:220,spring:0,summer:340,winter:40});i++){var lx=-148+W.hash(i,1,5)*128,lz=282+W.hash(i,2,5)*36;pg.box(lx-0.125,lx+0.125,-0.25,0.12,lz-0.125,lz+0.125,P.lotus);}
    /* ---- the outer (third) enclosure: plinth, the long west gallery with its half-gallery, corner pavilions ---- */
    g.fill(-106,106,0,3.5,96,119,function(x,y,z){var s=119-(y>2.4?3:(y>1.2?1.5:0));if(z>s)return -1;return(y>3.1||Math.abs(y-1.2)<0.26||Math.abs(y-2.4)<0.26)?P.stL:stone(x,y,z);});
    gallery(g,{along:'x',a0:-100,a1:100,c:109.5,face:1,y0:3.5,half:true});
    [-100,100].forEach(function(cx){g.fill(cx-7,cx+7,3.5,17.5,102.5,116.5,function(x,y,z){var m=Math.max(Math.abs(x-cx),Math.abs(z-109.5)),mn=Math.min(Math.abs(x-cx),Math.abs(z-109.5));
        if(y<9)return m<6?(mn<1&&y<6.5&&m>5?P.dark:stone(x,y,z)):-1;var k=Math.floor((y-9)/2.2),s=6.4-k*1.5-((y-9)-k*2.2)*0.2;if(s<0.6)return -1;return m<s?((y-9)-k*2.2>1.7?P.stL:(k?stone(x,y,z):P.roof)):-1;});});
    /* the west entrance: three gate pavilions with pedimented porches; the middle one keeps the stump of its tower */
    [[0,19,1],[-17,15,0.6],[17,15,0.6]].forEach(function(q){var cx=q[0];
      g.fill(cx-5.5,cx+5.5,3.5,13,103,123,function(x,y,z){var ax=Math.abs(x-cx);if(z>116){var pd=9.2+(4.2-ax)*0.75;if(ax>4.2||y>pd)return -1;                 // the porch and its pediment
          if(y>8.4)return(z>121.5||y>pd-0.6)?P.stL:P.roof;return(ax>3.4&&(z>121.5||z<117.2))?P.stL:(y<4?P.st2:-1);}
        if(ax>5)return -1;if(y<10)return(ax<1.2&&y<7.5&&z>115.4)?P.dark:stone(x,y,z);var rr=10+(5-ax)*0.6;return y<rr?((Math.floor(z)&1)?P.roof:P.roof2):-1;});
      prasat(g,cx,109.5,10,12.5,q[1]+6,4.2,4,q[2]*0.62);});
    g.fill(-22,22,0,2.4,119,152,function(x,y,z){return(y>2||Math.abs(x)>21||z>151)?P.stL:P.st2;});                                       // the cruciform terrace
    g.fill(-5,5,0,1.6,152,300,function(x,y,z){return y>1.2?P.stL:P.st;});                                                               // the causeway
    /* ---- the second enclosure: a high plinth, galleries on the west and north faces, ruined corner towers ---- */
    g.fill(-59,59,3.5,10,-65,65,function(x,y,z){var k=(y-3.5)/6.5,s=1-k*0.04;if(Math.abs(x)>59*s||Math.abs(z)>65*s)return -1;return(Math.abs(y-6.7)<0.3||y>9.5)?P.stL:stone(x,y,z);});
    gallery(g,{along:'x',a0:-50,a1:50,c:55,face:1,y0:10});gallery(g,{along:'z',a0:-55,a1:55,c:-50,face:-1,y0:10});gallery(g,{along:'z',a0:-55,a1:55,c:50,face:1,y0:10});
    [[-50,55],[50,55],[-50,-55],[50,-55]].forEach(function(c){prasat(g,c[0],c[1],10,17,29,4.4,5,0.62);});
    /* ---- the Bakan: a steep stepped base, its galleries, the four corner towers and the great central tower ---- */
    g.fill(-40,40,10,23,-40,40,function(x,y,z){var k=Math.floor((y-10)/4.34),s=39-k*1.25-((y-10)-k*4.34)*0.16,ax=Math.abs(x),az=Math.abs(z),m=Math.max(ax,az),mn=Math.min(ax,az);if(m>s)return -1;
      if(mn<3&&m>s-3.2)return((Math.floor(y*2)&1)?P.stL:P.st);                                                               // the stairways, one to each face
      return((y-10)-k*4.34>3.8)?P.stL:stone(x,y,z);});
    gallery(g,{along:'x',a0:-27,a1:27,c:28.5,face:1,y0:23});gallery(g,{along:'x',a0:-27,a1:27,c:-28.5,face:-1,y0:23});
    gallery(g,{along:'z',a0:-27,a1:27,c:-28.5,face:-1,y0:23});gallery(g,{along:'z',a0:-27,a1:27,c:28.5,face:1,y0:23});
    gallery(g,{along:'x',a0:-27,a1:27,c:0,face:1,y0:23.6});gallery(g,{along:'z',a0:-27,a1:27,c:0,face:1,y0:23.6});
    [[-27,27],[27,27],[-27,-27],[27,-27]].forEach(function(c){prasat(g,c[0],c[1],23,31,52,5,7,0);});
    prasat(g,0,0,23,36,65,8,9,0);
    /* ---- trees and sugar palms, placed from the photo ---- */
    sugarPalm(g,-92,150,22,1);sugarPalm(g,19,150,21,2);sugarPalm(g,31,138,17,3);sugarPalm(g,-118,128,15,4);sugarPalm(g,44,165,19,5);
    [[-65,126,1.9],[-52,128,1.6],[-37,125,1.8],[-15,128,2.2],[24,134,2.6],[36,150,2.9],[52,140,2.6],[-108,122,2.3],[-128,140,2.8],[-142,170,3],[-150,210,3.1],[62,170,3],[78,150,2.8],[-80,123,1.5]].forEach(function(t,k){
      W.tree(g,'jungle',t[0],0,t[1],t[2]*0.8,k*17+3,{trunk:P.trunk,leaf:[P.leaf,P.leaf2,P.leaf3]});});
  }
});
})();
