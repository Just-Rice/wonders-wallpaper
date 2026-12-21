/* Wonders Wallpaper scene engine, v2 (2026-11-11)
   Shared by every scene folder. A scene page loads ../shared/three.min.js, then this file, then calls
   Wonder.start(cfg). The engine owns everything common to the wallpapers:
     - sparse voxel grids (default 0.5 world units per block) meshed with greedy merging and baked corner shading
     - voxel heightfields for big terrain, flat far-ground planes
     - sky, sun and moon on the clock, stars, optional aurora and storm
     - sun shadows (re-rendered only when the sun has moved)
     - reflective water: real planar reflections, smooth moving waves, fresnel, sun glints, optional swell
     - soft clouds (and an overcast deck for storms), circling birds (fly in from the sides, spread at random around the ring), night lamps
     - the host interface the app calls (window.WallpaperScene, see SCENE_API.md) and live / loop / still modes
   cfg keys (all optional except build and camera):
     build(B)        B.grid(vs,{floorY}) -> Grid, B.heightfield({...}), B.plane(x0,x1,z0,z1,y,hex)
     camera          {pos:[x,y,z], target:[x,y,z], fov, yawSway, riseSway}
     water           {y, rects:[[x0,z0,x1,z1]], deep, shallow, refl, clarity, steep, len, dir, distort, swell, foam, segs}
                     chop (0..1, sharper crests), sea:{caps, streaks, sss, surf:[[x,z,r,amount],...]} (open sea, opt-in)
     fog             {near, far}
     sun             {yaw}               extra rotation of the sun path (radians)
     shadow          {center:[x,y,z], r, size}  area that receives sun shadows; size: shadow map pixels (default 1024)
     birds           {kind, pattern, n, center:[x,z], ringR, ringH, spreadR, spreadH, scale, rz, storm, wind} or null (see the birds section)
     clouds          {n, y:[a,b], z:[a,b], span, size, seed, color, stormColor, deck} or null (deck 0..1: overcast; default the storm level)
     lamps           {pts:[[x,y,z]], color, size, flicker}
     storm           {level, rain:{center:[x,y,z], size:[w,h,d]}, lightning:true}
     snow            {n, center:[x,y,z], size:[w,h,d], flake, sway}   falling snow
     aurora          true
     loopHour        hour used by the one-minute loop (default 17.3)
     extras(E)       returns update(env) called every frame (env.tt is seconds, periodic over 60 s in loop mode)
   Every time-based motion in the engine repeats exactly every 60 s, so the loop is seamless.
   Seasons: a scene that calls W.season(lat) first gets the real sun for its place and day, and named hours (see
   W.season, sunFor and setEnv; SCENE_API.md "Seasons").
   Block faces the camera can never see are left out when the scene is built (see MB), so scene code must not move the
   camera; ?cull=0 draws everything. Voxel geometries share the template quad's buffers (TPL_POS, TPL_IDX), so they are
   never disposed (three.js would delete the shared buffers with them). */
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

/* ---------------- seasons ----------------
   var S=W.season(lat) at the top of a scene (before W.pal) gives 'spring', 'summer', 'autumn' or 'winter' for a place at
   latitude lat (degrees, south negative), and turns on the real sun for that place and day (see sunFor).
   ?season=auto (the default) follows today's date: meteorological seasons (Mar-May spring, Jun-Aug summer, Sep-Nov
   autumn, Dec-Feb winter), the other way round in the southern hemisphere. ?season=spring|summer|autumn|winter forces
   one, on its middle day (15 Apr, 15 Jul, 15 Oct, 15 Jan in the north; six months on in the south). ?date=YYYY-MM-DD
   stands in for today, for testing. Sets W.SEASON, W.LAT, W.DATE (the day the sun is worked out for), W.MONTH (0-11, for
   wet and dry seasons) and W.SEASON_AUTO. Scenes that never call it keep the old fixed sun. */
var SEASONS=['winter','spring','summer','autumn'];
function seasonOf(d,lat){var k=Math.floor(((d.getMonth()+1)%12)/3);return SEASONS[lat<0?(k+2)%4:k];}
function testDate(){var q=new URLSearchParams(location.search).get('date');if(q&&/^\d{4}-\d\d-\d\d$/.test(q)){var p=q.split('-');return new Date(+p[0],+p[1]-1,+p[2],12);}return null;}
function seasonDate(lat){var q=(new URLSearchParams(location.search).get('season')||'auto').toLowerCase(),d=testDate()||new Date(),i=SEASONS.indexOf(q);
  if(i<0)return{season:seasonOf(d,lat),date:d,auto:true};
  return{season:q,date:new Date(d.getFullYear(),([0,3,6,9][i]+(lat<0?6:0))%12,15,12),auto:false};}
W.season=function(lat,lon){var s=seasonDate(lat);W.SEASON=s.season;W.LAT=lat;W.LON=lon!=null?lon:null;W.TESTDATE=!!testDate();W.DATE=s.date;W.MONTH=s.date.getMonth();W.SEASON_AUTO=s.auto;return s.season;};
/* the sun on a day at a latitude: sunrise and sunset in local solar hours (the sun's centre 0.833 degrees under the
   horizon, for refraction), the clock's summer-time shift that day, and el(s): its height (radians) at solar hour s */
function sunFor(date,lat){var y=date.getFullYear(),doy=Math.round((Date.UTC(y,date.getMonth(),date.getDate())-Date.UTC(y,0,1))/864e5)+1;
  var dec=23.44*Math.PI/180*Math.sin(2*Math.PI*(284+doy)/365),ph=lat*Math.PI/180,sp=Math.sin(ph)*Math.sin(dec),cp=Math.cos(ph)*Math.cos(dec);
  var H0=clamp(Math.acos(clamp((Math.sin(-0.833*Math.PI/180)-sp)/cp,-1,1))*12/Math.PI,0.5,11.5);   /* (never quite polar day or night) */
  var jan=new Date(y,0,1).getTimezoneOffset(),jul=new Date(y,6,1).getTimezoneOffset();
  return{rise:12-H0,set:12+H0,dst:(Math.max(jan,jul)-date.getTimezoneOffset())/60,el:function(s){return Math.asin(clamp(sp+cp*Math.cos((s-12)*Math.PI/12),-1,1));}};}

/* ---------------- the real sky: sun, moon, eclipses, meteor showers ----------------
   Low-precision ephemerides from Meeus, Astronomical Algorithms (2nd ed.): the sun from chapter 25 (about 0.01 degree)
   and the moon from chapter 47 with its full tables (about 10 arcseconds), good enough to show eclipses where and when
   they really happen. Everything is worked out for the scene's place (W.LAT, W.LON) at the solar hour the scene shows,
   on the day it shows (W.DATE): the scene's clock is the place's local solar time, as for the sun.
   W.sky(jd) -> {sun:{e,n,u}, moon:{e,n,u}, illum, phase, moonR, sunR, sep, solar, lunar} in the local east/north/up frame. */
var D2R=Math.PI/180;
function fr(x){return x-Math.floor(x);}
/* Table 47.A: D M M' F, longitude (1e-6 deg), distance (1e-3 km); 47.B: D M M' F, latitude (1e-6 deg) */
var MLR=[[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],
[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],
[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],
[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],
[2,-1,1,0,4036,-12831],[2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,0,-1,2,-2602,0],
[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],[0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],
[2,0,1,-2,-1773,4130],[2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],[3,0,-1,0,-892,3258],[2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],
[0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],[2,1,-2,0,691,0],[2,-1,0,-2,596,0],[4,0,1,0,549,-1423],[0,0,4,0,537,-1117],[4,-1,0,0,520,-1571],
[1,0,-2,0,-487,-1739],[2,1,0,-2,-399,0],[0,0,2,-2,-381,-4421],[1,1,1,0,351,0],[3,0,-2,0,-340,0],[4,0,-3,0,330,0],[2,-1,2,0,327,0],
[0,2,1,0,-323,1165],[1,1,-1,0,299,0],[2,0,3,0,294,0],[2,0,-1,-2,0,8752]];
var MB_=[[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],
[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],
[2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],[0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],
[0,1,1,1,-1475],[0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],[4,0,0,-1,1021],[4,0,-1,1,833],[0,0,1,-3,777],
[4,0,-2,1,671],[2,0,0,-3,607],[2,0,2,-1,596],[2,-1,1,-1,491],[2,0,-2,1,-451],[0,0,3,-1,439],[2,0,2,1,422],[2,0,-3,-1,421],[2,1,-1,1,-366],
[2,1,0,1,-351],[4,0,0,1,331],[2,-1,1,1,315],[2,-2,0,-1,302],[0,0,1,3,-283],[2,1,1,-1,-229],[1,1,0,-1,223],[1,1,0,1,223],[0,1,-2,-1,-220],
[2,1,-1,-1,-220],[1,0,1,1,-185],[2,-1,-2,-1,181],[0,1,2,1,-177],[4,0,-2,-1,176],[4,-1,-1,-1,166],[1,0,1,-1,-164],[4,0,1,-1,132],
[1,0,-1,-1,-119],[4,-1,0,-1,115],[2,-2,0,1,107]];
/* geocentric apparent ecliptic positions at jd (TT): lam, beta in degrees, dist in km */
function moonEcl(jd){var T=(jd-2451545)/36525,T2=T*T,T3=T2*T,T4=T3*T;
  var Lp=218.3164477+481267.88123421*T-0.0015786*T2+T3/538841-T4/65194000,D=297.8501921+445267.1114034*T-0.0018819*T2+T3/545868-T4/113065000,
    M=357.5291092+35999.0502909*T-0.0001536*T2+T3/24490000,Mp=134.9633964+477198.8675055*T+0.0087414*T2+T3/69699-T4/14712000,
    F=93.2720950+483202.0175233*T-0.0036539*T2-T3/3526000+T4/863310000,A1=119.75+131.849*T,A2=53.09+479264.290*T,A3=313.45+481266.484*T,E=1-0.002516*T-0.0000074*T2;
  var sl=0,sr=0,sb=0,i,t,a,e;
  for(i=0;i<MLR.length;i++){t=MLR[i];a=(t[0]*D+t[1]*M+t[2]*Mp+t[3]*F)*D2R;e=t[1]===0?1:Math.abs(t[1])===1?E:E*E;sl+=t[4]*e*Math.sin(a);sr+=t[5]*e*Math.cos(a);}
  for(i=0;i<MB_.length;i++){t=MB_[i];a=(t[0]*D+t[1]*M+t[2]*Mp+t[3]*F)*D2R;e=t[1]===0?1:Math.abs(t[1])===1?E:E*E;sb+=t[4]*e*Math.sin(a);}
  sl+=3958*Math.sin(A1*D2R)+1962*Math.sin((Lp-F)*D2R)+318*Math.sin(A2*D2R);
  sb+=-2235*Math.sin(Lp*D2R)+382*Math.sin(A3*D2R)+175*Math.sin((A1-F)*D2R)+175*Math.sin((A1+F)*D2R)+127*Math.sin((Lp-Mp)*D2R)-115*Math.sin((Lp+Mp)*D2R);
  var Om=125.04452-1934.136261*T;
  return{lam:Lp+sl/1e6-0.00478*Math.sin(Om*D2R),beta:sb/1e6,dist:385000.56+sr/1000};}
function sunEcl(jd){var T=(jd-2451545)/36525,L0=280.46646+36000.76983*T+0.0003032*T*T,M=357.52911+35999.05029*T-0.0001537*T*T,e=0.016708634-0.000042037*T,Mr=M*D2R;
  var C=(1.914602-0.004817*T-0.000014*T*T)*Math.sin(Mr)+(0.019993-0.000101*T)*Math.sin(2*Mr)+0.000289*Math.sin(3*Mr),v=(M+C)*D2R,Om=125.04-1934.136*T;
  return{lam:L0+C-0.00569-0.00478*Math.sin(Om*D2R),beta:0,dist:1.000001018*(1-e*e)/(1+e*Math.cos(v))*149597870.7};}
/* ecliptic -> equatorial unit-free vector scaled by dist (x to the equinox, z to the pole) */
function eclToEq(p,jd){var T=(jd-2451545)/36525,eps=(23.4392911-0.0130042*T+0.00256*Math.cos((125.04-1934.136*T)*D2R))*D2R,l=p.lam*D2R,b=p.beta*D2R;
  var x=Math.cos(b)*Math.cos(l),y=Math.cos(b)*Math.sin(l),z=Math.sin(b);return[x*p.dist,(y*Math.cos(eps)-z*Math.sin(eps))*p.dist,(y*Math.sin(eps)+z*Math.cos(eps))*p.dist];}
/* an equatorial vector to the local east/north/up frame, after taking away the observer's own place (topocentric) */
function eqToENU(v,lst,lat,obs){var c=Math.cos(lst),s=Math.sin(lst),x=v[0]*c+v[1]*s,y=-v[0]*s+v[1]*c,z=v[2];
  if(obs){x-=obs[0];z-=obs[1];}var sp=Math.sin(lat),cp=Math.cos(lat),E=y,N=-sp*x+cp*z,U=cp*x+sp*z,L=Math.hypot(E,N,U);return{e:E/L,n:N/L,u:U/L,d:L};}
function angBetween(a,b){var d=a.e*b.e+a.n*b.n+a.u*b.u;return Math.acos(clamp(d,-1,1));}
/* offset of b from a in a's tangent plane: x towards increasing azimuth (to the right looking at a), y up; radians */
function tangentOff(a,b){var rx=a.n,ry=-a.e,rl=Math.hypot(rx,ry)||1;rx/=rl;ry/=rl;   /* right = a x up, in (e,n) */
  var ux=-a.u*ry,uy=a.u*rx,uz=a.e*ry-a.n*rx;   /* up_t = right x a */
  var dx=b.e-a.e,dy=b.n-a.n,dz=b.u-a.u;return[dx*rx+dy*ry,dx*ux+dy*uy+dz*uz];}
var DT_DAYS=69.5/86400;   /* TT - UT, about 69-72 s through the 2020s and 2030s */
function skyAt(jdUT,lat,lon){var jd=jdUT+DT_DAYS,T=(jdUT-2451545)/36525,ph=lat*D2R;
  var gmst=280.46061837+360.98564736629*(jdUT-2451545)+0.000387933*T*T,lst=((gmst+lon)%360)*D2R;
  var m=moonEcl(jd),sn=sunEcl(jd),mv=eclToEq(m,jd),sv=eclToEq(sn,jd);
  var u=Math.atan(0.99664719*Math.tan(ph)),obs=[6378.14*Math.cos(u),6378.14*0.99664719*Math.sin(u)];
  var MO=eqToENU(mv,lst,ph,obs),MG=eqToENU(mv,lst,ph,null),SU=eqToENU(sv,lst,ph,null);
  var elong=angBetween(MG,SU),illum;   /* the phase angle is about 180 degrees less the elongation */
  illum=(1+Math.cos(Math.PI-elong))/2;
  var waxing=fr((m.lam-sn.lam)/360)<0.5,sunR=0.2666*D2R/(sn.dist/149597870.7),moonR=Math.asin(1737.4/MO.d),moonRg=Math.asin(1737.4/m.dist);
  /* solar eclipse seen from here: the moon (topocentric) against the sun */
  var sep=angBetween(MO,SU),solar=null;
  if(sep<sunR+moonR){var o=tangentOff(SU,MO);solar={x:o[0]/sunR,y:o[1]/sunR,r:moonR/sunR,obsc:discOverlap(sep/sunR,moonR/sunR)};}
  /* lunar eclipse: the moon (geocentric) in the earth's shadow; radii by Danjon's rule (1.02 x) */
  var pm=Math.asin(6378.14/m.dist),ps=8.794/3600*D2R/(sn.dist/149597870.7),rU=1.02*(pm+ps-sunR),rP=1.02*(pm+ps+sunR);
  var AS={e:-SU.e,n:-SU.n,u:-SU.u},lsep=angBetween(MG,AS),lunar=null;
  if(lsep<rP+moonRg){var lo=tangentOff(MG,AS);lunar={x:lo[0]/moonRg,y:lo[1]/moonRg,u:rU/moonRg,p:rP/moonRg,mag:(rU+moonRg-lsep)/(2*moonRg)};}
  return{sun:SU,moon:MO,illum:illum,waxing:waxing,age:fr((m.lam-sn.lam)/360)*29.53,sunR:sunR,moonR:moonR,solar:solar,lunar:lunar,lst:lst};}
/* fraction of the sun's disc (radius 1) covered by the moon's (radius r) with centres d apart */
function discOverlap(d,r){if(d>=1+r)return 0;if(d<=Math.abs(r-1))return r<1?r*r:1;
  var a=Math.acos(clamp((d*d+1-r*r)/(2*d),-1,1)),b=Math.acos(clamp((d*d+r*r-1)/(2*d*r),-1,1));
  return(a+r*r*b-0.5*Math.sqrt(Math.max(0,(-d+1+r)*(d+1-r)*(d-1+r)*(d+1+r))))/Math.PI;}
function jdOfDate(y,mo,d,utHours){return Date.UTC(y,mo,d)/864e5+2440587.5+utHours/24;}
function moonName(s){var a=s.age;return a<1.2||a>28.3?'New moon':a<6.6?(s.waxing?'Waxing crescent':'Waning crescent'):a<8.6?'First quarter':a<13.6?'Waxing gibbous':a<15.9?'Full moon':a<20.9?'Waning gibbous':a<22.9?'Last quarter':'Waning crescent';}
/* the major annual meteor showers: peak (month 0-11, day), zenithal hourly rate, half-width of the active days around the
   peak (days), radiant right ascension and declination (degrees). From the IMO's working list. */
var SHOWERS=[['Quadrantids',0,3,110,1.2,230,49],['Lyrids',3,22,18,1.5,271,34],['Eta Aquariids',4,6,50,3,338,-1],['Southern Delta Aquariids',6,30,25,4,340,-16],
  ['Perseids',7,12,100,4,48,58],['Orionids',9,21,20,3,95,16],['Leonids',10,17,15,1.5,152,22],['Geminids',11,14,150,1.6,112,33],['Ursids',11,22,10,1,217,76]];
function showerOn(date){var best=null;SHOWERS.forEach(function(s){var pk=new Date(date.getFullYear(),s[1],s[2],12),dd=(date-pk)/864e5;
    if(dd>182)dd-=365.25;if(dd<-182)dd+=365.25;var act=Math.exp(-0.5*(dd/s[4])*(dd/s[4]));if(act>0.08&&(!best||s[3]*act>best.zhr))best={name:s[0],zhr:s[3]*act,ra:s[5],dec:s[6],peak:Math.abs(dd)<1};});
  return best;}
W.skyAt=skyAt;W.jdOfDate=jdOfDate;W.moonName=moonName;W.showerOn=showerOn;W.discOverlap=discOverlap;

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

/* ---------------- greedy mesher ----------------
   DRAFT storage (instanced faces, see drafts/block-storage/README.md): each merged block face is ONE record of 6 Int16 (12 bytes) in a per-instance buffer, drawn as
   instances of a 4-corner template quad (attribute 'position' = corner 0..3, index (0,1,2)(0,2,3)). The vertex shader
   (INST_DECL, wwDecode) rebuilds the corner, its normal, its colour with the corner shading and the per-block jitter.
     e0..e2  origin: the face's lowest corner in block units (the face lies in the plane through it)
     e3      d + 8*flip + 16*pal: d = face direction (0-5: +x -x +y -y +z -z), flip = 1 to cut the quad along the other
             diagonal (what the corner shading needs; the old mesher started the corners one along), pal = palette index
     e4      ao (4 x 2 bits, corners (0,0) (1,0) (1,1) (0,1) in the face's (u,v) axes) + 256*((wd-1)>>8) + 4096*((ht-1)>>8)
     e5      ((wd-1)&255) + 256*((ht-1)&255)     (e4 and e5 are read unsigned: the shader adds 65536 when negative)
   u, v are the axes after the normal's: (a+1)%3, (a+2)%3, so u x v points along +a; a face towards -a winds the other way.
   Colour, jitter and glow come from the palette (uniform uPal), so they are not stored per face. */
var AOV=[0.52,0.68,0.85,1];
function MB(cull,shadow){this.n=0;this.cap=0;this.cull=cull||null;
  if(cull){this.parts=[new MB(),new MB(),new MB()];this.sh=shadow?new MB():null;}else this.grow(8192);}
var REC=6;
MB.prototype.grow=function(c){var r=new Int16Array(c*REC);if(this.n)r.set(this.r.subarray(0,this.n*REC));this.r=r;this.cap=c;};
var WX=[0,0,0,0],WY=[0,0,0,0],WZ=[0,0,0,0];
function offView(V,P,mir){var c=V.c;for(var i=0;i<P.length;i++){var n=P[i],k;
  for(k=0;k<4;k++){var y=mir?2*V.wy-WY[k]:WY[k];if(n[0]*(WX[k]-c[0])+n[1]*(y-c[1])+n[2]*(WZ[k]-c[2])>=-n[3])break;}
  if(k===4)return true;}return false;}
function facing(lo,hi,nx,ny,nz,x0,y0,z0){return nx?(nx>0?hi[0]>x0:lo[0]<x0):ny?(ny>0?hi[1]>y0:lo[1]<y0):(nz>0?hi[2]>z0:lo[2]<z0);}
var FN=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
/* one face: direction d, lowest corner (x,y,z), size wd along u and ht along v, palette colour c, corner shading a0..a3 */
MB.prototype.face=function(d,x,y,z,wd,ht,c,a0,a1,a2,a3){
  var cu=this.cull;
  if(cu){var V=cu.V,o=cu.o,sc=cu.s,ax=d>>1,N=FN[d];
    /* the four corners in world units: (0,0) (1,0) (1,1) (0,1) in (u,v) */
    var x1=x,y1=y,z1=z,x3=x,y3=y,z3=z;
    if(ax===0){y1+=wd;z3+=ht;}else if(ax===1){z1+=wd;x3+=ht;}else{x1+=wd;y3+=ht;}
    var x2=x1+x3-x,y2=y1+y3-y,z2=z1+z3-z;
    WX[0]=o[0]+x*sc[0];WX[1]=o[0]+x1*sc[0];WX[2]=o[0]+x2*sc[0];WX[3]=o[0]+x3*sc[0];WY[0]=o[1]+y*sc[1];WY[1]=o[1]+y1*sc[1];WY[2]=o[1]+y2*sc[1];WY[3]=o[1]+y3*sc[1];
    WZ[0]=o[2]+z*sc[2];WZ[1]=o[2]+z1*sc[2];WZ[2]=o[2]+z2*sc[2];WZ[3]=o[2]+z3*sc[2];
    var vm=facing(cu.lo,cu.hi,N[0],N[1],N[2],x,y,z)&&!offView(V,V.pl,false);
    var vr=!!cu.rlo&&Math.max(WY[0],WY[1],WY[2],WY[3])>V.wy-1&&facing(cu.rlo,cu.rhi,N[0],N[1],N[2],x,y,z)&&!offView(V,V.wpl,true);
    if(vm||vr){this.parts[vm?(vr?1:0):2].face(d,x,y,z,wd,ht,c,a0,a1,a2,a3);return;}
    if(this.sh&&N[1]<=0){var mx=(WX[0]+WX[2])/2,my=(WY[0]+WY[2])/2,mz=(WZ[0]+WZ[2])/2,hd=Math.hypot(WX[0]-mx,WY[0]-my,WZ[0]-mz),sh=V.sh;
      if(Math.hypot(mx-sh[0],my-sh[1],mz-sh[2])-hd<=sh[3])this.sh.face(d,x,y,z,wd,ht,c,a0,a1,a2,a3);}
    return;}
  if(this.n>=this.cap)this.grow(this.cap*2);
  var R=this.r,q=(this.n++)*REC,fl=(a0+a2<a1+a3)?1:0,w1=wd-1,h1=ht-1;
  if(w1>4095||h1>4095)throw new Error('face too large');
  R[q]=x;R[q+1]=y;R[q+2]=z;R[q+3]=d+8*fl+16*c;R[q+4]=a0|(a1<<2)|(a2<<4)|(a3<<6)|((w1>>8)<<8)|((h1>>8)<<12);R[q+5]=(w1&255)|((h1&255)<<8);};
function freeArr(){this.array=null;}
/* the template quad all faces are instances of: corner number as 'position' (x), and its two triangles */
var TPL_POS=new T.BufferAttribute(new Float32Array([0,1,2,3]),1),TPL_IDX=new T.BufferAttribute(new Uint16Array([0,1,2,0,2,3]),1);
/* a sphere holding every face (frustum culling needs it; the template can't give it): round the box of all corners */
function instSphere(R,n){var mnx=1e9,mny=1e9,mnz=1e9,mxx=-1e9,mxy=-1e9,mxz=-1e9;
  for(var k=0,q=0;k<n;k++,q+=REC){var x=R[q],y=R[q+1],z=R[q+2],ax=(R[q+3]&7)>>1,e4=R[q+4]&65535,e5=R[q+5]&65535,wd=(e5&255)+((e4>>8)&15)*256+1,ht=(e5>>8)+(e4>>12)*256+1;
    if(x<mnx)mnx=x;if(y<mny)mny=y;if(z<mnz)mnz=z;
    if(ax===0){y+=wd;z+=ht;}else if(ax===1){z+=wd;x+=ht;}else{x+=wd;y+=ht;}
    if(x>mxx)mxx=x;if(y>mxy)mxy=y;if(z>mxz)mxz=z;}
  if(!n)return new T.Sphere(new T.Vector3(),0);
  return new T.Sphere(new T.Vector3((mnx+mxx)/2,(mny+mxy)/2,(mnz+mxz)/2),Math.hypot(mxx-mnx,mxy-mny,mxz-mnz)/2);}
/* a geometry drawing count faces of the buffer from face start: its attributes point into the same buffer at that
   face (WebGL 1 can't start instances at an offset), so every range shares one GL buffer */
function instGeo(buf,start,count,sphere){var g=new T.InstancedBufferGeometry();
  g.setIndex(TPL_IDX);g.setAttribute('position',TPL_POS);
  g.setAttribute('iA',new T.InterleavedBufferAttribute(buf,4,start*REC,false));g.setAttribute('iB',new T.InterleavedBufferAttribute(buf,2,start*REC+4,false));
  g.instanceCount=count;g.boundingSphere=sphere;return g;}
MB.prototype.geometry=function(){var ranges=null,self=this;
  if(this.parts){var A=this.parts[0],Bq=this.parts[1],Cq=this.parts[2],off=0;this.n=A.n+Bq.n+Cq.n;this.r=new Int16Array(this.n*REC);
    [A,Bq,Cq].forEach(function(m){if(m.n){self.r.set(m.r.subarray(0,m.n*REC),off);off+=m.n*REC;}m.r=null;});
    ranges={main:[0,A.n+Bq.n],refl:[A.n,Bq.n+Cq.n],all:[0,this.n]};this.parts=null;}
  var n=this.n,arr=this.r.length===n*REC?this.r:this.r.slice(0,n*REC),buf=new T.InstancedInterleavedBuffer(arr,REC,1),sphere=instSphere(arr,n);
  buf.onUpload(freeArr);
  var g=instGeo(buf,0,n,sphere);g.userData.quads=n;this.r=null;
  if(ranges){g.userData.ranges=ranges;g.userData.geo0=g;g.userData.geoR=instGeo(buf,ranges.refl[0],ranges.refl[1],sphere);}
  if(this.sh&&this.sh.n)g.userData.shadowGeo=this.sh.geometry();this.sh=null;return g;};
/* the camera boxes in a mesh's own units (world = origin + local * scale), with the views and the mesh's placing */
function localBox(V,ox,oy,oz,sx,sy,sz){if(!V)return null;
  function L(a){return[(a[0]-ox)/sx,(a[1]-oy)/sy,(a[2]-oz)/sz];}
  return{lo:L(V.lo),hi:L(V.hi),rlo:V.rlo&&L(V.rlo),rhi:V.rhi&&L(V.rhi),V:V,o:[ox,oy,oz],s:[sx,sy,sz]};}
function finishIndex(){}

function emitQ(mb,a,sg,p,u0,v0,wd,ht,nx,ny,nz,c,a0,a1,a2,a3){var d=a*2+(sg>0?0:1);
  if(a===0)mb.face(d,p,u0,v0,wd,ht,c,a0,a1,a2,a3);else if(a===1)mb.face(d,v0,p,u0,wd,ht,c,a0,a1,a2,a3);else mb.face(d,u0,v0,p,wd,ht,c,a0,a1,a2,a3);}
/* Merging. The faces of one slice (one plane of blocks, one direction) are merged into rectangles of one colour and
   corner shading:
     - over the whole slice (regions of up to 64 x 64 chunks), not each 16 x 16 chunk on its own: the chunks of a slice
       are grouped by region and only the chunks present are filled and scanned;
     - both ways when the shading is the same at all four corners; and one way when it only changes across the other:
       a face whose corners 0,1 and 3,2 match (shaded only across v) runs along u, one whose corners 0,3 and 1,2 match
       runs along v. The shading is then linear across the run as it was across each face, and MB.quad cuts it along the
       same diagonal (a0+a2 equals a1+a3), so the picture is the same;
     - a slice that no camera place faces, nor the reflection's camera, is never seen: at most it is drawn into the
       shadow map, which uses the shape alone, so its faces merge by shape whatever their colour and shading.
   Positions are Int16 block units, so a face can be as large as the slice. ?merge=0 meshes as before (each chunk on its
   own, uniform shading only), for comparing. */
var MERGE=new URLSearchParams(location.search).get('merge')!=='0',MREG=MERGE?64:1;
function hasFaces(t){return t.n>0;}
var DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function meshGrid(g,vis,shadow){
  var mb=new MB(localBox(vis,0,0,0,g.vs,g.vs,g.vs),shadow),cu=mb.cull,floorJ=g.opt.floorY!=null?Math.floor(g.opt.floorY/g.vs+1e-6):-1e9,C,bx,by,bz;
  function S(x,y,z){var lx=x-bx,ly=y-by,lz=z-bz;if(lx>=0&&lx<16&&ly>=0&&ly<16&&lz>=0&&lz<16)return C[(ly<<8)|(lz<<4)|lx]!==0?1:0;return g.getI(x,y,z)!==0?1:0;}
  var list=[],mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  g.ch.forEach(function(chunk,key){var c=[Math.floor(key/16777216)-2048,Math.floor(key/4096)%4096-2048,key%4096-2048];list.push({C:chunk,c:c,tu:0,tv:0});
    for(var e=0;e<3;e++){if(c[e]<mn[e])mn[e]=c[e];if(c[e]>mx[e])mx[e]=c[e];}});
  for(var a=0;a<3;a++){
    var ua=(a+1)%3,va=(a+2)%3,RU=Math.max(1,Math.min(MREG,mx[ua]-mn[ua]+1)),RV=Math.max(1,Math.min(MREG,mx[va]-mn[va]+1)),SU=RU*16,SV=RV*16;
    var mask=new Int32Array(SU*SV),groups=new Map(),order=[];
    var Ux=ua===0?1:0,Uy=ua===1?1:0,Uz=ua===2?1:0,Vx=va===0?1:0,Vy=va===1?1:0,Vz=va===2?1:0;
    list.forEach(function(t){var k=((t.c[a]+2048)*4096+Math.floor((t.c[ua]-mn[ua])/RU))*4096+Math.floor((t.c[va]-mn[va])/RV),G=groups.get(k);if(!G){G=[];groups.set(k,G);order.push(G);}G.push(t);});
    order.forEach(function(G){
      G.sort(function(p,q){return p.c[va]-q.c[va]||p.c[ua]-q.c[ua];});
      var ru=Math.floor((G[0].c[ua]-mn[ua])/RU)*RU+mn[ua],rv=Math.floor((G[0].c[va]-mn[va])/RV)*RV+mn[va],cp=G[0].c[a],rows=[],row=null;
      G.forEach(function(t){t.tu=(t.c[ua]-ru)*16;t.tv=(t.c[va]-rv)*16;if(!row||row[0].tv!==t.tv){row=[];rows.push(row);}row.push(t);});
      for(var e=0;e<2;e++){
        var d=a*2+e,sg=e?-1:1,Nx=DIRS[d][0],Ny=DIRS[d][1],Nz=DIRS[d][2];
        for(var w=0;w<16;w++){
          var plane=cp*16+w+(e?0:1),cnt=0,uu,vv,ti;
          var hidden=MERGE&&cu&&!facing(cu.lo,cu.hi,Nx,Ny,Nz,plane,plane,plane)&&!(cu.rlo&&facing(cu.rlo,cu.rhi,Nx,Ny,Nz,plane,plane,plane));
          for(ti=0;ti<G.length;ti++){var tt=G[ti],c0n=cnt;C=tt.C;bx=tt.c[0]*16;by=tt.c[1]*16;bz=tt.c[2]*16;
            for(vv=0;vv<16;vv++)for(uu=0;uu<16;uu++){
              var lx,ly,lz;if(a===0){lx=w;ly=uu;lz=vv;}else if(a===1){ly=w;lz=uu;lx=vv;}else{lz=w;lx=uu;ly=vv;}
              var c=C[(ly<<8)|(lz<<4)|lx];if(!c)continue;
              var gx=bx+lx,gy=by+ly,gz=bz+lz;
              if(d===3&&gy<=floorJ)continue;
              var nx=gx+Nx,ny=gy+Ny,nz=gz+Nz;
              if(S(nx,ny,nz))continue;
              cnt++;var m=(tt.tv+vv)*SU+tt.tu+uu;
              if(hidden){mask[m]=0xFF00;continue;}   /* shape only: colour 0, even full light */
              var s1m=S(nx-Ux,ny-Uy,nz-Uz),s1p=S(nx+Ux,ny+Uy,nz+Uz),s2m=S(nx-Vx,ny-Vy,nz-Vz),s2p=S(nx+Vx,ny+Vy,nz+Vz);
              var a0=(s1m&&s2m)?0:3-(s1m+s2m+S(nx-Ux-Vx,ny-Uy-Vy,nz-Uz-Vz));
              var a1=(s1p&&s2m)?0:3-(s1p+s2m+S(nx+Ux-Vx,ny+Uy-Vy,nz+Uz-Vz));
              var a2=(s1p&&s2p)?0:3-(s1p+s2p+S(nx+Ux+Vx,ny+Uy+Vy,nz+Uz+Vz));
              var a3=(s1m&&s2p)?0:3-(s1m+s2p+S(nx-Ux+Vx,ny-Uy+Vy,nz-Uz+Vz));
              mask[m]=c|(a0<<8)|(a1<<10)|(a2<<12)|(a3<<14);
            }
            tt.n=cnt-c0n;}
          if(!cnt)continue;
          for(var ri=0;ri<rows.length;ri++){var rw=rows[ri].filter(hasFaces);if(!rw.length)continue;   /* only the chunks with faces in this slice */
            for(vv=0;vv<16;vv++){var V=rw[0].tv+vv;
              for(ti=0;ti<rw.length;ti++)for(uu=0;uu<16;uu++){var U=rw[ti].tu+uu,key=mask[V*SU+U];if(!key)continue;
                var q0=(key>>8)&3,q1=(key>>10)&3,q2=(key>>12)&3,q3=(key>>14)&3,alongU=q0===q1&&q3===q2,alongV=q0===q3&&q1===q2,wd=1,ht=1;
                if(!MERGE&&!(alongU&&alongV))alongU=alongV=false;
                if(alongU)while(U+wd<SU&&mask[V*SU+U+wd]===key)wd++;
                if(alongV)grow:while(V+ht<SV){for(var t=0;t<wd;t++)if(mask[(V+ht)*SU+U+t]!==key)break grow;ht++;}
                for(var y2=0;y2<ht;y2++)for(var x2=0;x2<wd;x2++)mask[(V+y2)*SU+U+x2]=0;
                emitQ(mb,a,sg,plane,ru*16+U,rv*16+V,wd,ht,Nx,Ny,Nz,key&255,q0,q1,q2,q3);
              }}}
        }
      }
    });
  }
  return mb.geometry();
}

/* ---------------- heightfield terrain ----------------
   Voxel columns on a regular grid: o = {x0,z0,nx,nz,cell,step,h(x,z),top(x,z,y),side(x,y,z),mask(x,z),floor}
   Tops of one height, colour and corner shading merge into rectangles (one way only when the shading changes across
   the other, as in meshGrid); each column's side runs continue the same run (same bottom, top, colour and shading) of
   the column next to it along that side; a side no camera place faces is merged by shape alone (as in meshGrid).
   ?merge=0: one top per column and one quad per run, as before. */
function heightfieldGeo(o,vis){
  var nx=o.nx,nz=o.nz,cell=o.cell,step=o.step||cell,mb=new MB(localBox(vis,o.x0,0,o.z0,cell,step,cell),!!o.shadow),H=new Int32Array(nx*nz),M=new Uint8Array(nx*nz);
  var fq=Math.floor((o.floor!=null?o.floor:-60)/step),i,k,TK=MERGE?new Int32Array(nx*nz):null,cu=mb.cull;
  for(k=0;k<nz;k++)for(i=0;i<nx;i++){var x=o.x0+(i+0.5)*cell,z=o.z0+(k+0.5)*cell,id=k*nx+i;
    if(o.mask&&!o.mask(x,z)){H[id]=fq;continue;}M[id]=1;H[id]=Math.max(fq,Math.round(o.h(x,z)/step));}
  function hA(i,k){return(i<0||k<0||i>=nx||k>=nz)?fq:H[k*nx+i];}
  function hi(i,k,h){return hA(i,k)>h?1:0;}
  /* a side quad n columns long from column (i,k): sides 0 (+x) and 1 (-x) run along z, 2 (+z) and 3 (-z) along x */
  function sideQ(s,i,k,n,ya,yb,cur,ab){
    if(s===0)mb.face(0,i+1,ya,k,yb-ya,n,cur,ab,3,3,ab);
    else if(s===1)mb.face(1,i,ya,k,yb-ya,n,cur,ab,3,3,ab);
    else if(s===2)mb.face(4,i,ya,k+1,n,yb-ya,cur,ab,ab,3,3);
    else mb.face(5,i,ya,k,n,yb-ya,cur,ab,ab,3,3);}
  /* open side runs [i0,k0,n,ya,yb,cur,ab]: sides 0,1 per column line i (k only grows), sides 2,3 for the current row */
  var OZ=MERGE?[[],[]]:null,OX=MERGE?[[],[]]:null;
  function endRuns(L,s,pos){for(var r=L.length-1;r>=0;r--){var R=L[r],p=s<2?R[1]:R[0];if(pos==null||p+R[2]<pos){sideQ(s,R[0],R[1],R[2],R[3],R[4],R[5],R[6]);L.splice(r,1);}}}
  function sideRun(s,i,k,ya,yb,cur,ab){
    if(!MERGE){sideQ(s,i,k,1,ya,yb,cur,ab);return;}
    var L=s<2?(OZ[s][i]||(OZ[s][i]=[])):OX[s-2],pos=s<2?k:i;
    for(var r=0;r<L.length;r++){var R=L[r];if((s<2?R[1]:R[0])+R[2]===pos&&R[3]===ya&&R[4]===yb&&R[5]===cur&&R[6]===ab){R[2]++;return;}}
    L.push([i,k,1,ya,yb,cur,ab]);}
  for(k=0;k<nz;k++){
    for(i=0;i<nx;i++){var id2=k*nx+i;if(!M[id2])continue;var h=H[id2];if(h<=fq)continue;
      var wx=o.x0+(i+0.5)*cell,wz=o.z0+(k+0.5)*cell,ct=o.top(wx,wz,h*step);
      var zm=hi(i,k-1,h),zp=hi(i,k+1,h),xm=hi(i-1,k,h),xp=hi(i+1,k,h);
      var b0=(zm&&xm)?0:3-(zm+xm+hi(i-1,k-1,h)),b1=(zp&&xm)?0:3-(zp+xm+hi(i-1,k+1,h)),b2=(zp&&xp)?0:3-(zp+xp+hi(i+1,k+1,h)),b3=(zm&&xp)?0:3-(zm+xp+hi(i+1,k-1,h));
      if(ct){if(TK)TK[id2]=ct|(b0<<8)|(b1<<10)|(b2<<12)|(b3<<14);else mb.face(2,i,h,k,1,1,ct,b0,b1,b2,b3);}
      for(var s=0;s<4;s++){
        var hn=s===0?hA(i+1,k):s===1?hA(i-1,k):s===2?hA(i,k+1):hA(i,k-1);if(hn>=h)continue;
        if(MERGE)endRuns(s<2?(OZ[s][i]||(OZ[s][i]=[])):OX[s-2],s,s<2?k:i);   /* runs that stopped before this column */
        /* a side no camera place faces (nor the reflection's camera) is never seen: its runs merge by shape alone */
        var sx=s===0?1:s===1?-1:0,sz=s===2?1:s===3?-1:0,sp=s===0?i+1:s===1?i:s===2?k+1:k;
        var hid=MERGE&&cu&&!facing(cu.lo,cu.hi,sx,0,sz,sp,0,sp)&&!(cu.rlo&&facing(cu.rlo,cu.rhi,sx,0,sz,sp,0,sp));
        var ya=hn,cur=0,y;
        for(y=hn;y<=h;y++){var cs=y<h?o.side(wx,(y+0.5)*step,wz,s):-1;if(hid&&cs>0)cs=1;
          if(y===hn){cur=cs;ya=y;continue;}
          if(cs!==cur){if(cur>0)sideRun(s,i,k,ya,y,cur,hid?3:ya===hn?1:3);cur=cs;ya=y;}
        }
      }
    }
    if(MERGE){endRuns(OX[0],2,null);endRuns(OX[1],3,null);}
  }
  if(MERGE){OZ.forEach(function(A,s){A.forEach(function(L){if(L)endRuns(L,s,null);});});
    /* tops: rectangles of one height and key, as in meshGrid (x is u: corners 0,3 and 1,2 match -> along x) */
    for(k=0;k<nz;k++)for(i=0;i<nx;i++){var j=k*nx+i,key=TK[j];if(!key)continue;var h3=H[j],c0=(key>>8)&3,c1=(key>>10)&3,c2=(key>>12)&3,c3=(key>>14)&3,wd=1,ht=1;
      if(c0===c3&&c1===c2)while(i+wd<nx&&TK[j+wd]===key&&H[j+wd]===h3)wd++;
      if(c0===c1&&c3===c2)grow:while(k+ht<nz){for(var t=0;t<wd;t++){var q=j+ht*nx+t;if(TK[q]!==key||H[q]!==h3)break grow;}ht++;}
      for(var y3=0;y3<ht;y3++)for(var x3=0;x3<wd;x3++)TK[j+y3*nx+x3]=0;
      mb.face(2,i,h3,k,ht,wd,key&255,c0,c1,c2,c3);}}
  var g=mb.geometry();g.userData.H=null;return g;
}

/* ---------------- materials ---------------- */
var glowU={value:0};
/* the palette for the vertex shader: rgb (0-255), jitter (0-255) + 256 * glow (0-255), one vec4 per colour */
var palU={value:new Float32Array(256*4)};
function fillPal(){var a=palU.value;for(var i=0;i<PAL.length;i++){a[i*4]=PAL[i][0];a[i*4+1]=PAL[i][1];a[i*4+2]=PAL[i][2];
  a[i*4+3]=(Math.min(255,JIT[i]*850)|0)+256*Math.round(clamp(EMI[i]||0,0,1)*255);}}
/* wwDecode: the corner of a face instance: wwP position (block units), wwN normal, wwPal palette index, wwA corner shading */
var SEAM=new URLSearchParams(location.search).get('seam');SEAM=SEAM!=null?+SEAM:0.01;
var INST_DECL='attribute vec4 iA;\nattribute vec2 iB;\nvec3 wwP;vec3 wwN;vec3 wwE;float wwPal;float wwA;\n'+
  'float wwU(float v){return v<0.0?v+65536.0:v;}\n'+
  'void wwDecode(){float e3=iA.w,e4=wwU(iB.x),e5=wwU(iB.y);\n'+
  ' wwPal=floor(e3/16.0);float lo=e3-wwPal*16.0;float flip=floor(lo/8.0);float d=lo-flip*8.0;float ax=floor(d*0.5);float sg=d-2.0*ax;\n'+
  ' float hb=floor(e4/256.0);float ao=e4-hb*256.0;float hh=floor(hb/16.0);float wh=hb-hh*16.0;float hl=floor(e5/256.0);float wl=e5-hl*256.0;\n'+
  ' float wd=wl+wh*256.0+1.0,ht=hl+hh*256.0+1.0;\n'+
  ' float s=mod(position.x+flip,4.0);float c=sg>0.5?mod(4.0-s,4.0):s;float cu=(c>0.5&&c<2.5)?1.0:0.0;float cv=c>1.5?1.0:0.0;\n'+
  ' vec3 U=ax<0.5?vec3(0.0,1.0,0.0):ax<1.5?vec3(0.0,0.0,1.0):vec3(1.0,0.0,0.0);vec3 V=ax<0.5?vec3(0.0,0.0,1.0):ax<1.5?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0);\n'+
  ' wwP=iA.xyz+U*(cu*wd)+V*(cv*ht);wwE=U*(2.0*cu-1.0)+V*(2.0*cv-1.0);float sn=1.0-2.0*sg;wwN=ax<0.5?vec3(sn,0.0,0.0):ax<1.5?vec3(0.0,sn,0.0):vec3(0.0,0.0,sn);\n'+
  ' float f=c<0.5?1.0:c<1.5?4.0:c<2.5?16.0:64.0;float a=mod(floor(ao/f),4.0);wwA=a<0.5?0.52:a<1.5?0.68:a<2.5?0.85:1.0;}\n';
var voxMat=new T.MeshLambertMaterial({vertexColors:true});
voxMat.onBeforeCompile=function(sh){
  fillPal();sh.uniforms.uGlow=glowU;sh.uniforms.uPal=palU;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 uPal[256];\nvarying vec2 vMat;\nvarying vec3 vVox;\n'+INST_DECL)
    .replace('#include <color_vertex>','wwDecode();{vec4 P=uPal[int(wwPal)];vColor=floor(P.rgb*wwA+0.01)/255.0;float g=floor(P.w/256.0);vMat=vec2((P.w-g*256.0)/255.0,g/255.0);}')
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=wwN;')
    .replace('#include <begin_vertex>','vec3 transformed=wwP;\nvVox=wwP-objectNormal*0.5;\n'+
    /* each face reaches SEAM of a pixel (on a 1080-line screen) past its edges, so that where a large face meets several
       small ones no pixel between them is missed and shows what lies behind */
    (SEAM?'{float wz=max(0.0,-(modelViewMatrix*vec4(wwP,1.0)).z);transformed+=wwE*(wz*'+(SEAM*2/1080).toFixed(7)+'/projectionMatrix[1][1])/vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));}':''));
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uGlow;\nvarying vec2 vMat;\nvarying vec3 vVox;')
    .replace('#include <color_fragment>','#include <color_fragment>\n{vec3 vc=floor(vVox+0.0005);float hh=fract(sin(dot(vc,vec3(12.9898,78.233,37.719)))*43758.5453);diffuseColor.rgb*=1.0+(hh-0.5)*vMat.x*0.6;}')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vMat.y*uGlow*1.7;')
    .replace('reflectedLight.directDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb ) * getShadowMask();',
      'float wwSh=1.0;if(reflectedLight.directDiffuse.r+reflectedLight.directDiffuse.g+reflectedLight.directDiffuse.b>0.0)wwSh=getShadowMask();\n'+
      'reflectedLight.directDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb ) * wwSh;');
};
/* sun shadows: the depth pass must build the same corners (three.js's own depth material reads 'position') */
var instDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
instDepth.onBeforeCompile=function(sh){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+INST_DECL).replace('#include <begin_vertex>','wwDecode();vec3 transformed=wwP;');};
function instMesh(geo,mat){var m=new T.Mesh(geo,mat);m.customDepthMaterial=instDepth;return m;}
/* the ground (heightfields) uses the same look but is pushed a hair back in depth: bushes, trees, walls and rocks are
   built on their own block grids, and wherever one of their faces lies exactly in a face of the ground, the two used to
   fight for the pixel and shimmer as the camera drifted. Now the object always wins. */
var groundMat=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
groundMat.onBeforeCompile=voxMat.onBeforeCompile;
/* and between the block grids themselves: each grid gets its own fixed priority (finer blocks first, then the order they
   were made), so where two grids share a face the same one always wins instead of the two flickering */
function gridMat(rank){var m=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-rank});m.onBeforeCompile=voxMat.onBeforeCompile;return m;}
W.voxMat=voxMat;W.groundMat=groundMat;W.glow=glowU;
/* memory: the scenes' build-time caches (terrain heights and the like, registered with W.afterBuild) are emptied once
   the scene is built; left alive they held up to a few hundred MB for nothing while the scene played */
var afterBuild=[];W.afterBuild=function(f){afterBuild.push(f);};

/* a small voxel model you can move every frame (boats, fish, gondolas...). Built around its own origin. */
W.model=function(vs,build,opt){var g=new Grid(vs,opt||{});build(g);var geo=meshGrid(g);var m=instMesh(geo,voxMat);m.scale.setScalar(vs);
  var grp=new T.Group();grp.add(m);grp.userData.mesh=m;return grp;};

/* ---------------- trees and rocks ---------------- */
function pick(arr,x,y,z,seed){var n=noise3(x*0.55,y*0.55,z*0.55,seed);var h=hash3(x*2.1,y*2.1,z*2.1);return arr[Math.min(arr.length-1,Math.floor(clamp(n*0.75+h*0.45-0.1,0,0.999)*arr.length))];}
/* col.bare: the same kind of tree in winter, without leaves. A round, maple or jungle tree is its trunk, five to seven
   limbs and their twigs (col.twig, default the trunk colour); a bush is a thicket of thin stems (willow, dogwood). */
W.tree=function(g,kind,x,y,z,s,seed,col){var r=rng((seed|0)+7),R,h,cy,i;s=s||1;
  if(col.bare&&(kind==='round'||kind==='maple'||kind==='jungle'||kind==='bush')){var tw=col.twig||col.trunk;
    if(kind==='bush'){R=(1.1+r()*0.6)*s;var ns=8+(r()*6|0);
      for(i=0;i<ns;i++){var ba=r()*6.283,bd=R*(0.25+r()*0.6),bh=R*(1.0+r()*0.7);g.line(x+Math.cos(ba)*bd*0.25,y,z+Math.sin(ba)*bd*0.25,x+Math.cos(ba)*bd,y+bh,z+Math.sin(ba)*bd,0.1,i%3?tw:col.trunk);}
      return;}
    h=(kind==='jungle'?4.5:3)*s+r()*1.5*s;g.cyl(x,z,0.32*s+0.12,y,y+h+1,col.trunk);
    var nl=5+(r()*3|0);
    for(i=0;i<nl;i++){var la=i/nl*6.283+r()*0.5,ly=y+h*(0.5+r()*0.4),L=(2.0+r()*1.2)*s,ex=x+Math.cos(la)*L,ez=z+Math.sin(la)*L,ey=ly+L*(0.7+r()*0.5);
      g.line(x,ly,z,ex,ey,ez,0.2*s,col.trunk);
      for(var tk=0;tk<3;tk++){var tb=la+(r()-0.5)*1.6,tl=(0.8+r()*0.9)*s;g.line(ex,ey,ez,ex+Math.cos(tb)*tl,ey+tl*(0.5+r()*0.6),ez+Math.sin(tb)*tl,0.1,tw);}}
    g.line(x,y+h,z,x+(r()-0.5)*0.8,y+h+1.6*s,z+(r()-0.5)*0.8,0.2*s,col.trunk);
    return;}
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
/* Scattered things (trees, bushes, rocks) go only where there is room for them. W.place(g,draw) runs draw(t) on a
   scratch grid with g's block size, and copies what it drew into g only if none of its blocks lands on, or right beside
   (opt.gap blocks, default 1), a block of anything placed before it this way, in g or in the grids listed in opt.also.
   Returns whether it was placed. Without this, neighbouring trees grow into each other and fuse into one blob. */
W.place=function(g,draw,opt){opt=opt||{};var s=g.vs,t=new Grid(s),gap=opt.gap==null?1:opt.gap,also=opt.also||[],V=[],ok=true;draw(t);
  var occ=g._occ||(g._occ=new Grid(s)),D=[[0,0,0]];
  for(var q=1;q<=gap;q++)D.push([q,0,0],[-q,0,0],[0,q,0],[0,-q,0],[0,0,q],[0,0,-q]);
  t.ch.forEach(function(C,key){var cz=key%4096-2048,rest=Math.floor(key/4096),cy=rest%4096-2048,cx=Math.floor(rest/4096)-2048;
    for(var n=0;n<4096;n++)if(C[n])V.push(cx*16+(n&15),cy*16+(n>>8),cz*16+((n>>4)&15),C[n]);});
  for(var v=0;v<V.length&&ok;v+=4){for(var d=0;d<D.length;d++){var i=V[v]+D[d][0],j=V[v+1]+D[d][1],k=V[v+2]+D[d][2];
      if(occ.getI(i,j,k)){ok=false;break;}
      for(var a=0;a<also.length;a++){var o=also[a]._occ;if(o&&o.get((i+0.5)*s,(j+0.5)*s,(k+0.5)*s)){ok=false;break;}}
      if(!ok)break;}}
  if(!ok)return false;
  for(v=0;v<V.length;v+=4){g.setI(V[v],V[v+1],V[v+2],V[v+3]);occ.setI(V[v],V[v+1],V[v+2],1);}
  return true;};

/* ---------------- shaders ---------------- */
var FXAA_FS=[
'uniform sampler2D tD;uniform vec2 uInv;varying vec2 vUv;',
'float L(vec2 o){return dot(texture2D(tD,vUv+o*uInv).rgb,vec3(0.299,0.587,0.114));}',
'float Lu(vec2 uv){return dot(texture2D(tD,uv).rgb,vec3(0.299,0.587,0.114));}',
'float Q(int i){return i<5?1.0:i==5?1.5:i<10?2.0:i==10?4.0:8.0;}',
'void main(){vec3 cC=texture2D(tD,vUv).rgb;float lC=dot(cC,vec3(0.299,0.587,0.114));',
' float lD=L(vec2(0.0,-1.0)),lU=L(vec2(0.0,1.0)),lL=L(vec2(-1.0,0.0)),lR=L(vec2(1.0,0.0));',
' float lMin=min(lC,min(min(lD,lU),min(lL,lR))),lMax=max(lC,max(max(lD,lU),max(lL,lR))),range=lMax-lMin;',
' if(range<max(0.0625,lMax*0.166)){gl_FragColor=vec4(cC,1.0);return;}',
' float lDL=L(vec2(-1.0,-1.0)),lUR=L(vec2(1.0,1.0)),lUL=L(vec2(-1.0,1.0)),lDR=L(vec2(1.0,-1.0));',
' float lDU=lD+lU,lLR=lL+lR,lLc=lDL+lUL,lDc=lDL+lDR,lRc=lDR+lUR,lUc=lUR+lUL;',
' float eH=abs(-2.0*lL+lLc)+abs(-2.0*lC+lDU)*2.0+abs(-2.0*lR+lRc),eV=abs(-2.0*lU+lUc)+abs(-2.0*lC+lLR)*2.0+abs(-2.0*lD+lDc);',
' bool hz=eH>=eV;float l1=hz?lD:lL,l2=hz?lU:lR,g1=l1-lC,g2=l2-lC;bool s1=abs(g1)>=abs(g2);float gS=0.25*max(abs(g1),abs(g2));',
' float stp=hz?uInv.y:uInv.x,lLoc;if(s1){stp=-stp;lLoc=0.5*(l1+lC);}else lLoc=0.5*(l2+lC);',
' vec2 uv=vUv;if(hz)uv.y+=stp*0.5;else uv.x+=stp*0.5;vec2 off=hz?vec2(uInv.x,0.0):vec2(0.0,uInv.y);',
' vec2 u1=uv-off,u2=uv+off;float e1=Lu(u1)-lLoc,e2=Lu(u2)-lLoc;bool r1=abs(e1)>=gS,r2=abs(e2)>=gS;',
' if(!r1)u1-=off;if(!r2)u2+=off;',
' if(!(r1&&r2)){for(int i=2;i<12;i++){if(!r1)e1=Lu(u1)-lLoc;if(!r2)e2=Lu(u2)-lLoc;r1=abs(e1)>=gS;r2=abs(e2)>=gS;',
'   if(!r1)u1-=off*Q(i);if(!r2)u2+=off*Q(i);if(r1&&r2)break;}}',
' float d1=hz?(vUv.x-u1.x):(vUv.y-u1.y),d2=hz?(u2.x-vUv.x):(u2.y-vUv.y);bool dr=d1<d2;float dF=min(d1,d2),eT=d1+d2;',
' float fo=((dr?e1:e2)<0.0)!=(lC<lLoc)?(0.5-dF/eT):0.0;',
' float lAvg=(2.0*(lDU+lLR)+lLc+lRc)/12.0,sp=clamp(abs(lAvg-lC)/range,0.0,1.0);sp=(-2.0*sp+3.0)*sp*sp;fo=max(fo,sp*sp*0.5);',
' vec2 fu=vUv;if(hz)fu.y+=fo*stp;else fu.x+=fo*stp;gl_FragColor=vec4(texture2D(tD,fu).rgb,1.0);}'].join('\n');
var SKY_FS=[
'uniform vec3 uZen,uHor,uSunCol,uSunDir,uMoonDir;uniform float uNight,uAurora,uTime,uStorm,uFlash;varying vec3 vDir;',
'float hs(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
'uniform float uDeck;uniform vec3 uDeckCol;',
'uniform vec3 uMoonSun;uniform float uReal,uMoonI,uCorona,uLunDim;uniform vec4 uLunar,uSolar;',
'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1.0,0.0)),f.x),mix(h2(i+vec2(0.0,1.0)),h2(i+1.0),f.x),f.y);}',
'void main(){vec3 d=normalize(vDir);d.y=abs(d.y);float h=pow(clamp(d.y,0.0,1.0),0.45);vec3 col=mix(uHor,uZen,h);',
' float clear=(1.0-uStorm)*(1.0-uStorm);float sd=max(dot(d,uSunDir),0.0);float up=smoothstep(-0.12,0.05,uSunDir.y);',
' col+=uSunCol*(pow(sd,6.0)*0.28+pow(sd,60.0)*0.5)*up*(1.0-0.6*h)*clear*(1.0-uSolar.w);',
' float sDisc=smoothstep(0.9990,0.9994,sd);',
/* a solar eclipse: the moon's disc over the sun's (offset and radius in sun radii), and the corona in totality */
' if(uSolar.z>0.0&&sd>0.99){vec3 sr=normalize(cross(uSunDir,vec3(0.0,1.0,0.0)));vec3 su=cross(sr,uSunDir);vec3 so=d-uSunDir*sd;vec2 sq=vec2(dot(so,sr),dot(so,su))/0.040;',
'  float inM=smoothstep(uSolar.z+0.04,uSolar.z-0.04,length(sq-uSolar.xy));sDisc*=1.0-inM;float rr=length(sq),an=atan(sq.y,sq.x),stv=0.7+0.3*sin(an*7.0+1.3)*sin(an*3.0+0.4);',
'  col=mix(col,col*0.25,inM*uCorona);col+=vec3(0.86,0.9,1.0)*uCorona*exp(-max(rr-1.0,0.0)*2.2/stv)*0.75*smoothstep(0.93,1.03,rr);}',
' col=mix(col,vec3(1.0,0.97,0.9),sDisc*smoothstep(-0.03,0.01,uSunDir.y)*clear);',
' float md=max(dot(d,uMoonDir),0.0);float mUp=smoothstep(-0.02,0.03,uMoonDir.y)*clear;',
' if(uReal<0.5){float mv=uNight*mUp;col+=vec3(0.55,0.62,0.8)*pow(md,90.0)*0.35*mv;col=mix(col,vec3(0.93,0.94,0.98),smoothstep(0.99955,0.9997,md)*mv);}',
/* the real moon: lit from the real sun's side (its phase), pale by day, in the earth's shadow in a lunar eclipse */
' else{col+=vec3(0.55,0.62,0.8)*pow(md,90.0)*0.35*uNight*mUp*uMoonI*uLunDim;float disc=smoothstep(0.99955,0.9997,md);',
'  if(disc>0.0){vec3 mr=normalize(cross(uMoonDir,vec3(0.0,1.0,0.0)));vec3 mu=cross(mr,uMoonDir);vec3 mo=d-uMoonDir*md;vec2 q=vec2(dot(mo,mr),dot(mo,mu))/0.0273;',
'   float q2=min(dot(q,q),1.0);vec3 n=mr*q.x+mu*q.y-uMoonDir*sqrt(1.0-q2);float lit=smoothstep(-0.06,0.06,dot(n,uMoonSun));',
'   float mar=0.82+0.18*vn(q*2.2+vec2(5.3,1.7));vec3 mc=vec3(0.93,0.94,0.98)*mar;',
'   if(uLunar.z>0.0){float ds=length(q-uLunar.xy);float um=smoothstep(uLunar.z+0.1,uLunar.z-0.1,ds);mc*=1.0-0.4*smoothstep(uLunar.w,uLunar.z,ds);',
'    mc=mix(mc,vec3(0.5,0.2,0.1)*mar*(0.6+0.4*smoothstep(uLunar.z-0.2,uLunar.z-0.9,ds)),um);lit=max(lit,um);}',
'   col=mix(col,mc*(lit+0.04),disc*mUp*mix(lit*0.55,1.0,uNight));}}',
' vec3 p=d*160.0;vec3 ip=floor(p);float st=step(0.9975,hs(ip))*smoothstep(0.45,0.1,length(fract(p)-0.5));',
' col+=vec3(st)*uNight*smoothstep(0.05,0.3,d.y)*(0.6+0.4*hs(ip+3.0))*clear;',
' if(uAurora>0.0){float az=atan(d.x,-d.z);float w=6.2831853/60.0;',
'  float c1=0.5+0.5*sin(az*5.0+sin(az*2.3+uTime*w)*2.5+uTime*w);float c2=0.5+0.5*sin(az*11.0-uTime*w*2.0+c1*2.5);',
'  float band=smoothstep(0.05,0.17,d.y)*smoothstep(0.62,0.26,d.y)*(0.55*c1+0.45*c2)*smoothstep(-0.3,0.6,-d.z+0.25);',
'  vec3 ac=mix(vec3(0.15,1.0,0.55),vec3(0.55,0.25,0.95),smoothstep(0.22,0.5,d.y));col+=ac*band*band*1.2*uAurora*uNight;}',
' if(uDeck>0.0){vec3 dn=normalize(vDir);vec2 q=dn.xz/(max(dn.y,0.0)+0.06)*1.8;float n=0.0,am=0.5;for(int i=0;i<4;i++){n+=am*vn(q);q=q*2.03+vec2(1.7,9.2);am*=0.5;}',
'  float cv=smoothstep(0.62-uDeck*0.55,0.95-uDeck*0.45,n)*smoothstep(-0.02,0.1,dn.y);col=mix(col,uDeckCol*(0.85+0.3*n),cv*min(1.0,uDeck*1.15));}',
' col+=vec3(0.75,0.8,0.95)*uFlash*0.8;gl_FragColor=vec4(col,1.0);}'].join('\n');
var WATER_VS=[
'uniform mat4 uTexMat;uniform float uTime,uSwell,uAmpSum,uChop;uniform vec4 uWv[12];uniform float uWo[12];',
'varying vec3 vW;varying vec4 vR;varying float vH;',
'void main(){vec4 w=modelMatrix*vec4(position,1.0);float h=0.0;vec2 dx=vec2(0.0);',
' if(uSwell>0.0){for(int i=0;i<4;i++){vec4 q=uWv[i];float ph=dot(q.xy,w.xz)*q.z-uWo[i]*uTime;h+=(q.w)*sin(ph);dx-=q.xy*(q.w*cos(ph));}w.y+=h*uSwell;w.xz+=dx*uChop*uSwell;}',
' vH=h/max(uAmpSum,0.0001);vW=w.xyz;vR=uTexMat*w;gl_Position=projectionMatrix*viewMatrix*w;}'].join('\n');
var WATER_FS=[
'uniform sampler2D tRefl;uniform float uTime,uRefl,uClarity,uDist,uFogN,uFogF,uFoam,uLight,uSunI,uSwell;',
'uniform vec3 uDeep,uShallow,uSunDir,uSunCol,uFog;uniform vec4 uWv[12];uniform float uWo[12];',
'uniform float uSea,uCaps,uStreak;uniform vec2 uSeaWind;uniform vec3 uSSS;uniform vec4 uSurf[4];',
'varying vec3 vW;varying vec4 vR;varying float vH;',
'float wh2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
'float wvn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(wh2(i),wh2(i+vec2(1.0,0.0)),f.x),mix(wh2(i+vec2(0.0,1.0)),wh2(i+vec2(1.0,1.0)),f.x),f.y);}',
'float wfbm(vec2 p){return 0.5*wvn(p)+0.3*wvn(p*2.1+3.1)+0.2*wvn(p*4.3+7.7);}',
'void main(){vec2 g=vec2(0.0);',
' for(int i=0;i<12;i++){vec4 q=uWv[i];float sc=(i<4)?max(uSwell,1.0):1.0;g+=q.xy*(q.w*q.z*sc*cos(dot(q.xy,vW.xz)*q.z-uWo[i]*uTime));}',
' vec3 n=normalize(vec3(-g.x,1.0,-g.y));if(uSea>0.0){vec2 q=vW.xz*0.45+vec2(vH*0.9,-vH*0.6);float n0=wfbm(q);n=normalize(n+vec3(n0-wfbm(q+vec2(0.08,0.0)),0.0,n0-wfbm(q+vec2(0.0,0.08)))*5.0);}vec3 V=normalize(cameraPosition-vW);float NdV=max(dot(n,V),0.0);',
' float F=0.02+0.98*pow(1.0-NdV,5.0);',
' vec2 uv=vR.xy/vR.w+n.xz*uDist;vec3 refl=texture2D(tRefl,clamp(uv,0.001,0.999)).rgb;',
' vec3 body=mix(uShallow,uDeep,clamp(0.25+0.75*(1.0-NdV),0.0,1.0))*uLight;',
' vec3 col=mix(body,refl,clamp(F*uRefl+0.06*uRefl,0.0,1.0));',
' vec3 Rv=reflect(-V,n);float sp=pow(max(dot(Rv,uSunDir),0.0),350.0)*uSunI;float sp2=pow(max(dot(Rv,uSunDir),0.0),40.0)*uSunI*0.12;',
' col+=uSunCol*(sp*3.0+sp2);',
' float fo=uFoam*smoothstep(0.35,0.9,vH)+uFoam*0.25*smoothstep(0.55,1.0,length(g));col=mix(col,vec3(0.86,0.9,0.92)*max(uLight,0.25),clamp(fo,0.0,0.85));',
/* the open sea (opt-in): green light through the crests, whitecaps breaking along them, foam streaks lying along the
   wind (fixed on the surface, so the swell passes under them), surf round rocks; all from the looping swell phase */
' if(uSea>0.0){float cr=smoothstep(0.1,0.9,vH);col+=uSSS*cr*(0.35+0.65*(1.0-NdV))*uLight;',
'  vec2 wd=uSeaWind,pa=vec2(dot(vW.xz,wd),dot(vW.xz,vec2(-wd.y,wd.x)));',
'  float caps=uCaps*smoothstep(0.5,0.85,vH+0.5*(wfbm(vW.xz*0.11)-0.5));',
'  float st=wvn(vec2(pa.x*0.03,pa.y*0.9))*wvn(vec2(pa.x*0.08,pa.y*1.7+3.0))*wfbm(vW.xz*0.35);',
'  float stk=uStreak*smoothstep(0.16,0.32,st)*smoothstep(0.42,0.7,wfbm(vW.xz*0.018+5.0))*(0.35+0.65*smoothstep(-0.4,0.5,vH));',
'  float sf=0.0;for(int i=0;i<4;i++){vec4 s=uSurf[i];if(s.w>0.0){float d=length(vW.xz-s.xy)-s.z;sf=max(sf,s.w*(1.0-smoothstep(0.0,6.0+3.0*vH,d))*(0.45+0.55*wfbm(vW.xz*0.4+vH*1.7)));}}',
'  float sea=clamp(caps+stk+sf,0.0,0.95);col=mix(col,vec3(0.84,0.88,0.89)*max(uLight,0.25),sea);fo+=sea;}',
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
  /* if 3D cannot start, say so on the page and tell the page that embeds this scene (the website shows a still instead) */
  function fail(){var e=document.getElementById('nogl');if(e)e.hidden=false;try{if(window.parent&&window.parent!==window)window.parent.postMessage({wondersScene:'no-3d'},'*');}catch(x){}}
  /* Edge smoothing (0.6.0): the view is drawn into a texture and smoothed by FXAA on its way to the screen, instead of
     4x multisampling. A multisampled screen kept four samples of colour and depth for every pixel (about 66 MB at
     1920x1080 in WebKit); the texture and its depth cost 16 MB, and the page's own canvas needs no depth at all.
     ?aa=4: the old 4x multisampling; ?aa=0: no smoothing. Some graphics drivers refuse the first choice, so each mode
     falls back to plainer requests. */
  var AAM=(new URLSearchParams(location.search).get('aa')||'fxaa').toLowerCase();if(AAM!=='4'&&AAM!=='0')AAM='fxaa';
  var renderer=null,TRY=AAM==='4'?[{antialias:true,powerPreference:'low-power'},{antialias:true},{antialias:false}]:
    AAM==='fxaa'?[{antialias:false,depth:false,stencil:false,powerPreference:'low-power'},{antialias:false,depth:false,stencil:false}]:[{antialias:false,powerPreference:'low-power'},{antialias:false}];
  for(var ti=0;ti<TRY.length&&!renderer;ti++){try{var ra=TRY[ti];ra.canvas=canvas;renderer=new T.WebGLRenderer(ra);}catch(e){renderer=null;}}
  if(!renderer){fail();return;}
  /* give the 3D context back as soon as this page is left, so switching scenes many times never runs a browser out of them;
     and if the graphics system drops the context while the scene is showing, load the scene afresh (at most once in 20 s) */
  var leaving=false;
  window.addEventListener('pagehide',function(){leaving=true;try{renderer.forceContextLoss();}catch(e){}});
  canvas.addEventListener('webglcontextlost',function(ev){if(leaving)return;ev.preventDefault();
    var ok=true;try{var t0=+sessionStorage.getItem('wondersCtxLost')||0;ok=Date.now()-t0>20000;sessionStorage.setItem('wondersCtxLost',Date.now());}catch(e){}
    if(ok)setTimeout(function(){location.reload();},1500);else fail();});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  var scene=new T.Scene(),FG=cfg.fog||{};scene.fog=new T.Fog(0xcfe2f1,FG.near||150,FG.far||1600);
  var CAM=cfg.camera,camera=new T.PerspectiveCamera(CAM.fov||46,16/9,CAM.near||1.5,CAM.far||7000);
  var camPos=new T.Vector3().fromArray(CAM.pos),camTgt=new T.Vector3().fromArray(CAM.target),camOff=camPos.clone().sub(camTgt);
  var UPV=new T.Vector3(0,1,0),camRight=new T.Vector3().crossVectors(camTgt.clone().sub(camPos),UPV).normalize(),camFwd=camTgt.clone().sub(camPos).setY(0).normalize();
  var camYaw=Math.atan2(camOff.x,camOff.z);
  /* what the camera can ever see, for leaving out faces that can't be (see MB). The camera turns about its target by up
     to 1.6 x yawSway (the loop sways furthest) and rises between -riseSway and +2 x riseSway, looking at the target.
     lo/hi: the box of camera places; rlo/rhi: their mirror images under the water (the reflection's camera).
     pl: the planes of the widest view [nx,ny,nz,slack]: the view from the middle place, widened by the most the sway
     turns it and moved out by the most it moves it, for screens up to amax wide (the field of view is set upright, so a
     wider screen sees more to the sides); a screen wider than that reloads without leaving anything out.
     wpl: the same for the part of the view where water can be seen, widened for the ripples; the reflection draws what
     mirrors into it. sh: [x,y,z,r], a sphere holding every place the sun's shadow camera can see. ?cull=0: all off. */
  var VIS=null,QS=new URLSearchParams(location.search);
  /* ?only=audio: the music alone (0.6.0). The app plays the music from such a page while the scene is unloaded under
     covering windows: nothing is built or drawn (the page costs about a quarter of a scene), the music follows the
     scene's time of day and weather as usual. */
  var ONLY_AUDIO=QS.get('only')==='audio';
  /* live weather (see the weather section below): on when the scene knows its place and has not turned it off */
  var WXON=W.LON!=null&&cfg.weather!==false&&QS.get('weather')!=='0';
  if(QS.get('cull')!=='0'){
    var ySw=(CAM.yawSway!=null?CAM.yawSway:0.03)*1.6,rSw=CAM.riseSway!=null?CAM.riseSway:1.5,vlo=[1e9,camPos.y-rSw,1e9],vhi=[-1e9,camPos.y+2*rSw,-1e9],vp=new T.Vector3();
    for(var vi=0;vi<=64;vi++){vp.copy(camOff).applyAxisAngle(UPV,ySw*(vi/32-1)).add(camTgt);vlo[0]=Math.min(vlo[0],vp.x);vhi[0]=Math.max(vhi[0],vp.x);vlo[2]=Math.min(vlo[2],vp.z);vhi[2]=Math.max(vhi[2],vp.z);}
    var cd=camOff.length(),turn=ySw+1.4*rSw/Math.max(cd,1)+0.02,mv=cd*ySw+2*rSw+1,AMAX=4,hfov=(CAM.fov||46)*Math.PI/360,tv=Math.tan(hfov);
    var vf=camTgt.clone().sub(camPos).normalize(),vr=new T.Vector3().crossVectors(vf,UPV).normalize(),vu=new T.Vector3().crossVectors(vr,vf);
    var va=hfov+turn,ha=Math.atan(AMAX*tv)+turn,ends=[[vf.x,vf.y,vf.z,mv],[-vf.x,-vf.y,-vf.z,(CAM.far||7000)+mv]],pl=ends.slice();
    function plane(a,s,ax){if(a<Math.PI/2-0.01)pl.push([vf.x*Math.sin(a)+s*ax.x*Math.cos(a),vf.y*Math.sin(a)+s*ax.y*Math.cos(a),vf.z*Math.sin(a)+s*ax.z*Math.cos(a),mv]);}
    plane(ha,1,vr);plane(ha,-1,vr);plane(va,1,vu);plane(va,-1,vu);
    var SH0=cfg.shadow||{center:[0,20,0],r:120},pad=function(a,d){return a.map(function(v){return v+d;});};
    VIS={lo:pad(vlo,-0.5),hi:pad(vhi,0.5),pl:pl,c:camPos.toArray(),wy:null,amax:AMAX,sh:[SH0.center[0],SH0.center[1],SH0.center[2],SH0.r*3.2]};
    if(cfg.water){var wy=VIS.wy=cfg.water.y||0,WRS=cfg.water.rects||[[-3000,-3000,3000,3000]];
      VIS.rlo=[VIS.lo[0],2*wy-VIS.hi[1],VIS.lo[2]];VIS.rhi=[VIS.hi[0],2*wy-VIS.lo[1],VIS.hi[2]];
      /* where the view meets water, in tangent coordinates (tx right, ty up, both over the distance ahead) */
      var NX=160,NY=90,txm=AMAX*tv*1.05,tym=tv*1.05,t0x=1e9,t1x=-1e9,t0y=1e9,t1y=-1e9,dv=new T.Vector3();
      for(var iy=0;iy<=NY;iy++)for(var ix=0;ix<=NX;ix++){var tx=(ix/NX*2-1)*txm,ty=(iy/NY*2-1)*tym;dv.copy(vf).addScaledVector(vr,tx).addScaledVector(vu,ty);
        if(dv.y>=-1e-9)continue;var tt=(wy-camPos.y)/dv.y,wx=camPos.x+dv.x*tt,wz=camPos.z+dv.z*tt;
        for(var wq=0;wq<WRS.length;wq++){var R=WRS[wq];if(wx>=R[0]&&wx<=R[2]&&wz>=R[1]&&wz<=R[3]){t0x=Math.min(t0x,tx);t1x=Math.max(t1x,tx);t0y=Math.min(t0y,ty);t1y=Math.max(t1y,ty);break;}}}
      /* margins: the ripples shift the lookup by up to distort (+ room) of the picture, the grid step, and the sway */
      var du=(cfg.water.distort!=null?cfg.water.distort:0.035)+0.015,mx=du*2*AMAX*tv+2*txm/NX+turn*(1+txm*txm),my=du*2*tv+2*tym/NY+turn*(1+tym*tym);
      var wpl=VIS.wpl=ends.slice();
      function tplane(ax,s,t){var n=new T.Vector3().copy(ax).multiplyScalar(s).addScaledVector(vf,-s*t).normalize();wpl.push([n.x,n.y,n.z,mv]);}
      if(t0x<=t1x){tplane(vr,1,t0x-mx);tplane(vr,-1,t1x+mx);tplane(vu,1,t0y-my);tplane(vu,-1,t1y+my);}
      else wpl.push([0,0,0,-1]);}}   /* no water in view: nothing to reflect */
  /* the shadow-only meshes are hidden except in the frame that redraws the shadows (see render). Then they are drawn in
     the view too, but every face in them points away from the camera, so the graphics card drops them unseen. (three.js
     r128 tests layers against the view camera in its shadow pass, so a layer of their own can't do this.) */
  var shadowMeshes=[];
  function shadowOnly(m,geo){var sg=geo.userData.shadowGeo;if(!sg)return;var s=instMesh(sg,m.material);s.position.copy(m.position);s.scale.copy(m.scale);
    s.castShadow=true;s.receiveShadow=false;s.visible=false;scene.add(s);shadowMeshes.push(s);shadowQuads+=sg.userData.quads;}
  function showShadowOnly(v){for(var i=0;i<shadowMeshes.length;i++)shadowMeshes[i].visible=v;}
  /* the static block meshes, each drawing its own stretch of its buffer in each pass (see MB) */
  var ranged=[];
  function staticMesh(m,geo){var r=geo.userData.ranges;quads+=geo.userData.quads;if(r){m.userData.inst=geo.userData;ranged.push(m);reflQuads+=r.refl[1];}shadowOnly(m,geo);}
  /* each pass draws its stretch of faces: the main view and 'all' from face 0, the reflection from its own start (a
     second geometry whose attributes point into the same buffer there) */
  function useRanges(k){for(var i=0;i<ranged.length;i++){var m=ranged[i],u=m.userData.inst,r=u.ranges[k],g=k==='refl'?u.geoR:u.geo0;
    m.geometry=g;g.instanceCount=r[1];m.visible=r[1]>0;}}

  /* -------- build -------- */
  var t0=performance.now(),grids=[],quads=0,reflQuads=0,shadowQuads=0;
  var B={scene:scene,
    grid:function(vs,opt){var g=new Grid(vs||0.5,opt);grids.push(g);return g;},
    heightfield:function(o){var geo=heightfieldGeo(o,VIS),m=instMesh(geo,groundMat);m.position.set(o.x0,0,o.z0);m.scale.set(o.cell,o.step||o.cell,o.cell);
      m.receiveShadow=true;m.castShadow=!!o.shadow;scene.add(m);staticMesh(m,geo);return m;},
    plane:function(x0,x1,z0,z1,y,hex){var g=new T.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);var m=new T.Mesh(g,new T.MeshLambertMaterial({color:hex}));
      m.position.set((x0+x1)/2,y,(z0+z1)/2);m.receiveShadow=true;scene.add(m);return m;}};
  if(!ONLY_AUDIO)cfg.build(B);
  var gRank=grids.map(function(g,i){return i;}).sort(function(a,b){return grids[a].vs-grids[b].vs||a-b;});    /* finest first */
  grids.forEach(function(g,gi){var cast=g.opt.shadow!==false,geo=meshGrid(g,VIS,cast);g.ch=null;g._occ=null;var m=instMesh(geo,gridMat(grids.length-gRank.indexOf(gi)));m.scale.setScalar(g.vs);
    m.castShadow=cast;m.receiveShadow=true;scene.add(m);staticMesh(m,geo);});
  afterBuild.forEach(function(f){try{f();}catch(e){}});afterBuild.length=0;
  W.stats={buildMs:Math.round(performance.now()-t0),quads:quads,reflQuads:reflQuads,shadowQuads:shadowQuads};

  /* -------- lights -------- */
  var hemi=new T.HemisphereLight(0xffffff,0x554433,0.55);scene.add(hemi);
  var sunL=new T.DirectionalLight(0xffffff,0.75);scene.add(sunL);scene.add(sunL.target);
  var SH=cfg.shadow||{center:[0,20,0],r:120},shC=new T.Vector3().fromArray(SH.center);
  /* a 1024 map (was 2048: 12 MB more for edges a little crisper; cfg.shadow.size sets another) */
  var SHS=SH.size||1024;sunL.castShadow=true;sunL.shadow.mapSize.set(SHS,SHS);var sc=sunL.shadow.camera;sc.left=-SH.r;sc.right=SH.r;sc.top=SH.r;sc.bottom=-SH.r;sc.near=1;sc.far=SH.r*5;
  sunL.shadow.bias=-0.0006;sunL.shadow.normalBias=0.35;sunL.target.position.copy(shC);
  var moonL=new T.DirectionalLight(0x9db4e8,0);scene.add(moonL);

  /* -------- sky -------- */
  var skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
    uniforms:{uZen:{value:new T.Color()},uHor:{value:new T.Color()},uSunCol:{value:new T.Color()},uSunDir:{value:new T.Vector3(0,1,0)},uMoonDir:{value:new T.Vector3(0,1,0)},
      uNight:{value:0},uAurora:{value:cfg.aurora?1:0},uTime:{value:0},uStorm:{value:0},uFlash:{value:0},uDeck:{value:0},uDeckCol:{value:new T.Color()},
      uMoonSun:{value:new T.Vector3(0,1,0)},uReal:{value:0},uMoonI:{value:1},uCorona:{value:0},uLunDim:{value:1},uLunar:{value:new T.Vector4(0,0,0,0)},uSolar:{value:new T.Vector4(0,0,0,0)}},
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
        uWv:{value:wv},uWo:{value:wo},uChop:{value:WA.chop||0},
        uSea:{value:WA.sea?1:0},uCaps:{value:WA.sea&&WA.sea.caps||0},uStreak:{value:WA.sea&&WA.sea.streaks||0},uSSS:{value:new T.Color(WA.sea&&WA.sea.sss!=null?WA.sea.sss:0)},
        uSeaWind:{value:new T.Vector2(Math.cos(dir),Math.sin(dir))},
        uSurf:{value:[0,1,2,3].map(function(i){var q=WA.sea&&WA.sea.surf&&WA.sea.surf[i];return q?new T.Vector4(q[0],q[1],q[2],q[3]):new T.Vector4(0,0,0,0);})}}});
    water=new T.Group();
    (WA.rects||[[-3000,-3000,3000,3000]]).forEach(function(r){var segs=WA.swell?Math.min(256,Math.ceil(Math.max(r[2]-r[0],r[3]-r[1])/(WA.segs||2))):1;
      var g=new T.PlaneGeometry(r[2]-r[0],r[3]-r[1],segs,segs);g.rotateX(-Math.PI/2);var m=new T.Mesh(g,waterMat);m.position.set((r[0]+r[2])/2,WA.y,(r[1]+r[3])/2);m.renderOrder=2;water.add(m);});
    scene.add(water);
  }
  /* the reflection gets a 24-bit depth buffer (asking for stencil is how three.js r128 gets one; alone it gives 16 bits):
     with 16 bits over this depth range, faces a little apart tied in the reflection and the draw order chose between them */
  function makeRT(w,h){if(rt)rt.dispose();rt=new T.WebGLRenderTarget(Math.max(64,w>>1),Math.max(64,h>>1),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,stencilBuffer:true});if(waterMat)waterMat.uniforms.tRefl.value=rt.texture;}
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
  /* soft cumulus (0.6.0, replacing the voxel blocks): each cloud is a few lumps, each lump a cluster of soft round puffs,
     drawn as camera-facing discs shaded like spheres: sunlit on top, grey underneath, a flat base, fading into the haze.
     One draw call for all of them; they drift in the shader (no per-frame work), wrapping round SPAN. The puffs are drawn
     farthest first, so the soft edges blend in the right order. Colours come from setEnv. */
  var cloudU=null;
  if(CL){var cr=rng(CL.seed||11),cy=CL.y||[95,165],cz=CL.z||[-420,-100],sz=CL.size||1,CELL=(CL.cell||4.5)*sz,PUFF=[];
    var NC0=CL.n!=null?CL.n:11,NCL=WXON?NC0+Math.ceil(NC0*0.7):NC0;   /* with live weather, spare clouds for cloudy days (made after, so the first NC0 are as before) */
    for(var ci=0;ci<NCL;ci++){var cl={x:cr()*SPAN-SPAN/2,y:cy[0]+cr()*(cy[1]-cy[0]),z:cz[0]+cr()*(cz[1]-cz[0])},nl=3+Math.floor(cr()*4),top=0;
      for(var li=0;li<nl;li++){var lx=((li-(nl-1)/2)*(1.5+cr()*0.9)+(cr()-0.5))*CELL,lz=(cr()-0.5)*1.8*CELL,lr=(1.5+cr()*1.6)*CELL,lh=(1.1+cr()*1.5)*CELL*0.8;
        for(var pi=0;pi<7;pi++){var a=cr()*6.283,rr=Math.sqrt(cr())*lr*0.85,py=(0.15+cr()*0.85)*lh,pr=lr*(0.62+cr()*0.4)*(1-0.3*py/lh);
          PUFF.push([cl.x,cl.y,cl.z,lx+Math.cos(a)*rr,py,lz+Math.sin(a)*rr*0.7,pr]);top=Math.max(top,py+pr);}}
      for(var pj=PUFF.length-nl*7;pj<PUFF.length;pj++)PUFF[pj].push(top,ci);clouds.push(cl);}
    cloudParts=PUFF.length;
    PUFF.sort(function(p,q){var a=Math.hypot(p[0]+p[3]-camPos.x,p[1]+p[4]-camPos.y,p[2]+p[5]-camPos.z),b=Math.hypot(q[0]+q[3]-camPos.x,q[1]+q[4]-camPos.y,q[2]+q[5]-camPos.z);return b-a;});
    var cg=new T.InstancedBufferGeometry(),pq=new T.PlaneGeometry(1,1),iP=new Float32Array(cloudParts*4),iC=new Float32Array(cloudParts*4),iK=new Float32Array(cloudParts);
    cg.index=pq.index;cg.setAttribute('position',pq.attributes.position);
    PUFF.forEach(function(p,k){iP[k*4]=p[3];iP[k*4+1]=p[4];iP[k*4+2]=p[5];iP[k*4+3]=p[6];iC[k*4]=p[0];iC[k*4+1]=p[1];iC[k*4+2]=p[2];iC[k*4+3]=p[7];iK[k]=p[8];});
    cg.setAttribute('iPuff',new T.InstancedBufferAttribute(iP,4));cg.setAttribute('iCloud',new T.InstancedBufferAttribute(iC,4));cg.setAttribute('iK',new T.InstancedBufferAttribute(iK,1));cg.instanceCount=cloudParts;
    cloudU={uDrift:{value:0},uSpan:{value:SPAN},uOffX:{value:CL.x||0},uBase:{value:new T.Color(CL.color||0xffffff)},uAmb:{value:new T.Color()},uSun:{value:new T.Color()},
      uSunDir:{value:new T.Vector3(0,1,0)},uLift:{value:0.3},uFogC:{value:new T.Color()},uFogN:{value:1},uFogF:{value:2},uShow:{value:NC0}};
    var cmat=new T.ShaderMaterial({uniforms:cloudU,transparent:true,depthWrite:false,fog:false,
      vertexShader:['attribute vec4 iPuff;attribute vec4 iCloud;attribute float iK;uniform float uDrift,uSpan,uOffX,uShow;',
        'varying vec2 vUv;varying float vH,vFog,vY,vBaseY,vR2,vShow;varying vec3 vR,vU,vB;',
        'void main(){vShow=clamp(uShow-iK,0.0,1.0);if(vShow<=0.0){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}float bx=mod(iCloud.x+uDrift+uSpan*0.5,uSpan)-uSpan*0.5+uOffX;vec3 c=vec3(bx+iPuff.x,iCloud.y+iPuff.y,iCloud.z+iPuff.z);',
        ' vR=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vU=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vB=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);',
        ' vec2 q=position.xy*2.0;vUv=q;float R=iPuff.w;vec4 mv=viewMatrix*vec4(c,1.0);mv.xy+=q*R;',
        ' vY=c.y+(vR.y*q.x+vU.y*q.y)*R;vBaseY=iCloud.y;vR2=R;vH=clamp((vY-iCloud.y)/max(iCloud.w,1.0),0.0,1.0);vFog=-mv.z;gl_Position=projectionMatrix*mv;}'].join('\n'),
      fragmentShader:['uniform vec3 uBase,uAmb,uSun,uSunDir,uFogC;uniform float uLift,uFogN,uFogF;',
        'varying vec2 vUv;varying float vH,vFog,vY,vBaseY,vR2,vShow;varying vec3 vR,vU,vB;',
        'void main(){float d2=dot(vUv,vUv);if(d2>1.0)discard;',
        ' float a=smoothstep(1.0,0.45,sqrt(d2))*smoothstep(vBaseY-vR2*0.05,vBaseY+vR2*0.35,vY)*vShow;if(a<0.004)discard;',
        ' vec3 n=normalize(vR*vUv.x+vU*vUv.y+vB*sqrt(1.0-d2));float s=max(dot(n,uSunDir),0.0)*mix(0.35,1.0,vH);',
        ' vec3 col=uBase*(uAmb*(0.62+0.38*n.y)*mix(0.72,1.0,vH)+uSun*s+uLift);',
        ' col=mix(col,uFogC,smoothstep(uFogN,uFogF,vFog));gl_FragColor=vec4(col,a);}'].join('\n')});
    cloudMesh=new T.Mesh(cg,cmat);cloudMesh.frustumCulled=false;scene.add(cloudMesh);}
  function placeClouds(drift){if(cloudU)cloudU.uDrift.value=drift;}

  /* -------- birds --------
     Seven species built from small boxes (a body, wings in two panels that flap and fold, a tail that twists in turns),
     drawn as one instanced mesh per moving part. Each species flies its own natural pattern:
       soar   kites and eagles: wide banked circles round the site, each bird on its own circle and height, mostly gliding
       wheel  gulls: lazy looping figures over the water, flap and glide
       hang   gulls in a gale: face into the wind and hang on it, blown about by gusts
       dart   swallows: fast swooping loops low over the ground, quick flutters
       cross  egrets: slow straight crossings from one side of the view to the other, alone or in short lines
       murmur starlings: one cloud of birds that stretches and folds as it wheels over the site
     Paths repeat exactly every 60 s, so the one-minute loop is seamless; in live mode the whole pattern also turns slowly.
     Birds are placed so their paths never come within about a wingspan and a half of each other. They fly in from the
     sides of the view when they first appear, and fly away at night (egrets simply stop crossing).
     cfg.birds: {kind, pattern, n, center:[x,z], ringR, ringH, spreadR, spreadH, scale, rz, storm, wind:[x,z]} */
  var BD=cfg.birds===null?null:(cfg.birds||{}),birds=null;
  var BK=(function(){
    function root(){var g=new T.Group();g.userData.boxes=[];return g;}
    function node(p,kind,s){var g=root();if(kind){g.userData.joint=kind;g.userData.s=s;}p.add(g);return g;}
    function box(n,w,h,d,c,x,y,z){n.userData.boxes.push([w,h,d,c,x||0,y||0,z||0]);}
    function wing(r,s,o){var sh=node(r,'sh',s);sh.position.set(o.sx||0.05,o.sy||0.1,s*(o.sz||0.16));box(sh,o.c1,o.t||0.07,o.l1,o.col1,o.x1||0,0,s*o.l1/2);
      var el=node(sh,'el',s);el.position.set(o.sweep||0,0,s*o.l1);
      if(o.l2){box(el,o.c2,o.t||0.07,o.l2,o.col2||o.col1,o.x2||0,0,s*o.l2/2);
        if(o.tip)box(el,o.c2,(o.t||0.07)+0.005,o.tip,o.tipCol,o.x2||0,0,s*(o.l2-o.tip/2));
        if(o.fingers){for(var i=0;i<o.fingers;i++){var f=(i/(o.fingers-1))-0.5,g=node(el);g.position.set((o.x2||0)-f*o.c2*0.85,0,s*o.l2);g.rotation.y=s*f*0.5;box(g,o.fw||0.12,0.05,o.fl||0.5,o.fcol||o.col2||o.col1,0,0,s*(o.fl||0.5)/2);}}}
      if(o.back)el.rotation.y=s*o.back;el.userData.ry=el.rotation.y;}
    var K={
      plank:function(){var r=root();box(r,1.3,0.28,0.32,0x2a2f36);[1,-1].forEach(function(s){wing(r,s,{l1:1.5,c1:0.55,col1:0x30363e,sz:0.14});});
        return{root:r,size:1,pattern:'soar',amp:0.9,amp2:0,freq:3.2,beats:4,glide:1.6,dih:0.12,dih2:0};},
      kite:function(){var r=root();box(r,1.5,0.34,0.4,0x6b4a2e);box(r,0.36,0.3,0.32,0xb9a48a,0.9,0.04,0);box(r,0.16,0.1,0.12,0xe0b23c,1.14,-0.02,0);box(r,0.5,0.1,0.3,0x8a6a4a,0.2,-0.2,0);
        var tail=node(r,'tail',1);tail.position.set(-0.7,0.02,0);[1,-1].forEach(function(s){var g=node(tail);g.rotation.y=s*0.2;box(g,0.95,0.06,0.28,0x8a5c36,-0.5,0,s*0.16);box(g,0.3,0.062,0.28,0x4a3220,-0.9,0,s*0.16);});
        [1,-1].forEach(function(s){wing(r,s,{l1:1.25,c1:0.78,col1:0x7a5533,l2:1.15,c2:0.62,col2:0x6a4829,x2:-0.06,sweep:-0.06,fingers:4,fl:0.5,fw:0.11,fcol:0x33241a});});
        return{root:r,size:1,pattern:'soar',amp:0.5,amp2:0.25,freq:1.7,beats:2,glide:3.4,dih:0.16,dih2:-0.2};},
      gull:function(){var r=root();box(r,1.4,0.38,0.42,0xf4f4f0);box(r,0.36,0.34,0.34,0xf8f8f4,0.86,0.06,0);box(r,0.26,0.1,0.12,0xe9b72e,1.14,0.0,0);box(r,0.06,0.06,0.36,0x1e2227,0.95,0.12,0);box(r,0.5,0.06,0.44,0xf4f4f0,-0.92,0.02,0);
        [1,-1].forEach(function(s){wing(r,s,{l1:1.15,c1:0.56,col1:0xb9c0c8,l2:1.4,c2:0.42,col2:0xaab2bb,x2:-0.1,sweep:-0.08,tip:0.42,tipCol:0x1e2227,back:0.12});});
        return{root:r,size:0.9,pattern:'wheel',amp:0.6,amp2:0.3,freq:2.4,beats:3,glide:2.2,dih:0.3,dih2:-0.42};},
      egret:function(){var r=root(),wh=0xfbfbf7;box(r,1.3,0.4,0.42,wh);box(r,0.3,0.3,0.22,wh,0.72,-0.04,0);box(r,0.34,0.2,0.2,wh,0.95,0.2,0);box(r,0.5,0.07,0.08,0xe9b72e,1.36,0.18,0);box(r,0.4,0.06,0.3,wh,-0.8,0.06,0);
        [1,-1].forEach(function(s){box(r,1.35,0.06,0.06,0x2b2b2b,-1.3,-0.08,s*0.08);box(r,0.2,0.05,0.12,0x3a3a2e,-2.0,-0.1,s*0.08);});
        [1,-1].forEach(function(s){wing(r,s,{l1:1.3,c1:0.88,col1:wh,l2:1.15,c2:0.74,col2:0xf2f2ec,x2:-0.04,tip:0.2,tipCol:0xe6e6de});});
        return{root:r,size:1,pattern:'cross',amp:0.78,amp2:0.35,freq:1.3,beats:6,glide:0.9,dih:0.05,dih2:-0.1};},
      swallow:function(){var r=root();box(r,1.2,0.26,0.32,0x1f2f55);box(r,0.9,0.12,0.3,0xe9e2d0,0.0,-0.16,0);box(r,0.3,0.26,0.28,0x1f2f55,0.7,0.03,0);box(r,0.2,0.12,0.24,0xa8402e,0.74,-0.1,0);box(r,0.14,0.06,0.08,0x22252b,0.92,0.02,0);
        [1,-1].forEach(function(s){var g=node(r);g.position.set(-0.55,0,0);g.rotation.y=s*0.22;box(g,1.1,0.04,0.07,0x1a2748,-0.55,0,s*0.12);});
        [1,-1].forEach(function(s){wing(r,s,{l1:0.8,c1:0.44,col1:0x24376a,l2:1.15,c2:0.26,col2:0x1a2748,x2:-0.05,sweep:-0.1,back:0.55,t:0.05});});
        return{root:r,size:0.5,pattern:'dart',amp:0.95,amp2:0.3,freq:5.2,beats:6,glide:1.3,dih:0.1,dih2:-0.1};},
      eagle:function(){var r=root(),br=0x3b2a1f;box(r,1.6,0.42,0.5,br);box(r,0.42,0.36,0.38,0xf0ede4,0.98,0.05,0);box(r,0.2,0.14,0.16,0xe6b52e,1.28,-0.02,0);box(r,0.1,0.12,0.14,0xe6b52e,1.36,-0.1,0);
        var tail=node(r,'tail',1);tail.position.set(-0.8,0.02,0);box(tail,0.7,0.07,0.6,0xf0ede4,-0.35,0,0);box(tail,0.25,0.07,0.8,0xf0ede4,-0.72,0,0);
        [1,-1].forEach(function(s){wing(r,s,{l1:1.4,c1:1.02,col1:0x46321f,l2:1.25,c2:0.96,col2:0x3b2a1f,x2:-0.02,fingers:6,fl:0.62,fw:0.13,fcol:0x231810});});
        return{root:r,size:1.25,pattern:'soar',amp:0.42,amp2:0.2,freq:1.1,beats:2,glide:5.5,dih:0.07,dih2:0.12};},
      starling:function(){var r=root();box(r,0.5,0.17,0.2,0x23262b);box(r,0.12,0.05,0.06,0xd9b23a,0.3,0,0);[1,-1].forEach(function(s){wing(r,s,{l1:0.5,c1:0.24,col1:0x2c3036,sz:0.09,sy:0.04,t:0.05});});
        return{root:r,size:0.32,pattern:'murmur',amp:1.0,amp2:0,freq:7,beats:8,glide:0.5,dih:0.1,dih2:0};}};
    /* bake: one merged, vertex-coloured geometry per moving part (the body and anything fixed to it, each wing panel, the tail) */
    function bake(r){r.updateMatrixWorld(true);var parts=[],zmin=0,zmax=0,inv=new T.Matrix4(),rel=new T.Matrix4(),v=new T.Vector3(),nm=new T.Matrix3();
      r.userData.part=true;r.traverse(function(n){if(n.userData.joint)n.userData.part=true;if(n.userData.part){n.userData.pi=parts.length;parts.push({node:n,pos:[],nrm:[],col:[],idx:[]});}});
      var F=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
      r.traverse(function(n){var p=n;while(!p.userData.part)p=p.parent;var P=parts[p.userData.pi];inv.copy(p.matrixWorld).invert();
        n.userData.boxes.forEach(function(b){rel.multiplyMatrices(inv,n.matrixWorld);nm.getNormalMatrix(rel);var c=new T.Color(b[3]);
          F.forEach(function(f){var a=f[0]?[1,2]:(f[1]?[2,0]:[0,1]),base=P.pos.length/3;
            for(var k=0;k<4;k++){var q=[0,0,0];q[f[0]?0:(f[1]?1:2)]=(f[0]||f[1]||f[2])*0.5;q[a[0]]=((k&1)?0.5:-0.5);q[a[1]]=((k&2)?0.5:-0.5);
              v.set(b[4]+q[0]*b[0],b[5]+q[1]*b[1],b[6]+q[2]*b[2]).applyMatrix4(rel);P.pos.push(v.x,v.y,v.z);
              var wv=v.clone().applyMatrix4(p.matrixWorld);zmin=Math.min(zmin,wv.z);zmax=Math.max(zmax,wv.z);
              v.set(f[0],f[1],f[2]).applyMatrix3(nm).normalize();P.nrm.push(v.x,v.y,v.z);P.col.push(c.r,c.g,c.b);}
            P.idx.push(base,base+1,base+3,base,base+3,base+2,base,base+3,base+1,base,base+2,base+3);});});});
      parts.forEach(function(P){var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(P.nrm,3));
        g.setAttribute('color',new T.Float32BufferAttribute(P.col,3));g.setIndex(P.idx);P.geo=g;});
      return{parts:parts,span:zmax-zmin};}
    return{K:K,bake:bake};})();
  if(BD)birds=makeBirds(BD);
  function makeBirds(BD){
    var SP=BK.K[BD.kind||'plank'](),PAT=BD.pattern||SP.pattern,B=BK.bake(SP.root),TPL=SP.root;TPL.matrixAutoUpdate=false;
    var NB=BD.n||(PAT==='murmur'?70:24),S=BD.scale||1,WS=5*SP.size*S/B.span,SPAN=5*SP.size*S,A=2*Math.PI;
    var CX=(BD.center||[0,0])[0],CZ=(BD.center||[0,0])[1],RX=BD.ringR||62,RZ=BD.rz||RX,H=BD.ringH||64,SR=BD.spreadR||15,SH=BD.spreadH||10,R=RX;
    var mat=new T.MeshLambertMaterial({vertexColors:true}),meshes=B.parts.map(function(P){var m=new T.InstancedMesh(P.geo,mat,NB);m.frustumCulled=false;m.count=NB;scene.add(m);return m;});
    var JOINTS=[];TPL.traverse(function(n){if(n.userData.joint)JOINTS.push(n);});
    var ctr=new T.Vector3(CX,H,CZ),dist=camPos.distanceTo(ctr),TANH=Math.tan((CAM.fov||46)*Math.PI/360)*16/9,halfW=dist*TANH;
    var r=rng(17),i,k,PRM=[],GRP=[];
    /* flap timing: a burst of beats then a glide, the cycle trimmed to divide 60 s */
    var FL=SP.beats/SP.freq,CYC=60/Math.max(1,Math.round(60/(FL+SP.glide)));
    function gen(i,rr){var q={};
      if(PAT==='soar'){var ro=rr()*0.3*R,ao=rr()*A;q.cx=ro*Math.cos(ao);q.cz=ro*Math.sin(ao);q.r=R*(0.55+rr()*0.5);q.k=q.r<R*0.7&&rr()<0.5?2:1;q.dir=1;q.ph=rr()*A;
        q.h=H+(rr()-0.5)*2*SH;q.hv=SH*(0.15+rr()*0.3);q.hk=1+Math.floor(rr()*2);q.hph=rr()*A;q.ecc=0.05+rr()*0.12;q.eph=rr()*A;}
      else if(PAT==='wheel'||PAT==='dart'||PAT==='hang'){var sg=rr()<0.5?1:-1,D=PAT==='dart';
        q.f1=sg*(D?3+Math.floor(rr()*4):(PAT==='hang'?1:1+Math.floor(rr()*2)));q.f2=(rr()<0.5?1:-1)*(D?7+Math.floor(rr()*5):2+Math.floor(rr()*3));q.f3=D?13+Math.floor(rr()*7):5+Math.floor(rr()*3);
        q.a1=0.4+rr()*0.3;q.a2=0.12+rr()*0.2;q.a3=D?0.1:0.04;q.p1=rr()*A;q.p2=rr()*A;q.p3=rr()*A;q.ox=(rr()-0.5)*0.5;q.oz=(rr()-0.5)*0.5;
        q.g1=1+Math.floor(rr()*(D?4:2));q.g2=D?6+Math.floor(rr()*4):3;q.q1=rr()*A;q.q2=rr()*A;q.b1=0.5+rr()*0.3;q.b2=D?0.3:0.15;q.yo=(rr()-0.5)*1.2;}
      return q;}
    function pathAt(q,t,o){var w=A*t/60;
      if(PAT==='soar'){var a=q.dir*q.k*w+q.ph,rr=q.r*(1+q.ecc*Math.sin(2*a+q.eph));return o.set(CX+q.cx+rr*Math.cos(a),q.h+q.hv*Math.sin(q.hk*w+q.hph),CZ+q.cz+rr*Math.sin(a));}
      var x=q.ox+q.a1*Math.cos(q.f1*w+q.p1)+q.a2*Math.cos(q.f2*w+q.p2)+q.a3*Math.sin(q.f3*w+q.p3),z=q.oz+q.a1*Math.sin(q.f1*w+q.p1)+q.a2*Math.sin(q.f2*w+q.p2)+q.a3*Math.cos(q.f3*w+q.p3);
      var y=H+SH*(q.yo*0.5+q.b1*Math.sin(q.g1*w+q.q1)+q.b2*Math.sin(q.g2*w+q.q2));
      if(PAT==='hang'){x*=0.6;z*=0.45;var gu=0.6*S*(Math.sin(A*7*t/60+q.p3)+0.5*Math.sin(A*13*t/60+q.p2));y+=gu;x+=gu*0.4/RX;}
      return o.set(CX+RX*x,y,CZ+RZ*z);}
    /* place the birds one by one, keeping each path at least DMIN from every path already placed */
    var NS=240,DMIN=SPAN*1.5,SAMP=[],tmp=new Float32Array(NS*3),_p=new T.Vector3();
    function sample(q,arr){for(var s=0;s<NS;s++){pathAt(q,s*60/NS,_p);arr[s*3]=_p.x;arr[s*3+1]=_p.y;arr[s*3+2]=_p.z;}}
    function minD(arr){var m=1e9;for(var b=0;b<SAMP.length;b++){var o=SAMP[b];for(var s=0;s<NS;s++){var dx=arr[s*3]-o[s*3],dy=arr[s*3+1]-o[s*3+1],dz=arr[s*3+2]-o[s*3+2],d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}}return Math.sqrt(m);}
    if(PAT==='cross'){
      /* egrets: groups of one to three, each group on its own height and depth, crossing once a minute at its own time */
      var ng=Math.max(1,Math.round(NB/1.8)),left=NB,gi;for(gi=0;gi<ng;gi++){var m=gi===ng-1?left:Math.max(1,Math.min(left-(ng-gi-1),1+Math.floor(r()*3)));left-=m;
        var DEP=BD.depth||[0.55,1.25],depth=dist*(DEP[0]+(DEP[1]-DEP[0])*(gi+r()*0.6)/ng),sg=gi%2?1:-1,ang=(r()-0.5)*0.6,dir=camRight.clone().applyAxisAngle(UPV,ang).multiplyScalar(sg),Lh=depth*TANH*1.35+m*SPAN*2;
        var mid=camPos.clone().addScaledVector(camFwd,depth).addScaledVector(camRight,(r()-0.5)*depth*TANH*0.4);
        GRP.push({kp:1,og:gi/ng+r()*0.1,dir:dir,perp:new T.Vector3().crossVectors(UPV,dir),mid:mid,Lh:Lh,y:H+(gi/(Math.max(1,ng-1))-0.5)*2*SH,yw:SH*0.15,yph:r()*A,bow:depth*0.06*(r()-0.5),m:m});
        for(k=0;k<m;k++)PRM.push({g:gi,j:k,side:r()<0.5?1:-1});}
      NB=PRM.length;}
    else if(PAT==='murmur'){
      /* starlings: offsets on a jittered grid inside an ellipsoid, so neighbours keep their spacing as the flock deforms */
      var spc=SPAN*2.0,L=Math.cbrt(NB)*spc*0.55,cand=[];for(var gx=-6;gx<=6;gx++)for(var gy=-3;gy<=3;gy++)for(var gz=-4;gz<=4;gz++){var ox=gx*spc*1.4,oy=gy*spc*0.7,oz=gz*spc;
        var e=(ox/(2.1*L))*(ox/(2.1*L))+(oy/(0.7*L))*(oy/(0.7*L))+(oz/(1.3*L))*(oz/(1.3*L));if(e<=1)cand.push([ox+(r()-0.5)*spc*0.25,oy+(r()-0.5)*spc*0.2,oz+(r()-0.5)*spc*0.25,e]);}
      cand.sort(function(a,b){return a[3]-b[3];});for(i=0;i<NB&&i<cand.length;i++)PRM.push({o:cand[i],w1:r()*A,w2:r()*A});NB=PRM.length;}
    else{for(i=0;i<NB;i++){var best=null,bestD=-1,bs=new Float32Array(NS*3);
        for(var tr=0;tr<40;tr++){var q=gen(i,r);sample(q,tmp);var md=minD(tmp);if(md>bestD){bestD=md;best=q;bs.set(tmp);}if(md>=DMIN)break;}
        PRM.push(best);SAMP.push(bs);}}
    var STAG=[],SPAWN=[],EXITP=[],FPH=[];for(i=0;i<NB;i++){var sd=i%2?-1:1;STAG.push(PAT==='murmur'?r()*1.5:r()*6);FPH.push(r()*CYC);
      SPAWN.push(ctr.clone().addScaledVector(camRight,sd*(halfW*2.1+r()*halfW*0.9)).addScaledVector(camFwd,(-0.5+r()*0.9)*halfW*0.6).setY(H+(r()-0.4)*Math.max(SH,6)*1.6));
      EXITP.push(ctr.clone().addScaledVector(camRight,sd*halfW*(3.6+r()*1.4)).addScaledVector(camFwd,halfW*(0.8+r()*1.2)).setY(H+Math.max(SH*3,R*0.5)+r()*SH*2));}
    if(PAT==='murmur'){for(i=0;i<NB;i++){SPAWN[i].copy(ctr).addScaledVector(camRight,halfW*2.4).addScaledVector(camFwd,halfW*0.2).add(new T.Vector3(PRM[i].o[0],PRM[i].o[1],PRM[i].o[2]));
      EXITP[i].copy(ctr).addScaledVector(camRight,-halfW*4.2).addScaledVector(camFwd,halfW*1.4).setY(H+R*0.6).add(new T.Vector3(PRM[i].o[0],PRM[i].o[1],PRM[i].o[2]));}}
    /* the murmuration's centre and frame */
    var FC={},_c=new T.Vector3(),_c2=new T.Vector3();
    function mCenter(t,o){var w=A*t/60;return o.set(CX+RX*(0.5*Math.cos(w)+0.22*Math.cos(2*w+1.3)),H+SH*(0.45*Math.sin(2*w)+0.2*Math.sin(3*w+0.7)),CZ+RZ*(0.5*Math.sin(w)+0.22*Math.sin(2*w+1.3)));}
    function mFrame(t){var key=t.toFixed(4);if(FC[key])return FC[key];var c=mCenter(t,new T.Vector3()),f=mCenter(t+0.25,new T.Vector3()).sub(mCenter(t-0.25,_c2)).setY(0).normalize(),sd=new T.Vector3().crossVectors(f,UPV);
      var w=A*t/60,F={c:c,f:f,s:sd,sa:1+0.32*Math.sin(3*w+0.4),ss:1+0.28*Math.sin(4*w+2.1),su:1+0.3*Math.sin(5*w+1.1),fold:0.5*Math.sin(2*w+0.9),tw:0.35*Math.sin(3*w+2.6)};FC[key]=F;return F;}
    function murmurAt(q,t,o){var F=mFrame(t),w=A*t/60,a=q.o[0]*F.sa,sd=q.o[2]*F.ss,u=q.o[1]*F.su;sd+=F.fold*a*a/(L*3);u+=F.tw*sd*0.4;
      var wb=SPAN*0.3;return o.copy(F.c).addScaledVector(F.f,a+wb*Math.sin(2*w+q.w1)).addScaledVector(F.s,sd+wb*Math.sin(3*w+q.w2)).setY(F.c.y+u+wb*0.6*Math.sin(4*w+q.w1));}
    function crossAt(q,t,o){var G=GRP[q.g],u=G.kp*t/60+G.og,s=u-Math.floor(u),al=(s-0.5)*2*G.Lh-q.j*SPAN*1.7;
      o.copy(G.mid).addScaledVector(G.dir,al).addScaledVector(G.perp,q.j*SPAN*0.9*q.side+G.bow*Math.sin(Math.PI*s));o.y=G.y+q.j*0.35*SPAN+G.yw*Math.sin(A*s+G.yph);return o;}
    function crossElapsed(q,t){var G=GRP[q.g],u=G.kp*t/60+G.og;return(u-Math.floor(u))*60/G.kp;}
    var SLOW=0;   /* live mode: the whole pattern turns about its centre, once every seven minutes */
    function rawAt(i,t,o){var q=PRM[i];if(PAT==='murmur')murmurAt(q,t,o);else if(PAT==='cross')crossAt(q,t,o);else pathAt(q,t,o);
      if(SLOW&&PAT!=='cross'){var th=SLOW*t,c=Math.cos(th),s=Math.sin(th),dx=o.x-CX,dz=o.z-CZ;o.x=CX+dx*c-dz*s;o.z=CZ+dx*s+dz*c;}return o;}
    function posAt(i,t,ae,le,o){rawAt(i,t,o);if(PAT==='cross')return o;
      var e=clamp((ae-STAG[i])/9,0,1);if(e<1){var ee=e*e*(3-2*e);o.lerp(SPAWN[i],1-ee);o.y+=4*S*Math.sin(Math.PI*ee);}
      if(le>=0){var l=clamp((le-STAG[i]*0.6)/16,0,1);l=l*l;o.lerp(EXITP[i],l);}return o;}
    function visible(i,t,ae,le){if(PAT==='cross'){var el=crossElapsed(PRM[i],t);if(el>ae)return false;if(le>=0&&el<le)return false;return true;}
      if(ae<STAG[i])return false;if(le>=0&&le-STAG[i]*0.6>16)return false;return true;}
    var _a=new T.Vector3(),_b=new T.Vector3(),_v=new T.Vector3(),_acc=new T.Vector3(),_f=new T.Vector3(),_y=new T.Vector3(),_z=new T.Vector3(),_M=new T.Matrix4(),ZERO=new T.Matrix4().makeScale(0,0,0),WIND=BD.wind?new T.Vector3(BD.wind[0],0,BD.wind[1]).normalize():null;
    function drawBird(i,t,ae,le){if(!visible(i,t,ae,le)){for(var k=0;k<meshes.length;k++)meshes[k].setMatrixAt(i,ZERO);return;}
      var d=0.15,p=posAt(i,t,ae,le,_p);posAt(i,t+d,ae+d,le>=0?le+d:-1,_a);posAt(i,t-d,ae-d,le>=0?le-d:-1,_b);
      _v.copy(_a).sub(_b).divideScalar(2*d);_acc.copy(_a).add(_b).addScaledVector(p,-2).divideScalar(d*d);
      var sp=_v.length();_f.copy(sp>0.01?_v:camRight).normalize();
      if(WIND){_f.setY(0).normalize().multiplyScalar(0.25).addScaledVector(WIND,1).normalize();_f.y=_v.y/(sp+1)*0.3;_f.normalize();}
      _z.crossVectors(_f,UPV);if(_z.lengthSq()<1e-6)_z.set(0,0,1);_z.normalize();_y.crossVectors(_z,_f);
      var roll=clamp(Math.atan(_acc.dot(_z)*0.3/Math.max(1,S)),-0.85,0.85);if(WIND)roll+=0.25*Math.sin(A*11*t/60+i);
      var cr=Math.cos(roll),sr=Math.sin(roll),yx=_y.x*cr-_z.x*sr,yy=_y.y*cr-_z.y*sr,yz=_y.z*cr-_z.z*sr;_z.set(_y.x*sr+_z.x*cr,_y.y*sr+_z.y*cr,_y.z*sr+_z.z*cr);_y.set(yx,yy,yz);
      /* wings: a burst of beats then a glide; birds climbing flap, birds in the gale hold their wings out */
      var u=((t+FPH[i])%CYC+CYC)%CYC,e=u<FL?Math.min(1,u*4,(FL-u)*4):0;if(PAT==='soar'&&_v.y>0.6*S)e=Math.max(e,0.6);if(PAT==='hang')e*=0.35;
      var ph=A*SP.freq*u,s1=Math.sin(ph),s2=Math.sin(ph-0.9),bob=e*Math.cos(ph)*0.06*WS;
      for(var j=0;j<JOINTS.length;j++){var J=JOINTS[j],s=J.userData.s;if(J.userData.joint==='sh')J.rotation.x=-s*(SP.dih+e*SP.amp*s1);else if(J.userData.joint==='el'){J.rotation.x=-s*(SP.dih2+e*SP.amp2*s2);J.rotation.y=J.userData.ry;}else J.rotation.x=roll*0.6;}
      _M.makeBasis(_f,_y,_z).scale(_v.set(WS,WS,WS));_M.setPosition(p.x,p.y+bob,p.z);TPL.matrix.copy(_M);TPL.updateMatrixWorld(true);
      for(k=0;k<meshes.length;k++)meshes[k].setMatrixAt(i,B.parts[k].node.matrixWorld);}
    function flush(){for(var k=0;k<meshes.length;k++)meshes[k].instanceMatrix.needsUpdate=true;}
    function hideAll(){for(var i=0;i<NB;i++)for(var k=0;k<meshes.length;k++)meshes[k].setMatrixAt(i,ZERO);flush();}
    hideAll();
    var state='gone',t0=0,tl=0,arrive=0;
    return {
      hide:function(){hideAll();state='gone';arrive=0;},
      live:function(t,dt,want){SLOW=A/420;FC={};
        if(want&&state==='gone'){state='here';t0=t;}else if(want&&state==='leaving'){state='here';t0=t-60;}else if(!want&&state==='here'){state='leaving';tl=t;}
        if(state==='gone')return;if(state==='leaving'&&t-tl>70){state='gone';hideAll();return;}
        for(var i=0;i<NB;i++)drawBird(i,t,t-t0,state==='leaving'?t-tl:-1);flush();},
      loop:function(phi,dt){SLOW=0;FC={};arrive=Math.min(arrive+dt,120);var t=phi*60;for(var i=0;i<NB;i++)drawBird(i,t,arrive,-1);flush();},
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
  /* rain: {center, size:[w,h,d], n}; uAmt (0..1) is the share of the drops drawn (live weather), uLen scales the streaks */
  function makeRain(RN){var nd=RN.n||3000,rr=rng(5),ra=new Float32Array(nd*2*4),re=new Float32Array(nd*2),rp=new Float32Array(nd*2*3);
    for(var di=0;di<nd;di++){var dx=(rr()-0.5)*RN.size[0],dz=(rr()-0.5)*RN.size[2],ph=rr(),nn=40+Math.floor(rr()*20);
      for(var e2=0;e2<2;e2++){var o=(di*2+e2);ra[o*4]=dx;ra[o*4+1]=dz;ra[o*4+2]=ph;ra[o*4+3]=nn;re[o]=e2;}}
    var rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3));rg.setAttribute('aD',new T.BufferAttribute(ra,4));rg.setAttribute('aE',new T.BufferAttribute(re,1));
    var rm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uC:{value:new T.Vector3().fromArray(RN.center)},uH:{value:RN.size[1]},uLight:{value:1},uAmt:{value:1},uLen:{value:RN.len||1}},
      vertexShader:'attribute vec4 aD;attribute float aE;uniform float uTime,uH,uAmt,uLen;uniform vec3 uC;varying float vA;void main(){if(aD.z>uAmt){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}float f=fract(uTime*aD.w/60.0+aD.z);vec3 p=uC+vec3(aD.x+(f*6.0+aE*0.6)*uLen,uH*0.5-uH*f-aE*2.2*uLen,aD.y);vA=1.0-aE*0.6;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);}',
      fragmentShader:'uniform float uLight;varying float vA;void main(){gl_FragColor=vec4(vec3(0.75,0.8,0.86)*uLight,0.32*vA);}'});
    var m=new T.LineSegments(rg,rm);m.frustumCulled=false;scene.add(m);return m;}
  var ST_=cfg.storm,rain=null,bolt=null,boltWin=-1,BP=null;
  if(ST_&&ST_.rain)rain=makeRain(ST_.rain);
  /* snow: cfg.snow = {n, center:[x,y,z], size:[w,h,d], flake, sway}. Flakes drift down through the box, each falling
     its height 1 or 2 times a minute (so the loop repeats) and swaying side to side; soft round dots, fading with
     distance into the haze */
  function makeSnow(SN){var sn=SN.n||2500,sr=rng(29),sa=new Float32Array(sn*4),sb=new Float32Array(sn*2),spos=new Float32Array(sn*3);
    for(var si=0;si<sn;si++){sa[si*4]=(sr()-0.5)*SN.size[0];sa[si*4+1]=(sr()-0.5)*SN.size[2];sa[si*4+2]=sr();sa[si*4+3]=sr()<0.7?1:2;sb[si*2]=sr();sb[si*2+1]=0.6+sr()*0.8;}
    var sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(spos,3));sg.setAttribute('aD',new T.BufferAttribute(sa,4));sg.setAttribute('aS',new T.BufferAttribute(sb,2));
    var smt=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uC:{value:new T.Vector3().fromArray(SN.center)},uH:{value:SN.size[1]},uLight:{value:1},
        uSize:{value:(SN.flake||0.35)*(window.innerHeight||900)},uSway:{value:SN.sway!=null?SN.sway:0.8},uFogF:{value:1},uAmt:{value:1}},
      vertexShader:'attribute vec4 aD;attribute vec2 aS;uniform float uTime,uH,uSize,uSway,uAmt;uniform vec3 uC;varying float vA;'+
        'void main(){if(aD.z>uAmt){gl_Position=vec4(0.0,0.0,2.0,1.0);gl_PointSize=0.0;vA=0.0;return;}float f=fract(uTime*aD.w/60.0+aD.z);float w=6.2831853*(uTime*(1.0+floor(aS.x*3.0))/60.0+aS.x);'+
        'vec3 p=uC+vec3(aD.x+uSway*sin(w),uH*0.5-uH*f,aD.y+uSway*0.6*cos(w*0.7));vec4 mv=viewMatrix*vec4(p,1.0);'+
        'gl_PointSize=uSize*aS.y/max(1.0,-mv.z);vA=smoothstep(0.0,0.06,f)*smoothstep(1.0,0.94,f);gl_Position=projectionMatrix*mv;}',
      fragmentShader:'uniform float uLight;varying float vA;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;gl_FragColor=vec4(vec3(0.95,0.97,1.0)*uLight,vA*smoothstep(0.5,0.15,d)*0.9);}'});
    var m=new T.Points(sg,smt);m.frustumCulled=false;m.renderOrder=4;scene.add(m);return m;}
  var SN=cfg.snow,snow=SN?makeSnow(SN):null;
  function makeBolt(){var bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(new Float32Array(16*3),3));
    var b=new T.Line(bg,new T.LineBasicMaterial({color:0xeef3ff,transparent:true,opacity:0,fog:false}));b.frustumCulled=false;scene.add(b);return b;}
  if(ST_&&ST_.lightning)bolt=makeBolt();
  function flashAt(tt){var win=Math.floor(tt/5),h=hash3(win,77,13);if(h>0.45)return 0;var t0=win*5+0.6+hash3(win,5,9)*3.4,d=tt-t0;if(d<0||d>0.45)return 0;
    var f=(1-d/0.45);return f*(0.6+0.4*Math.abs(Math.sin(d*55)));}
  /* a bolt's path: the scene's own (storm.boltCenter, in world units as the lighthouse was built), or for live weather
     one placed from the camera (BP), far off in front, from the top of the view to the horizon */
  function placeBolt(tt){var win=Math.floor(tt/5);if(win===boltWin)return;boltWin=win;var a=bolt.geometry.attributes.position.array,br=rng(win*31+7);
    if(BP){var lat=(br()-0.5)*BP.span,x=BP.c.x+camRight.x*lat,z=BP.c.z+camRight.z*lat,y=BP.top;
      for(var k=0;k<16;k++){a[k*3]=x;a[k*3+1]=y;a[k*3+2]=z;var j=(br()-0.5)*BP.jit;x+=camRight.x*j;z+=camRight.z*j;y-=BP.step*(0.85+br()*0.3);}}
    else{var bx=ST_.boltCenter?ST_.boltCenter[0]:0,bz=ST_.boltCenter?ST_.boltCenter[2]:-300,x=bx+(br()-0.5)*300,y=170,z=bz+(br()-0.5)*120;
      for(var i=0;i<16;i++){a[i*3]=x;a[i*3+1]=y;a[i*3+2]=z;x+=(br()-0.5)*18;y-=11+br()*3;z+=(br()-0.5)*6;}}
    bolt.geometry.attributes.position.needsUpdate=true;}

  /* -------- live weather --------
     The place's real weather from Open-Meteo (free, no key; only the scene's latitude and longitude are sent), for the
     hour the scene shows on the day it shows, refreshed every 30 minutes and kept for 30 minutes in localStorage. Only
     when the season is automatic (the real day). It sets the clouds (spare ones appear on cloudy days, an overcast deck
     when it's overcast), rain, snow, fog, thunder and lightning, easing over several seconds when it changes; without
     data the scene keeps its own designed weather. ?wx=clear|partly|cloudy|overcast|fog|drizzle|rain|heavy|storm|snow|heavysnow
     forces one (for testing and stills); ?weather=0 or cfg.weather:false turns it off (the lighthouse keeps its storm). */
  var WXP={clear:{cover:0.05},partly:{cover:0.45},cloudy:{cover:0.8},overcast:{cover:1},fog:{cover:0.9,fog:1},drizzle:{cover:0.95,rain:0.3},
    rain:{cover:1,rain:0.65},heavy:{cover:1,rain:1,fog:0.3},storm:{cover:1,rain:0.9,thunder:1},snow:{cover:1,snow:0.6},heavysnow:{cover:1,snow:1,fog:0.4}};
  var WXD=null,WXT=null,WXC=null,wxIdx=null,wxDesc=null,wxFetched=0;
  function wxNorm(o){return{cover:o.cover||0,rain:o.rain||0,snow:o.snow||0,thunder:o.thunder||0,fog:o.fog||0};}
  function wxOf(c,cv,pr,vis){var o={cover:(cv||0)/100,rain:0,snow:0,thunder:0,fog:0};
    if(c===45||c===48)o.fog=1;else if(vis!=null&&vis<4000)o.fog=clamp((4000-vis)/3000,0,0.7);
    if((c>=71&&c<=77)||c===85||c===86)o.snow=c===75||c===86?1:c===73?0.7:0.45;
    else if(c>=51&&c<=57)o.rain=0.3;else if(c===61||c===80||c===66)o.rain=0.5;else if(c===63||c===81)o.rain=0.75;else if(c===65||c===82||c===67)o.rain=1;
    if(c>=95){o.thunder=1;o.rain=Math.max(o.rain,0.9);}
    if(o.rain&&pr!=null)o.rain=clamp(Math.max(o.rain*0.7,pr/3),0.25,1);
    if(o.rain||o.snow)o.cover=Math.max(o.cover,0.85);return o;}
  var WXNAMES={0:'Clear',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',56:'Freezing drizzle',57:'Freezing drizzle',
    61:'Light rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Freezing rain',71:'Light snow',73:'Snow',75:'Heavy snow',77:'Snow grains',80:'Rain showers',81:'Rain showers',82:'Heavy showers',
    85:'Snow showers',86:'Heavy snow showers',95:'Thunderstorm',96:'Thunderstorm with hail',99:'Thunderstorm with hail'};
  function ymd(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
  /* the weather at a clock hour of the scene's day, between the hourly rows */
  function wxAt(clock){if(!WXD||!WXD.time)return null;
    if(!wxIdx){wxIdx={};WXD.time.forEach(function(t,i){wxIdx[t]=i;});}
    var base=ymd(W.DATE),h0=Math.floor(clock),f=clock-h0;
    function row(h){var d=new Date(W.DATE.getFullYear(),W.DATE.getMonth(),W.DATE.getDate()+Math.floor(h/24)),k=ymd(d)+'T'+('0'+(((h%24)+24)%24)).slice(-2)+':00',i=wxIdx[k];
      return i==null?null:{o:wxOf(WXD.weather_code[i],WXD.cloud_cover[i],WXD.precipitation[i],WXD.visibility?WXD.visibility[i]:null),c:WXD.weather_code[i]};}
    var a=row(h0),b=row(h0+1);if(!a)return null;if(!b)b=a;wxDesc=WXNAMES[f<0.5?a.c:b.c]||null;
    var o={};for(var k in a.o)o[k]=lerp(a.o[k],b.o[k],f);return o;}
  function wxFetch(){var key='wonders-wx:'+W.LAT.toFixed(2)+','+W.LON.toFixed(2),c=null;
    try{c=JSON.parse(localStorage.getItem(key)||'null');}catch(e){}
    if(c&&c.d&&Date.now()-c.t<30*60000){WXD=c.d;wxIdx=null;return;}
    var url='https://api.open-meteo.com/v1/forecast?latitude='+W.LAT.toFixed(2)+'&longitude='+W.LON.toFixed(2)+
      '&hourly=weather_code,cloud_cover,precipitation,visibility&past_days=1&forecast_days=2&timezone=auto';
    try{fetch(url).then(function(r){return r.ok?r.json():null;}).then(function(j){if(!j||!j.hourly||!j.hourly.time)return;WXD=j.hourly;wxIdx=null;
      try{localStorage.setItem(key,JSON.stringify({t:Date.now(),d:WXD}));}catch(e){}dirty=true;wake(0);}).catch(function(){});}catch(e){}}
  if(WXON){var wxq=QS.get('wx');if(wxq&&WXP[wxq]){WXT=wxNorm(WXP[wxq]);wxDesc=wxq;}
    else if(W.SEASON_AUTO&&!W.TESTDATE){wxFetch();setInterval(wxFetch,30*60000);}
    else WXON=false;}
  /* where rain, snow and lightning go when the scene has none of its own: a box in front of the camera at the distance
     where a 2.2-unit streak is about 24 pixels tall on a 1080-line screen (so the same look in every scene, whatever its
     scale and lens) */
  var vt=Math.tan((CAM.fov||46)*Math.PI/360),ZC=0.09*540/vt,fwd3=camTgt.clone().sub(camPos).normalize();
  function wxBox(){var c=camPos.clone().addScaledVector(fwd3,ZC);return{center:[c.x,c.y,c.z],size:[ZC*vt*2*2.6,ZC*vt*2*1.5,ZC*1.5]};}
  var wxRain=null,wxSnow=null;
  function wxStep(dt,mode,h){if(!WXON)return;
    if(!QS.get('wx')){var t=wxAt(clockOfArc(h));if(t)WXT=t;}
    if(!WXT)return;if(!WXC||mode==='still'){WXC=wxNorm(WXT);return;}
    var k=Math.min(1,dt/6);for(var q in WXC)WXC[q]+=(WXT[q]-WXC[q])*k;}

  /* -------- meteors: streaks away from the radiant of the shower that's on (and a few sporadic ones), at night under a
     clear sky. At the real hourly rate for the whole sky, times 4, as a screen shows only part of it: at the Geminids'
     peak about one every 7 seconds, on an ordinary night about one every two minutes. Each 1.5-second slot of the
     scene's time may hold one; in loop mode the slots repeat every 60 s. -------- */
  var SKY_ON=W.LAT!=null&&W.LON!=null&&QS.get('sky')!=='0',MET=null;
  if(SKY_ON){var mgeo=new T.BufferGeometry();mgeo.setAttribute('position',new T.BufferAttribute(new Float32Array(4*3),3));mgeo.setAttribute('color',new T.BufferAttribute(new Float32Array(4*3),3));
    MET=new T.LineSegments(mgeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
    MET.frustumCulled=false;MET.renderOrder=-9;scene.add(MET);}
  var _m0=new T.Vector3(),_m1=new T.Vector3(),_ax=new T.Vector3(),_rd=new T.Vector3(),_mh=new T.Vector3(),_mt=new T.Vector3();
  function meteors(tt,mode){var P=MET.geometry.attributes.position.array,Cc=MET.geometry.attributes.color.array,i;for(i=0;i<12;i++)Cc[i]=0;
    var S_=SKY.s;if(!S_){MET.geometry.attributes.color.needsUpdate=true;return;}
    var moonUp=S_.moon.u>0?S_.illum:0,dark=night*(1-storm)*(WXC?1-sm(0.35,0.9,WXC.cover):1)*(1-0.45*moonUp);
    if(dark>0.05){var sh=SKY.shower,HR=0,radU=null;
      if(sh){var ra=sh.ra*D2R,de=sh.dec*D2R,rad=eqToENU([Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de)],S_.lst,W.LAT*D2R,null);
        HR=sh.zhr*Math.max(0,rad.u);if(HR>0)radU=toScene(rad,_rd);}
      var rate=(HR+8)*4/3600,L=1.5,pr=Math.min(0.9,rate*L),k0=Math.floor(tt/L);
      for(var j=k0-1;j<=k0;j++){var id=mode==='loop'?((j%40)+40)%40:j;if(hash3(id,91,7)>=pr)continue;
        var st0=j*L+hash3(id,3,5)*0.6,du=0.35+hash3(id,8,2)*0.55,t=(tt-st0)/du;if(t<0||t>1)continue;
        _m0.set((hash3(id,1,1)*2-1)*0.85,0.12+hash3(id,2,2)*0.78,0.5).unproject(camera).sub(camera.position).normalize();if(_m0.y<0.06)continue;
        if(radU&&hash3(id,4,4)<HR/(HR+8)){_ax.crossVectors(radU,_m0);if(_ax.lengthSq()<1e-4)continue;}
        else _ax.crossVectors(_m0,_m1.set(hash3(id,6,1)-0.5,hash3(id,6,2)-0.5,hash3(id,6,3)-0.5));
        _ax.normalize();var len=0.12+0.2*hash3(id,9,9),sl=(j&1)*6;
        _mh.copy(_m0).applyAxisAngle(_ax,len*t);_mt.copy(_m0).applyAxisAngle(_ax,len*Math.max(0,t-0.4));
        _mh.multiplyScalar(2400).add(camera.position);_mt.multiplyScalar(2400).add(camera.position);
        P[sl]=_mh.x;P[sl+1]=_mh.y;P[sl+2]=_mh.z;P[sl+3]=_mt.x;P[sl+4]=_mt.y;P[sl+5]=_mt.z;
        var b=dark*Math.pow(Math.sin(Math.PI*t),0.6)*0.95;Cc[sl]=b*0.92;Cc[sl+1]=b*0.96;Cc[sl+2]=b;}}
    MET.geometry.attributes.position.needsUpdate=true;MET.geometry.attributes.color.needsUpdate=true;}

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
    timeUniforms:timeUs,
    /* the swell's height at (x,z) at loop time t (as the water draws it; before any chop) */
    waveAt:function(x,z,t){if(!WA||!WA.swell)return 0;var h=0,tw=((t%60)+60)%60;for(var i=0;i<4;i++){var q=wv[i];h+=q.w*Math.sin((q.x*x+q.y*z)*q.z-wo[i]*tw);}return h*WA.swell;}};
  var extra=cfg.extras&&!ONLY_AUDIO?cfg.extras(E):null;
  finishIndex();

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
  var DECK=(CL&&CL.deck!=null)?CL.deck:storm*0.95;   /* how overcast the sky is: storms are, unless the scene says */
  var SUNC=cfg.sun||{},SKYC=cfg.sky||{};
  /* The engine's day is an arc: the sun rises at 6, is highest at 12 and sets at 18 (arc hours); colours, golden-hour
     tints and loopHour are all set on it. A scene that called W.season gets the real sun for its place and day: the
     clock's hours from sunrise to sunset are spread over the arc's 6 to 18 (and the night over 18 to 6), and the sun
     stands as high as it really does then. Other scenes keep the old fixed arc, with clock and arc hours the same. */
  var SUN=W.LAT!=null?sunFor(W.DATE,W.LAT):null;
  function arcHour(h){if(!SUN)return h;var s=((h-SUN.dst)%24+24)%24,R=SUN.rise,S=SUN.set;
    if(s>=R&&s<=S)return 6+12*(s-R)/(S-R);return(18+12*((s-S+24)%24)/(24-(S-R)))%24;}
  function solarOfArc(a){var R=SUN.rise,S=SUN.set;a=((a%24)+24)%24;return a>=6&&a<=18?R+(a-6)/12*(S-R):(S+((a-18+24)%24)/12*(24-(S-R)))%24;}
  function clockOfArc(a){return SUN?((solarOfArc(a)+SUN.dst)%24+24)%24:((a%24)+24)%24;}
  /* named times of day, as arc hours: the app's presets use these, so they land on each season's own dawn, sunset... */
  /* The real sky in the scene: a compass from the scene's own sun path (noon is towards the equator, sunrise is east), so
     the moon, the meteor radiants and the true sun (for the moon's lit side) stand where they really are for the place,
     the day and the hour shown, turned the way the scene's sun is. Eclipses are drawn over the scene's sun and moon. */
  function sunHoriz(h,o){if(SUNC.az){var uu=clamp((h-6)/12,0,1),az=SUNC.az[0]+(SUNC.az[1]-SUNC.az[0])*uu;return o.set(Math.sin(az),0,Math.cos(az)).applyAxisAngle(UPV,camYaw);}
    var th=(h-6)/12*Math.PI,sp=Math.max(Math.sin(th),0);return o.set(Math.cos(th)*(0.35+0.45*sp),0,-0.75+1.3*sp).normalize().applyAxisAngle(UPV,sunYaw);}
  var CMP=null,SKY={jd:-1,s:null,day:'',shower:null,evDay:'',ev:null},moonDraw=new T.Vector3(),moonSun=new T.Vector3();
  if(SKY_ON&&SUN){var nv=sunHoriz(12,new T.Vector3()),rv=sunHoriz(6,new T.Vector3());rv.addScaledVector(nv,-rv.dot(nv));if(rv.lengthSq()<1e-6)rv.set(-nv.z,0,nv.x);rv.normalize();
    CMP={E:rv,N:nv.clone().multiplyScalar(W.LAT>=0?-1:1)};CMP.hand=Math.sign(new T.Vector3().crossVectors(CMP.E,CMP.N).dot(UPV))||1;}
  function toScene(p,o){return o.copy(CMP.E).multiplyScalar(p.e).addScaledVector(CMP.N,p.n).addScaledVector(UPV,p.u).normalize();}
  /* the Julian day (UT) of an arc hour of the scene's day: its solar hour at the place, less the longitude */
  function skyJD(h){var sh=SUN?solarOfArc(h):h;return jdOfDate(W.DATE.getFullYear(),W.DATE.getMonth(),W.DATE.getDate(),sh-W.LON/15);}
  /* what's in the sky on the scene's day, for the app: the moon, a meteor shower, eclipses seen from the place (with the
     clock time of their middle) */
  function skyEvents(){var d=ymd(W.DATE);if(SKY.evDay===d)return SKY.ev;SKY.evDay=d;
    var ev=[],sol=null,lun=null,Y=W.DATE.getFullYear(),Mo=W.DATE.getMonth(),Dd=W.DATE.getDate();
    for(var m=0;m<1440;m+=6){var sh=m/60,k=skyAt(jdOfDate(Y,Mo,Dd,sh-W.LON/15),W.LAT,W.LON);
      if(k.solar&&k.sun.u>-0.01&&(!sol||k.solar.obsc>sol.v))sol={v:k.solar.obsc,s:sh,ann:k.solar.r<1&&Math.hypot(k.solar.x,k.solar.y)+k.solar.r<1};
      if(k.lunar&&k.lunar.mag>0&&k.moon.u>-0.01&&(!lun||k.lunar.mag>lun.v))lun={v:k.lunar.mag,s:sh};}
    function clk(sh){var c=((sh+(SUN?SUN.dst:0))%24+24)%24,hh=Math.floor(c),mm=Math.round((c-hh)*60);if(mm===60){hh=(hh+1)%24;mm=0;}return('0'+hh).slice(-2)+':'+('0'+mm).slice(-2);}
    if(sol)ev.push({kind:'solar',hour:((sol.s+(SUN?SUN.dst:0))%24+24)%24,text:(sol.v>0.999?'Total solar eclipse':sol.ann&&sol.v>0.8?'Annular solar eclipse':'Partial solar eclipse ('+Math.round(sol.v*100)+'%)')+' at '+clk(sol.s)});
    if(lun)ev.push({kind:'lunar',hour:((lun.s+(SUN?SUN.dst:0))%24+24)%24,text:(lun.v>=1?'Total lunar eclipse':'Partial lunar eclipse')+' at '+clk(lun.s)});
    var shw=showerOn(W.DATE);if(shw)ev.push({kind:'meteors',hour:2,text:shw.name+(shw.peak?' at their peak tonight':' tonight')});
    SKY.ev=ev;return ev;}
  var NAMED={dawn:6.2,morning:9,noon:12,afternoon:15,golden:cfg.loopHour!=null?cfg.loopHour:17.3,sunset:18,dusk:18.9,night:22};
  var FOGB=null;
  function setEnv(h,flash){
    var wx=WXC,cover=wx?wx.cover:0;
    if(wx){storm=Math.max(wx.rain?0.3+0.45*wx.rain:0,wx.snow?0.2+0.3*wx.snow:0,wx.thunder*0.85,sm(0.7,1,cover)*0.4,wx.fog*0.25);DECK=sm(0.5,1,cover);
      if(scene.fog){if(!FOGB)FOGB=[scene.fog.near,scene.fog.far];var fk=1-0.75*wx.fog-0.25*wx.rain-0.2*wx.snow;scene.fog.near=FOGB[0]*Math.max(0.1,fk);scene.fog.far=FOGB[1]*Math.max(0.22,fk);}}
    var th=(h-6)/12*Math.PI,s=Math.sin(th),sp=Math.max(s,0),rel=SUN?SUN.el(solarOfArc(h)):0;
    if(SUNC.az){ /* explicit sun azimuths (radians from the camera side, + towards +x): [at 6h, at 18h]; elevation follows the usual arc */
      var uu=clamp((h-6)/12,0,1),az=SUNC.az[0]+(SUNC.az[1]-SUNC.az[0])*uu,el=SUN?rel:Math.asin(clamp(s*0.9,-1,1));
      sunDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).applyAxisAngle(UPV,camYaw);}
    else{sunDir.set(Math.cos(th)*(0.35+0.45*sp),s*0.9,-0.75+1.3*sp).normalize();
      if(SUN){var hz=Math.hypot(sunDir.x,sunDir.z)||1;sunDir.set(sunDir.x/hz*Math.cos(rel),Math.sin(rel),sunDir.z/hz*Math.cos(rel));}
      sunDir.applyAxisAngle(UPV,sunYaw);}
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
    if(wx)si*=1-0.55*sm(0.55,1,cover);
    /* a solar eclipse dims the sunlight with the share of the sun covered, and in the last minutes before totality the
       sky darkens to twilight, the stars come out and the lamps come on */
    var ecl=0,eclD=0;
    if(CMP){var jd=skyJD(h);if(Math.abs(jd-SKY.jd)>2.3e-4){SKY.jd=jd;SKY.s=skyAt(jd,W.LAT,W.LON);}
      var dk=ymd(W.DATE);if(SKY.day!==dk){SKY.day=dk;SKY.shower=showerOn(W.DATE);}
      if(SKY.s.solar&&e>-0.03){ecl=SKY.s.solar.obsc;eclD=sm(0.8,1,ecl);}
      if(eclD>0){zen.lerp(STOPS[1].zen,eclD*0.85);hor.lerp(STOPS[1].hor,eclD*0.7);night=Math.max(night,eclD*0.85);glow=Math.max(glow,eclD*0.8);}
      si*=1-0.97*ecl;hi*=1-0.5*eclD;}
    if(storm){var day=1-night;tmpC.copy(GREY).multiplyScalar(0.25+0.75*day);zen.lerp(tmpC,storm*0.8);hor.lerp(tmpC.multiplyScalar(1.15),storm*0.7);si*=1-0.8*storm;hi*=1-0.25*storm;glow=Math.max(glow,storm*0.6);}
    hi+=flash*0.9;
    sunL.position.copy(shC).addScaledVector(sunDir,SH.r*2.2);sunL.color.copy(sunC);sunL.intensity=si;
    moonL.position.copy(moonDir).multiplyScalar(500);moonL.intensity=0.55*night*sm(-0.05,0.08,moonDir.y)*(1-storm*0.8);
    /* moonlight: after dark the sky light turns blue and strengthens, so unlit surfaces read as dim blue shapes instead of black */
    hemi.color.copy(zen).lerp(WHITE,0.55).lerp(MOONSKY,0.5*night);hemi.groundColor.copy(hor).multiplyScalar(0.5).lerp(MOONGROUND,0.7*night);hemi.intensity=hi*(SUNC.ambient||1)*(1+0.55*night*(1-storm*0.5));
    scene.fog.color.copy(hor).lerp(zen,0.12);
    var u=skyMat.uniforms;u.uZen.value.copy(zen);u.uHor.value.copy(hor);u.uSunCol.value.copy(sunC);u.uSunDir.value.copy(sunDir);u.uMoonDir.value.copy(moonDir);u.uNight.value=night;u.uStorm.value=storm;u.uFlash.value=flash;
    if(CMP){var S_=SKY.s;toScene(S_.moon,moonDraw);toScene(S_.sun,moonSun);u.uReal.value=1;u.uMoonDir.value.copy(moonDraw);u.uMoonSun.value.copy(moonSun);u.uMoonI.value=S_.illum;
      if(S_.solar)u.uSolar.value.set(S_.solar.x*CMP.hand,S_.solar.y,S_.solar.r,S_.solar.obsc);else u.uSolar.value.set(0,0,0,0);u.uCorona.value=sm(0.997,1,ecl);
      if(S_.lunar){u.uLunar.value.set(S_.lunar.x*CMP.hand,S_.lunar.y,S_.lunar.u,S_.lunar.p);u.uLunDim.value=1-0.85*clamp(S_.lunar.mag,0,1);}else{u.uLunar.value.set(0,0,0,0);u.uLunDim.value=1;}
      moonL.intensity*=0.55+0.45*(S_.moon.u>0?S_.illum:0);}
    glowU.value=glow;
    if(waterMat){var wu=waterMat.uniforms;wu.uSunDir.value.copy(sunDir);wu.uSunCol.value.copy(sunC);wu.uSunI.value=smoothSun(e)*(1-storm*0.9);
      wu.uLight.value=(0.35+hi*0.9+si*Math.max(sunDir.y,0)*0.6+0.05)*(1-0.45*night);wu.uFog.value.copy(scene.fog.color);wu.uFogN.value=scene.fog.near;wu.uFogF.value=scene.fog.far;}
    if(lamps){lamps.material.opacity=Math.max(night,storm*0.8)*0.95*(LA.flicker?0.82+0.18*hash3(Math.floor(performance.now()/90),3,1):1);lamps.visible=lamps.material.opacity>0.01;}
    if(cloudU){var dayK=1-night;cloudU.uBase.value.setHex(storm?(CL.stormColor||0x7d838c):(CL.color||0xffffff));
      if(wx){cloudU.uBase.value.setHex(CL.color||0xffffff).lerp(tmpC.setHex(CL.stormColor||0x7d838c),clamp(storm*2.2,0,1));cloudU.uShow.value=Math.min(NCL,NC0*(0.2+1.5*sm(0,0.85,cover)));}
      cloudU.uSun.value.copy(sunC).multiplyScalar(si*0.95*(CL.lit!=null?CL.lit:1));cloudU.uAmb.value.copy(hemi.color).multiplyScalar(hemi.intensity*0.8);cloudU.uSunDir.value.copy(sunDir);
      cloudU.uLift.value=0.04+0.22*dayK*(1-storm*0.5);cloudU.uFogC.value.copy(scene.fog.color);cloudU.uFogN.value=scene.fog.near;cloudU.uFogF.value=scene.fog.far*1.15;}
    /* the overcast deck in the sky: storms and grey days (cfg.clouds.deck, or the storm's own level) */
    u.uDeck.value=DECK;u.uDeckCol.value.copy(storm?tmpC.setHex(CL&&CL.stormColor||0x7d838c):tmpC.setRGB(0.86,0.88,0.9)).multiplyScalar(0.3+hi*0.95).lerp(MOONGROUND,0.5*night);
    if(wx){var B_;
      if(wx.rain>0.02&&!rain){B_=wxBox();B_.n=4500;rain=makeRain(B_);}if(rain){rain.visible=wx.rain>0.02;rain.material.uniforms.uAmt.value=wx.rain;}
      if(wx.snow>0.02&&!snow){B_=wxBox();B_.n=5000;B_.flake=3.5*ZC/1080;B_.sway=0.003*ZC;snow=makeSnow(B_);}if(snow){snow.visible=wx.snow>0.02;snow.material.uniforms.uAmt.value=wx.snow;}
      if(wx.thunder>0.5&&!bolt){var bc=camPos.clone().addScaledVector(camFwd,ZC*4);BP={c:bc,span:ZC*3,jit:ZC*0.1,top:camPos.y+ZC*4*vt*0.85,step:(ZC*4*vt*0.85+ZC*0.3)/15};bolt=makeBolt();}}
    if(rain)rain.material.uniforms.uLight.value=0.4+hi;
    if(snow)snow.material.uniforms.uLight.value=Math.min(1.1,0.35+hi*0.9+si*0.3);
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
  /* an hour is a clock hour, or a named time of day (see NAMED) */
  function hourOf(v){if(typeof v==='string'&&NAMED[v.toLowerCase()]!=null)return clockOfArc(NAMED[v.toLowerCase()]);var h=parseFloat(v);return isFinite(h)?h:null;}
  (function(){var h=hourOf(Q.get('hour'));if(h!=null&&h>=0)rebase(h,false);else rebase(0,true);})();
  var dirty=true,audioTicks=0,raf=0,timer=0,released=false;
  window.WallpaperScene={
    setMode:function(m){if(m==='live'||m==='loop'||m==='still'){if(m!==st.mode&&birds)birds.hide();st.mode=m;dirty=true;wake(0);}},
    setPaused:function(p){var was=st.paused;st.paused=!!p;dirty=true;if(was&&!st.paused){last=performance.now();acc=0;}wake(0);},
    setFPS:function(f){f=+f;if(f>0)st.fps=Math.min(60,f);wake(0);},
    setSpeed:function(s){s=+s;if(!(s>0))return;var h=curHour(),f=clk.follow;st.speed=s;rebase(h,false);clk.follow=f;if(f&&s===1)rebase(0,true);dirty=true;wake(0);},
    setHour:function(h){h=h===null?null:hourOf(h);if(h===null||h<0)rebase(0,true);else rebase(h,false);dirty=true;wake(0);},
    setVolume:function(v){if(music)music.setVolume(v);},
    setAudioPaused:function(p){if(music)music.setPaused(p);},
    audioTick:function(){if(!music)return;music.tick();if((++audioTicks)%40===1)post({audio:music.state(),volume:music.level(),scene:document.title,hidden:document.hidden});},
    /* the frame shown now, drawn afresh and handed back as a JPEG data URL w pixels wide (default: the window's width);
       the app shows it in place of the scene while the scene is unloaded (see release) */
    snapshot:function(w){if(released)return null;
      if(st.mode==='still')render(arcHour(curHour()),12,0,'still',0);else if(st.mode==='loop')render(LOOP_HOUR,st.loopT,0,'loop',st.loopT/LOOP);
      else render(arcHour(curHour()),st.t,0,'live',0);
      var c=document.createElement('canvas'),cw=Math.max(64,Math.round(+w||window.innerWidth||1280));c.width=cw;c.height=Math.max(36,Math.round(cw*canvas.height/canvas.width));
      c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);var u=c.toDataURL('image/jpeg',0.9);c.width=c.height=0;return u;},
    /* memory (0.6.0): let go of everything drawn: the blocks, textures and screen buffers (most of a scene's memory) and
       the 3D context itself. The music plays on, still following the time of day and the weather. There is no way back
       but loading the page again. The music-only page (?only=audio) starts out like this. */
    release:function(){if(released)return;released=true;leaving=true;st.paused=true;
      if(raf)cancelAnimationFrame(raf);if(timer)clearTimeout(timer);raf=timer=0;
      try{scene.traverse(function(o){if(o.geometry)o.geometry.dispose();var ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
          ms.forEach(function(m){for(var k in m){if(m[k]&&m[k].isTexture)m[k].dispose();}m.dispose();});});
        if(rt)rt.dispose();if(POST&&POST.rt)POST.rt.dispose();if(sunL.shadow.map){sunL.shadow.map.dispose();sunL.shadow.map=null;}
        renderer.renderLists.dispose();renderer.dispose();renderer.forceContextLoss();}catch(e){}
      canvas.style.visibility='hidden';canvas.width=canvas.height=1;
      if(music){var rl=performance.now();setInterval(function(){var now=performance.now(),dt=Math.min(5,(now-rl)/1000);rl=now;st.t+=dt;
        var h=st.mode==='loop'?LOOP_HOUR:arcHour(curHour()),th=false;
        if(WXON)wxStep(dt,'live',h);
        if(bolt&&(!WXC||WXC.thunder>0.5))for(var t=st.t-dt;t<st.t;t+=0.05){var f=flashAt(t);if(f>0.5&&lastFlash<=0.5)th=true;lastFlash=f;}
        setEnv(h,0);env.tt=st.t;env.dt=dt;env.mode='live';music.env(env,th);},1000);}
      post({released:true,scene:document.title});},
    state:function(){return{mode:st.mode,released:released,fps:st.fps,speed:st.speed,paused:st.paused,hour:curHour(),followClock:clk.follow,
      season:W.SEASON||null,sunrise:SUN?clockOfArc(6):null,sunset:SUN?clockOfArc(18):null,arcHour:arcHour(curHour()),birds:birds?birds.state():'none',quads:W.stats.quads,buildMs:W.stats.buildMs,audio:music?music.state():'none',volume:music?music.level():0,
      weather:WXON&&WXC?{text:wxDesc,source:QS.get('wx')?'test':'open-meteo'}:null,
      sky:CMP&&SKY.s?{moon:moonName(SKY.s),illum:Math.round(SKY.s.illum*100)/100,events:skyEvents()}:null};}};
  /* to the app: WKWebView on the Mac, WebView2 on Windows */
  function post(m){try{window.webkit.messageHandlers.wallpaper.postMessage(m);}catch(e){try{window.chrome.webview.postMessage(m);}catch(e2){}}}
  /* for tests: where the drawn moon is on screen (x, y in -1..1 when in view; z < 1 in front), its phase and height */
  W.skyView=function(){if(!CMP||!SKY.s)return null;var v=moonDraw.clone().multiplyScalar(1000).add(camera.position).project(camera);
    var mb=0;if(MET){var mc=MET.geometry.attributes.color.array;for(var i=0;i<mc.length;i++)mb=Math.max(mb,mc[i]);}
    return{x:v.x,y:v.y,front:v.z<1,illum:SKY.s.illum,up:SKY.s.moon.u,moon:moonName(SKY.s),meteor:mb,shower:SKY.shower&&SKY.shower.name};};

  /* -------- FXAA: the view goes into POST.rt (with a 24-bit depth buffer: three.js r128 gives one only with stencil),
     then a full-screen pass smooths its edges onto the canvas. FXAA 3.11 (Timothy Lottes), quality version: find where
     the brightness jumps, walk along the edge both ways to see where it ends, and blend across it by how far along the
     edge the pixel lies, plus a little for single-pixel detail. The thresholds are set above the blocks' own brightness
     variation, so the texture of the stone is left alone and only real edges are smoothed. -------- */
  var POST=null;
  var blind=new T.PerspectiveCamera(1,1,0.01,0.02);blind.position.set(0,-1e5,0);blind.lookAt(0,-2e5,1);blind.updateMatrixWorld();   /* sees nothing: for redrawing the shadows alone (see render) */
  function makePost(w,h){if(AAM!=='fxaa')return;
    if(!POST){var pm=new T.ShaderMaterial({uniforms:{tD:{value:null},uInv:{value:new T.Vector2()}},depthTest:false,depthWrite:false,
        vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:FXAA_FS});
      var pq=new T.Mesh(new T.PlaneGeometry(2,2),pm);pq.frustumCulled=false;var ps=new T.Scene();ps.add(pq);
      POST={rt:null,scene:ps,cam:new T.OrthographicCamera(-1,1,1,-1,0,1),mat:pm};}
    if(POST.rt)POST.rt.dispose();
    POST.rt=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:true,stencilBuffer:true});
    POST.mat.uniforms.tD.value=POST.rt.texture;POST.mat.uniforms.uInv.value.set(1/w,1/h);}
  /* draw the view: into the FXAA texture and through the pass, or straight onto the canvas */
  function drawView(){if(POST){renderer.setRenderTarget(POST.rt);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(POST.scene,POST.cam);}
    else renderer.render(scene,camera);}
  function resize(){if(released||ONLY_AUDIO)return;var w=window.innerWidth||1280,h=window.innerHeight||720;
    if(VIS&&w>VIS.amax*h){QS.set('cull','0');location.replace(location.pathname+'?'+QS.toString());return;}   /* wider than the faces were chosen for */
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    var pr=renderer.getPixelRatio();if(WA)makeRT(Math.round(w*pr),Math.round(h*pr));makePost(Math.round(w*pr),Math.round(h*pr));dirty=true;wake(0);}
  window.addEventListener('resize',resize);resize();

  var yawS=CAM.yawSway!=null?CAM.yawSway:0.03,riseS=CAM.riseSway!=null?CAM.riseSway:1.5,_off=new T.Vector3();
  function placeCamera(yaw,rise){_off.copy(camOff).applyAxisAngle(UPV,yaw);camera.position.copy(camTgt).add(_off);camera.position.y+=rise;camera.lookAt(camTgt.x,camTgt.y+rise*0.3,camTgt.z);sky.position.copy(camera.position);}
  function render(hour,tt,dt,mode,phi){W.stats.frames=(W.stats.frames||0)+1;
    if(WXON)wxStep(dt,mode,hour);
    var fl=bolt&&(!WXC||WXC.thunder>0.5)?flashAt(tt):0;
    setEnv(hour,fl);
    var tw=tt%60;skyMat.uniforms.uTime.value=tw;
    if(waterMat)waterMat.uniforms.uTime.value=tw;
    timeUs.forEach(function(tu){tu.uTime.value=tw;});
    if(rain)rain.material.uniforms.uTime.value=tw;
    if(snow)snow.material.uniforms.uTime.value=tw;
    if(bolt){placeBolt(tt);bolt.material.opacity=fl>0.2?fl:0;}
    if(MET)meteors(tt,mode);
    if(mode==='loop'){var w=2*Math.PI*phi;placeClouds(phi*SPAN);placeCamera(yawS*1.6*Math.sin(w),riseS*2*(0.5-0.5*Math.cos(w)));if(birds)birds.loop(phi,dt);}
    else if(mode==='still'){placeClouds(140);placeCamera(0,0);if(birds)birds.hide();}
    else{placeClouds(tt*6);placeCamera(yawS*Math.sin(tt*0.05),riseS*Math.sin(tt*0.031));if(birds)birds.live(tt,dt,night<0.45&&(storm<0.5||(BD&&BD.storm)));}
    env.tt=tt;env.dt=dt;env.mode=mode;env.phi=phi;
    if(music){music.env(env,fl>0.5&&lastFlash<=0.5);lastFlash=fl;}
    if(extra)extra(env);
    camera.updateMatrixWorld();
    /* the shadow map is redrawn by the first render call after setEnv asks for it, and then needs every face that can cast
       a shadow, seen or not (see MB). That call is made here on its own, with a camera that looks at nothing: the shadows
       are drawn (they have their own camera) and no face is drawn into the picture. Drawing them all into the picture or
       the reflection as well, as before, cost an extra view and made WebKit's graphics process keep about 90 MB more
       (Yosemite) for as long as the scene ran. The Colosseum still sometimes keeps 140 MB more: over a million faces
       cast its shadows (see drafts/block-storage on the draft branch for the cure). */
    if(renderer.shadowMap.needsUpdate&&(shadowMeshes.length>0||ranged.length>0)){showShadowOnly(true);useRanges('all');renderer.setRenderTarget(null);renderer.render(scene,blind);showShadowOnly(false);}
    if(WA){useRanges('refl');renderReflection();}
    useRanges('main');
    drawView();
  }
  /* the frame loop asks for a frame only when one is due: at the frame rate in live and loop modes, at the next minute
     (or at once when something changes) in still mode, and not at all while paused or hidden. It used to ask every
     display frame and return early, waking the page 60 times a second even while paused. A timer wakes it about half
     a display frame before the frame is due, so the browser's next frame lands on time. */
  var last=performance.now(),acc=0,first=true,dayCheck=0,dayKey=W.DATE?W.DATE.toDateString():'';
  /* once a minute: on a new day the sun moves on to it; when the season itself changes (season=auto), the scene is
     built afresh for the new one (about a second) */
  function newDay(){if(!W.SEASON_AUTO)return;var sd=seasonDate(W.LAT);if(sd.season!==W.SEASON){location.reload();return;}
    if(sd.date.toDateString()!==dayKey){dayKey=sd.date.toDateString();W.DATE=sd.date;SUN=sunFor(sd.date,W.LAT);}}
  function wake(ms){if(raf)return;if(timer){if(ms>0)return;clearTimeout(timer);timer=0;}
    if(ms>12)timer=setTimeout(function(){timer=0;if(!raf)raf=requestAnimationFrame(tick);},ms-8);else raf=requestAnimationFrame(tick);}
  document.addEventListener('visibilitychange',function(){if(!document.hidden){last=performance.now();acc=0;dirty=true;wake(0);}});
  function tick(now){raf=0;
    if(st.paused||document.hidden||released)return;
    if(st.mode==='still'){last=now;var minute=Math.floor(Date.now()/60000);
      if(dirty||minute!==st.lastStill){dirty=false;st.lastStill=minute;newDay();render(arcHour(curHour()),12,0,'still',0);}
      wake(60000-Date.now()%60000+30);}
    else{acc+=now-last;last=now;var due=1000/st.fps-2;if(acc<due&&!dirty){wake(due-acc);return;}
      var dt=Math.min(0.1,acc/1000);acc=0;dirty=false;
      if(now-dayCheck>60000){dayCheck=now;newDay();}
      if(st.mode==='loop'){st.loopT=(st.loopT+dt)%LOOP;render(LOOP_HOUR,st.loopT,dt,'loop',st.loopT/LOOP);}
      else{st.t+=dt;render(arcHour(curHour()),st.t,dt,'live',0);}
      wake(due-(performance.now()-now));}
    if(first){first=false;post({ready:true,scene:document.title});setTimeout(function(){post({ready:true,scene:document.title,audio:music?music.state():'none',volume:music?music.level():0});},4000);}
  }
  /* for tests: ?release=s lets the scene go s seconds after it is shown, as the app does under covering windows */
  if(+Q.get('release')>0)setTimeout(function(){window.WallpaperScene.release();},+Q.get('release')*1000);
  if(ONLY_AUDIO){renderer.setSize(1,1,false);window.WallpaperScene.release();return;}
  wake(0);
};
})();
