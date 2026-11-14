/* Machu Picchu, reworked in 0.4.1 after the Wikimedia photograph "Machu Picchu1.jpg" (the classic 16:9 view). Measured from the
   photo (fractions of the frame): Huayna Picchu apex at (0.515, 0.11), its steep rock face falling left to (0.38, 0.42) and a long
   cliffed shoulder to the right to (0.95, 0.58); the rocky Huchuy Picchu knob at (0.22, 0.40); the green plaza at (0.38, 0.75);
   ruins in long diagonal rows of roofless gabled stone houses on the left, a dense cluster on the right, terraces stepping
   down the right slope. Houses are built rotated, in 1/4-unit blocks. */
(function(){
var W=Wonder;
var P=W.pal({
  grass:[0x8bb050,0.1],grass2:[0x7ba043,0.1],terr:[0x86ab4a,0.1],stone:[0x9a968a,0.1],stone2:[0x848177,0.1],stone3:[0xaaa597,0.08],granite:[0x6f6d66,0.12],rockB:[0x7d7a69,0.12],rockC:[0x938f7c,0.1],
  f1:[0x2c5629,0.14],f2:[0x3b6a33,0.14],f3:[0x4c7c3b,0.12],moss:[0x5d7a44,0.12],thatch:[0x8f6c3a,0.1],thatch2:[0x7a5a2e,0.1],dark:[0x2a2622,0.04],
  llama:[0xe8e0d0,0.05],llamaB:[0x7a5a3c,0.05],path:[0xa89a7e,0.08]});
var MN=new Map();function key(x,z){return Math.round(x*2)*1e6+Math.round(z*2);}
function Hraw(x,z){
  var xc=12*Math.sin(z*0.008),ax=Math.abs(x-xc),ridge=8+18*W.fbm(z*0.006,3.3,2,4);
  var h=ridge-Math.max(0,ax-55)*1.25-Math.max(0,ax-150)*0.6+(W.fbm(x*0.02,z*0.02,3,7)-0.5)*26*W.sm(50,120,ax);
  h-=Math.max(0,-z-120)*0.35*W.sm(40,0,Math.hypot(x+15,z+175)>70?40:0);
  /* Huayna Picchu: an irregular, steep peak (only raises the ground near itself) */
  /* Huayna Picchu: a tall, steep, rounded peak with sheer sides; Huchuy Picchu, a smaller knob in front of it */
  var dH=Math.hypot((x+18-(z+200)*0.25)/1.0,(z+200)/1.2)*(0.8+0.4*W.fbm(x*0.03,z*0.03,3,11));
  if(dH<100)h=Math.max(h,-170+300*Math.sqrt(Math.max(0,1-Math.pow(dH/100,2)))*(0.9+0.1*Math.pow(1-dH/100,0.3))+(W.ridge(x*0.04,z*0.04,3,9)-0.5)*26*W.sm(100,20,dH));
  var dU=Math.hypot(x+56,z+128)*(0.85+0.3*W.noise(x*0.06,z*0.06,13));if(dU<34)h=Math.max(h,-40+88*Math.sqrt(1-Math.pow(dU/34,2)));
  var dm=Math.hypot(x-62,z+150)*(0.85+0.3*W.noise(x*0.05,z*0.05,4));if(dm<48)h=Math.max(h,-60+95*Math.pow(1-dm/48,1.2));
  if(z>140)h+= (z-140)*0.9;
  return Math.max(-236,h);}
/* the citadel: broad stepped platforms */
function plat(x,z){var e=Math.hypot(x/66,z/48);return e;}
function H(x,z){var k=key(x,z),v=MN.get(k);if(v!==undefined)return v;var h=Hraw(x,z),e=plat(x,z);
  if(e<1.0){var hp=2+0.12*Math.max(0,-x-15)+0.05*Math.max(0,x-25)-0.02*z;hp=Math.round(hp/2)*2;h=W.lerp(hp,h,W.sm(0.85,1.0,e));h=e<0.85?hp:Math.round(h/2)*2;}
  else if(e<2.6&&h>-70){h=Math.floor(h/3)*3;}
  MN.set(k,h);return h;}
function terrZone(x,z){var e=plat(x,z);return e>=1.0&&e<2.6&&H(x,z)>-70;}
function topC(x,z,y){var e=plat(x,z);if(e<1)return Math.abs(x)<14&&Math.abs(z)<30?P.grass:(W.hash(x,1,z)>0.5?P.grass:P.grass2);
  if(terrZone(x,z))return P.terr;
  var s=Math.abs(H(x+1.5,z)-H(x-1.5,z))+Math.abs(H(x,z+1.5)-H(x,z-1.5));if(s>7)return W.hash(x,2,z)>0.5?P.granite:P.stone2;
  var n=W.noise(x*0.08,z*0.08,5);return n>0.6?P.f3:n>0.3?P.f2:P.f1;}
function sideC(x,y,z){if(terrZone(x,z)||plat(x,z)<1){var c=W.hash(Math.floor(x*1.5)+Math.floor(y*2)*7,Math.floor(y*2),Math.floor(z*1.5));return c>0.66?P.stone3:(c>0.3?P.stone:P.stone2);}
  var h=H(x,z);if(y>h-2.5&&y<90)return W.noise(x*0.1,z*0.1,3)>0.5?P.f3:P.f2;
  var n=W.noise(x*0.05+z*0.02,y*0.12,z*0.05);return n>0.62?P.rockC:(n>0.38?P.rockB:(W.hash(Math.floor(x),Math.floor(y/3),Math.floor(z))>0.7?P.moss:P.granite));}
function llama(g,x,z,rot,col){var y=H(x,z),ca=Math.cos(rot),sa=Math.sin(rot);
  g.fill(x-3,x+3,y,y+4.5,z-3,z+3,function(wx,wy,wz){var lx=(wx-x)*ca+(wz-z)*sa,lz=-(wx-x)*sa+(wz-z)*ca,ly=wy-y;
    function e(cx,cy,cz,rx,ry,rz){var a=(lx-cx)/rx,b=(ly-cy)/ry,c=(lz-cz)/rz;return a*a+b*b+c*c<=1;}
    if(e(0,1.9,0,1.3,0.6,0.55)||e(1.1,2.9,0,0.3,0.9,0.3)||e(1.35,3.7,0,0.5,0.3,0.28))return col;
    if(ly>3.9&&ly<4.3&&Math.abs(lx-1.2)<0.15&&Math.abs(Math.abs(lz)-0.15)<0.1)return col;
    for(var i=0;i<4;i++){var fx=i<2?0.8:-0.8,fz=(i%2)?0.3:-0.3;if(Math.abs(lx-fx)<0.18&&Math.abs(lz-fz)<0.18&&ly<1.5)return col;}
    return -1;});}

W.start({
  camera:{pos:[54,44,76],target:[-24,30,-96],fov:56,yawSway:0.012,riseSway:0.8},
  sun:{az:[1.0,-0.9],tint:[1,0.88,0.7],amt:0.55,boost:1.25,ambient:1.3},
  fog:{near:300,far:2100},
  shadow:{center:[-10,10,-60],r:175},
  water:{y:-232,rects:[[-2000,-2000,2000,2000]],deep:0x2b3d33,shallow:0x5a6f52,refl:0.7,clarity:1,steep:0.06,len:10},
  birds:{n:8,center:[0,-70],ringR:95,ringH:45,spreadH:14,scale:1.6},
  clouds:{n:14,y:[-95,-30],z:[-900,-200],span:1400,size:1.8,seed:5},
  music:{root:64,scale:[0,2,4,7,9],step:0.7,density:0.38,lead:'flute',second:'pluck',tone2:{bright:0.7,decay:0.995},pad:true,padLp:500,nature:['wind','birds']},
  loopHour:16.8,
  build:function(B){
    B.heightfield({x0:-210,z0:-270,nx:280,nz:320,cell:1.5,step:1,h:H,top:topC,side:sideC,floor:-240,shadow:true});
    B.heightfield({x0:-1800,z0:-2000,nx:360,nz:400,cell:10,step:4,mask:function(x,z){return!(x>-210&&x<210&&z>-270&&z<210);},
      h:function(x,z){var b=Hraw(x,z),r=Math.pow(W.ridge(x/460+2,z/460,4,12),1.25);return Math.max(b,-235+(140+300*W.fbm(x*0.002,z*0.002,2,3))*r*W.sm(150,520,Math.hypot(x,z+100)));},
      top:function(x,z,y){return y>220?P.llama:y>60?P.granite:topC(x,z,y);},side:function(x,y,z){return y>200?P.stone:y<-150?P.f1:P.granite;},floor:-240});
    var g=B.grid(0.5),rg=B.grid(0.25);
    /* the ruins: roofless enclosures of dressed stone with gable ends, trapezoid doorways and niches; a few keep thatched roofs */
    var r=W.rng(7);
    function ruin(cx,cz,w,d,seed,thatch){var y0=H(cx,cz),hw=w/2,hd=d/2,door=(r()-0.5)*(w-3),door2=(r()-0.5)*(w-3);
      rg.fill(cx-hw,cx+hw,y0-0.5,y0+6.6,cz-hd,cz+hd,function(x,y,z){var lx=x-cx,lz=z-cz,ax=Math.abs(lx),az=Math.abs(lz),h=y-y0;
        var wallX=ax>hw-0.7,wallZ=az>hd-0.7;if(!wallX&&!wallZ)return -1;
        var top=wallX?3.6+(hd-az)/hd*2.3-0.3*W.hash(Math.floor(az*2.5),seed,4):3.4+0.25*Math.sin(lx*0.9+seed)+0.2*(W.hash(Math.floor(lx*2),seed,2)-0.5);
        if(h>top)return -1;
        if(wallZ&&!wallX&&h<2.7&&(Math.abs(lx-door)<0.85-h*0.09||(lz>0&&Math.abs(lx-door2)<0.8-h*0.09)))return 0;
        if(wallZ&&h>1.2&&h<2.2&&Math.abs(Math.abs(lx)-(hw*0.55))<0.35-(h-1.2)*0.12)return 0;
        var c=W.hash(Math.floor(x*2.2)+Math.floor(h*2.6)*5,Math.floor(h*2.6),seed+Math.floor(z*2.2));return c>0.8?P.stone3:(c>0.35?P.stone:P.stone2);});
      if(thatch)rg.fill(cx-hw-0.8,cx+hw+0.8,y0+3.2,y0+8.2,cz-hd-0.8,cz+hd+0.8,function(x,y,z){var lz=Math.abs(z-cz),top=y0+3.4+(hd+0.8-lz)*0.95;return(y<=top&&y>top-0.7)?(W.hash(x*3,y*3,z*3)>0.5?P.thatch:P.thatch2):-1;});}
    function ruinRot(cx,cz,w,d,rot,seed,thatch){var y0=H(cx,cz)-0.25,hw=w/2,hd=d/2,cr=Math.cos(rot),sr=Math.sin(rot),door=(W.hash(seed,1,1)-0.5)*(w-3.4),st=0.125;
      for(var u=-hw;u<hw;u+=st)for(var v=-hd;v<hd;v+=st){var au=Math.abs(u),av=Math.abs(v),wallX=au>hw-0.7,wallZ=av>hd-0.7,wx=cx+u*cr-v*sr,wz=cz+u*sr+v*cr;
        if(wallX||wallZ){var top=wallX?3.7+(hd-av)/hd*2.4-0.25*W.hash(Math.floor(av*2.5),seed,4):3.5+0.18*W.hash(Math.floor(u*2),seed,2);
          for(var y=0;y<top;y+=0.25){
            if(wallZ&&!wallX&&v>0&&y<2.7&&Math.abs(u-door)<0.85-y*0.09)continue;
            if(wallZ&&!wallX&&y>1.3&&y<2.2&&Math.abs(Math.abs(u)-hw*0.55)<0.32-(y-1.3)*0.1)continue;
            var c=W.hash(Math.floor((u+v)*2.2)+Math.floor(y*2.6)*5,Math.floor(y*2.6),seed+7);rg.set(wx,y0+y,wz,c>0.8?P.stone3:(c>0.35?P.stone:P.stone2));}}
        if(thatch&&av<hd+0.8){var rh=y0+3.5+(hd+0.8-av)*0.95;rg.set(wx,rh,wz,W.hash(Math.floor(u*3),Math.floor(v*3),seed)>0.5?P.thatch:P.thatch2);rg.set(wx,rh-0.25,wz,P.thatch2);}}}
    var kk=0;function rows(ox,oz,rot,nc,nr,w,d,gap,skip){var cr=Math.cos(rot),sr=Math.sin(rot);
      for(var a=0;a<nc;a++)for(var b=0;b<nr;b++){if(W.hash(a,b,Math.floor(ox))<skip)continue;kk++;var px=ox+a*(w+gap)*cr-b*(d+gap)*sr,pz=oz+a*(w+gap)*sr+b*(d+gap)*cr;
        if(plat(px,pz)>1.0)continue;ruinRot(px,pz,w+(W.hash(a,b,5)-0.5)*1.2,d,rot+(W.hash(a,b,9)-0.5)*0.06,kk*13+1,kk===4||kk===13||kk===22);}}
    rows(-56,-2,-0.5,6,4,6.4,5.2,0.5,0.08);rows(10,-36,0.12,7,6,6.4,5.4,0.6,0.15);rows(-34,-42,0.05,5,1,6.4,5.2,0.5,0.1);
    /* the trees on the plaza, and a few shrubs */
    W.tree(g,'round',-12,H(-12,-10),-10,1.0,3,{trunk:P.moss,leaf:[P.f2,P.f3]});W.tree(g,'round',-4,H(-4,-14),-14,0.8,5,{trunk:P.moss,leaf:[P.f2,P.f3]});
    /* the Temple of the Sun (Torreón) and the Intihuatana */
    (function(){var cx=10,cz=-6,y=H(cx,cz);g.ring(cx,cz,3.4,4.4,y,y+6.5,function(x,yy,z){return(yy>y+3&&yy<y+4.2&&Math.abs(Math.atan2(z-cz,x-cx)-0.6)<0.25)?0:P.stone;});})();
    (function(){var cx=-58,cz=-30,y=H(cx,cz);for(var k=0;k<3;k++)g.box(cx-6+k*1.8,cx+6-k*1.8,y+k*1.5,y+(k+1)*1.5,cz-6+k*1.8,cz+6-k*1.8,P.stone2);g.box(cx-0.6,cx+0.6,y+4.5,y+6.3,cz-0.4,cz+0.4,P.granite);})();
    /* llamas grazing on the terraces and the main plaza */
    [[4,18,0.4,P.llama],[-6,-8,2.0,P.llamaB],[44,48,1.2,P.llama],[-40,52,-0.6,P.llama],[60,-48,2.6,P.llamaB]].forEach(function(l){llama(g,l[0],l[1],l[2],l[3]);});
  }
});
})();
