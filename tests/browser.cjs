
const pw=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process')
const app=path.resolve(process.env.APP||'index.html')
const folder=fs.mkdtempSync(path.resolve('.work/probe-'))
const server=require('node:http').createServer((req,res)=>{
 if(req.url!=='/'){res.writeHead(404);res.end();return}
 res.setHeader('content-type','text/html; charset=utf-8');res.end(fs.readFileSync(app))
})
let browser,ctx,page,engine,mode,origin,errors=[]
const css=k=>'[data-do="'+k+'"]',field=k=>'form [name="'+k+'"]'
const elem=s=>page.locator(s).first(),click=async s=>elem(s).click(),act=k=>click(css(k)),fill=(k,v)=>elem(field(k)).fill(String(v)),select=(k,v)=>elem(field(k)).selectOption(v)
const ok=async()=>{await click('button[type=submit]');await page.waitForTimeout(70)}
const close=()=>act('close')
const text=async s=>elem(s).innerText(),has=async(s,word)=>assert.ok((await text(s)).includes(word),s+' fehlt '+word+' in '+await text(s))
const ready=()=>elem(css('add')).waitFor()
const capture=async (name,fullPage=false)=>{await page.screenshot({path:`Ausgabe/${name}.png`,fullPage})}
async function open(c=ctx,url=origin){
 const p=await c.newPage()
 p.setDefaultTimeout(4000)
 p.on('pageerror',e=>{errors.push(e.message);console.error('SCRIPT',e.message)})
 p.on('console',m=>{if(m.type()==='error')console.error('console',m.text().slice(0,160))})
 await p.goto(url);await p.locator(css('add')).waitFor();return p
}
async function isolated(){
 const c=await browser.newContext({viewport:{width:1250,height:840},locale:'de-DE',timezoneId:'Europe/Berlin',acceptDownloads:true})
 await c.route('**/*',r=>{
  const u=r.request().url()
  if(u===origin||u.startsWith('file:')||u.startsWith('blob:'))return r.continue()
  errors.push('Extern '+u);return r.abort()
 })
 return c
}
async function size(width,height){
 await page.setViewportSize({width,height})
 await page.waitForTimeout(80)
 const overflow=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('dialog[open],main,header,nav')].map(e=>e.scrollWidth-e.clientWidth)])
 assert(overflow.every(x=>x<=1),`Überlauf ${width} ${overflow}`)
}
async function design(){
 const shots=engine==='chromium'&&mode==='file'
 if(shots)await capture('Start')
 await act('switch');await page.waitForTimeout(140);await has('#demo','Beispiel')
 console.log(engine,mode,await page.evaluate(()=>[storageMode,rev,mcpAvailable(),document.querySelector('.metric').textContent]))
 for(const [w,h] of [[1250,840],[320,650],[390,844],[690,320]]){
   await size(w,h);await page.evaluate(()=>window.scrollTo(0,0));await page.mouse.move(1,1)
   if(shots||mode==='http'&&engine==='webkit')await capture(engine+'-'+w)
   await click('.trip');await size(w,h);if(shots&&w===390)await capture('Eingabe');await close()
 }
 await page.emulateMedia({contrast:'more',colorScheme:'dark',reducedMotion:'reduce'})
 if(await page.evaluate(()=>matchMedia('(prefers-contrast: more)').matches))assert(await page.evaluate(()=>getComputedStyle(document.querySelector('.subtle')).color===getComputedStyle(document.body).color))
 await page.emulateMedia({contrast:'no-preference',colorScheme:'dark',reducedMotion:'reduce'})
 await size(390,844);await page.evaluate(()=>window.scrollTo(0,0));if(shots)await capture('Nacht')
 await act('settings');await select('theme','hell');await close()
 await size(1250,840)
 await act('nav:report');if(shots)await capture('Berichte')
 await act('nav:car');await has('main','Küstenblau')
 await act('nav:book');await act('settings');await act('wipe');await ok()
 await act('switch');await page.waitForTimeout(140);await has('main','Deine erste Strecke')
}
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const url=`http://127.0.0.1:${server.address().port}/`
 for(engine of ['chromium','webkit']){
   browser=await pw[engine].launch({headless:true})
   console.log(engine,browser.version())
   for(mode of ['file','http']){
    if(process.env.ONLY&&!process.env.ONLY.includes(engine+mode))continue
    origin=mode==='file'?pathToFileURL(app).href:url
    ctx=await isolated();page=await open()
    if(process.argv[2]==='native'){
      await act('switch');await page.waitForTimeout(150);await nativeGPS();await ctx.close();continue
    }
    if(process.argv[2]!=='rest')await design()
    if(process.argv[2]==='rest'){await manual();await rest()}
    else if(process.argv[2]!=='design')await all()
    assert.deepEqual(errors,[])
    await ctx.close()
   }
   await browser.close()
 }
 console.log('OK',folder)
}
main().catch(async e=>{
 console.error(e)
 if(page&&!page.isClosed()){console.error((await page.locator('body').innerText()).slice(-800));await capture('Fehler')}
 process.exitCode=1
}).finally(async()=>{await browser?.close();server.close()})


async function download(trigger,name){
 const [d]=await Promise.all([page.waitForEvent('download'),trigger()])
 const file=path.join(folder,engine+mode+name);await d.saveAs(file)
 return fs.readFileSync(file,'utf8')
}
const upload=(name,body)=>elem(field('file')).setInputFiles({name,buffer:Buffer.from(body),mimeType:name.endsWith('gpx')?'application/gpx+xml':'application/json'})
const val=k=>elem(field(k)).inputValue()
const snapshot=()=>page.evaluate(()=>JSON.parse(JSON.stringify(data)))
async function trip(from,to,purpose,end,kind){
 await fill('from',from);await fill('to',to);await fill('purpose',purpose);await fill('end',end);await select('kind',kind);await ok()
}
async function manual(){
 await page.emulateMedia({colorScheme:'light'})
 await size(390,844)
 await act('add');await fill('name','Wagen 1');await fill('base','1000,1');await ok()
 await fill('name','Person 1');await fill('team','Fiktiv');await ok()
 assert.equal(await val('start'),'1000,1')
 await click(field('favorite'));await click(field('remember'))
 await trip('=2+2','Ziel <img src=x>','Besuch','999','0')
 await has('#error','größer')
 await fill('start','1000');await fill('end','1001');await ok();await has('#error','Grund')
 await fill('reason','Tacho ist maßgeblich');await ok();await has('main','Ziel <img')
 assert.equal(await page.locator('img').count(),0)
 await click('.trip');await fill('end','1001,5');await ok();await has('#error','Grund')
 await fill('reason','Ablesefehler');await ok();await has('main','1,5 km')
 await click('.trip');await fill('end','1001');await fill('reason','Neuer Abgleich');await ok()
 await act('settings');await act('history');await has('form','Ablesefehler');await close()
 await click('[data-do^="repeat:"]');assert.equal(await val('start'),'1001');assert.equal(await val('end'),'1002');await ok()
 await click('.trip');await click('[data-do^="deltrip:"]');await close()
 assert.equal((await snapshot()).trips.length,2)
 await click('.trip');await click('[data-do^="deltrip:"]');await ok();assert.equal((await snapshot()).trips.length,1)
 await act('add');await trip('PRIVAT_A','PRIVAT_B','PRIVAT_ZWECK','1003,5','1')
 await act('add');await trip('PENDEL_A','PENDEL_B','PENDEL_ZWECK','1004','2')
 await act('month:-1');await has('main','Keine passenden');await act('month:1')
 await act('filter');await select('kind','1');await ok();await has('main','2,5 km')
 assert.equal(await page.locator('.trip').count(),1)
 await act('filter');await act('clear');await act('jump');await ok()
 await act('nav:car');await has('main','1.004 km')
 await act('saved');await fill('places','Zusatz');await fill('reasons','Zusatz');await ok()
 await act('saved');await act('forget:places:2');await page.waitForTimeout(100);await close()
 assert.deepEqual((await snapshot()).places,['=2+2','Ziel <img src=x>'])
 await act('newcar');await fill('name','Wagen 2');await fill('base','30');await ok()
 await act('newperson');await fill('name','Person 2');await ok()
 await page.locator('[data-do^="editcar:"]').last().click();await fill('base','32');await ok();await has('#error','Grund');await fill('reason','Abgleich');await ok()
 await page.locator('[data-do^="editperson:"]').last().click();await fill('team','Testteam');await ok()
 await page.locator('[data-do^="device:"]').last().click();await page.waitForTimeout(140);await has('main','Vorauswahl')
 await act('nav:book');await act('add');assert.equal(await val('start'),'32')
 await select('person',{label:'Person 2'});await trip('X','Y','Abholen','35','0')
 const d=await snapshot();assert.equal(d.trips.length,4);assert.equal(d.trips[3].car,d.cars[1].id)
 await act('nav:car');await page.locator('[data-do^="device:"]').last().click();await page.waitForTimeout(100)
 await size(1250,840)
 console.log('Manuell, Vorlagen, Änderungen, Löschabbruch, Fuhrpark OK')
}
function privacy(s){
 assert(!/PRIVAT_|PENDEL_|Ablesefehler|1003[,.]5|points|coordinates|Tacho ist/.test(s),s)
}
async function reportTest(){
 await act('nav:report');await has('main','7 km')
 await act('rate');await fill('rate','0,305');await ok()
 await act('period');await select('car',{label:'Wagen 1'});await select('person',{label:'Person 1'});await ok()
 await has('main','0,31');await has('main','4 km');await has('main','2,5 km');await has('main','0,5 km');privacy(await text('main'))
 const csv=await download(()=>act('csv'),'bericht.csv')
 privacy(csv);assert(csv.includes('"\'=2+2"'));assert(csv.includes('"Erstattung in €";"0,31"'));assert(!csv.includes('Wagen 2'))
 await page.evaluate(()=>{window.print=()=>window.printInvoked=true})
 await act('print');assert(await page.evaluate(()=>window.printInvoked))
 await page.emulateMedia({media:'print'});const printing=await text('body');privacy(printing);assert(printing.includes('0,31'))
 if(engine==='chromium'){
  const pdf=path.join(folder,'bericht-'+mode+'.pdf');await page.pdf({path:pdf,format:'A4'})
  const out=execFileSync('pdftotext',[pdf,'-'],{encoding:'utf8'});privacy(out);assert(out.includes('0,31'))
 }
 await page.emulateMedia({media:'screen'})
 await act('out')
 const packet=await download(ok,'team.json')
 privacy(packet);assert.equal(JSON.parse(packet).rows.length,1)
 const driver=page,admin=await isolated()
 page=await open(admin);await act('nav:team')
 for(const file of [packet,packet]){
  await act('in');await upload('team.json',file);await ok()
  if((await text('#heading')).includes('einlesen?'))await ok()
  else{await has('#error','bereits');await close()}
 }
 await click('[data-do^="mail:"]');await has('form','0,31');await ok();await has('#error','Rückfrage')
 await select('status','Bestätigt');await fill('comment','Betrag geprüft')
 const reply=await download(ok,'antwort.json')
 await click('[data-do^="mail:"]');await close()
 assert.equal(await download(()=>click('[data-do^="again:"]'),'antwort2.json'),reply)
 await admin.close();page=driver
 await act('in');await upload('antwort.json',reply);await ok();await ok();await has('main','Betrag geprüft');await has('main','Bestätigt')
 await act('in');await upload('antwort.json',reply);await ok();await has('#error','offene Abrechnung');await close()
 await click('[data-do^="mail:"]');await click('[data-do^="delmail:"]');await ok();assert.equal((await snapshot()).mail.length,0)
 console.log('Rundung, CSV, Druckansicht, Team mit zwei Profilen OK')
}
async function backupsTest(){
 await act('settings');const file=await download(()=>act('backup'),'buch.json')
 const obj=JSON.parse(file);assert.equal(obj.data.trips.length,4);assert(file.includes('PRIVAT_'))
 await close()
 const driver=page,fresh=await isolated()
 page=await open(fresh);assert.equal((await snapshot()).trips.length,0)
 for(const alter of [o=>o.data.trips[0].end=-1,o=>o.data.trips[0].person='fake',o=>o.data.trips[0].at='2026-02-31T12:15',o=>o.data.history[0].url='https://invalid.invalid',o=>o.profile='probe']){
  const invalid=JSON.parse(file);alter(invalid)
  await act('settings');await act('restore');await upload('buch.json',JSON.stringify(invalid));await ok();assert(await text('#error'));await close()
 }
 await act('settings');await act('restore');await upload('buch.json',file);await ok();await ok()
 assert.deepEqual(await snapshot(),obj.data)
 await act('settings');await act('restoreold:0');await ok();assert.equal((await snapshot()).trips.length,0)
 await act('settings');await act('restoreold:0');await ok();assert.equal((await snapshot()).trips.length,4)
 await act('settings');await act('wipe');await ok();assert.equal((await snapshot()).trips.length,0);assert.equal(await page.evaluate(()=>backups.length),0)
 await fresh.close();page=driver
 if(mode==='file'){
  await ctx.setOffline(true);await page.close();page=await open()
  assert.deepEqual(await snapshot(),obj.data);await ctx.setOffline(false)
 }
 console.log('Sicherung, ungültige Daten, neues Profil, Wiederherstellung OK')
}
async function all(){
 await manual();await reportTest();await backupsTest()
 if(process.argv[2]!=='core')await rest()
}


async function tabs(){
 const a=page;page=await open()
 await act('add');await fill('from','Entwurf Tab B')
 const b=page;page=a
 await act('nav:report');await act('rate');await fill('rate','0,4');await ok()
 page=b;await page.waitForFunction(()=>data.rate===400,null,{timeout:3500})
 assert.equal(await val('from'),'Entwurf Tab B');await has('#error','anderen Tab')
 await trip('Nicht','Überschreiben','Zweck','1007','0');await has('#error','anderen Tab')
 assert.equal((await snapshot()).trips.length,4)
 await close();await act('nav:report');await act('rate');await fill('rate','0,333');await ok()
 page=a;await page.waitForFunction(()=>data.rate===333,null,{timeout:3500})
 await b.close();await act('nav:book')
 console.log('Bidirektionaler Tab-Abgleich und Konflikt OK')
}
async function gpx(){
 const gp=(lon,t)=>`<trkpt lat="0" lon="${lon}"><time>2026-03-10T11:${t}Z</time></trkpt>`
 const file=`<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>${gp(0,'00:00')+gp(.001,'00:10')+gp(70,'00:11')+gp(.002,'00:20')+gp(.1,'02:00')+gp(.101,'02:10')}</trkseg><trkseg>${gp(.2,'03:00')+gp(.201,'03:10')}</trkseg></trk></gpx>`
 for(const wrong of ['<gpx/>','<!DOCTYPE x><gpx/>',file.replace('lat="0"','lat="NaN"'),file.replace('<time>','<missing>')]){
  await act('gpx');await upload('bad.gpx',wrong);await ok();assert(await text('#error'));await close()
 }
 await act('gpx');await upload('valid.gpx',file);await ok()
 await has('form','0,445 km');await has('form','2 Lücke');await has('form','1 verworfen')
 assert.equal(await val('end'),'1004,445');await fill('from','GPX Start');await fill('to','GPX Ende')
 await fill('end','1004,450');await ok();await has('#error','Grund')
 await fill('reason','Lücke korrigiert');await ok();await has('main','0,45 km')
 assert.equal((await snapshot()).trips.at(-1).track.distance,445)
 await act('month:1');await act('resetfilters')
 console.log('GPX mit Segment, Sprung, Lücke und Korrektur OK')
}
async function activate(auto=false){
 await act('gps');await has('#heading','Standort')
 if(auto)await click(field('auto'))
 await ok()
}
async function discard(){
 await click('[data-do^="discard:"]');await ok()
}
async function nativeGPS(){
 await ctx.setGeolocation({latitude:0,longitude:0,accuracy:4})
 await ctx.grantPermissions(['geolocation'])
 await page.evaluate(()=>{
  window.geoevents=[]
  const geo=navigator.geolocation,w=geo.watchPosition.bind(geo)
  geo.watchPosition=(ok,err,opt)=>w(p=>{geoevents.push('Punkt');ok(p)},e=>{geoevents.push(e.code);err(e)},opt)
 })
 await activate()

 await page.waitForFunction(()=>live?.r?.track.points.length===1)
 await page.waitForTimeout(1000)
 if(engine==='chromium'){
  const cdp=await ctx.newCDPSession(page)
  await cdp.send('Emulation.setGeolocationOverride',{latitude:0,longitude:0.00015,accuracy:4,speed:14})
 }else await ctx.setGeolocation({latitude:0,longitude:0.00015,accuracy:4})
 await page.waitForFunction(()=>live?.r?.track.points.length===2)
 const observed=await page.evaluate(()=>({events:geoevents,track:live.r.track}))
 console.log('Native emulierte Messung',JSON.stringify(observed))
 await act('stop');await page.waitForTimeout(240)
 if(observed.events.includes(2)){
  assert.equal(observed.track.distance,0);assert.equal(observed.track.lost,1);await has('#toast','Keine Fahrt')
 }else{await has('form','0,017 km');await discard()}
 console.log('Native watchPosition mit emulierten Browserkoordinaten OK')
 if(engine==='chromium'){
  const cdp=await ctx.newCDPSession(page)
  await cdp.send('Browser.setPermission',{permission:{name:'geolocation'},setting:'denied',origin:new URL(origin).origin,browserContextId:(await cdp.send('Target.getTargetInfo')).targetInfo.browserContextId})
  await activate();await has('#toast','abgelehnt');assert.equal(await page.evaluate(()=>live),null);await cdp.detach()
  console.log('Native Browserablehnung OK')
 }
}


async function fakeGPS(){
 await page.evaluate(()=>{
  let token=0,time=Date.now(),current
  Date.now=()=>time
  Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
   watchPosition(fn,err){current=++token;window.fix=(lon,sec,accuracy=4,speed=9,lat=0)=>{time+=sec*1000;fn({coords:{latitude:lat,longitude:lon,speed,accuracy},timestamp:time})};window.fault=code=>err({code});return current},
   clearWatch(n){if(n===current)window.stops++}
  }})
  window.stops=0
 })
 assert.equal(await page.evaluate(()=>typeof window.fix),'undefined')
 await activate();await page.evaluate(()=>fault(1));await has('#toast','abgelehnt')
 await activate();await act('stop');await has('#toast','Keine Fahrt')
 await size(390,844);await activate(true)
 await page.evaluate(()=>{fix(0,1);fix(.0006,8);fix(.001,5,4,8,.0002)})
 await has('#state','zeichnet auf')
 await page.evaluate(()=>{fix(50,1);fix(.002,1,80);fix(.0012,1,4,105);fix(.0013,-4);fix(.0014,6,4,10,.00065);fix(.002,10,5,8,.00065);fix(.0023,6,4,7,.001)})
 assert.equal(await page.evaluate(()=>live.r.track.filtered),4)
 if(mode==='file'&&engine==='chromium')await capture('Aufzeichnung')
 await page.evaluate(()=>{for(let i=0;i<5;i++)fix(.0023,30,4,0,.001)})
 await has('#signal','Stillstand');assert.equal(await page.evaluate(()=>live.count),0)
 await page.evaluate(()=>{fix(.003,10);fix(.004,10)})
 const before=await page.evaluate(()=>live.r.track.distance)
 await page.evaluate(()=>fix(.05,85));assert.equal(await page.evaluate(()=>live.r.track.distance),before)
 await page.evaluate(()=>{fix(.051,10);fault(2);fix(.08,10);fix(.081,10)})
 await act('pause');await has('#state','pausiert')
 const paused=await page.evaluate(()=>live.r.track.distance)
 await page.evaluate(()=>fix(.082,10));assert.equal(await page.evaluate(()=>live.r.track.distance),paused)
 await act('pause');await page.evaluate(()=>fix(.2,20))
 assert.equal(await page.evaluate(()=>live.r.track.distance),paused)
 await page.evaluate(()=>{fix(.201,10);for(let i=0;i<9;i++)fix(.201,30,4,0)})
 await has('#state','wartet');assert.equal(await page.evaluate(()=>live.count),1)
 await page.evaluate(()=>{fix(.204,5);fix(.205,10);fix(.206,10)})
 await act('stop');await page.waitForFunction(()=>live===null)
 const two=(await snapshot()).queue
 assert.equal(two.length,2);assert.equal(two[0].track.lost,3);assert.equal(two[0].track.pauses,1);assert.equal(two[1].track.distance,222)
 assert.equal(two[1].start,two[0].start+two[0].track.distance)
 await click('[data-do^="review:"]');await discard()
 await click('[data-do^="review:"]');await discard()
 await activate()
 await page.evaluate(async()=>{fix(0,1);fix(.001,10);fix(.002,10);await writes})
 await page.close({runBeforeUnload:false});page=await open()
 await has('main','Offene Aufzeichnungen')
 assert.equal(await page.evaluate(()=>live),null)
 const q=(await snapshot()).queue[0]
 assert.equal(q.track.distance,222);assert.equal(q.track.points.length,3)
 await click('[data-do^="review:"]');await fill('from','GPS_A');await fill('to','GPS_B');await ok()
 assert.equal((await snapshot()).trips.at(-1).track.distance,222);assert.equal((await snapshot()).trips.at(-1).source,'GPS')
 console.log('Simulierte Automatik, Stau, Halt, Pause, Ausreißer, Funkloch, Ablehnung, Tabverlust OK')
}
async function rest(){
 await tabs();await gpx()
 if(mode==='http')await nativeGPS()
 await fakeGPS();await more()
}


async function more(){
 await act('settings');await select('theme','dunkel');await close();await page.reload();await ready()
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dunkel')
 await act('settings');await select('theme','system');await close()
 await size(320,620)
 await act('nav:car');await act('newcar');await fill('name','Entfernen');await fill('base','0');await ok()
 await page.locator('[data-do^="editcar:"]').last().click();await click('[data-do^="deletecars:"]');await ok()
 assert.equal((await snapshot()).cars.length,2)
 await act('newperson');await fill('name','Entfernen');await ok()
 await page.locator('[data-do^="editperson:"]').last().click();await click('[data-do^="deletepeople:"]');await ok()
 assert.equal((await snapshot()).people.length,2)
 await act('nav:report');await act('period');await fill('from','2099-12-01');await fill('to','2000-05-01');await ok();await has('#error','Zeitraum')
 await close();await act('out');await select('person',{label:'Person 1'});await ok();await has('form','Teamdatei');await close()
 await act('nav:book');await act('settings')
 const backup=await download(()=>act('backup'),'route.json');const input=JSON.parse(backup)
 input.data.trips.at(-1).track.distance=999
 await act('restore');await upload('corrupt.json',JSON.stringify(input));await ok();await has('#error','ungültig');await close()
 await act('settings');await act('restore');await upload('route.json',backup);await ok();await ok()
 assert.equal((await snapshot()).trips.at(-1).track.distance,222)
 await act('add');await elem(field('from')).focus();await page.keyboard.press('Tab')
 assert(await page.evaluate(()=>document.activeElement.name==='to'&&document.activeElement.matches(':focus-visible')&&getComputedStyle(document.activeElement).outlineStyle==='solid'))
 await page.keyboard.press('Escape');await elem('dialog').waitFor({state:'hidden'})
 if(mode==='http'){
  const original=page
  const touch=await browser.newContext({hasTouch:true,viewport:{width:390,height:660},locale:'de-DE'})
  await touch.addInitScript(()=>{
   Object.defineProperty(globalThis,'indexedDB',{get(){throw Error('kein Speicher')}})
   Object.defineProperty(navigator,'geolocation',{value:null})
   // Only the fallback test uses a mock. tests/webmcp.cjs exercises the native API.
   Object.defineProperty(document,'modelContext',{value:undefined})
   Object.defineProperty(window,'toolManager',{value:{registerTool:async(t,{signal})=>{window.tool=t;signal.addEventListener('abort',()=>{window.tool=null})}}})
  })
  page=await open(touch)
  assert.equal(await page.evaluate(()=>storageMode),'localStorage')
  await elem(css('switch')).tap();await page.waitForFunction(()=>data.cars.length===2);await elem(css('gps')).tap();await has('form','nicht verfügbar');await close()
  await act('settings');await page.locator('summary').last().click();await act('agent');await page.waitForTimeout(100)
  assert.equal(await page.evaluate(async()=>(await window.tool.execute({meter:1000,milliEuroJeKm:305})).cent),31)
  await act('agent');assert.equal(await page.evaluate(()=>window.tool),null)
  await close();await touch.close();page=original
 }
 console.log('Löschen, Tastatur, Zeitraum, Routen-Reimport und Grenzfälle OK')
}
