// steps for tools/cdp.js: after the scene builds and settles, measure Chrome's renderer and GPU processes for $SPAN s.
// Prints one JSON line: memory (MB, phys footprint), CPU (% of one core), GPU (% busy, from the driver's accounting),
// GPU power of the whole Mac (W, IOReport; the scene's share is this minus the idle figure), fps.
const {execSync}=require('child_process');
function kids(pid){return execSync('ps -axo pid=,ppid=,command=').toString().split('\n').map(l=>l.trim().split(/\s+/)).filter(a=>+a[1]===pid)
  .map(a=>({pid:+a[0],type:(a.join(' ').match(/--type=([a-z-]+)/)||[])[1]||'?'})).filter(k=>k.type==='renderer'||k.type==='gpu-process');}
function cpuNs(pid){let t;try{t=execSync('ps -o time= -p '+pid).toString().trim().split(':').map(Number);}catch(e){return 0;}return (t.length===3?t[0]*3600+t[1]*60+t[2]:t[0]*60+t[1])*1e9;}
function foot(pid){try{return +(execSync('footprint -f bytes -p '+pid+' 2>/dev/null').toString().match(/Footprint: (\d+) B/)||[0,0])[1];}catch(e){return 0;}}
function gpu(){const out={};execSync('ioreg -l -w 0',{maxBuffer:1<<28}).toString().split('+-o ').forEach(b=>{const m=b.match(/"IOUserClientCreator" = "pid (\d+)/);if(!m)return;
  let t=0;(b.match(/"accumulatedGPUTime"=(\d+)/g)||[]).forEach(x=>t+=+x.split('=')[1]);out[m[1]]=(out[m[1]]||0)+t;});return out;}
module.exports=async p=>{
  for(let i=0;i<160;i++){if(await p.ev("!!(window.Wonder&&Wonder.stats)"))break;await p.sleep(250);}
  await p.sleep(+(process.env.WARM||8000));
  const K=kids(p.pid),span=+(process.env.SPAN||10)*1000;
  const f0=await p.ev("Wonder.stats.frames||0");
  const c0=K.map(k=>cpuNs(k.pid)),g0=gpu(),t0=process.hrtime.bigint();
  const pw=JSON.parse(execSync(__dirname+'/power/power '+(span/1000)).toString());
  const fr=(await p.ev("Wonder.stats.frames||0"))-f0,c1=K.map(k=>cpuNs(k.pid)),g1=gpu(),dt=Number(process.hrtime.bigint()-t0);
  const r={scene:process.env.NAME||'',memMB:Math.round(K.reduce((s,k)=>s+foot(k.pid),0)/1048576),
    cpuPct:+(K.reduce((s,k,i)=>s+c1[i]-c0[i],0)/dt*100).toFixed(1),
    gpuPct:+(K.reduce((s,k)=>s+((g1[k.pid]||0)-(g0[k.pid]||0)),0)/dt*100).toFixed(1),
    gpuW:pw.gpuW,fps:+(fr/(dt/1e9)).toFixed(1),stats:JSON.parse(await p.ev("JSON.stringify(Wonder.stats)")),
    procs:K.map(k=>k.type+':'+Math.round(foot(k.pid)/1048576)).join(' '),
    cpuBy:K.map((k,i)=>k.type[0]+':'+((c1[i]-c0[i])/dt*100).toFixed(1)).filter(x=>!/:0\.0$/.test(x)).join(' ')};
  if(process.env.OUT)await p.shot(process.env.OUT);
  console.log(JSON.stringify(r));
};
