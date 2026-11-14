/* Angkor Wat at sunrise, after the classic photograph from the west: the five lotus-bud towers above the long
   west gallery, sugar palms, and the lotus pond in front holding the reflection. Reference: Wikipedia lead
   image "Angkor_Wat.jpg". The sun rises behind the towers. */
(function(){
var W=Wonder;
var P=W.pal({
  st:[0xa49985,0.1],st2:[0x8f8672,0.1],stD:[0x6f6a5a,0.1],moss:[0x6c7254,0.1],roof:[0x5f5a4e,0.08],roof2:[0x6d6757,0.08],dark:[0x2a2620,0.04],
  later:[0xb5683c,0.1],later2:[0xa45a32,0.1],grass:[0x7f9a46,0.12],grass2:[0x6e8a3c,0.12],pad:[0x4f7c3a,0.12],pad2:[0x5f8c44,0.12],lotus:[0xe08aa8,0.06],
  trunk:[0x6a5a48,0.08],palm:[0x4a7034,0.12],palm2:[0x5e8240,0.12]});
var CZ=-130;  /* centre of the temple */
function towerR(y,yb,H,R){var t=(y-yb)/H;if(t<0||t>1)return -1;var r=R*Math.pow(Math.max(0,1-Math.pow(t,2.3)),0.62)*(1+0.1*Math.sin(Math.PI*Math.min(1,t*1.4)));
  var tier=((y-yb)%2.6+2.6)%2.6;if(tier>2.1)r-=0.45;return r;}
function tower(g,cx,cz,yb,H,R){g.fill(cx-R*1.3,cx+R*1.3,yb,yb+H+3,cz-R*1.3,cz+R*1.3,function(x,y,z){var r=towerR(y,yb,H,R),dx=Math.abs(x-cx),dz=Math.abs(z-cz);
  if(y>yb+H){return dx<0.6&&dz<0.6&&y<yb+H+2.5?P.st:-1;}if(r<0)return -1;if(dx>r||dz>r||dx+dz>r*1.42)return -1;
  if((Math.abs(dx-dz)<0.6)&&W.hash(x*2,y*2,z*2)>0.6)return P.stD;var w=W.hash(x*2,y*2,z*2);return w>0.86?P.moss:(w>0.45?P.st:P.st2);});}
/* a gallery: an enclosure ring of given half sizes, colonnade outside, stepped roof */
function gallery(g,cx,cz,hx,hz,y0,h,wdt,cols){g.fill(cx-hx-wdt,cx+hx+wdt,y0,y0+h+3.2,cz-hz-wdt,cz+hz+wdt,function(x,y,z){var ax=Math.abs(x-cx),az=Math.abs(z-cz),ex=ax-hx,ez=az-hz;
  var inRing=(ex>-wdt&&ex<=wdt&&az<=hz+wdt)||(ez>-wdt&&ez<=wdt&&ax<=hx+wdt);if(!inRing)return -1;var d=Math.max(ex,ez);
  if(y>y0+h){var rr=y-y0-h;return d<wdt-rr*1.1&&d>-wdt+rr*1.1?((Math.floor(y*2)&1)?P.roof:P.roof2):-1;}
  if(d<0)return(y<y0+h&&W.hash(x,y,z)>0.97)?P.dark:P.st2;
  if(cols){var u=ex>ez?z:x;return(((u%2.6)+2.6)%2.6<0.9||y>y0+h-0.8||y<y0+0.6)?P.st:-1;}return P.st;});}

W.start({
  camera:{pos:[6,3.2,46],target:[0,27,-130],fov:46,yawSway:0.012,riseSway:0.6},
  fog:{near:260,far:1300},
  shadow:{center:[0,25,-110],r:150},
  water:{y:0.3,rects:[[-130,-28,130,48]],deep:0x31403a,shallow:0x5e6d5e,refl:1,clarity:0.97,steep:0.025,len:4,dir:0.4,distort:0.02},
  birds:{n:18,center:[0,CZ],ringR:62,ringH:78,scale:0.8},
  clouds:{n:10,y:[150,210],z:[-800,-250],span:1300},
  music:{root:52,scale:[0,1,3,7,8],step:0.5,density:0.45,lead:'gamelan',drone:true,nature:['birds','crickets']},
  sun:{az:[3.0,-0.45],tint:[1,0.72,0.42],amt:0.9,boost:1.3,ambient:1.7},
  sky:{horizon:'#f6b98a',amt:0.8,zenith:'#3a6fb8',zamt:0.5},
  loopHour:6.3,
  build:function(B){
    B.plane(-3000,3000,-3000,3000,-0.05,0x6e8a3c);
    B.heightfield({x0:-1400,z0:-1600,nx:280,nz:260,cell:10,step:2,mask:function(x,z){return Math.hypot(x,z+130)>260;},h:function(x,z){return 6+10*W.fbm(x*0.01,z*0.01,3,4);},
      top:function(x,z,y){return W.noise(x*0.03,z*0.03,2)>0.5?P.palm:P.pad;},side:function(){return P.palm;},floor:-1});
    var g=B.grid(0.5,{floorY:-2});
    /* ground: laterite path in front, the lotus pond, grass up to the temple */
    g.fill(-200,200,-2,0,-80,90,function(x,y,z){if(z>-28&&z<48&&Math.abs(x)<130)return y<-1.2?P.stD:0;if(z>=48)return W.fbm(x*0.05,z*0.05,2,3)>0.5?P.later:P.later2;return W.fbm(x*0.04,z*0.04,2,8)>0.5?P.grass:P.grass2;});
    /* lotus pads covering most of the pond, open water nearest the camera so the towers reflect */
    g.fill(-130,130,0.25,0.5,-28,48,function(x,y,z){if(z>28-W.fbm(x*0.05,3,2,5)*16)return -1;var h=W.hash(Math.floor(x/1.5),1,Math.floor(z/1.5));if(h<0.35)return -1;
      var h2=W.hash(x*2,2,z*2);return h2>0.97?P.lotus:(h>0.7?P.pad2:P.pad);});
    /* raised causeway terrace and the long west gallery with its entrance towers */
    g.box(-150,150,0,2,-80,-62,P.stD);
    gallery(g,0,-71,145,1,2,7,4,true);
    [[0,9,26,5.5],[-62,9,14,3.6],[62,9,14,3.6],[-128,9,16,4.5],[128,9,16,4.5]].forEach(function(t){g.box(t[0]-7,t[0]+7,2,9.5,-76,-66,P.st);tower(g,t[0],-71,t[1],t[2],t[3]);});
    /* the stepped central pyramid: two terraces and galleries, then the five towers */
    g.fill(-58,58,0,7,CZ-50,CZ+50,function(x,y,z){var m=Math.max(Math.abs(x)/58,Math.abs(z-CZ)/50);return m<=1?(W.hash(x,y,z)>0.9?P.moss:P.st2):-1;});
    gallery(g,0,CZ,52,44,7,6,3.5,true);
    g.fill(-36,36,7,21,CZ-36,CZ+36,function(x,y,z){var k=(y-7)/14,s=36-k*4;if(Math.abs(x)>s||Math.abs(z-CZ)>s)return -1;
      if(Math.abs(x)<4&&z>CZ&&y<=21-(z-CZ-(36-4))*1.6)return P.st;return(Math.floor(y)&1)?P.st:P.st2;});
    gallery(g,0,CZ,30,30,21,6,3,true);
    [[-24,-24],[24,-24],[-24,24],[24,24]].forEach(function(c){tower(g,c[0],CZ+c[1],21,32,7.2);});
    tower(g,0,CZ,21,47,9.8);
    /* sugar palms */
    /* sugar palms: tall straight trunks with a round crown of fronds */
    [[-98,-36],[-84,-45],[-40,-50],[30,-48],[18,-54],[96,-40],[110,-52],[122,-36],[-118,-50],[-62,-40],[-132,-34],[140,-44],[58,-36],[-22,-38]].forEach(function(p,i){
      var h=15+W.hash(i,1,1)*8,lean=(W.hash(i,2,1)-0.5)*0.12,tx=p[0]+lean*h;g.line(p[0],0,p[1],tx,h,p[1],0.35,P.trunk);
      for(var k=0;k<26;k++){var a=k*2.4,el=(k/26-0.35)*2.2,L=3.6;var dx=Math.cos(a)*Math.cos(el),dy=Math.sin(el),dz=Math.sin(a)*Math.cos(el);
        g.line(tx,h,p[1],tx+dx*L,h+dy*L-0.6,p[1]+dz*L,0.3,k&1?P.palm:P.palm2);}});
  }
});
})();
