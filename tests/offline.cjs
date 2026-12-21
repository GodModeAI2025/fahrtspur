
const pw=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(process.env.APP||'index.html')).href
async function test(engine){
 const folder=fs.mkdtempSync(path.resolve('.work/offline-'))
 let ctx,p
 async function launch(){
  ctx=await pw[engine].launchPersistentContext(folder,{headless:true,offline:true,viewport:{width:390,height:844}})
  p=ctx.pages()[0]||await ctx.newPage();p.setDefaultTimeout(5000)
  await p.goto(url);await p.waitForSelector('[data-do=add]')
 }
 const act=k=>p.click(`[data-do="${k}"]`),fill=(k,v)=>p.fill(`form [name="${k}"]`,v)
 const ok=async()=>{await p.click('form [type=submit]');await p.waitForTimeout(140)}
 try{
  await launch()
  assert.equal(await p.evaluate(()=>navigator.onLine),false)
  await act('add');await fill('name','Testfahrt');await fill('base','22');await ok();await fill('name','Testperson');await ok()
  await fill('from','A');await fill('to','B');await fill('end','30');await ok()
  await p.waitForSelector('.trip');await ctx.close()
  await launch();await p.waitForSelector('.trip')
  assert.equal(await p.evaluate(()=>data.trips[0].end),30000)
  console.log(engine,'Offline-Prozessneustart mit Daten OK')
  if(engine==='chromium'){
   await p.evaluate(()=>{Object.defineProperty(navigator,'geolocation',{value:{
    watchPosition(fn){for(let i=0;i<3;i++)fn({coords:{latitude:0,longitude:i*.001,speed:null,accuracy:4},timestamp:Date.now()-20000+i*10000});return 1},
    clearWatch(){}
   }})})
   await act('gps');await ok()
   await p.evaluate(()=>writes);assert.equal(await p.evaluate(()=>data.queue[0].track.distance),222)
   const cd=await ctx.newCDPSession(p)
   const crashed=p.waitForEvent('crash')
   cd.send('Page.crash').catch(()=>{})
   await crashed
   p=await ctx.newPage();await p.goto(url);await p.waitForSelector('[data-do^="review:"]')
   assert.deepEqual(await p.evaluate(()=>[live,data.queue[0].track.distance]),[null,222])
   console.log(engine,'Rendererabsturz nach 222 m und Wiederherstellung OK')
  }
 }finally{await ctx?.close()}
}
test('chromium').then(()=>test('webkit')).catch(e=>{console.error(e);process.exitCode=1})
