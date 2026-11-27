// steps for tools/cdp.js: wait for the scene to build, let it settle, save a screenshot to $OUT and print Wonder.stats
module.exports=async p=>{
  for(let i=0;i<120;i++){if(await p.ev("!!(window.Wonder&&Wonder.stats)"))break;await p.sleep(250);}
  await p.sleep(+(process.env.SETTLE||2500));
  await p.shot(process.env.OUT);
  console.log(process.env.OUT+' '+await p.ev("JSON.stringify(window.Wonder&&Wonder.stats)"));
};
