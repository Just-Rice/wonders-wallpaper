/* Wonders Wallpaper scene engine, v2 (2026-11-11)
   Shared by every scene folder. A scene page loads ../shared/three.min.js, then this file, then calls
   Wonder.start(cfg). The engine owns everything common to the wallpapers:
     - sparse voxel grids (default 0.5 world units per block) meshed with greedy merging and baked corner shading
     - voxel heightfields for big terrain, flat far-ground planes
     - sky, sun and moon on the clock, stars, optional aurora and storm
     - sun shadows (re-rendered only when the sun has moved)
     - reflective water: real planar reflections, smooth moving waves, fresnel, sun glints, optional swell
     - voxel clouds, circling birds (fly in from the sides, spread at random around the ring), night lamps
     - the host interface the app calls (window.WallpaperScene, see SCENE_API.md) and live / loop / still modes
   cfg keys (all optional except build and camera):
     build(B)        B.grid(vs,{floorY}) -> Grid, B.heightfield({...}), B.plane(x0,x1,z0,z1,y,hex)
     camera          {pos:[x,y,z], target:[x,y,z], fov, yawSway, riseSway}
     water           {y, rects:[[x0,z0,x1,z1]], deep, shallow, refl, clarity, steep, len, dir, distort, swell, foam, segs}
     fog             {near, far}
     sun             {yaw}               extra rotation of the sun path (radians)
     shadow          {center:[x,y,z], r}  area that receives sun shadows
     birds           {n, center:[x,z], ringR, ringH, spreadR, spreadH, scale} or null
     clouds          {n, y:[a,b], z:[a,b], span, size, seed} or null
     lamps           {pts:[[x,y,z]], color, size, flicker}
     storm           {level, rain:{center:[x,y,z], size:[w,h,d]}, lightning:true}
     aurora          true
     loopHour        hour used by the one-minute loop (default 17.3)
     extras(E)       returns update(env) called every frame (env.tt is seconds, periodic over 60 s in loop mode)
   Every time-based motion in the engine repeats exactly every 60 s, so the loop is seamless. */
(function(){
'use strict';
var T=window.THREE;
var W=window.Wonder={};

/* ---------------- maths ---------------- */
function hash3(x,y,z){var h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function sm(a,b,x){var t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
function clamp(x,a,b){return x<a?a:x>b?b:x;}
function lerp(a,b,t){return a+(b-a)*t;}
function noise2(x,z,s){var xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);s=s|0;
  var a=hash3(xi,s,zi),b=hash3(xi+1,s,zi),c=hash3(xi,s,zi+1),d=hash3(xi+1,s,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,z,o,s){var t=0,a=0.5,f=1,n=0;for(var i=0;i<o;i++){t+=a*noise2(x*f,z*f,(s|0)+i*131);n+=a;a*=0.5;f*=2.03;}return t/n;}
function ridge(x,z,o,s){var t=0,a=0.5,f=1,n=0;for(var i=0;i<o;i++){var r=1-Math.abs(noise2(x*f,z*f,(s|0)+i*71)*2-1);t+=a*r*r;n+=a;a*=0.5;f*=2.1;}return t/n;}
function noise3(x,y,z,s){var xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf),o=(s|0)*7919;
  function H(a,b,c){return hash3(a+o,b,c);}
  var x00=lerp(H(xi,yi,zi),H(xi+1,yi,zi),u),x10=lerp(H(xi,yi+1,zi),H(xi+1,yi+1,zi),u),x01=lerp(H(xi,yi,zi+1),H(xi+1,yi,zi+1),u),x11=lerp(H(xi,yi+1,zi+1),H(xi+1,yi+1,zi+1),u);
  return lerp(lerp(x00,x10,v),lerp(x01,x11,v),w);}
W.hash=hash3;W.rng=rng;W.sm=sm;W.clamp=clamp;W.lerp=lerp;W.noise=noise2;W.fbm=fbm;W.ridge=ridge;W.noise3=noise3;
/* arch profiles: height above the springing line at lateral offset u, or -1 outside the arch */
W.pointed=function(u,w,k){k=k||1.3;var R=k*w,a=Math.abs(u)+R-w,q=R*R-a*a;return Math.abs(u)<=w&&q>0?Math.sqrt(q):-1;};
W.round=function(u,w){var q=w*w-u*u;return q>=0?Math.sqrt(q):-1;};

/* ---------------- palette ----------------
   W.pal({name:[hex, jitter, emissive]}) -> {name:index}. jitter = per-block brightness variation (0..0.3),
   emissive = 0..1, how strongly the block glows at night (1 for windows and lanterns, less for floodlit stone). */
var PAL=[[0,0,0]],JIT=[0],EMI=[0];
W.pal=function(defs){var o={};Object.keys(defs).forEach(function(n){var d=defs[n];if(typeof d==='number')d=[d];var c=d[0];o[n]=PAL.length;
  PAL.push([(c>>16)&255,(c>>8)&255,c&255]);JIT.push(d[1]==null?0.07:d[1]);EMI.push(d[2]||0);});
  if(PAL.length>255)throw new Error('palette has more than 254 colours');return o;};

/* ---------------- sparse voxel grid ----------------
   World units. Block i spans [i*vs,(i+1)*vs]. Shapes fill every block whose centre lies inside them. */
function ck(cx,cy,cz){return((cx+2048)*4096+(cy+2048))*4096+(cz+2048);}
function Grid(vs,opt){this.vs=vs;this.opt=opt||{};this.ch=new Map();}
W.Grid=Grid;
Grid.prototype.setI=function(i,j,k,c){var key=ck(i>>4,j>>4,k>>4),C=this.ch.get(key);if(!C){if(!c)return;C=new Uint8Array(4096);this.ch.set(key,C);}C[((j&15)<<8)|((k&15)<<4)|(i&15)]=c;};
Grid.prototype.getI=function(i,j,k){var C=this.ch.get(ck(i>>4,j>>4,k>>4));return C?C[((j&15)<<8)|((k&15)<<4)|(i&15)]:0;};
Grid.prototype.set=function(x,y,z,c){var s=this.vs;this.setI(Math.floor(x/s),Math.floor(y/s),Math.floor(z/s),c);};
Grid.prototype.get=function(x,y,z){var s=this.vs;return this.getI(Math.floor(x/s),Math.floor(y/s),Math.floor(z/s));};
Grid.prototype.fill=function(x0,x1,y0,y1,z0,z1,fn){var s=this.vs,e=1e-6;
  var i0=Math.ceil(x0/s-0.5-e),i1=Math.floor(x1/s-0.5+e),j0=Math.ceil(y0/s-0.5-e),j1=Math.floor(y1/s-0.5+e),k0=Math.ceil(z0/s-0.5-e),k1=Math.floor(z1/s-0.5+e);
  for(var j=j0;j<=j1;j++){var y=(j+0.5)*s;for(var k=k0;k<=k1;k++){var z=(k+0.5)*s;for(var i=i0;i<=i1;i++){
    var c=fn((i+0.5)*s,y,z);if(c==null||c<0)continue;this.setI(i,j,k,c);}}}};
Grid.prototype.box=function(x0,x1,y0,y1,z0,z1,c){this.fill(x0,x1,y0,y1,z0,z1,typeof c==='function'?c:function(){return c;});};
Grid.prototype.cyl=function(cx,cz,r,y0,y1,c){var r2=r*r;this.fill(cx-r,cx+r,y0,y1,cz-r,cz+r,function(x,y,z){var dx=x-cx,dz=z-cz;return dx*dx+dz*dz<=r2?(typeof c==='function'?c(x,y,z):c):-1;});};
Grid.prototype.ring=function(cx,cz,r0,r1,y0,y1,c){var a=r0*r0,b=r1*r1;this.fill(cx-r1,cx+r1,y0,y1,cz-r1,cz+r1,function(x,y,z){var dx=x-cx,dz=z-cz,d=dx*dx+dz*dz;return d>=a&&d<=b?(typeof c==='function'?c(x,y,z):c):-1;});};
Grid.prototype.lathe=function(cx,cz,y0,y1,rf,c){var R=0;for(var y=y0;y<=y1;y+=this.vs*0.25)R=Math.max(R,rf(y));
  this.fill(cx-R,cx+R,y0,y1,cz-R,cz+R,function(x,y,z){var r=rf(y),dx=x-cx,dz=z-cz;return r>0&&dx*dx+dz*dz<=r*r?(typeof c==='function'?c(x,y,z):c):-1;});};
Grid.prototype.cone=function(cx,cz,y0,r0,y1,r1,c){this.lathe(cx,cz,y0,y1,function(y){return r0+(r1-r0)*(y-y0)/(y1-y0);},c);};
Grid.prototype.ellipsoid=function(cx,cy,cz,rx,ry,rz,c){this.fill(cx-rx,cx+rx,cy-ry,cy+ry,cz-rz,cz+rz,function(x,y,z){var a=(x-cx)/rx,b=(y-cy)/ry,d=(z-cz)/rz;return a*a+b*b+d*d<=1?(typeof c==='function'?c(x,y,z):c):-1;});};
Grid.prototype.sphere=function(cx,cy,cz,r,c){this.ellipsoid(cx,cy,cz,r,r,r,c);};
Grid.prototype.onion=function(cx,cz,y0,R,H,c){this.lathe(cx,cz,y0,y0+H,function(y){var t=(y-y0)/H;
  return t<0.3?R*(0.86+0.14*Math.sin(Math.PI/2*t/0.3)):R*Math.pow(Math.max(0,1-Math.pow((t-0.3)/0.7,2)),0.7);},c);};
/* a straight beam of blocks between two points (radius r) */
Grid.prototype.line=function(x0,y0,z0,x1,y1,z1,r,c){var L=Math.hypot(x1-x0,y1-y0,z1-z0),n=Math.max(1,Math.ceil(L/(this.vs*0.5)));
  for(var i=0;i<=n;i++){var t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,z=z0+(z1-z0)*t;if(r<=this.vs*0.5)this.set(x,y,z,c);else this.sphere(x,y,z,r,c);}};

/* ---------------- greedy mesher ---------------- */
var AOV=[0.52,0.68,0.85,1];
function MB(){this.n=0;this.cap=0;this.grow(8192);}
MB.prototype.grow=function(c){var p=new Int16Array(c*12),no=new Int8Array(c*12),co=new Uint8Array(c*12),ma=new Uint8Array(c*8),fl=new Uint8Array(c);
  if(this.n){p.set(this.p.subarray(0,this.n*12));no.set(this.no.subarray(0,this.n*12));co.set(this.co.subarray(0,this.n*12));ma.set(this.ma.subarray(0,this.n*8));fl.set(this.fl.subarray(0,this.n));}
  this.p=p;this.no=no;this.co=co;this.ma=ma;this.fl=fl;this.cap=c;};
MB.prototype.quad=function(x0,y0,z0,x1,y1,z1,x2,y2,z2,x3,y3,z3,nx,ny,nz,c,a0,a1,a2,a3){
  if(this.n>=this.cap)this.grow(this.cap*2);
  var q=this.n++,o=q*12,P=this.p,N=this.no,Co=this.co,col=PAL[c]||PAL[0];
  P[o]=x0;P[o+1]=y0;P[o+2]=z0;P[o+3]=x1;P[o+4]=y1;P[o+5]=z1;P[o+6]=x2;P[o+7]=y2;P[o+8]=z2;P[o+9]=x3;P[o+10]=y3;P[o+11]=z3;
  for(var k=0;k<4;k++){N[o+k*3]=nx*127;N[o+k*3+1]=ny*127;N[o+k*3+2]=nz*127;}
  var A=AOV[a0];Co[o]=col[0]*A;Co[o+1]=col[1]*A;Co[o+2]=col[2]*A;
  A=AOV[a1];Co[o+3]=col[0]*A;Co[o+4]=col[1]*A;Co[o+5]=col[2]*A;
  A=AOV[a2];Co[o+6]=col[0]*A;Co[o+7]=col[1]*A;Co[o+8]=col[2]*A;
  A=AOV[a3];Co[o+9]=col[0]*A;Co[o+10]=col[1]*A;Co[o+11]=col[2]*A;
  var m=q*8,j=Math.min(255,JIT[c]*850)|0,e=Math.round(clamp(EMI[c]||0,0,1)*255);
  for(k=0;k<4;k++){this.ma[m+k*2]=j;this.ma[m+k*2+1]=e;}
  this.fl[q]=(a0+a2<a1+a3)?1:0;};
function freeArr(){this.array=null;}
MB.prototype.geometry=function(){var n=this.n,g=new T.BufferGeometry(),idx=new Uint32Array(n*6);
  for(var q=0;q<n;q++){var v=q*4,o=q*6;if(this.fl[q]){idx[o]=v+1;idx[o+1]=v+2;idx[o+2]=v+3;idx[o+3]=v+1;idx[o+4]=v+3;idx[o+5]=v;}
    else{idx[o]=v;idx[o+1]=v+1;idx[o+2]=v+2;idx[o+3]=v;idx[o+4]=v+2;idx[o+5]=v+3;}}
  g.setAttribute('position',new T.BufferAttribute(this.p.slice(0,n*12),3));
  g.setAttribute('normal',new T.BufferAttribute(this.no.slice(0,n*12),3,true));
  g.setAttribute('color',new T.BufferAttribute(this.co.slice(0,n*12),3,true));
  g.setAttribute('mat',new T.BufferAttribute(this.ma.slice(0,n*8),2,true));
  g.setIndex(new T.BufferAttribute(idx,1));
  g.computeBoundingSphere();
  ['position','normal','color','mat'].forEach(function(k){g.attributes[k].onUpload(freeArr);});g.index.onUpload(freeArr);
  g.userData.quads=n;this.p=this.no=this.co=this.ma=this.fl=null;return g;};

var EX=[0,0,0,0],EY=[0,0,0,0],EZ=[0,0,0,0],EU=[0,0,0,0],EV=[0,0,0,0];
function emitQ(mb,a,sg,p,u0,v0,wd,ht,nx,ny,nz,c,a0,a1,a2,a3){
  EU[0]=u0;EU[1]=u0+wd;EU[2]=u0+wd;EU[3]=u0;EV[0]=v0;EV[1]=v0;EV[2]=v0+ht;EV[3]=v0+ht;
  for(var k=0;k<4;k++){if(a===0){EX[k]=p;EY[k]=EU[k];EZ[k]=EV[k];}else if(a===1){EX[k]=EV[k];EY[k]=p;EZ[k]=EU[k];}else{EX[k]=EU[k];EY[k]=EV[k];EZ[k]=p;}}
  if(sg>0)mb.quad(EX[0],EY[0],EZ[0],EX[1],EY[1],EZ[1],EX[2],EY[2],EZ[2],EX[3],EY[3],EZ[3],nx,ny,nz,c,a0,a1,a2,a3);
  else mb.quad(EX[0],EY[0],EZ[0],EX[3],EY[3],EZ[3],EX[2],EY[2],EZ[2],EX[1],EY[1],EZ[1],nx,ny,nz,c,a0,a3,a2,a1);}
var DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function meshGrid(g){
  var mb=new MB(),floorJ=g.opt.floorY!=null?Math.floor(g.opt.floorY/g.vs+1e-6):-1e9,mask=new Int32Array(256),C,bx,by,bz;
  function S(x,y,z){var lx=x-bx,ly=y-by,lz=z-bz;if(lx>=0&&lx<16&&ly>=0&&ly<16&&lz>=0&&lz<16)return C[(ly<<8)|(lz<<4)|lx]!==0?1:0;return g.getI(x,y,z)!==0?1:0;}
  g.ch.forEach(function(chunk,key){
    C=chunk;var cz=key%4096-2048,cy=Math.floor(key/4096)%4096-2048,cx=Math.floor(key/16777216)-2048;bx=cx*16;by=cy*16;bz=cz*16;
    for(var d=0;d<6;d++){
      var a=d>>1,sg=(d&1)?-1:1,ua=(a+1)%3,va=(a+2)%3,Nx=DIRS[d][0],Ny=DIRS[d][1],Nz=DIRS[d][2];
      var Ux=ua===0?1:0,Uy=ua===1?1:0,Uz=ua===2?1:0,Vx=va===0?1:0,Vy=va===1?1:0,Vz=va===2?1:0;
      var bu=ua===0?bx:ua===1?by:bz,bv=va===0?bx:va===1?by:bz,bp=a===0?bx:a===1?by:bz;
      for(var w=0;w<16;w++){
        var cnt=0,uu,vv;
        for(vv=0;vv<16;vv++)for(uu=0;uu<16;uu++){
          var lx,ly,lz;if(a===0){lx=w;ly=uu;lz=vv;}else if(a===1){ly=w;lz=uu;lx=vv;}else{lz=w;lx=uu;ly=vv;}
          var m=(vv<<4)|uu;mask[m]=0;
          var c=C[(ly<<8)|(lz<<4)|lx];if(!c)continue;
          var gx=bx+lx,gy=by+ly,gz=bz+lz;
          if(d===3&&gy<=floorJ)continue;
          var nx=gx+Nx,ny=gy+Ny,nz=gz+Nz;
          if(S(nx,ny,nz))continue;
          var s1m=S(nx-Ux,ny-Uy,nz-Uz),s1p=S(nx+Ux,ny+Uy,nz+Uz),s2m=S(nx-Vx,ny-Vy,nz-Vz),s2p=S(nx+Vx,ny+Vy,nz+Vz);
          var a0=(s1m&&s2m)?0:3-(s1m+s2m+S(nx-Ux-Vx,ny-Uy-Vy,nz-Uz-Vz));
          var a1=(s1p&&s2m)?0:3-(s1p+s2m+S(nx+Ux-Vx,ny+Uy-Vy,nz+Uz-Vz));
          var a2=(s1p&&s2p)?0:3-(s1p+s2p+S(nx+Ux+Vx,ny+Uy+Vy,nz+Uz+Vz));
          var a3=(s1m&&s2p)?0:3-(s1m+s2p+S(nx-Ux+Vx,ny-Uy+Vy,nz-Uz+Vz));
          mask[m]=c|(a0<<8)|(a1<<10)|(a2<<12)|(a3<<14);cnt++;
        }
        if(!cnt)continue;
        var plane=bp+w+(sg>0?1:0);
        for(vv=0;vv<16;vv++)for(uu=0;uu<16;){
          var key2=mask[(vv<<4)|uu];if(!key2){uu++;continue;}
          var ab=(key2>>8)&255,wd=1,ht=1;
          if(ab===(ab&3)*85){
            while(uu+wd<16&&mask[(vv<<4)|(uu+wd)]===key2)wd++;
            grow:while(vv+ht<16){for(var t=0;t<wd;t++)if(mask[((vv+ht)<<4)|(uu+t)]!==key2)break grow;ht++;}
          }
          for(var y2=0;y2<ht;y2++)for(var x2=0;x2<wd;x2++)mask[((vv+y2)<<4)|(uu+x2)]=0;
          emitQ(mb,a,sg,plane,bu+uu,bv+vv,wd,ht,Nx,Ny,Nz,key2&255,(key2>>8)&3,(key2>>10)&3,(key2>>12)&3,(key2>>14)&3);
          uu+=wd;
        }
      }
    }
  });
  return mb.geometry();
}

/* ---------------- heightfield terrain ----------------
   Voxel columns on a regular grid: o = {x0,z0,nx,nz,cell,step,h(x,z),top(x,z,y),side(x,y,z),mask(x,z),floor} */
function heightfieldGeo(o){
  var nx=o.nx,nz=o.nz,cell=o.cell,step=o.step||cell,mb=new MB(),H=new Int32Array(nx*nz),M=new Uint8Array(nx*nz);
  var fq=Math.floor((o.floor!=null?o.floor:-60)/step),i,k;
  for(k=0;k<nz;k++)for(i=0;i<nx;i++){var x=o.x0+(i+0.5)*cell,z=o.z0+(k+0.5)*cell,id=k*nx+i;
    if(o.mask&&!o.mask(x,z)){H[id]=fq;continue;}M[id]=1;H[id]=Math.max(fq,Math.round(o.h(x,z)/step));}
  function hA(i,k){return(i<0||k<0||i>=nx||k>=nz)?fq:H[k*nx+i];}
  function hi(i,k,h){return hA(i,k)>h?1:0;}
  for(k=0;k<nz;k++)for(i=0;i<nx;i++){var id2=k*nx+i;if(!M[id2])continue;var h=H[id2];if(h<=fq)continue;
    var wx=o.x0+(i+0.5)*cell,wz=o.z0+(k+0.5)*cell,ct=o.top(wx,wz,h*step);
    var zm=hi(i,k-1,h),zp=hi(i,k+1,h),xm=hi(i-1,k,h),xp=hi(i+1,k,h);
    var b0=(zm&&xm)?0:3-(zm+xm+hi(i-1,k-1,h)),b1=(zp&&xm)?0:3-(zp+xm+hi(i-1,k+1,h)),b2=(zp&&xp)?0:3-(zp+xp+hi(i+1,k+1,h)),b3=(zm&&xp)?0:3-(zm+xp+hi(i+1,k-1,h));
    if(ct)mb.quad(i,h,k,i,h,k+1,i+1,h,k+1,i+1,h,k,0,1,0,ct,b0,b1,b2,b3);
    for(var s=0;s<4;s++){
      var hn=s===0?hA(i+1,k):s===1?hA(i-1,k):s===2?hA(i,k+1):hA(i,k-1);if(hn>=h)continue;
      var ya=hn,cur=0,y;
      for(y=hn;y<=h;y++){var cs=y<h?o.side(wx,(y+0.5)*step,wz,s):-1;
        if(y===hn){cur=cs;ya=y;continue;}
        if(cs!==cur){var yb=y,ab=ya===hn?1:3;
          if(cur>0){if(s===0)mb.quad(i+1,ya,k,i+1,yb,k,i+1,yb,k+1,i+1,ya,k+1,1,0,0,cur,ab,3,3,ab);
          else if(s===1)mb.quad(i,ya,k,i,ya,k+1,i,yb,k+1,i,yb,k,-1,0,0,cur,ab,ab,3,3);
          else if(s===2)mb.quad(i,ya,k+1,i+1,ya,k+1,i+1,yb,k+1,i,yb,k+1,0,0,1,cur,ab,ab,3,3);
          else mb.quad(i,ya,k,i,yb,k,i+1,yb,k,i+1,ya,k,0,0,-1,cur,ab,3,3,ab);}
          cur=cs;ya=y;}
      }
    }
  }
  var g=mb.geometry();g.userData.H=null;return g;
}

/* ---------------- materials ---------------- */
var glowU={value:0};
var voxMat=new T.MeshLambertMaterial({vertexColors:true});
voxMat.onBeforeCompile=function(sh){
  sh.uniforms.uGlow=glowU;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 mat;\nvarying vec2 vMat;\nvarying vec3 vVox;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvMat=mat;\nvVox=position-normal*0.5;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uGlow;\nvarying vec2 vMat;\nvarying vec3 vVox;')
    .replace('#include <color_fragment>','#include <color_fragment>\n{vec3 vc=floor(vVox+0.0005);float hh=fract(sin(dot(vc,vec3(12.9898,78.233,37.719)))*43758.5453);diffuseColor.rgb*=1.0+(hh-0.5)*vMat.x*0.6;}')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vMat.y*uGlow*1.7;');
};
W.voxMat=voxMat;W.glow=glowU;

/* a small voxel model you can move every frame (boats, fish, gondolas...). Built around its own origin. */
W.model=function(vs,build,opt){var g=new Grid(vs,opt||{});build(g);var geo=meshGrid(g);var m=new T.Mesh(geo,voxMat);m.scale.setScalar(vs);
  var grp=new T.Group();grp.add(m);grp.userData.mesh=m;return grp;};

/* ---------------- trees and rocks ---------------- */
function pick(arr,x,y,z,seed){var n=noise3(x*0.55,y*0.55,z*0.55,seed);var h=hash3(x*2.1,y*2.1,z*2.1);return arr[Math.min(arr.length-1,Math.floor(clamp(n*0.75+h*0.45-0.1,0,0.999)*arr.length))];}
W.tree=function(g,kind,x,y,z,s,seed,col){var r=rng((seed|0)+7),R,h,cy,i;s=s||1;
  if(kind==='round'||kind==='maple'||kind==='jungle'){
    h=(kind==='jungle'?4.5:3)*s+r()*1.5*s;g.cyl(x,z,0.32*s+0.12,y,y+h+1,col.trunk);
    var blobs=kind==='jungle'?4:kind==='maple'?3:1;
    for(i=0;i<blobs;i++){var ox=i?(r()-0.5)*3.2*s:0,oz=i?(r()-0.5)*3.2*s:0,oy=i?(r()-0.3)*1.6*s:0;
      R=(kind==='maple'?2.4:2.7)*s*(i?0.75:1)+r()*0.7*s;cy=y+h+1.4*s+oy;
      (function(cx,cy,cz,R){g.fill(cx-R,cx+R,cy-R*0.8,cy+R*0.8,cz-R,cz+R,function(px,py,pz){var dx=(px-cx)/R,dy=(py-cy)/(R*0.8),dz=(pz-cz)/R,d=dx*dx+dy*dy+dz*dz;
        return d<0.72+0.38*noise3(px*0.8,py*0.8,pz*0.8,seed)?pick(col.leaf,px,py,pz,seed):-1;});})(x+ox,cy,z+oz,R);}
    if(kind==='maple'){for(i=0;i<3;i++){var ang=r()*6.28;g.line(x,y+h*0.7,z,x+Math.cos(ang)*2*s,y+h+1.2*s,z+Math.sin(ang)*2*s,0.2,col.trunk);}}
  }else if(kind==='cypress'){h=(9+r()*3)*s;R=1.4*s;g.cyl(x,z,0.3,y,y+1,col.trunk);
    g.fill(x-R*1.3,x+R*1.3,y+0.5,y+h,z-R*1.3,z+R*1.3,function(px,py,pz){var t=(py-y)/h,rr=R*(t<0.3?0.75+0.8*t:Math.pow((1-t)/0.7,0.85))*(0.8+0.42*noise3(px*0.9,py*0.6,pz*0.9,seed));
      var dx=px-x,dz=pz-z;return dx*dx+dz*dz<=rr*rr?pick(col.leaf,px,py,pz,seed):-1;});
  }else if(kind==='conifer'){h=(8+r()*4)*s;g.cyl(x,z,0.3*s+0.1,y,y+h*0.3,col.trunk);
    for(i=0;i<4;i++){var b=y+h*0.18+i*h*0.2;g.cone(x,z,b,(2.6-i*0.5)*s,b+h*0.32,0.2,function(px,py,pz){return pick(col.leaf,px,py,pz,seed);});}
  }else if(kind==='umbrella'){h=(8+r()*3)*s;var lx=(r()-0.5)*2*s,lz=(r()-0.5)*2*s;g.line(x,y,z,x+lx,y+h,z+lz,0.4*s,col.trunk);
    R=(4.5+r())*s;g.fill(x+lx-R,x+lx+R,y+h-1,y+h+1.8*s,z+lz-R,z+lz+R,function(px,py,pz){var dx=(px-x-lx)/R,dz=(pz-z-lz)/R,dy=(py-(y+h+0.4))/(1.4*s);
      return dx*dx+dz*dz+dy*dy*dy*dy<0.85+0.3*noise3(px*0.7,py,pz*0.7,seed)?pick(col.leaf,px,py,pz,seed):-1;});
  }else if(kind==='palm'){h=(8+r()*4)*s;var lean=r()*6.28,lk=0.12+r()*0.18,px0=x,pz0=z,tx=0,tz=0;
    for(i=0;i<=24;i++){var t=i/24;tx=Math.cos(lean)*lk*h*t*t;tz=Math.sin(lean)*lk*h*t*t;g.cyl(x+tx,z+tz,0.33*s,y+h*t,y+h*t+0.6,i%3?col.trunk:col.trunk2||col.trunk);}
    var top=[x+tx,y+h,z+tz],nf=8+(r()*3|0);
    for(var f=0;f<nf;f++){var fa=f/nf*6.28+r()*0.4,L=(4+r()*1.5)*s,up=0.5+r()*0.4;
      for(var q=0;q<=18;q++){var u=q/18,fx=top[0]+Math.cos(fa)*L*u,fz=top[2]+Math.sin(fa)*L*u,fy=top[1]+L*(up*u-0.75*u*u);
        g.set(fx,fy,fz,col.leaf[0]);var wdt=Math.sin(Math.PI*u)*0.9*s;
        for(var sd=-1;sd<=1;sd+=2){g.set(fx-Math.sin(fa)*wdt*sd,fy-0.25*wdt,fz+Math.cos(fa)*wdt*sd,col.leaf[(q&1)?1%col.leaf.length:0]);}}}
    g.sphere(top[0],top[1]-0.3,top[2],0.7*s,col.trunk2||col.trunk);
  }else if(kind==='bamboo'){var n=6+(r()*5|0);
    for(i=0;i<n;i++){var bx=x+(r()-0.5)*2.5*s,bz=z+(r()-0.5)*2.5*s,bh=(9+r()*5)*s;
      for(var yy=0;yy<bh;yy+=0.5)g.set(bx,y+yy,bz,(Math.round(yy*2)%5===0)?col.node:col.stalk);
      for(var lf=0;lf<5;lf++){var ly=y+bh*(0.55+lf*0.1),la=r()*6.28;g.line(bx,ly,bz,bx+Math.cos(la)*1.4,ly-0.4,bz+Math.sin(la)*1.4,0.1,col.leaf[lf%col.leaf.length]);}}
  }else if(kind==='bush'){R=(1.1+r()*0.6)*s;g.fill(x-R,x+R,y,y+R*1.4,z-R,z+R,function(px,py,pz){var dx=(px-x)/R,dy=(py-y-R*0.5)/(R*0.8),dz=(pz-z)/R;
      return dx*dx+dy*dy+dz*dz<0.8+0.3*noise3(px,py,pz,seed)?pick(col.leaf,px,py,pz,seed):-1;});}
};
W.rock=function(g,x,y,z,rx,ry,rz,cols,seed){g.fill(x-rx*1.3,x+rx*1.3,y-ry*1.3,y+ry*1.3,z-rz*1.3,z+rz*1.3,function(px,py,pz){
  var dx=(px-x)/rx,dy=(py-y)/ry,dz=(pz-z)/rz,d=dx*dx+dy*dy+dz*dz;var n=noise3(px*0.35,py*0.35,pz*0.35,seed);
  return d<0.75+0.5*n?cols[Math.min(cols.length-1,Math.floor(clamp(n*1.2-0.1+(py-y)/ry*0.15,0,0.999)*cols.length))]:-1;});};

/* ---------------- shaders ---------------- */
var SKY_FS=[
'uniform vec3 uZen,uHor,uSunCol,uSunDir,uMoonDir;uniform float uNight,uAurora,uTime,uStorm,uFlash;varying vec3 vDir;',
'float hs(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
'void main(){vec3 d=normalize(vDir);d.y=abs(d.y);float h=pow(clamp(d.y,0.0,1.0),0.45);vec3 col=mix(uHor,uZen,h);',
' float clear=(1.0-uStorm)*(1.0-uStorm);float sd=max(dot(d,uSunDir),0.0);float up=smoothstep(-0.12,0.05,uSunDir.y);',
' col+=uSunCol*(pow(sd,6.0)*0.28+pow(sd,60.0)*0.5)*up*(1.0-0.6*h)*clear;',
' col=mix(col,vec3(1.0,0.97,0.9),smoothstep(0.9990,0.9994,sd)*smoothstep(-0.03,0.01,uSunDir.y)*clear);',
' float md=max(dot(d,uMoonDir),0.0);float mv=uNight*smoothstep(-0.02,0.03,uMoonDir.y)*clear;',
' col+=vec3(0.55,0.62,0.8)*pow(md,90.0)*0.35*mv;col=mix(col,vec3(0.93,0.94,0.98),smoothstep(0.99955,0.9997,md)*mv);',
' vec3 p=d*160.0;vec3 ip=floor(p);float st=step(0.9975,hs(ip))*smoothstep(0.45,0.1,length(fract(p)-0.5));',
' col+=vec3(st)*uNight*smoothstep(0.05,0.3,d.y)*(0.6+0.4*hs(ip+3.0))*clear;',
' if(uAurora>0.0){float az=atan(d.x,-d.z);float w=6.2831853/60.0;',
'  float c1=0.5+0.5*sin(az*5.0+sin(az*2.3+uTime*w)*2.5+uTime*w);float c2=0.5+0.5*sin(az*11.0-uTime*w*2.0+c1*2.5);',
'  float band=smoothstep(0.05,0.17,d.y)*smoothstep(0.62,0.26,d.y)*(0.55*c1+0.45*c2)*smoothstep(-0.3,0.6,-d.z+0.25);',
'  vec3 ac=mix(vec3(0.15,1.0,0.55),vec3(0.55,0.25,0.95),smoothstep(0.22,0.5,d.y));col+=ac*band*band*1.2*uAurora*uNight;}',
' col+=vec3(0.75,0.8,0.95)*uFlash*0.8;gl_FragColor=vec4(col,1.0);}'].join('\n');
var WATER_VS=[
'uniform mat4 uTexMat;uniform float uTime,uSwell,uAmpSum;uniform vec4 uWv[12];uniform float uWo[12];',
'varying vec3 vW;varying vec4 vR;varying float vH;',
'void main(){vec4 w=modelMatrix*vec4(position,1.0);float h=0.0;',
' if(uSwell>0.0){for(int i=0;i<4;i++){vec4 q=uWv[i];h+=(q.w)*sin(dot(q.xy,w.xz)*q.z-uWo[i]*uTime);}w.y+=h*uSwell;}',
' vH=h/max(uAmpSum,0.0001);vW=w.xyz;vR=uTexMat*w;gl_Position=projectionMatrix*viewMatrix*w;}'].join('\n');
var WATER_FS=[
'uniform sampler2D tRefl;uniform float uTime,uRefl,uClarity,uDist,uFogN,uFogF,uFoam,uLight,uSunI,uSwell;',
'uniform vec3 uDeep,uShallow,uSunDir,uSunCol,uFog;uniform vec4 uWv[12];uniform float uWo[12];',
'varying vec3 vW;varying vec4 vR;varying float vH;',
'void main(){vec2 g=vec2(0.0);',
' for(int i=0;i<12;i++){vec4 q=uWv[i];float sc=(i<4)?max(uSwell,1.0):1.0;g+=q.xy*(q.w*q.z*sc*cos(dot(q.xy,vW.xz)*q.z-uWo[i]*uTime));}',
' vec3 n=normalize(vec3(-g.x,1.0,-g.y));vec3 V=normalize(cameraPosition-vW);float NdV=max(dot(n,V),0.0);',
' float F=0.02+0.98*pow(1.0-NdV,5.0);',
' vec2 uv=vR.xy/vR.w+n.xz*uDist;vec3 refl=texture2D(tRefl,clamp(uv,0.001,0.999)).rgb;',
' vec3 body=mix(uShallow,uDeep,clamp(0.25+0.75*(1.0-NdV),0.0,1.0))*uLight;',
' vec3 col=mix(body,refl,clamp(F*uRefl+0.06*uRefl,0.0,1.0));',
' vec3 Rv=reflect(-V,n);float sp=pow(max(dot(Rv,uSunDir),0.0),350.0)*uSunI;float sp2=pow(max(dot(Rv,uSunDir),0.0),40.0)*uSunI*0.12;',
' col+=uSunCol*(sp*3.0+sp2);',
' float fo=uFoam*smoothstep(0.35,0.9,vH)+uFoam*0.25*smoothstep(0.55,1.0,length(g));col=mix(col,vec3(0.86,0.9,0.92)*max(uLight,0.25),clamp(fo,0.0,0.85));',
' float d=length(cameraPosition-vW);float f=smoothstep(uFogN,uFogF,d);col=mix(col,uFog,f);',
' float a=clamp(mix(uClarity,1.0,F)+sp+fo,0.0,1.0);a=mix(a,1.0,f);gl_FragColor=vec4(col,a);}'].join('\n');
var FALL_FS=[
'uniform float uTime,uLight;varying vec2 vUv;',
'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
/* streaks scroll down; the pattern repeats every 6 units and moves 36 or 72 units a minute, so the loop is seamless */
'void main(){float x=floor(vUv.x*28.0);float k=1.0+floor(hs(vec2(x,1.0))*2.0);float y=vUv.y*6.0+uTime*0.6*k;',
' float s=hs(vec2(x,mod(floor(y*3.0),18.0)));float edge=smoothstep(0.0,0.12,vUv.x)*smoothstep(1.0,0.88,vUv.x);',
' float a=(0.45+0.5*s)*edge;vec3 c=mix(vec3(0.75,0.85,0.9),vec3(1.0),s)*uLight;gl_FragColor=vec4(c,a);}'].join('\n');


/* ---------------- ambient music ----------------
   A generated soundscape, no audio files. cfg.music = {
     root: MIDI note of the tonic, scale: semitone steps, step: seconds per beat, density: 0..1 chance of a note per beat,
     lead: 'pluck'|'mallet'|'gamelan'|'flute', tone: {bright, decay} for plucks, second: an optional second voice,
     pad: true, drone: true, tanpura: true, arp: true (chord arpeggios instead of a melody),
     nature: ['wind','water','waves','rain','birds','crickets','fountain','waterfall','thunder'] }
   Volume and pause come from the app through WallpaperScene.setVolume / setAudioPaused. */
function makeMusic(M,vol0){
  var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  var ctx=new AC(),master=ctx.createGain(),comp=ctx.createDynamicsCompressor(),rev=ctx.createConvolver(),revG=ctx.createGain();
  comp.threshold.value=-20;comp.ratio.value=3;master.connect(comp);comp.connect(ctx.destination);revG.gain.value=0.5;rev.connect(revG);revG.connect(master);
  var sr=ctx.sampleRate;(function(){var L=Math.floor(sr*3.2),b=ctx.createBuffer(2,L,sr);for(var c=0;c<2;c++){var d=b.getChannelData(c);for(var i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,2.6);}rev.buffer=b;})();
  var vol=vol0,paused=false;function applyVol(){master.gain.setTargetAtTime(paused?0:vol*vol*0.9,ctx.currentTime,0.4);}
  master.gain.value=0;applyVol();
  function noiseBuf(kind){var L=sr*4,b=ctx.createBuffer(1,L,sr),d=b.getChannelData(0),last=0;for(var i=0;i<L;i++){var w=Math.random()*2-1;if(kind==='brown'){last=(last+0.02*w)/1.02;d[i]=last*3.5;}else d[i]=w;}return b;}
  var WHITE=noiseBuf('white'),BROWN=noiseBuf('brown');
  function out(node,pan,wet){var p=ctx.createStereoPanner?ctx.createStereoPanner():null;if(p){p.pan.value=pan||0;node.connect(p);node=p;}node.connect(master);if(wet){var s=ctx.createGain();s.gain.value=wet;node.connect(s);s.connect(rev);}}
  function loopNoise(buf,filters,gain,pan,wet){var src=ctx.createBufferSource();src.buffer=buf;src.loop=true;var n=src;filters.forEach(function(f){var fl=ctx.createBiquadFilter();fl.type=f[0];fl.frequency.value=f[1];fl.Q.value=f[2]||0.7;n.connect(fl);n=fl;});
    var g=ctx.createGain();g.gain.value=gain;n.connect(g);out(g,pan,wet);src.start();return g;}
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var scale=M.scale||[0,2,4,7,9],root=M.root||57,step=M.step||0.6,dens=M.density!=null?M.density:0.45;
  function noteAt(i){var n=scale.length,o=Math.floor(i/n),k=((i%n)+n)%n;return root+12*o+scale[k];}
  /* plucked strings: Karplus-Strong, precomputed per note */
  var ksCache={};function ks(m,bright,decay){var key=m+'_'+bright+'_'+decay;if(ksCache[key])return ksCache[key];var f=mtof(m),dur=Math.min(6,1.2+decay*0.0+2.6),N=Math.floor(sr*dur),b=ctx.createBuffer(1,N,sr),d=b.getChannelData(0);
    var p=Math.max(2,Math.round(sr/f)),ring=new Float32Array(p),i;for(i=0;i<p;i++)ring[i]=Math.random()*2-1;for(i=1;i<p;i++)ring[i]=ring[i]*(bright)+ring[i-1]*(1-bright);
    var idx=0;for(i=0;i<N;i++){var a=ring[idx],nb=ring[(idx+1)%p];ring[idx]=decay*(0.5*(a+nb)*(1-bright*0.25)+a*bright*0.25);d[i]=a*0.6;idx=(idx+1)%p;}
    var fo=Math.floor(sr*0.3);for(i=0;i<fo;i++)d[N-1-i]*=i/fo;ksCache[key]=b;return b;}
  function pluck(t,m,v,tone,pan){var tn=tone||{},src=ctx.createBufferSource();src.buffer=ks(m,tn.bright!=null?tn.bright:0.5,tn.decay||0.996);var g=ctx.createGain();g.gain.value=v;
    if(tn.lp){var f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=tn.lp;src.connect(f);f.connect(g);}else src.connect(g);out(g,pan,0.35);src.start(t);}
  function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);}
  function mallet(t,m,v,pan){var f=mtof(m);[[1,1,0.9],[4,0.25,0.18],[10,0.08,0.06]].forEach(function(pt){var o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f*pt[0];env(g,t,0.005,v*pt[1],pt[2]);o.connect(g);out(g,pan,0.3);o.start(t);o.stop(t+pt[2]+0.1);});}
  function gamelan(t,m,v,pan){var f=mtof(m);[[1,1,3.2],[1.004,0.7,3.0],[2.76,0.35,1.4],[5.4,0.15,0.6]].forEach(function(pt){var o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f*pt[0];env(g,t,0.004,v*pt[1]*0.7,pt[2]);o.connect(g);out(g,pan,0.45);o.start(t);o.stop(t+pt[2]+0.1);});}
  function flute(t,m,v,dur,pan,glide){var f=mtof(m),o=ctx.createOscillator(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();o.type='sine';
    if(glide){o.frequency.setValueAtTime(f*Math.pow(2,glide/12),t);o.frequency.exponentialRampToValueAtTime(f,t+0.35);}else o.frequency.value=f;
    lfo.frequency.value=5;lg.gain.value=f*0.006;lfo.connect(lg);lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v*0.5,t+0.18);g.gain.setValueAtTime(v*0.5,t+dur);g.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.6);
    o.connect(g);out(g,pan,0.5);o.start(t);lfo.start(t);o.stop(t+dur+0.7);lfo.stop(t+dur+0.7);
    var n=ctx.createBufferSource();n.buffer=WHITE;var bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f*2;bp.Q.value=8;var ng=ctx.createGain();env(ng,t,0.15,v*0.08,dur+0.4);n.connect(bp);bp.connect(ng);out(ng,pan,0.3);n.start(t,Math.random()*2);n.stop(t+dur+0.7);}
  function lead(kind,t,m,v,pan,tone,dur){if(kind==='pluck')pluck(t,m,v,tone,pan);else if(kind==='mallet')mallet(t,m,v*0.6,pan);else if(kind==='gamelan')gamelan(t,m,v*0.6,pan);else if(kind==='flute')flute(t,m,v*0.55,dur||step*2,pan,tone&&tone.glide?(Math.random()<0.4?-2:0):0);}
  /* sustained layers */
  if(M.drone){[root-12,root-5].forEach(function(m,i){var o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();o.type=i?'sine':'triangle';o.frequency.value=mtof(m);f.type='lowpass';f.frequency.value=600;g.gain.value=0.05;o.connect(f);f.connect(g);out(g,i?0.2:-0.2,0.4);o.start();});}
  var padNodes=[];function padChord(t,deg){padNodes.forEach(function(n){n.g.gain.setTargetAtTime(0.0001,t,1.2);n.o.stop(t+6);});padNodes=[];
    [0,2,4].forEach(function(k,i){var m=noteAt(deg+k)-12;[-0.08,0.08].forEach(function(det){var o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.value=mtof(m+det);f.type='lowpass';f.frequency.value=M.padLp||700;
      g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.018,t+3);o.connect(f);f.connect(g);out(g,(i-1)*0.4,0.6);o.start(t);padNodes.push({o:o,g:g});});});}
  /* nature */
  var N=M.nature||[],L={};
  if(N.indexOf('wind')>=0)L.wind=loopNoise(BROWN,[['bandpass',380,0.5]],0.16,0,0);
  if(N.indexOf('water')>=0)L.water=loopNoise(WHITE,[['highpass',900],['lowpass',3500]],0.025,0.3,0.2);
  if(N.indexOf('fountain')>=0)L.fountain=loopNoise(WHITE,[['bandpass',2600,0.6]],0.02,0,0.3);
  if(N.indexOf('waterfall')>=0)L.waterfall=loopNoise(BROWN,[['lowpass',900]],0.12,0.4,0.3);
  if(N.indexOf('waves')>=0)L.waves=loopNoise(BROWN,[['lowpass',700]],0.0,0,0.2);
  if(N.indexOf('rain')>=0)L.rain=loopNoise(WHITE,[['highpass',1800],['lowpass',7000]],0.06,0,0.2);
  function chirp(t,pan){var n=2+Math.floor(Math.random()*4),f0=2200+Math.random()*2600;for(var i=0;i<n;i++){var o=ctx.createOscillator(),g=ctx.createGain(),tt=t+i*(0.09+Math.random()*0.08);
    o.frequency.setValueAtTime(f0*(1+Math.random()*0.2),tt);o.frequency.exponentialRampToValueAtTime(f0*(0.75+Math.random()*0.6),tt+0.07);env(g,tt,0.01,0.02,0.07);o.connect(g);out(g,pan,0.3);o.start(tt);o.stop(tt+0.12);}}
  function cricket(t,pan){for(var i=0;i<6;i++){var o=ctx.createOscillator(),g=ctx.createGain(),tt=t+i*0.05;o.frequency.value=4300;env(g,tt,0.004,0.008,0.03);o.connect(g);out(g,pan,0.1);o.start(tt);o.stop(tt+0.05);}}
  function thunder(t){var src=ctx.createBufferSource();src.buffer=BROWN;var f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=220;var g=ctx.createGain();
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.9,t+0.25);g.gain.exponentialRampToValueAtTime(0.0001,t+4.5);src.connect(f);f.connect(g);out(g,(Math.random()-0.5)*0.6,0.5);src.start(t,Math.random()*2);src.stop(t+5);}
  /* scheduler: generative melody, chords and nature events, scheduled 1.5 s ahead */
  var next=ctx.currentTime+0.5,idx=Math.floor(scale.length*1.0),beat=0,chordAt=0,env_={night:0,storm:0},rnd=Math.random;
  function tick(){if(ctx.state==='suspended'&&!paused&&vol>0)ctx.resume();if(ctx.state!=='running')return;var now=ctx.currentTime;if(next<now)next=now+0.05;
    while(next<now+3){var t=next;beat++;
      if(M.pad&&t>=chordAt){padChord(t,[0,3,4,5,0,2][Math.floor(rnd()*6)]);chordAt=t+12+rnd()*6;}
      if(M.tanpura&&beat%2===0){var seq=[root-5,root,root,root-12];pluck(t,seq[(beat/2)%4|0],0.18,{bright:0.25,decay:0.998,lp:1800},0);}
      if(M.arp){if(beat%8<4){var cd=[0,3,4,5][Math.floor(beat/16)%4];pluck(t,noteAt(cd+[0,2,4,7][beat%4]),0.22,M.tone,(rnd()-0.5)*0.5);}}
      else if(rnd()<dens){var mv=rnd();idx+=mv<0.35?-1:mv<0.7?1:mv<0.82?-2:mv<0.94?2:0;idx=clamp(idx,0,scale.length*2+2);
        lead(M.lead||'pluck',t,noteAt(idx),0.28+rnd()*0.12,(rnd()-0.5)*0.6,M.tone,step*(1+Math.floor(rnd()*3)));
        if(M.second&&rnd()<0.25)lead(M.second,t+step*0.5,noteAt(idx+2),0.18,(rnd()-0.5)*0.8,M.tone2,step*2);}
      if(N.indexOf('birds')>=0&&env_.night<0.5&&rnd()<0.12)chirp(t+rnd()*step,(rnd()-0.5)*1.4);
      if(N.indexOf('crickets')>=0&&env_.night>0.5&&rnd()<0.5)cricket(t+rnd()*step,(rnd()-0.5)*1.4);
      next+=step;}
    if(L.wind)L.wind.gain.setTargetAtTime(0.08+0.12*rnd()+env_.storm*0.25,now,2);
    if(L.waves){var ph=(now%8)/8;L.waves.gain.setTargetAtTime((0.05+0.25*Math.pow(Math.sin(Math.PI*ph),2))*(1+env_.storm*1.5),now,0.8);}
    if(L.water)L.water.gain.setTargetAtTime(0.015+0.02*rnd(),now,0.2);}
  setInterval(tick,250);   /* the app also calls audioTick() every half second, because hidden pages have their timers throttled */
  function resume(){if(ctx.state==='suspended'&&!paused&&vol>0)ctx.resume();}
  resume();setTimeout(resume,1000);
  return{setVolume:function(v){vol=clamp(+v||0,0,1);applyVol();if(vol>0)resume();else setTimeout(function(){if(vol===0)ctx.suspend();},800);},
    setPaused:function(p){paused=!!p;applyVol();if(paused)setTimeout(function(){if(paused)ctx.suspend();},800);else resume();},
    env:function(e,flashStart){env_=e;if(flashStart&&N.indexOf('thunder')>=0)thunder(ctx.currentTime+0.8+Math.random()*1.6);},
    tick:tick,state:function(){return ctx.state;},level:function(){return vol;},_ctx:ctx,_master:master};
}

/* ---------------- start ---------------- */
W.start=function(cfg){
  var canvas=document.getElementById('view');
  function fail(){var e=document.getElementById('nogl');if(e)e.hidden=false;}
  var renderer;try{renderer=new T.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:'low-power'});}catch(e){fail();return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  var scene=new T.Scene(),FG=cfg.fog||{};scene.fog=new T.Fog(0xcfe2f1,FG.near||150,FG.far||1600);
  var CAM=cfg.camera,camera=new T.PerspectiveCamera(CAM.fov||46,16/9,CAM.near||0.5,CAM.far||7000);
  var camPos=new T.Vector3().fromArray(CAM.pos),camTgt=new T.Vector3().fromArray(CAM.target),camOff=camPos.clone().sub(camTgt);
  var UPV=new T.Vector3(0,1,0),camRight=new T.Vector3().crossVectors(camTgt.clone().sub(camPos),UPV).normalize(),camFwd=camTgt.clone().sub(camPos).setY(0).normalize();
  var camYaw=Math.atan2(camOff.x,camOff.z);

  /* -------- build -------- */
  var t0=performance.now(),grids=[],quads=0;
  var B={scene:scene,
    grid:function(vs,opt){var g=new Grid(vs||0.5,opt);grids.push(g);return g;},
    heightfield:function(o){var geo=heightfieldGeo(o),m=new T.Mesh(geo,voxMat);m.position.set(o.x0,0,o.z0);m.scale.set(o.cell,o.step||o.cell,o.cell);
      m.receiveShadow=true;m.castShadow=!!o.shadow;scene.add(m);quads+=geo.userData.quads;return m;},
    plane:function(x0,x1,z0,z1,y,hex){var g=new T.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);var m=new T.Mesh(g,new T.MeshLambertMaterial({color:hex}));
      m.position.set((x0+x1)/2,y,(z0+z1)/2);m.receiveShadow=true;scene.add(m);return m;}};
  cfg.build(B);
  grids.forEach(function(g){var geo=meshGrid(g);g.ch=null;var m=new T.Mesh(geo,voxMat);m.scale.setScalar(g.vs);
    m.castShadow=g.opt.shadow!==false;m.receiveShadow=true;scene.add(m);quads+=geo.userData.quads;});
  W.stats={buildMs:Math.round(performance.now()-t0),quads:quads};

  /* -------- lights -------- */
  var hemi=new T.HemisphereLight(0xffffff,0x554433,0.55);scene.add(hemi);
  var sunL=new T.DirectionalLight(0xffffff,0.75);scene.add(sunL);scene.add(sunL.target);
  var SH=cfg.shadow||{center:[0,20,0],r:120},shC=new T.Vector3().fromArray(SH.center);
  sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);var sc=sunL.shadow.camera;sc.left=-SH.r;sc.right=SH.r;sc.top=SH.r;sc.bottom=-SH.r;sc.near=1;sc.far=SH.r*5;
  sunL.shadow.bias=-0.0006;sunL.shadow.normalBias=0.35;sunL.target.position.copy(shC);
  var moonL=new T.DirectionalLight(0x9db4e8,0);scene.add(moonL);

  /* -------- sky -------- */
  var skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
    uniforms:{uZen:{value:new T.Color()},uHor:{value:new T.Color()},uSunCol:{value:new T.Color()},uSunDir:{value:new T.Vector3(0,1,0)},uMoonDir:{value:new T.Vector3(0,1,0)},
      uNight:{value:0},uAurora:{value:cfg.aurora?1:0},uTime:{value:0},uStorm:{value:0},uFlash:{value:0}},
    vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:SKY_FS});
  var sky=new T.Mesh(new T.SphereGeometry(3000,32,20),skyMat);sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

  /* -------- water -------- */
  var WA=cfg.water,water=null,waterMat=null,rt=null,rCam=new T.PerspectiveCamera();
  if(WA){
    var wr=rng(WA.seed||3),wv=[],wo=[],steep=WA.steep||0.08,len=WA.len||8,dir=WA.dir||0.6,ampSum=0,P60=2*Math.PI/60;
    var LAM=[1,0.71,0.53,0.4,0.29,0.21,0.155,0.115,0.085,0.062,0.046,0.034];
    for(var wi=0;wi<12;wi++){var ang=dir+(wr()-0.5)*(wi<4?1.0:2.4),lam=len*LAM[wi]*(0.85+wr()*0.3),kk=2*Math.PI/lam;
      var amp=steep*(wi<4?1.0:0.75)/kk/(1+wi*0.12);if(wi<4)ampSum+=amp;
      var om=Math.max(1,Math.round(Math.sqrt(9.8*kk)*(WA.speed||1)/P60))*P60;
      wv.push(new T.Vector4(Math.cos(ang),Math.sin(ang),kk,amp));wo.push(om);}
    waterMat=new T.ShaderMaterial({vertexShader:WATER_VS,fragmentShader:WATER_FS,transparent:(WA.clarity!=null?WA.clarity:0.85)<1,depthWrite:false,
      uniforms:{tRefl:{value:null},uTexMat:{value:new T.Matrix4()},uTime:{value:0},uRefl:{value:WA.refl!=null?WA.refl:1},uClarity:{value:WA.clarity!=null?WA.clarity:0.85},
        uDist:{value:WA.distort!=null?WA.distort:0.035},uFogN:{value:0},uFogF:{value:1},uFoam:{value:WA.foam||0},uLight:{value:1},uSunI:{value:1},uSwell:{value:WA.swell||0},uAmpSum:{value:ampSum},
        uDeep:{value:new T.Color(WA.deep!=null?WA.deep:0x0f3a44)},uShallow:{value:new T.Color(WA.shallow!=null?WA.shallow:0x2f7a78)},uSunDir:{value:new T.Vector3()},uSunCol:{value:new T.Color()},uFog:{value:new T.Color()},
        uWv:{value:wv},uWo:{value:wo}}});
    water=new T.Group();
    (WA.rects||[[-3000,-3000,3000,3000]]).forEach(function(r){var segs=WA.swell?Math.min(256,Math.ceil(Math.max(r[2]-r[0],r[3]-r[1])/(WA.segs||2))):1;
      var g=new T.PlaneGeometry(r[2]-r[0],r[3]-r[1],segs,segs);g.rotateX(-Math.PI/2);var m=new T.Mesh(g,waterMat);m.position.set((r[0]+r[2])/2,WA.y,(r[1]+r[3])/2);m.renderOrder=2;water.add(m);});
    scene.add(water);
  }
  function makeRT(w,h){if(rt)rt.dispose();rt=new T.WebGLRenderTarget(Math.max(64,w>>1),Math.max(64,h>>1),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});if(waterMat)waterMat.uniforms.tRefl.value=rt.texture;}
  var _mw=new T.Vector3(),_cw=new T.Vector3(),_rm=new T.Matrix4(),_la=new T.Vector3(),_tg=new T.Vector3(),_vw=new T.Vector3(),_pl=new T.Plane(),_cp=new T.Vector4(),_q=new T.Vector4(),NRM=new T.Vector3(0,1,0);
  function renderReflection(){
    _mw.set(camera.position.x,WA.y,camera.position.z);_cw.setFromMatrixPosition(camera.matrixWorld);
    _vw.subVectors(_mw,_cw);if(_vw.dot(NRM)>0)return;_vw.reflect(NRM).negate();_vw.add(_mw);
    _rm.extractRotation(camera.matrixWorld);_la.set(0,0,-1).applyMatrix4(_rm).add(_cw);
    _tg.subVectors(_mw,_la);_tg.reflect(NRM).negate();_tg.add(_mw);
    rCam.position.copy(_vw);rCam.up.set(0,1,0).applyMatrix4(_rm).reflect(NRM);rCam.lookAt(_tg);rCam.far=camera.far;rCam.updateMatrixWorld();
    rCam.projectionMatrix.copy(camera.projectionMatrix);
    var tm=waterMat.uniforms.uTexMat.value;tm.set(0.5,0,0,0.5,0,0.5,0,0.5,0,0,0.5,0.5,0,0,0,1);tm.multiply(rCam.projectionMatrix);tm.multiply(rCam.matrixWorldInverse);
    _pl.setFromNormalAndCoplanarPoint(NRM,_mw);_pl.applyMatrix4(rCam.matrixWorldInverse);_cp.set(_pl.normal.x,_pl.normal.y,_pl.normal.z,_pl.constant);
    var pm=rCam.projectionMatrix.elements;_q.x=(Math.sign(_cp.x)+pm[8])/pm[0];_q.y=(Math.sign(_cp.y)+pm[9])/pm[5];_q.z=-1;_q.w=(1+pm[10])/pm[14];
    _cp.multiplyScalar(2/_cp.dot(_q));pm[2]=_cp.x;pm[6]=_cp.y;pm[10]=_cp.z+1;pm[14]=_cp.w;
    water.visible=false;sky.position.copy(rCam.position);
    renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,rCam);renderer.setRenderTarget(null);
    water.visible=true;sky.position.copy(camera.position);
  }

  /* -------- clouds -------- */
  var CL=cfg.clouds===null?null:(cfg.clouds||{}),clouds=[],cloudMesh=null,SPAN=CL&&CL.span||1100,cloudParts=0;
  /* puffy voxel cumulus: a few lumps of blocks with a flat base, each block CELL wide. The material is lifted by an
     emissive term in setEnv() so the undersides stay soft instead of going grey. */
  if(CL){var cr=rng(CL.seed||11),cy=CL.y||[95,165],cz=CL.z||[-420,-100],sz=CL.size||1,CELL=(CL.cell||4.5)*sz;
    for(var ci=0;ci<(CL.n||11);ci++){var cl={x:cr()*SPAN-SPAN/2,y:cy[0]+cr()*(cy[1]-cy[0]),z:cz[0]+cr()*(cz[1]-cz[0]),parts:[]},nl=3+Math.floor(cr()*4),lumps=[],seen={};
      for(var li=0;li<nl;li++)lumps.push({x:(li-(nl-1)/2)*(1.5+cr()*0.9)+(cr()-0.5),z:(cr()-0.5)*1.8,r:1.5+cr()*1.6,h:1.1+cr()*1.5});
      lumps.forEach(function(L){var R=Math.ceil(L.r)+1,H=Math.ceil(L.h)+1;
        for(var a=-R;a<=R;a++)for(var b=0;b<=H;b++)for(var c=-R;c<=R;c++){var ix=Math.round(L.x)+a,iz=Math.round(L.z)+c,dx=ix-L.x,dz=iz-L.z,d=(dx*dx+dz*dz)/(L.r*L.r)+(b*b)/(L.h*L.h);
          if(d<=1+0.45*(cr()-0.5))seen[ix+','+b+','+iz]=[ix,b,iz];}});
      Object.keys(seen).forEach(function(k){var q=seen[k];cl.parts.push({dx:q[0]*CELL,dy:q[1]*CELL*0.8,dz:q[2]*CELL,sx:CELL,sy:CELL*0.8,sz:CELL});});
      cloudParts+=cl.parts.length;clouds.push(cl);}
    cloudMesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color:CL.color||0xffffff}),cloudParts);cloudMesh.frustumCulled=false;scene.add(cloudMesh);}
  var _m=new T.Matrix4(),cxOff=CL&&CL.x||0;
  function placeClouds(drift){if(!cloudMesh)return;var n=0;for(var i=0;i<clouds.length;i++){var c=clouds[i],bx=((c.x+drift+SPAN/2)%SPAN+SPAN)%SPAN-SPAN/2+cxOff;
    for(var k=0;k<c.parts.length;k++){var p=c.parts[k];_m.makeScale(p.sx,p.sy,p.sz);_m.setPosition(bx+p.dx,c.y+p.dy,c.z+p.dz);cloudMesh.setMatrixAt(n++,_m);}}
    cloudMesh.instanceMatrix.needsUpdate=true;}

  /* -------- birds: fly in from the sides, circle the focal point spread at random round the ring -------- */
  var BD=cfg.birds===null?null:(cfg.birds||{}),birds=null;
  if(BD)birds=makeBirds(BD);
  function makeBirds(BD){
    var NB=BD.n||34,S=BD.scale||1,CX=(BD.center||[0,0])[0],CZ=(BD.center||[0,0])[1],RING_R=BD.ringR||62,RING_H=BD.ringH||64,SPREAD_R=BD.spreadR||15,SPREAD_H=BD.spreadH||10,A=2*Math.PI;
    var mesh=new T.InstancedMesh(new T.BoxGeometry(2.6*S,0.28*S,1*S).translate(1.3*S,0,0),new T.MeshBasicMaterial({color:BD.color||0x262a36}),NB*2);mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
    var ctr=new T.Vector3(CX,RING_H,CZ),dist=camPos.distanceTo(ctr),halfW=dist*Math.tan((CAM.fov||46)*Math.PI/360)*16/9;
    var SPAWN=[],r=rng(17),i;for(i=0;i<NB;i++){var side=i%2?-1:1;SPAWN.push(ctr.clone().addScaledVector(camRight,side*(halfW*2.1+r()*halfW*0.9)).addScaledVector(camFwd,(-0.5+r()*0.9)*halfW*0.6).setY(RING_H-16+r()*22));}
    var EXIT=ctr.clone().addScaledVector(camRight,-halfW*4.6).addScaledVector(camFwd,halfW*1.7).setY(RING_H+36);
    var W0=0.11*62/RING_R,turns=clamp(Math.round(124/RING_R),1,3);
    var LIVE=[],lr=rng(29);for(i=0;i<NB;i++)LIVE.push({ph:(lr()-0.5)*A,R:RING_R+(lr()-0.5)*2*SPREAD_R*0.7,hy:RING_H+(lr()-0.5)*2*SPREAD_H*0.7,bw:0.12+lr()*0.2,bph:lr()*6.3,dw:0.05+lr()*0.1,dph:lr()*6.3,flapF:7+lr()*5,gw:0.15+lr()*0.35,gph:lr()*6.3});
    var LP=[],pr=rng(41);for(i=0;i<NB;i++)LP.push({off:hash3(i,3,1)-0.5,R:RING_R+(hash3(i,5,2)-0.5)*2*SPREAD_R*0.7,hy:RING_H+(hash3(i,6,4)-0.5)*2*SPREAD_H*0.7,dk:1+Math.floor(pr()*3),dph:pr(),rk:2+Math.floor(pr()*3),o2:pr(),flap:80+Math.floor(pr()*30),gk:2+Math.floor(pr()*3),go:pr()});
    var bp=[],bv=[];for(i=0;i<NB;i++){bp.push(SPAWN[i].clone());bv.push(new T.Vector3());}
    var state='gone',leaveT=0,arrive=0;
    var _f=new T.Vector3(),_r=new T.Vector3(),_u=new T.Vector3(),_w=new T.Vector3(),_y=new T.Vector3(),_a=new T.Vector3(),_d=new T.Vector3(),_p=new T.Vector3(),_v=new T.Vector3(),_s=new T.Vector3();
    function setBird(i,p,v,ang){_f.copy(v).normalize();_r.crossVectors(_f,UPV).normalize();_u.crossVectors(_r,_f);
      for(var s=0;s<2;s++){_w.copy(_r).multiplyScalar((s?-1:1)*Math.cos(ang)).addScaledVector(_u,Math.sin(ang));_y.crossVectors(_f,_w);_m.makeBasis(_w,_y,_f);_m.setPosition(p.x,p.y,p.z);mesh.setMatrixAt(i*2+s,_m);}}
    function flock(t,dt,leaving){
      for(var i=0;i<NB;i++){var p=bp[i],v=bv[i],L=LIVE[i],a,rr;
        if(leaving)_d.copy(EXIT).sub(p).multiplyScalar(0.4);
        else{a=L.ph+W0*t+0.15*A*Math.sin(t*L.dw+L.dph);rr=L.R+0.3*SPREAD_R*Math.sin(t*L.dw*1.3+L.bph);
          _d.set(CX+rr*Math.cos(a),L.hy+0.3*SPREAD_H*Math.sin(t*L.bw+L.bph),CZ+rr*Math.sin(a)).sub(p).multiplyScalar(0.4);_d.x+=-Math.sin(a)*rr*W0;_d.z+=Math.cos(a)*rr*W0;}
        _a.copy(_d).sub(v).multiplyScalar(1.5);
        for(var k=0;k<NB;k++){if(k===i)continue;var o=bp[k],dx=o.x-p.x,dy=o.y-p.y,dz=o.z-p.z,d2=dx*dx+dy*dy+dz*dz;if(d2<64*S*S&&d2>0.001){var inv=8*S*S/d2;_a.x-=dx*inv;_a.y-=dy*inv;_a.z-=dz*inv;}}
        v.addScaledVector(_a,dt);var vmax=(leaving?26:22)*Math.max(0.6,RING_R/62),sp=v.length();if(sp>vmax)v.multiplyScalar(vmax/sp);else if(sp<5)v.multiplyScalar(5/Math.max(sp,0.01));}
      for(i=0;i<NB;i++){var L2=LIVE[i];bp[i].addScaledVector(bv[i],dt);setBird(i,bp[i],bv[i],(0.1+0.65*sm(-0.35,0.35,Math.sin(t*L2.gw+L2.gph)))*Math.sin(t*L2.flapF+i*1.7));}
      mesh.instanceMatrix.needsUpdate=true;}
    function loopPos(i,phi,out){var L=LP[i],a=A*(turns*phi+L.off+0.15*Math.sin(A*(L.dk*phi+L.dph))),rr=L.R+0.3*SPREAD_R*Math.sin(A*(L.rk*phi+L.o2));
      return out.set(CX+Math.cos(a)*rr,L.hy+0.3*SPREAD_H*Math.sin(A*(3*phi+L.dph)),CZ+Math.sin(a)*rr);}
    return {
      hide:function(){mesh.count=0;state='gone';arrive=0;},
      live:function(t,dt,want){
        if(want&&state==='gone'){for(var i=0;i<NB;i++){bp[i].copy(SPAWN[i]);bv[i].copy(ctr).sub(SPAWN[i]).setY(0).normalize().multiplyScalar(15);}}
        if(want)state='here';else if(state==='here'){state='leaving';leaveT=0;}
        if(state==='gone'){mesh.count=0;return;}
        if(state==='leaving'){leaveT+=dt;if(leaveT>32){state='gone';mesh.count=0;return;}}
        mesh.count=NB*2;flock(t,dt,state==='leaving');},
      loop:function(phi,dt){arrive=Math.min(arrive+dt,60);mesh.count=NB*2;
        for(var i=0;i<NB;i++){var L=LP[i];loopPos(i,phi,_p);_v.copy(loopPos(i,phi+0.0005,_s)).sub(_p);
          var e=clamp((arrive-hash3(i,8,3)*5)/8,0,1);
          if(e<1){e=e*e*(3-2*e);_s.copy(SPAWN[i]);_v.normalize().lerp(_a.copy(_p).sub(_s).normalize(),1-e*e);_p.lerp(_s,1-e);_p.y+=4*Math.sin(Math.PI*e);}
          setBird(i,_p,_v,(0.1+0.65*sm(-0.35,0.35,Math.sin(A*(L.gk*phi+L.go))))*Math.sin(A*L.flap*phi+i*1.7));}
        mesh.instanceMatrix.needsUpdate=true;},
      state:function(){return state;}};
  }

  /* -------- lamps (glow sprites, reflected in the water automatically) -------- */
  var glowCv=document.createElement('canvas');glowCv.width=glowCv.height=64;
  (function(){var g=glowCv.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.25,'rgba(255,255,255,0.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);})();
  var glowTex=new T.CanvasTexture(glowCv);
  function glowPoints(pts,color,size){var a=new Float32Array(pts.length*3);pts.forEach(function(p,i){a[i*3]=p[0];a[i*3+1]=p[1];a[i*3+2]=p[2];});
    var g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));
    var m=new T.PointsMaterial({size:size||5,map:glowTex,color:color||0xffb45a,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false});
    var p=new T.Points(g,m);p.frustumCulled=false;scene.add(p);return p;}
  var LA=cfg.lamps,lamps=LA&&LA.pts&&LA.pts.length?glowPoints(LA.pts,LA.color,LA.size):null;

  /* -------- storm: rain and lightning -------- */
  var ST_=cfg.storm,rain=null,bolt=null,boltWin=-1;
  if(ST_&&ST_.rain){var RN=ST_.rain,nd=RN.n||3000,rr=rng(5),ra=new Float32Array(nd*2*4),re=new Float32Array(nd*2),rp=new Float32Array(nd*2*3);
    for(var di=0;di<nd;di++){var dx=(rr()-0.5)*RN.size[0],dz=(rr()-0.5)*RN.size[2],ph=rr(),nn=40+Math.floor(rr()*20);
      for(var e2=0;e2<2;e2++){var o=(di*2+e2);ra[o*4]=dx;ra[o*4+1]=dz;ra[o*4+2]=ph;ra[o*4+3]=nn;re[o]=e2;}}
    var rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3));rg.setAttribute('aD',new T.BufferAttribute(ra,4));rg.setAttribute('aE',new T.BufferAttribute(re,1));
    var rm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uC:{value:new T.Vector3().fromArray(RN.center)},uH:{value:RN.size[1]},uLight:{value:1}},
      vertexShader:'attribute vec4 aD;attribute float aE;uniform float uTime,uH;uniform vec3 uC;varying float vA;void main(){float f=fract(uTime*aD.w/60.0+aD.z);vec3 p=uC+vec3(aD.x+f*6.0+aE*0.6,uH*0.5-uH*f-aE*2.2,aD.y);vA=1.0-aE*0.6;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);}',
      fragmentShader:'uniform float uLight;varying float vA;void main(){gl_FragColor=vec4(vec3(0.75,0.8,0.86)*uLight,0.32*vA);}'});
    rain=new T.LineSegments(rg,rm);rain.frustumCulled=false;scene.add(rain);}
  if(ST_&&ST_.lightning){var bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(new Float32Array(16*3),3));
    bolt=new T.Line(bg,new T.LineBasicMaterial({color:0xeef3ff,transparent:true,opacity:0,fog:false}));bolt.frustumCulled=false;scene.add(bolt);}
  function flashAt(tt){var win=Math.floor(tt/5),h=hash3(win,77,13);if(h>0.45)return 0;var t0=win*5+0.6+hash3(win,5,9)*3.4,d=tt-t0;if(d<0||d>0.45)return 0;
    var f=(1-d/0.45);return f*(0.6+0.4*Math.abs(Math.sin(d*55)));}
  function placeBolt(tt){var win=Math.floor(tt/5);if(win===boltWin)return;boltWin=win;var a=bolt.geometry.attributes.position.array,br=rng(win*31+7);
    var bx=ST_.boltCenter?ST_.boltCenter[0]:0,bz=ST_.boltCenter?ST_.boltCenter[2]:-300,x=bx+(br()-0.5)*300,y=170,z=bz+(br()-0.5)*120;
    for(var i=0;i<16;i++){a[i*3]=x;a[i*3+1]=y;a[i*3+2]=z;x+=(br()-0.5)*18;y-=11+br()*3;z+=(br()-0.5)*6;}bolt.geometry.attributes.position.needsUpdate=true;}

  /* -------- extras -------- */
  var timeUs=[];
  var E={scene:scene,T:T,W:W,camera:camera,
    model:W.model,
    points:function(n,o){o=o||{};var a=new Float32Array(n*3),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));
      var m=new T.PointsMaterial({size:o.size||0.4,color:o.color||0xffffff,transparent:true,opacity:o.opacity!=null?o.opacity:0.8,depthWrite:false,map:o.soft?glowTex:null,blending:o.additive?T.AdditiveBlending:T.NormalBlending});
      var p=new T.Points(g,m);p.frustumCulled=false;scene.add(p);return{pos:a,mesh:p,mat:m,done:function(){g.attributes.position.needsUpdate=true;}};},
    glow:glowPoints,
    waterfall:function(o){var g=new T.PlaneGeometry(o.width,o.top-o.bottom,1,1);var m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
        uniforms:{uTime:{value:0},uLight:{value:1}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:FALL_FS});
      timeUs.push(m.uniforms);var me=new T.Mesh(g,m);me.position.set(o.x,(o.top+o.bottom)/2,o.z);me.rotation.y=o.rot||0;me.renderOrder=3;scene.add(me);return me;},
    timeUniforms:timeUs};
  var extra=cfg.extras?cfg.extras(E):null;

  /* -------- time of day -------- */
  function C(h){return new T.Color(h);}
  var STOPS=[
    {s:-0.30,zen:C('#050917'),hor:C('#10182f'),sun:C('#ff8a5c'),si:0,hi:0.40},
    {s:-0.10,zen:C('#16204a'),hor:C('#4b4468'),sun:C('#ff8a5c'),si:0,hi:0.44},
    {s:0.00,zen:C('#2f4a8c'),hor:C('#ee8e68'),sun:C('#ff8a58'),si:0.22,hi:0.5},
    {s:0.12,zen:C('#4379c4'),hor:C('#f5c49b'),sun:C('#ffc48a'),si:0.6,hi:0.52},
    {s:0.35,zen:C('#3b84d8'),hor:C('#cfe2f1'),sun:C('#fff0da'),si:0.74,hi:0.56},
    {s:1.00,zen:C('#2f7ad4'),hor:C('#d8e9f5'),sun:C('#fff8ee'),si:0.78,hi:0.58}];
  var sunDir=new T.Vector3(),moonDir=new T.Vector3(),zen=new T.Color(),hor=new T.Color(),sunC=new T.Color(),WHITE=new T.Color(1,1,1),GREY=new T.Color(0x5a616c),tmpC=new T.Color();
  var MOONSKY=new T.Color(0.62,0.74,1.0),MOONGROUND=new T.Color(0.2,0.25,0.38);
  var night=0,glow=0,sunYaw=camYaw+((cfg.sun&&cfg.sun.yaw)||0),storm=ST_?(ST_.level||0.85):0,lastShadow=new T.Vector3(),shadowAge=1e9,env={};
  var SUNC=cfg.sun||{},SKYC=cfg.sky||{};
  function setEnv(h,flash){
    var th=(h-6)/12*Math.PI,s=Math.sin(th),sp=Math.max(s,0);
    if(SUNC.az){ /* explicit sun azimuths (radians from the camera side, + towards +x): [at 6h, at 18h]; elevation follows the usual arc */
      var uu=clamp((h-6)/12,0,1),az=SUNC.az[0]+(SUNC.az[1]-SUNC.az[0])*uu,el=Math.asin(clamp(s*0.9,-1,1));
      sunDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).applyAxisAngle(UPV,camYaw);}
    else sunDir.set(Math.cos(th)*(0.35+0.45*sp),s*0.9,-0.75+1.3*sp).normalize().applyAxisAngle(UPV,sunYaw);
    var tm=th-Math.PI;moonDir.set(Math.cos(tm)*0.4+0.12,Math.sin(tm)*0.26,-0.8).normalize().applyAxisAngle(UPV,SUNC.az?camYaw:sunYaw);
    var e=sunDir.y,i=0;while(i<STOPS.length-2&&e>STOPS[i+1].s)i++;
    var A=STOPS[i],Bs=STOPS[i+1],t=clamp((e-A.s)/(Bs.s-A.s),0,1);
    zen.copy(A.zen).lerp(Bs.zen,t);hor.copy(A.hor).lerp(Bs.hor,t);sunC.copy(A.sun).lerp(Bs.sun,t);
    /* per-scene mood: tint the low sun and the horizon (golden hour), without touching other scenes */
    var low=1-sm(0.3,0.75,e);
    if(SUNC.tint){tmpC.setRGB(SUNC.tint[0],SUNC.tint[1],SUNC.tint[2]);sunC.lerp(tmpC,low*(SUNC.amt!=null?SUNC.amt:0.85));}
    if(SKYC.horizon&&e>-0.1){tmpC.set(SKYC.horizon);hor.lerp(tmpC,low*sm(-0.1,0.05,e)*(SKYC.amt!=null?SKYC.amt:0.7));}
    if(SKYC.zenith&&e>-0.1){tmpC.set(SKYC.zenith);zen.lerp(tmpC,sm(-0.1,0.2,e)*(SKYC.zamt!=null?SKYC.zamt:0.6));}
    night=sm(0.02,-0.12,e);glow=sm(0.1,-0.06,e);
    var si=(A.si+(Bs.si-A.si)*t)*(SUNC.boost||1),hi=A.hi+(Bs.hi-A.hi)*t;
    if(storm){var day=1-night;tmpC.copy(GREY).multiplyScalar(0.25+0.75*day);zen.lerp(tmpC,storm*0.8);hor.lerp(tmpC.multiplyScalar(1.15),storm*0.7);si*=1-0.8*storm;hi*=1-0.25*storm;glow=Math.max(glow,storm*0.6);}
    hi+=flash*0.9;
    sunL.position.copy(shC).addScaledVector(sunDir,SH.r*2.2);sunL.color.copy(sunC);sunL.intensity=si;
    moonL.position.copy(moonDir).multiplyScalar(500);moonL.intensity=0.55*night*sm(-0.05,0.08,moonDir.y)*(1-storm*0.8);
    /* moonlight: after dark the sky light turns blue and strengthens, so unlit surfaces read as dim blue shapes instead of black */
    hemi.color.copy(zen).lerp(WHITE,0.55).lerp(MOONSKY,0.5*night);hemi.groundColor.copy(hor).multiplyScalar(0.5).lerp(MOONGROUND,0.7*night);hemi.intensity=hi*(SUNC.ambient||1)*(1+0.55*night*(1-storm*0.5));
    scene.fog.color.copy(hor).lerp(zen,0.12);
    var u=skyMat.uniforms;u.uZen.value.copy(zen);u.uHor.value.copy(hor);u.uSunCol.value.copy(sunC);u.uSunDir.value.copy(sunDir);u.uMoonDir.value.copy(moonDir);u.uNight.value=night;u.uStorm.value=storm;u.uFlash.value=flash;
    glowU.value=glow;
    if(waterMat){var wu=waterMat.uniforms;wu.uSunDir.value.copy(sunDir);wu.uSunCol.value.copy(sunC);wu.uSunI.value=smoothSun(e)*(1-storm*0.9);
      wu.uLight.value=(0.35+hi*0.9+si*Math.max(sunDir.y,0)*0.6+0.05)*(1-0.45*night);wu.uFog.value.copy(scene.fog.color);wu.uFogN.value=scene.fog.near;wu.uFogF.value=scene.fog.far;}
    if(lamps){lamps.material.opacity=Math.max(night,storm*0.8)*0.95*(LA.flicker?0.82+0.18*hash3(Math.floor(performance.now()/90),3,1):1);lamps.visible=lamps.material.opacity>0.01;}
    if(cloudMesh){var cm=cloudMesh.material,dayK=1-night;if(storm)cm.color.setHex(CL.stormColor||0x7d838c);else cm.color.setRGB(1,1,1).lerp(sunC,0.35*low);cm.emissive.copy(cm.color).multiplyScalar(0.5*dayK*(1-storm*0.45));}
    if(rain)rain.material.uniforms.uLight.value=0.4+hi;
    timeUs.forEach(function(tu){tu.uLight.value=0.35+hi+si*0.4;});
    if(si>0.05){var moved=lastShadow.angleTo(sunDir);if(moved>0.0015||shadowAge>1e8){renderer.shadowMap.needsUpdate=true;lastShadow.copy(sunDir);shadowAge=0;}}
    env.hour=h;env.night=night;env.glow=glow;env.sunDir=sunDir;env.storm=storm;env.flash=flash;env.light=hi;
  }
  function smoothSun(e){return sm(-0.02,0.08,e);}

  /* -------- modes and host interface -------- */
  var LOOP=60,LOOP_HOUR=cfg.loopHour!=null?cfg.loopHour:17.3,Q=new URLSearchParams(location.search);
  var music=(cfg.music&&Q.get('audio')!=='0')?makeMusic(cfg.music,Q.get('vol')!=null?+Q.get('vol'):0.35):null,lastFlash=0;W.music=music;
  var st={mode:Q.get('mode')||'live',fps:+Q.get('fps')||30,speed:+Q.get('speed')||1,paused:false,loopT:0,t:0,lastStill:-1};
  function nowHour(){var d=new Date();return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600;}
  var clk={follow:true,base:0,t0:0};
  function rebase(h,f){clk.follow=f;clk.base=f?nowHour():((h%24)+24)%24;clk.t0=Date.now();}
  function curHour(){if(clk.follow&&st.speed===1)return nowHour();return(((clk.base+(Date.now()-clk.t0)/3600000*st.speed)%24)+24)%24;}
  (function(){var h=parseFloat(Q.get('hour'));if(isFinite(h)&&h>=0)rebase(h,false);else rebase(0,true);})();
  var dirty=true,audioTicks=0;
  window.WallpaperScene={
    setMode:function(m){if(m==='live'||m==='loop'||m==='still'){if(m!==st.mode&&birds)birds.hide();st.mode=m;dirty=true;}},
    setPaused:function(p){st.paused=!!p;dirty=true;},
    setFPS:function(f){f=+f;if(f>0)st.fps=Math.min(60,f);},
    setSpeed:function(s){s=+s;if(!(s>0))return;var h=curHour(),f=clk.follow;st.speed=s;rebase(h,false);clk.follow=f;if(f&&s===1)rebase(0,true);dirty=true;},
    setHour:function(h){if(h===null||h<0)rebase(0,true);else rebase(+h,false);dirty=true;},
    setVolume:function(v){if(music)music.setVolume(v);},
    setAudioPaused:function(p){if(music)music.setPaused(p);},
    audioTick:function(){if(!music)return;music.tick();if((++audioTicks)%40===1)post({audio:music.state(),volume:music.level(),scene:document.title,hidden:document.hidden});},
    state:function(){return{mode:st.mode,fps:st.fps,speed:st.speed,paused:st.paused,hour:curHour(),followClock:clk.follow,birds:birds?birds.state():'none',quads:W.stats.quads,buildMs:W.stats.buildMs,audio:music?music.state():'none',volume:music?music.level():0};}};
  function post(m){try{window.webkit.messageHandlers.wallpaper.postMessage(m);}catch(e){}}

  function resize(){var w=window.innerWidth||1280,h=window.innerHeight||720;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    var pr=renderer.getPixelRatio();if(WA)makeRT(Math.round(w*pr),Math.round(h*pr));dirty=true;}
  window.addEventListener('resize',resize);resize();

  var yawS=CAM.yawSway!=null?CAM.yawSway:0.03,riseS=CAM.riseSway!=null?CAM.riseSway:1.5,_off=new T.Vector3();
  function placeCamera(yaw,rise){_off.copy(camOff).applyAxisAngle(UPV,yaw);camera.position.copy(camTgt).add(_off);camera.position.y+=rise;camera.lookAt(camTgt.x,camTgt.y+rise*0.3,camTgt.z);sky.position.copy(camera.position);}
  function render(hour,tt,dt,mode,phi){
    var fl=bolt?flashAt(tt):0;
    setEnv(hour,fl);
    var tw=tt%60;skyMat.uniforms.uTime.value=tw;
    if(waterMat)waterMat.uniforms.uTime.value=tw;
    timeUs.forEach(function(tu){tu.uTime.value=tw;});
    if(rain)rain.material.uniforms.uTime.value=tw;
    if(bolt){placeBolt(tt);bolt.material.opacity=fl>0.2?fl:0;}
    if(mode==='loop'){var w=2*Math.PI*phi;placeClouds(phi*SPAN);placeCamera(yawS*1.6*Math.sin(w),riseS*2*(0.5-0.5*Math.cos(w)));if(birds)birds.loop(phi,dt);}
    else if(mode==='still'){placeClouds(140);placeCamera(0,0);if(birds)birds.hide();}
    else{placeClouds(tt*6);placeCamera(yawS*Math.sin(tt*0.05),riseS*Math.sin(tt*0.031));if(birds)birds.live(tt,dt,night<0.45&&storm<0.5);}
    env.tt=tt;env.dt=dt;env.mode=mode;env.phi=phi;
    if(music){music.env(env,fl>0.5&&lastFlash<=0.5);lastFlash=fl;}
    if(extra)extra(env);
    camera.updateMatrixWorld();
    if(WA)renderReflection();
    renderer.render(scene,camera);
  }
  var last=performance.now(),acc=0,first=true;
  function tick(now){
    requestAnimationFrame(tick);
    if(st.paused||document.hidden){last=now;acc=0;return;}
    if(st.mode==='still'){last=now;var minute=Math.floor(Date.now()/60000);if(!dirty&&minute===st.lastStill)return;dirty=false;st.lastStill=minute;render(curHour(),12,0,'still',0);}
    else{acc+=now-last;last=now;if(acc<1000/st.fps-2&&!dirty)return;var dt=Math.min(0.1,acc/1000);acc=0;dirty=false;
      if(st.mode==='loop'){st.loopT=(st.loopT+dt)%LOOP;render(LOOP_HOUR,st.loopT,dt,'loop',st.loopT/LOOP);}
      else{st.t+=dt;render(curHour(),st.t,dt,'live',0);}}
    if(first){first=false;post({ready:true,scene:document.title});setTimeout(function(){post({ready:true,scene:document.title,audio:music?music.state():'none',volume:music?music.level():0});},4000);}
  }
  requestAnimationFrame(tick);
};
})();
