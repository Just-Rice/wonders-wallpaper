// node tools/cdp.js <url> <steps.js>
// Opens the url in headless Chrome (GPU on, Metal) and runs steps.js, which exports async (page) => {}.
// page: ev(js) -> value, shot(file.png), size(w,h), sleep(ms), logs[]. Console output and page errors are printed after.
const {spawn}=require('child_process'),path=require('path'),fs=require('fs');
const url=process.argv[2],steps=require(path.resolve(process.argv[3]));
const port=9400+Math.floor(Math.random()*400),prof=fs.mkdtempSync(path.join(require('os').tmpdir(),'ww-chrome-'));
const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist',
  '--autoplay-policy=no-user-gesture-required','--hide-scrollbars','--window-size=1600,900','--remote-debugging-port='+port,'--user-data-dir='+prof,'--no-first-run','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function done(code){try{ch.kill();}catch(e){}setTimeout(()=>{try{fs.rmSync(prof,{recursive:true,force:true});}catch(e){}process.exit(code);},500);}
(async()=>{
  let tabs=[];for(let i=0;i<60;i++){try{tabs=await (await fetch('http://127.0.0.1:'+port+'/json')).json();if(tabs.length)break;}catch(e){}await sleep(250);}
  const tab=tabs.find(t=>t.type==='page');if(!tab){console.log('Chrome did not start');return done(2);}
  const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
  let id=0;const pend={},logs=[];
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id];}
    if(d.method==='Runtime.exceptionThrown'){const x=d.params.exceptionDetails;logs.push('EXC '+String(x.exception&&x.exception.description||x.text).slice(0,400));}
    if(d.method==='Runtime.consoleAPICalled')logs.push('CON '+d.params.type+' '+d.params.args.map(a=>a.value!==undefined?a.value:a.description).join(' ').slice(0,300));
    if(d.method==='Log.entryAdded'&&!/404|favicon/.test(d.params.entry.text))logs.push('LOG '+d.params.entry.level+' '+d.params.entry.text.slice(0,300));};
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
  await send('Runtime.enable');await send('Log.enable');await send('Page.enable');
  const page={sleep,logs,send,pid:ch.pid,
    ev:async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:JSON.stringify(r);},
    shot:async n=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(n,Buffer.from(r.result.data,'base64'));},
    size:async(w,h)=>send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false})};
  await page.size(+(process.env.W||1600),+(process.env.H||900));
  await send('Page.navigate',{url});
  try{await steps(page);}catch(e){console.log('STEP ERROR',e);}
  if(logs.length)console.log(logs.join('\n'));ws.close();done(0);
})();
