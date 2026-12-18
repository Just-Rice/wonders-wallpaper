// steps for tools/cdp.js: in still mode, step the clock through the day and print the hours when the real moon is in view
module.exports=async p=>{
  for(let i=0;i<120;i++){if(await p.ev("!!(window.Wonder&&Wonder.stats)"))break;await p.sleep(250);}
  await p.sleep(800);const hits=[];
  for(let h=0;h<24;h+=0.25){await p.ev("WallpaperScene.setHour("+h+")");await p.sleep(60);
    const v=await p.ev("JSON.stringify(Wonder.skyView())");const o=JSON.parse(v||'null');
    if(o&&o.front&&Math.abs(o.x)<0.95&&o.y>-0.9&&o.y<0.95&&o.up>0)hits.push(h.toFixed(2)+'('+o.x.toFixed(2)+','+o.y.toFixed(2)+')');
    if(h===0&&o)console.log('moon',o.moon,'illum',o.illum.toFixed(2));}
  console.log('in view at:',hits.join(' ')||'never');
};
