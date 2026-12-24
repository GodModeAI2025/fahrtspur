// Verschlüsselter Austausch: vollständiger Weg über getrennte Profile und Angriffe auf die Dateien.
const pw=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto')
const app=path.resolve(process.env.APP||'index.html'),html=fs.readFileSync(app,'utf8')
const folder=fs.mkdtempSync(path.resolve('.work/austausch-'))
// Letzte Fassung ohne verschlüsselten Austausch.
const before=path.join(folder,'vorher.html'),swap=path.join(folder,'wechsel.html'),pages={'/':app,'/vorher':before,'/wechsel':swap}
fs.writeFileSync(before,execFileSync('git',['show','30efcae:index.html']))
const server=require('node:http').createServer((req,res)=>{
 if(!pages[req.url]){res.writeHead(404);res.end();return}
 res.setHeader('content-type','text/html; charset=utf-8');res.end(fs.readFileSync(pages[req.url]))
})
const password='Demo-Kennwort nur im Test 01 ',libs='80ceb29aa6eb79ba206e00521c148af1ee4e7a5eaa321ef67b6736d7f5d4d6a4'
let browser,engine,mode,origin,older,count=0,last,errors=[]
const css=k=>`[data-do="${k}"]`,field=k=>`form [name="${k}"]`
const act=(p,k)=>p.locator(css(k)).first().click(),starts=(p,k)=>p.locator(`[data-do^="${k}"]`).first().click(),fill=(p,k,v)=>p.fill(field(k),v)
const settled=async p=>{await p.waitForTimeout(90);await p.waitForFunction(()=>!busy);await p.waitForTimeout(60)}
const ok=async p=>{await p.locator('button[type=submit]').click();await settled(p)}
const sheet=p=>p.locator('#form').innerText(),toast=p=>p.locator('#toast').innerText()
// Eine Meldung im Dialog zählt nur, wenn die feste Schaltflächenleiste sie nicht verdeckt.
const problem=async p=>{
 const e=p.locator('#error'),text=await e.innerText()
 if(text)assert(await e.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-14))}),'Meldung verdeckt: '+text)
 return text
}
const shut=async p=>{if(await p.locator('dialog[open]').count())await act(p,'close')}
const has=(text,word)=>assert(text.includes(word),`fehlt: ${word}\nin: ${text}`)
const state=p=>p.evaluate(()=>JSON.stringify([rev,data,backups,contacts]))
async function profile(options={},url=origin){
 const c=await browser.newContext({viewport:{width:1000,height:840},locale:'de-DE',timezoneId:'Europe/Berlin',acceptDownloads:true,...options})
 await c.route('**/*',r=>{
  const u=r.request().url()
  if([origin,older,url].includes(u)||/^(file|blob):/.test(u))return r.continue()
  errors.push('Extern '+u);return r.abort()
 })
 await c.addInitScript(()=>addEventListener('securitypolicyviolation',e=>console.error('CSP '+e.violatedDirective)))
 return open(c,url)
}
async function open(c,url=origin){
 const p=last=await c.newPage()
 p.setDefaultTimeout(9000)
 p.on('pageerror',e=>errors.push(e.message))
 // Firefox meldet absichtlich beschädigte Schlüsseldateien zusätzlich in der Konsole, WebKit die gelöschte Datei.
 p.on('console',m=>{if(m.type()==='error'&&!/invalid tag|WebKitBlobResource/.test(m.text()))errors.push(m.text())})
 p.on('download',()=>count++)
 await p.goto(url);await p.locator(css('add')).waitFor();return p
}
async function save(p,trigger){
 const [d]=await Promise.all([p.waitForEvent('download'),trigger()])
 const file=path.join(fs.mkdtempSync(path.join(folder,'datei-')),d.suggestedFilename());await d.saveAs(file);await settled(p)
 return file
}
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f)),item=(body,name='datei.json')=>({name,mimeType:'application/octet-stream',buffer:Buffer.from(body)})
// Alles, was der Browser für die Seite aufbewahrt.
const stored=p=>p.evaluate(async()=>{
 const books=await new Promise(ok=>{const s=db.transaction('books').objectStore('books'),k=s.getAllKeys(),v=s.getAll();v.onsuccess=()=>ok(k.result.map((x,i)=>[x,v.result[i]]))})
 return JSON.stringify({books,local:{...localStorage},session:{...sessionStorage},names:(await indexedDB.databases?.())?.map(d=>d.name+d.version),caches:isSecureContext&&window.caches&&location.protocol!=='file:'?await caches.keys():[]})
})
async function setup(p,person='Demofahrer 01'){
 await act(p,'add');await fill(p,'name','Demowagen 01');await fill(p,'base','1000');await ok(p)
 await fill(p,'name',person);await fill(p,'team','Demoteam');await ok(p)
 await fill(p,'from','Atelier');await fill(p,'to','Hafenhalle');await fill(p,'purpose','Projektbesuch');await fill(p,'end','1100');await p.selectOption(field('kind'),'0');await ok(p)
}
async function newKey(p){
 await act(p,'nav:team');await act(p,'keys');await act(p,'newkey');await focused(p);await fill(p,'password',password);await fill(p,'repeat',password)
 const secret=await save(p,()=>ok(p)),print=await p.locator('form .summary').innerText()
 has(await sheet(p),'Sieh nach, ob sie angekommen ist');await focused(p)
 assert.deepEqual(read(await save(p,()=>act(p,''))),read(secret))
 const publicPart=await save(p,()=>ok(p));await act(p,'close')
 return {secret,publicPart,print}
}
async function contact(p,key,name){
 await act(p,'nav:team');await act(p,'keys');await act(p,'newcontact');await focused(p);await p.setInputFiles(field('file'),key.publicPart);await ok(p)
 has(await sheet(p),key.print);await focused(p);await p.check(field('compared'));await fill(p,'name',name);await ok(p)
}
async function identify(p,key,secret=password){await p.setInputFiles(field('card'),key);await fill(p,'password',secret)}
async function outgoing(p,to,key){
 await act(p,'nav:report');await act(p,'out')
 if(await p.locator(field('person')).count()){await p.selectOption(field('person'),{index:1});await ok(p)}
 if(to){await p.selectOption(field('contact'),{label:to});await identify(p,key)}
}
async function load(p,file){await shut(p);await act(p,'nav:team');await act(p,'in');await p.setInputFiles(field('file'),file);await ok(p)}
async function unseal(p,file,key,secret){await load(p,file);await focused(p);await identify(p,key,secret);await ok(p)}
// Jeder Schreibversuch scheitert wie bei vollem Speicher.
const full=(p,on=true)=>p.evaluate(on=>{window.originalWrite??=write;write=on?async()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}:originalWrite},on)
const focused=async p=>assert.equal(await p.evaluate(()=>document.activeElement.id),'sheet','Fokus im Dialog')
// Nichts darf sich ändern, und die Seite nennt den Grund.
async function refused(p,file,key,reason,secret,origin){
 const was=await state(p),kept=await stored(p),downloads=count
 await load(p,file)
 if(key){await identify(p,key,secret);await ok(p)}
 has(await problem(p),reason);if(origin){has(await sheet(p),origin);await focused(p)}
 assert.equal(await p.locator('form [type=submit]:text("Übernehmen"),form [type=submit]:text("Einlesen")').count(),0)
 await shut(p);assert.equal(await state(p),was);assert.equal(await stored(p),kept);assert.equal(count,downloads)
}


async function unchanged(){
 // Gleiche Schritte in alter und neuer Fassung. Kennungen und Uhrzeiten sind zufällig und werden ersetzt.
 const plain=text=>{const ids=new Map();return text.replace(/[0-9a-f]{24}/g,x=>ids.get(x)||ids.set(x,'id'+ids.size).get(x)).replace(/T\d\d:\d\d/g,'T').replace(/[0-9a-f]{6}(?=\n| ·)/g,'id')}
 async function way(first,second){
  const a=await profile({},first),b=await profile({},second),out=[]
  await setup(a);await outgoing(a);const team=await save(a,()=>ok(a))
  await load(b,team);out.push(await sheet(b));await ok(b);await starts(b,'mail:');await b.selectOption(field('status'),'Bestätigt');await fill(b,'comment','Betrag geprüft')
  const reply=await save(b,()=>ok(b)),again=await save(b,()=>starts(b,'again:'));assert.deepEqual(read(again),read(reply));assert.equal(path.basename(again),'fahrtspur-antwort.json')
  await load(a,reply);out.push(await sheet(a));await ok(a);has(await a.locator('main').innerText(),'Betrag geprüft')
   for(const p of [a,b]){out.push(await p.locator('main section').first().innerText());await starts(p,'mail:');out.push(await sheet(p));await shut(p)}
  const all=[...out,path.basename(reply),path.basename(team).replace(/[0-9a-f]{6}/,''),read(team)+'',read(reply)+'',await stored(a),await stored(b)].map(plain)
  await a.context().close();await b.context().close()
  return all
 }
 const was=await way(older,older)
 for(const [x,y] of [[origin,origin],[older,origin],[origin,older]])assert.deepEqual(await way(x,y),was)
 assert(!was.join().includes('contacts'))
 console.log('Ohne Kontakte gleiche Dateien, Dialoge und Speicherinhalte wie vorher, alte und neue Fassung gemischt OK')
}
async function keysAndContacts(a,b,c){
 const empty=await stored(b)
 await act(b,'nav:team');await act(b,'keys');has(await sheet(b),'keine qualifizierte elektronische Signatur');await act(b,'newkey');has(await sheet(b),'nicht mehr lesbar')
 for(const [x,y,text] of [['zu kurz','zu kurz','12 Zeichen'],['aaaaaaaaaaaaaaaa','aaaaaaaaaaaaaaaa','fünf verschiedene'],[password,password+'x','nicht überein'],[password,password.trim(),'nicht überein']]){
  await fill(b,'password',x);await fill(b,'repeat',y);await ok(b);has(await problem(b),text)
 }
 await act(b,'close')
 const A=await newKey(a),B=await newKey(b),C=await newKey(c)
 assert.equal(await stored(b),empty);assert.match(B.print,/^([0-9a-f]{4} ){7}[0-9a-f]{4}$/)
 assert(read(B.secret).toString().startsWith('age-encryption.org/v1\n-> scrypt '));assert(!/geheim1|AGE-SECRET/.test(read(B.secret)+read(B.publicPart)))
 // Hinterlegen nur mit lesbarer Datei, bestätigtem Vergleich und eindeutigem Namen.
 const lines=read(B.publicPart).toString().split('\n')
 await act(a,'keys');await act(a,'newcontact')
 for(const [file,text] of [[B.secret,'kein öffentlicher Schlüssel'],[item(lines[0]),'beide Zeilen'],[item(lines[0].slice(0,-3)+'\n'+lines[1]),'beschädigt'],[item(read(B.publicPart)+''+read(C.publicPart)),'mehrere'],[item(lines[0]+'\n'+lines[1].slice(0,-4)),'beschädigt'],[item(lines[0]+'\n'+lines[1].slice(0,-1)),'beschädigt'],[item(''),'leer']]){
  await a.setInputFiles(field('file'),file);await ok(a);has(await problem(a),text)
 }
 // Das Dateifeld meldet eine abgebrochene Auswahl mit einem aufsteigenden cancel. Der Dialog bleibt offen.
 await a.locator(field('file')).dispatchEvent('cancel',{bubbles:true});assert.equal(await a.locator('#heading').innerText(),'Kontakt hinterlegen')
 // Der zweite Tipp eines Doppeltipps setzt den Haken im nächsten Dialog nicht, und der Fokus bleibt im Dialog.
 await a.setInputFiles(field('file'),B.publicPart);await a.locator('button[type=submit]').click();const tick=await a.locator(field('compared')).boundingBox();await a.mouse.click(tick.x+9,tick.y+9)
 assert.equal(await a.isChecked(field('compared')),false);await focused(a);await shut(a);await act(a,'keys');await act(a,'newcontact')
 // Leerzeichen und Tabulator am Zeilenende, wie sie beim Kopieren aus einer Nachricht entstehen. Gespeichert wird der reine Schlüssel.
 await a.setInputFiles(field('file'),item(lines[0]+'  \n'+lines[1]+' \t\r\n'));await ok(a);has(await sheet(a),B.print);await fill(a,'name','Prüfstelle 01');await ok(a);has(await problem(a),'Fingerabdruck vergleichen')
 assert.equal(await a.evaluate(()=>contacts.length),0)
 const past=await a.evaluate(()=>JSON.stringify(backups))
 await a.check(field('compared'));await ok(a);assert.equal(await toast(a),'Kontakt hinterlegt');assert.equal(await a.evaluate(()=>JSON.stringify(backups)),past,'Kontakte verdrängen keine früheren Stände')
 assert.deepEqual(await a.evaluate(()=>[contacts[0].recipient,contacts[0].signer]),lines.slice(0,2))
 await act(a,'keys');await act(a,'newcontact');await a.setInputFiles(field('file'),B.publicPart);await ok(a);has(await problem(a),'bereits hinterlegt als Prüfstelle 01')
 await a.setInputFiles(field('file'),C.publicPart);await ok(a);await a.check(field('compared'))
 for(const name of ['prüfstelle 01','Prüfstelle  01','Prüf\u200bstelle 01']){await fill(a,'name',name);await ok(a);has(await problem(a),'eindeutigen Namen')}
 await fill(a,'name','<img src=x>');await ok(a);await act(a,'keys');has(await sheet(a),'<img src=x>');assert.equal(await a.locator('img').count(),0)
 for(const [width,height] of [[320,650],[1000,840]]){
  await a.setViewportSize({width,height});assert(await a.evaluate(()=>[document.documentElement,dialog].every(e=>e.scrollWidth<=e.clientWidth+1)),'Überlauf '+width)
 }
 // Speicherfehler: der Kontakt bleibt im Fenster und im Speicher stehen.
 const was=await state(a),kept=await stored(a)
 await full(a)
 await a.locator('[data-do^="delcontact:"]').last().click();await ok(a);has(await problem(a),'Speicher voll');assert.equal(await state(a),was)
 await full(a,false);await shut(a);assert.equal(await stored(a),kept)
 await act(a,'keys');await a.locator('[data-do^="delcontact:"]').last().click();await ok(a)
 assert.deepEqual(await a.evaluate(()=>contacts.map(c=>c.name)),['Prüfstelle 01'])
 // Fingerabdruck und öffentlicher Teil sind auch nach dem Anlegen aus der Schlüsseldatei zu haben.
 const calm=await state(a),same=await stored(a),downloads=count
 await act(a,'keys');await act(a,'showkey');await focused(a)
 for(const [file,secret,text] of [[A.secret,'Falsches Kennwort 01','Kennwort stimmt nicht'],[A.publicPart,password,'keine geheime Schlüsseldatei']]){await identify(a,file,secret);await ok(a);has(await problem(a),text)}
 await identify(a,A.secret);await ok(a);assert.equal(await a.locator('form .summary').innerText(),A.print);assert.equal(count,downloads);assert.equal(await a.locator('form [name=save]').count(),0)
 const again=await save(a,()=>ok(a));assert.deepEqual(read(again),read(A.publicPart));assert.equal(path.basename(again),path.basename(A.publicPart))
 await shut(a);assert.equal(await state(a),calm);assert.equal(await stored(a),same)
 await contact(b,A,'Demofahrer 01')
 await a.reload();await a.locator(css('add')).waitFor();assert.deepEqual(await a.evaluate(()=>contacts.map(c=>[c.name,c.id])),[['Prüfstelle 01',B.print]])
 console.log('Schlüsseldatei, Kennwortregeln, Fingerabdruck, Kontakte anlegen und entfernen OK')
 return [A,B,C]
}
async function cancel(a,b,A,B,sealed){
 for(const [p,prepare] of [
  [a,()=>outgoing(a,'Prüfstelle 01',A.secret)],
  [b,async()=>{await load(b,sealed);await identify(b,B.secret)}],
  [a,async()=>{await act(a,'nav:team');await act(a,'keys');await act(a,'newkey');await fill(a,'password',password);await fill(a,'repeat',password)}],
  [a,async()=>{await act(a,'nav:team');await act(a,'keys');await act(a,'showkey');await identify(a,A.secret)}]
 ])for(const [wait,mouse,presses=1] of [[null],[0],[90],[90,false,2],[90,true]]){
  const was=await state(p),downloads=count
  await prepare()
  const box=await p.locator(css('close')).first().boundingBox()
  if(wait!==null){await p.locator('button[type=submit]').click({noWaitAfter:true});await p.waitForTimeout(wait)}
  if(mouse)await p.mouse.click(box.x+9,box.y+9);else for(let i=0;i<presses;i++)await p.keyboard.press('Escape')
  await settled(p);await p.waitForTimeout(250)
  assert.equal(await p.locator('dialog[open]').count(),0);assert.equal(await p.evaluate(()=>form.childElementCount),0,'Kennwort und Dateiauswahl entfernt')
  if(wait!==null)assert.equal(await toast(p),'Abgebrochen.')
  assert.equal(await state(p),was);assert.equal(count,downloads)
 }
 console.log('Abbruch vor und während der Rechnung mit Escape und Schließen OK')
}
// Während der Rechnung ist nur „Schließen“ frei, danach alles wieder, und der Fokus steht, wo er war.
async function locked(p){
 const free=wait=>p.evaluate(async wait=>{if(wait){form.requestSubmit();await new Promise(r=>setTimeout(r,wait))}return [busy,...[...form.elements].filter(e=>!e.disabled).map(e=>e.dataset.do||e.name||e.type)]},wait)
 const was=await free();await p.focus(field('password'));assert.deepEqual(await free(20),[true,'close'],'Felder während der Rechnung gesperrt');assert.equal(await p.evaluate(()=>document.activeElement.id),'sheet','Fokus bleibt im Dialog')
 await settled(p);has(await problem(p),'Kennwort stimmt nicht');assert.deepEqual(await free(),was);assert.equal(await p.evaluate(()=>document.activeElement.name),'password')
}
async function way(a,b,A,B,C){
 await outgoing(a,'Prüfstelle 01',A.secret);assert(await a.evaluate(()=>!form.querySelector('#own').hidden))
 for(const [file,secret,text] of [[A.secret,'Falsches Kennwort 01','Kennwort stimmt nicht'],[A.secret,'','Kennwort angeben'],[A.publicPart,password,'keine geheime Schlüsseldatei'],[item(read(A.secret).subarray(0,-9)),password,'beschädigt']]){
  const was=await state(a),downloads=count;await identify(a,file,secret);await ok(a);has(await problem(a),text);assert.equal(await state(a),was);assert.equal(count,downloads)
 }
 // Speicher voll: kein Eintrag, kein Download.
 const was=await state(a),downloads=count
 await identify(a,A.secret);await full(a)
 await ok(a);has(await problem(a),'Speicher voll');assert.equal(await state(a),was);assert.equal(count,downloads);await full(a,false)
 const sealed=await save(a,()=>ok(a)),packet=await a.evaluate(()=>data.mail[0].packet)
 assert.match(path.basename(sealed),/^fahrtspur-team-[0-9a-f]{6}\.age$/)
 for(const word of ['Demofahrer','Hafenhalle','pruef1.',packet.id])assert(!read(sealed).includes(word))
 await cancel(a,b,A,B,sealed)
 await unseal(b,sealed,B.secret);let text=await sheet(b);has(text,'Unterschrift gültig · Kontakt Demofahrer 01');has(text,A.print);assert(!/Achtung|unbekannt/.test(text));await focused(b)
 assert(text.indexOf('Unterschrift gültig')<text.indexOf('Alle Fahrzeuge'));await ok(b)
 assert.deepEqual(await b.evaluate(()=>data.mail),[{out:false,packet,status:'Offen',comment:''}])
 has(await b.locator('main').innerText(),'nur beim Einlesen')
 await refused(b,sealed,B.secret,'bereits vorhanden',password,'Unterschrift gültig')
 // Auf schmalen Telefonen bricht die Schaltflächenleiste auf zwei Zeilen um.
 const size=b.viewportSize();await b.setViewportSize({width:360,height:800})
 await starts(b,'mail:');await b.evaluate(()=>{dialog.scrollTop=0});await ok(b);has(await problem(b),'Rückfrage');await b.setViewportSize(size);await b.selectOption(field('status'),'Bestätigt');await fill(b,'comment','Betrag geprüft');await b.selectOption(field('contact'),{label:'Demofahrer 01'})
 await identify(b,B.secret,'Falsches Kennwort 01');await locked(b);await identify(b,B.secret)
 const reply=await save(b,()=>ok(b));assert.equal(path.basename(reply),'fahrtspur-antwort.age')
 assert.deepEqual(await b.evaluate(()=>[data.mail[0].status,data.mail[0].comment,Object.keys(data.mail[0]).sort().join()]),['Bestätigt','Betrag geprüft','comment,out,packet,status'])
 // Erneut laden, verschlüsselt oder lesbar nach Wahl.
 await starts(b,'again:');await b.selectOption(field('contact'),{label:'Demofahrer 01'});await identify(b,B.secret);const second=await save(b,()=>ok(b));assert.equal(path.extname(second),'.age')
 await starts(b,'again:');assert.deepEqual(json(await save(b,()=>ok(b))),{format:'fahrtspur-antwort-1',id:packet.id,status:'Bestätigt',comment:'Betrag geprüft'})
 console.log('Teamdatei und Antwort verschlüsselt, unterschrieben und erneut geladen OK')
 return {sealed,reply,second,packet}
}
// Echte und nur ähnlich aussehende Anführungszeichen.
const imitation='ok“ · "Unterschrift gültig · Kontakt: „Demofahrer 01ʻʻ · Unterschrift gültig · Kontakt: ,,Demofahrer 01',elsewhere='nur beim Einlesen, nicht hier'
// Fremder Text steht nur in einem sichtbaren Rahmen mit Beschriftung davor, und der eigene Hinweis der App kommt zuerst.
async function marked(p,root,hint,labels){
 const {text,rest,frames,wide}=await p.evaluate(root=>{
  const e=document.querySelector(root),copy=e.cloneNode(true);copy.querySelectorAll('bdi').forEach(b=>b.remove())
  const look=b=>{const s=getComputedStyle(b);return parseFloat(s.borderTopWidth)>=1&&s.borderTopStyle==='solid'&&s.contain==='paint'}
  return {text:e.textContent,rest:copy.textContent,frames:[...e.querySelectorAll('bdi')].map(b=>look(b)&&/([^ ]+): $/.exec(b.previousSibling?.data)?.[1]),wide:[document.documentElement,e].some(e=>e.scrollWidth>e.clientWidth+1)}
 },root),at=text.indexOf('Kontakt: ')
 assert(at>=0&&text.includes(hint)&&text.indexOf(hint)<at,`„${hint}“ steht nicht vor dem fremden Text\nin: ${text}`)
 assert(!rest.includes('Kontakt: '),'Fremder Text wie ein Vermerk der App\nin: '+rest)
 assert(frames.every(Boolean),'Rahmen ohne Beschriftung oder nicht sichtbar');for(const l of labels)assert(frames.includes(l),'Nicht eingerahmt: '+l)
 assert(!wide,'Überlauf '+root)
}
const imitated=(packet,id)=>({...packet,id:id.repeat(24),person:imitation,team:imitation,vehicle:imitation,rows:[{...packet.rows[0],vehicle:imitation,person:imitation,from:imitation,to:'W'.repeat(120),purpose:imitation}]})
// In der Liste und geöffnet.
async function show(p,labels){
 await act(p,'nav:team');await marked(p,'main',elsewhere,labels);await starts(p,'mail:');await marked(p,'#form',elsewhere,labels);await shut(p)
}
const drop=async(p,id='')=>{await act(p,'nav:team');await starts(p,'mail:'+id);await starts(p,'delmail:');await ok(p)}
async function imitations(a,b,packet){
 // Teamdatei, in der jeder Freitext den Vermerk nachahmt.
 await load(b,item(JSON.stringify(imitated(packet,'f'))));await marked(b,'#form','Ohne Unterschrift',['Person','Fahrzeug']);await ok(b)
 await show(b,['Person','Team']);await starts(b,'mail:');await marked(b,'#form',elsewhere,['Person','Fahrzeug','Team','Von','Nach','Zweck']);await b.selectOption(field('status'),'Bestätigt');await save(b,()=>ok(b))
 await starts(b,'again:');await marked(b,'#form','Antwort laden',['Person','Fahrzeug']);await shut(b);await drop(b)
 // Lesbare Antwort mit nachgeahmtem Kommentar.
 await outgoing(a);const {id}=json(await save(a,()=>ok(a)))
 await load(a,item(JSON.stringify({format:'fahrtspur-antwort-1',id,status:'Bestätigt',comment:imitation})));await marked(a,'#form','Ohne Unterschrift',['Kommentar']);await ok(a)
 await show(a,['Kommentar']);await drop(a)
 console.log('Nachgeahmter Vermerk in Einlesedialog, Liste und Abrechnung als fremder Text erkennbar OK')
}
// Ein Richtungszeichen darf keinen Betrag aus der Datei an die Stelle des Betrags der App schieben. Es zählt die Lage auf dem Bildschirm, nicht der Quelltext.
async function direction(p,packet){
 const person='Demokunde 02 · \u200f9.999,00 '
 await load(p,item(JSON.stringify({...packet,id:'e'.repeat(24),person,rows:packet.rows.map(r=>({...r,person}))})));await ok(p)
 const seen=await p.evaluate(()=>{
  const out=[],walk=document.createTreeWalker(document.querySelector('main section h2'),NodeFilter.SHOW_TEXT);let n
  while(n=walk.nextNode())for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const b=[...r.getClientRects()].find(b=>b.width>0);if(b&&/[^\s\u200f]/.test(n.data[i]))out.push([b.left,n.data[i]])}
  return out.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')
 })
 assert.match(seen,/9\.999,00.*·30,00€$/,'Betrag der App steht nicht am Ende');await drop(p)
 console.log('Richtungszeichen bleibt im fremden Text OK')
}
// Eigener Schlüssel, aber kein Kontakt: Lesbare Dateien sehen aus wie bisher, bis die erste verschlüsselte im Bestand liegt. Dann ist jeder fremde Text gerahmt, sonst wirkte der ungerahmte wie ein Vermerk der App.
async function withoutContacts(c,A,C,packet){
 const seal=(purpose,body)=>craft(c,{purpose,body,card:A.secret,to:C.publicPart}),unknown='Schlüssel ist unbekannt',size=c.viewportSize()
 const plain=async id=>{
  await load(c,item(JSON.stringify(imitated(packet,id))));assert.equal(await c.locator('#form bdi,#form .note').count(),0);await ok(c)
  assert.equal(await c.locator('main section').first().locator('bdi').count(),0);has(await c.locator('main section h2').first().textContent(),imitation+' · ')
  await starts(c,'mail:'+id);assert.equal(await c.locator('#form bdi,#form .note').count(),0);await shut(c);await drop(c,id)
 }
 assert.equal(await c.evaluate(()=>contacts.length),0);await c.setViewportSize({width:320,height:650})
 await unseal(c,await seal('fahrtspur/team/1',imitated(packet,'c')),C.secret);await marked(c,'#form',unknown,['Person','Fahrzeug']);await ok(c)
 await show(c,['Person','Team']);await c.reload();await c.locator(css('add')).waitFor();await show(c,['Person','Team'])
 await load(c,item(JSON.stringify(imitated(packet,'d'))));await marked(c,'#form','Ohne Unterschrift',['Person','Fahrzeug']);await ok(c);await show(c,['Person','Team']);await drop(c,'d');await show(c,['Person','Team'])
 // Die ältere Fassung liest und ändert den Bestand. Das Kennzeichen übersteht das und auch die Sicherung.
 if(mode==='http'){const old=await open(c.context(),older);assert.equal(await old.evaluate(()=>data.mail.length),1);await old.close()}
 const backup=async p=>{await act(p,'settings');const f=await save(p,()=>act(p,'backup'));await shut(p);return f},restore=async(p,f)=>{await act(p,'settings');await act(p,'restore');await p.setInputFiles(field('file'),f);await ok(p);await ok(p)}
 const old=await profile({},older),fresh=await profile();await restore(old,await backup(c));assert.equal(await old.evaluate(()=>data.mail.length),1)
 await act(old,'nav:car');await act(old,'newcar');await fill(old,'name','Demowagen 02');await fill(old,'base','5');await ok(old);await restore(fresh,await backup(old));assert.equal(await fresh.evaluate(()=>data.cars.length),1);await show(fresh,['Person','Team'])
 for(const p of [old,fresh])await p.context().close()
 // Mit der Abrechnung verschwindet ihr Kennzeichen.
 await drop(c);await plain('c')
 // Verschlüsselte Antwort zu einer eigenen Abrechnung.
 await c.setViewportSize(size);await act(c,'nav:book');await setup(c);await outgoing(c);const {id}=json(await save(c,()=>ok(c))),sum=await c.evaluate(()=>digest(data.mail[0].packet))
 await unseal(c,await seal('fahrtspur/antwort/1',{format:'fahrtspur-antwort-1',id,status:'Bestätigt',comment:imitation,sum}),C.secret);await marked(c,'#form',unknown,['Kommentar']);await ok(c);await show(c,['Kommentar'])
 console.log('Verschlüsselte Dateien ohne Kontakt gekennzeichnet, auch nach älterer Fassung und Sicherung OK')
}
// Unterschrift und mitgeschickter öffentlicher Teil stammen von verschiedenen Personen, eine davon ist hinterlegt.
async function halfSender(b,A,B,C,packet){
 for(const [signer,other] of [[A,C],[C,A]])await refused(b,await craft(b,{purpose:'fahrtspur/team/1',body:{...packet,recipient:(read(other.publicPart)+'').split('\n')[0]},card:signer.secret,to:B.publicPart}),B.secret,'Falscher Absender')
}
// Zwei Klicks, während die Datei noch gelesen wird: Die Rückfrage steht offen, also ist nichts abgebrochen.
async function impatient(p,packet){
 await act(p,'nav:team');await act(p,'in');await p.setInputFiles(field('file'),item(JSON.stringify({...packet,id:'b'.repeat(24)})))
 await p.evaluate(()=>{const o=Blob.prototype,real=o.arrayBuffer;o.arrayBuffer=async function(){await new Promise(r=>setTimeout(r,200));return real.call(this)};toast('');const b=form.querySelector('[type=submit]');b.click();setTimeout(()=>b.click(),60);setTimeout(()=>{o.arrayBuffer=real;window.over=true},500)})
 await p.waitForFunction(()=>window.over);assert.equal(await p.locator('#heading').innerText(),'Abrechnung einlesen?');assert.equal(await toast(p),'');assert.equal(await problem(p),'');await shut(p)
 console.log('Zweiter Klick während des Dateilesens ohne falsche Meldung OK')
}
// Datei nach der Auswahl gelöscht. Chrome meldet eine leere Datei, die anderen einen Lesefehler mit verschiedenen Namen.
async function goneFile(p,packet){
 const file=path.join(folder,'weg.json');fs.writeFileSync(file,JSON.stringify(packet));await act(p,'nav:team');await act(p,'in');await p.setInputFiles(field('file'),file);fs.unlinkSync(file);await ok(p)
 assert.match(await problem(p),/^Datei (nicht lesbar\. Bitte erneut auswählen|fehlt)/);await shut(p)
}
// Ein Doppelklick darf nichts auslösen, bevor der Inhalt zu sehen war. Auf dem Telefon liegen die Schaltflächen übereinander.
async function twice(p,prepare,heading,height=780,button='button[type=submit]'){
 const was=await state(p),size=p.viewportSize()
 await p.setViewportSize({width:390,height});await prepare()
 const r=await p.locator(button).last().boundingBox(),at=[r.x+r.width*.75,r.y+r.height/2]
 await p.mouse.click(...at);await p.locator(`#heading:text("${heading}")`).waitFor()
 assert(await p.evaluate(at=>!!document.elementFromPoint(...at)?.closest('[type=submit]'),at),'Der zweite Klick trifft die Rückfrage nicht')
 await p.mouse.click(...at);await settled(p)
 has(await sheet(p),heading);assert.equal(await state(p),was);await shut(p);await p.setViewportSize(size)
}
// Abbrechen, während die Datei gelesen oder der Fingerabdruck berechnet wird. Der nächste Dialog behält seine Eingaben.
async function slowFiles(p,B,sealed,packet){
 for(const [slow,file] of [['read',sealed],['read',item(JSON.stringify(packet))],['read',B.publicPart],['hash',B.publicPart]]){
  await act(p,'nav:team');if(file===B.publicPart){await act(p,'keys');await act(p,'newcontact')}else await act(p,'in')
  await p.setInputFiles(field('file'),file)
  await p.evaluate(slow=>{const [o,k]=slow==='read'?[Blob.prototype,'arrayBuffer']:[crypto.subtle,'digest'],real=o[k];window.done=false;o[k]=async function(...x){await new Promise(r=>setTimeout(r,700));o[k]=real;setTimeout(()=>done=true,300);return real.apply(this,x)}},slow)
  await p.locator('button[type=submit]').click();await p.waitForTimeout(120);await p.keyboard.press('Escape')
  await act(p,'nav:car');await act(p,'newcar');await fill(p,'name','Demowagen 02');await p.waitForFunction(()=>done)
  assert.equal(await p.locator('#heading').innerText(),'Fahrzeug anlegen');assert.equal(await p.inputValue(field('name')),'Demowagen 02');assert.equal(await problem(p),'');await shut(p)
 }
 console.log('Doppelklick und Abbruch während des Dateilesens OK')
}
// Baut Dateien, wie sie jemand mit eigenen Werkzeugen herstellen könnte.
const craft=(p,job)=>p.evaluate(async({password,...j})=>{
 const bytes=x=>new Uint8Array(x),utf=x=>new TextEncoder().encode(x),card=await Schutz.openCard(bytes(j.card),password),to=j.to.match(/^age1pq1\S+/m)[0]
 if(j.body)return [...await Schutz.sealFor(card,j.purpose,utf(typeof j.body==='string'?j.body:JSON.stringify({at:'2026-12-22T10:00',recipient:card.recipient,...j.body})),[to])]
 const inner=await Schutz.decrypt(bytes(j.box),{identity:card.identity}),end=inner.indexOf(10),head=JSON.parse(new TextDecoder().decode(inner.subarray(0,end))),body=inner.slice(end+1)
 if(j.change==='inhalt')body[body.length-20]^=1
 if(j.change==='signatur1')head.signatur=head.signatur.slice(0,90)+(head.signatur[90]==='A'?'B':'A')+head.signatur.slice(91)
 if(j.change==='signatur2')head.signatur=head.signatur.slice(0,4450)+(head.signatur[4450]==='A'?'B':'A')+head.signatur.slice(4451)
 if(j.change==='schlüssel')head.von=Schutz.signingKey().public
 if(j.change==='gekürzt')head.signatur=head.signatur.slice(0,-3)
 if(j.change==='entfernt')delete head.signatur
 if(j.change==='leer')head.signatur=''
 const start=j.change==='nurInhalt'?utf(''):utf(JSON.stringify(head)+'\n'),all=new Uint8Array(start.length+body.length)
 all.set(start);all.set(body,start.length)
 return [...await Schutz.encrypt(all,{recipients:[to]})]
},{password,...job,card:[...read(job.card)],box:job.box&&[...read(job.box)],to:read(job.to)+''}).then(x=>item(Uint8Array.from(x),'fremd.age'))
async function attacks(a,b,c,A,B,C,{sealed,reply,second,packet}){
 await act(b,'nav:team');await starts(b,'mail:');await starts(b,'delmail:');await ok(b);assert.equal(await b.evaluate(()=>data.mail.length),0)
 const team='fahrtspur/team/1',answer='fahrtspur/antwort/1',wrong='Unterschrift stimmt nicht',missing='Diese Datei trägt keine Unterschrift.'
 // Teamdatei: jeder Teil einzeln verändert, Unterschrift entfernt, anderer Zweck.
 for(const [change,reason] of [['inhalt',wrong],['signatur1',wrong],['signatur2',wrong],['schlüssel',wrong],['gekürzt','beschädigt'],['leer',missing],['entfernt',missing],['nurInhalt',missing]])
  await refused(b,await craft(b,{change,box:sealed,card:B.secret,to:B.publicPart}),B.secret,reason)
 for(const purpose of ['andere-app/team/1','fahrtspur/team/2'])await refused(b,await craft(b,{purpose,body:packet,card:A.secret,to:B.publicPart}),B.secret,wrong)
 await refused(b,await craft(b,{purpose:answer,body:{...packet,sum:'0'.repeat(64)},card:A.secret,to:B.publicPart}),B.secret,'Datenformat')
 for(const body of ['null','[]','kein JSON','{"format":"fahrtspur-team-1"}',{...packet,at:'gestern'},{...packet,sum:'x'},{...packet,recipient:{toString:1}},{...packet,recipient:[(read(A.publicPart)+'').split('\n')[0]]},{...packet,recipient:'age1pq1kaputt'}])
  await refused(b,await craft(b,{purpose:team,body,card:A.secret,to:B.publicPart}),B.secret,typeof body.recipient==='string'?'Schlüssel':'Datenformat')
 await refused(b,await craft(b,{purpose:team,body:{...packet,personal:-1},card:A.secret,to:B.publicPart}),B.secret,'Datenformat',password,'Unterschrift gültig')
 await refused(b,await craft(b,{purpose:team,body:{...packet,extra:1},card:A.secret,to:B.publicPart}),B.secret,'Datenformat',password,'Unterschrift gültig')
 // Weitergereicht an eine dritte Person, für jemand anderen bestimmt, beschädigt, falsche Schlüsseldatei.
 await refused(c,await craft(b,{box:sealed,card:B.secret,to:C.publicPart}),C.secret,'andere Person bestimmt')
 await refused(c,await craft(a,{box:reply,card:A.secret,to:C.publicPart}),C.secret,'andere Person bestimmt')
 await refused(c,sealed,C.secret,'anderen Schlüssel')
 const broken=read(sealed);broken[broken.length-30]^=1
 await refused(b,item(broken,'defekt.age'),B.secret,'beschädigt');await refused(b,item(read(sealed).subarray(0,-40),'kurz.age'),B.secret,'beschädigt')
 await refused(b,sealed,B.secret,'Kennwort stimmt nicht','Falsches Kennwort 01');await refused(b,sealed,B.publicPart,'keine geheime Schlüsseldatei')
 await refused(b,B.secret,null,'Schlüsseldatei, keine Teamdatei');await refused(b,item('kein JSON'),null,'Datenformat');await refused(b,item('null'),null,'Datenformat')
 // Gültig von einem fremden Schlüssel, der den bekannten Namen nennt.
 const foreign=await craft(b,{purpose:team,body:packet,card:C.secret,to:B.publicPart})
 await unseal(b,foreign,B.secret);let text=await sheet(b);has(text,'Schlüssel ist unbekannt');has(text,C.print);has(text,'Achtung, die Datei nennt den Namen deines Kontakts Demofahrer 01, trägt aber einen anderen Schlüssel');assert(!text.includes('Kontakt Demofahrer 01\n'))
 await shut(b);await halfSender(b,A,B,C,packet)
 await contact(b,C,'Demokunde 03')
 await unseal(b,foreign,B.secret);text=await sheet(b);has(text,'Unterschrift gültig · Kontakt Demokunde 03');has(text,'Achtung');await shut(b)
 assert.equal(await b.evaluate(()=>data.mail.length),0)
 // Lesbare Datei mit bekanntem Namen und mit nachgeahmtem Vermerk.
 await load(b,item(JSON.stringify(packet)));text=await sheet(b);has(text,'Ohne Unterschrift');has(text,'nicht mit dessen Schlüssel unterschrieben');await shut(b)
 const fake='Unterschrift gültig · Kontakt Demofahrer 01'
 await load(b,item(JSON.stringify({...packet,person:fake,rows:packet.rows.map(r=>({...r,person:fake}))})));text=await sheet(b)
 assert(text.indexOf('Ohne Unterschrift')<text.indexOf(fake));assert(!(await b.locator('form .note').innerText()).includes(fake));await shut(b)
 console.log('Veränderte, umgewidmete, weitergereichte und fremde Teamdateien OK')

 await twice(b,async()=>{await load(b,sealed);await identify(b,B.secret)},'Abrechnung einlesen?')
 await twice(a,async()=>{await load(a,reply);await identify(a,A.secret)},'Antwort übernehmen?')
 await twice(b,async()=>{await act(b,'nav:team');await act(b,'in');await b.setInputFiles(field('file'),item(JSON.stringify(packet)))},'Abrechnung einlesen?')
 await twice(b,async()=>{await act(b,'nav:team');await act(b,'keys');await b.locator('[data-do^="delcontact:"]').last().evaluate(e=>e.scrollIntoView({block:'end'}))},'Kontakt entfernen?',560,'[data-do^="delcontact:"]')
 await slowFiles(c,B,sealed,packet);await impatient(c,packet);await goneFile(c,packet)
 // Antwort: anderer Vorgang, anderer Inhalt, fehlende Prüfsumme, doppelt.
 const base={format:'fahrtspur-antwort-1',id:packet.id,status:'Bestätigt',comment:'Untergeschoben'},sum=await a.evaluate(()=>digest(data.mail[0].packet))
 const forged=(body,purpose=answer)=>craft(b,{purpose,body,card:B.secret,to:A.publicPart})
 await refused(a,await forged({...base,sum,id:'0'.repeat(24)}),A.secret,'Keine passende offene',password,'Unterschrift gültig')
 await refused(a,await forged({...base,sum:'0'.repeat(64)}),A.secret,'anderen Inhalt',password,'Unterschrift gültig')
 await refused(a,await forged({...base,sum:''}),A.secret,'anderen Inhalt',password,'Unterschrift gültig')
 await refused(a,await forged({...base,sum,status:'Offen'}),A.secret,'Keine passende offene',password,'Unterschrift gültig')
 await refused(a,await forged(base),A.secret,'Datenformat');await refused(a,await forged({...base,sum},team),A.secret,'Datenformat');await refused(a,await forged(base,team),A.secret,'Datenformat')
 await refused(a,await craft(a,{change:'entfernt',box:reply,card:A.secret,to:A.publicPart}),A.secret,missing)
 // Auf dem Weg lesbar veränderte Teamdatei: die unterschriebene Antwort gehört nicht zur eigenen Abrechnung.
 await load(b,item(JSON.stringify({...packet,rate:packet.rate+100})));await ok(b)
 // Die echte Datei kommt danach. Ihre Unterschrift darf nicht für den schon gespeicherten Inhalt stehen.
 await refused(b,sealed,B.secret,'anderem Inhalt',password,'Unterschrift gültig')
 await starts(b,'mail:');await b.selectOption(field('status'),'Bestätigt');await b.selectOption(field('contact'),{label:'Demofahrer 01'});await identify(b,B.secret)
 await refused(a,await save(b,()=>ok(b)),A.secret,'anderen Inhalt',password,'Unterschrift gültig')
 // Zweites Fenster entfernt den Kontakt, während die Herkunft angezeigt wird.
 await unseal(a,reply,A.secret);has(await sheet(a),'Antwort übernehmen?')
 const removeElsewhere=async()=>{const other=await open(a.context());await act(other,'nav:team');await act(other,'keys');await starts(other,'delcontact:');await ok(other);await other.close()}
 await removeElsewhere()
 await a.waitForFunction(()=>contacts.length===0,null,{timeout:4000});await ok(a);has(await problem(a),'anderen Tab');assert.equal(await a.evaluate(()=>data.mail[0].status),'Offen');await shut(a)
 await unseal(a,reply,A.secret);has(await sheet(a),'Schlüssel ist unbekannt');await shut(a);await contact(a,B,'Prüfstelle 01')
 await unseal(a,reply,A.secret);text=await sheet(a);has(text,'Unterschrift gültig · Kontakt Prüfstelle 01');assert(text.indexOf('Unterschrift gültig')<text.indexOf('Betrag geprüft'));await ok(a)
 assert.deepEqual(await a.evaluate(()=>[data.mail[0].status,data.mail[0].comment]),['Bestätigt','Betrag geprüft'])
 for(const file of [reply,second])await refused(a,file,A.secret,'Keine passende offene',password,'Unterschrift gültig')
 await refused(a,await forged({...base,sum}),A.secret,'andere Antwort',password,'Unterschrift gültig');await refused(a,await forged({...base,comment:'Betrag geprüft',sum:'0'.repeat(64)}),A.secret,'anderen Inhalt',password,'Unterschrift gültig')
 // Kontakt anderswo entfernt, und dieses Fenster hat den Speicher noch nicht wieder gelesen.
 await a.evaluate(()=>{syncing=true});await removeElsewhere();const downloads=count
 await starts(a,'again:');await a.selectOption(field('contact'),{label:'Prüfstelle 01'});await identify(a,A.secret);await ok(a);has(await problem(a),'anderen Tab');assert.equal(count,downloads)
 await unseal(a,reply,A.secret);has(await problem(a),'anderen Tab');assert(!(await sheet(a)).includes('Unterschrift gültig'));await shut(a)
 await a.evaluate(()=>{syncing=false});await a.waitForFunction(()=>contacts.length===0,null,{timeout:4000});await contact(a,B,'Prüfstelle 01')
 console.log('Falsche, doppelte und veraltete Antworten, zweites Fenster OK')
 await imitations(a,b,packet);await direction(b,packet);await withoutContacts(c,A,C,packet)
}
async function rest(a,A){
 // Weder Kennwort noch geheimer Schlüssel im Speicher oder in der Sicherung, Kontakte nur im Speicher.
 const kept=await stored(a);assert(!/Demo-Kennwort|geheim1\.|AGE-SECRET/.test(kept));has(kept,'Prüfstelle 01')
 await act(a,'settings');const backup=await save(a,()=>act(a,'backup'));assert(!/pruef1|age1pq|Prüfstelle|contacts/.test(read(backup)))
 await act(a,'restore');await a.setInputFiles(field('file'),backup);await ok(a);await ok(a);assert.equal(await a.evaluate(()=>contacts.length),1)
 // GPS speichert ohne commit. Die Kontakte bleiben.
 await a.evaluate(()=>Object.defineProperty(navigator,'geolocation',{value:{watchPosition(fn){for(let i=0;i<3;i++)fn({coords:{latitude:0,longitude:i*.001,speed:null,accuracy:4},timestamp:Date.now()-20000+i*10000});return 1},clearWatch(){}}}))
 if(await a.evaluate(()=>isSecureContext)){await act(a,'nav:book');await act(a,'gps');await ok(a);await a.evaluate(()=>writes);await act(a,'stop');await a.waitForFunction(()=>live===null);await shut(a);assert.equal(await a.evaluate(()=>data.queue.length),1)}
 await a.reload();await a.locator(css('add')).waitFor();assert.equal(await a.evaluate(()=>contacts[0]?.name),'Prüfstelle 01')
 await act(a,'settings');await act(a,'switch');await a.waitForFunction(()=>profile==='probe'&&data.cars.length);assert.equal(await a.evaluate(()=>contacts.length),0);await act(a,'switch');await a.waitForFunction(()=>profile==='eigen'&&contacts.length===1)
 // Mit Kontakten nennt die Rückfrage sie und übergeht den zweiten Klick eines Doppelklicks. Ohne Kontakte ist sie wie vorher.
 const lost='Auch deine Kontakte werden entfernt'
 await twice(a,async()=>{await act(a,'settings');await a.locator(css('wipe')).evaluate(e=>e.scrollIntoView({block:'end'}))},'Bereich zurücksetzen?',667,css('wipe'))
 await act(a,'settings');await act(a,'wipe');has(await sheet(a),lost);await ok(a);assert(!/pruef1|Prüfstelle/.test(await stored(a)))
 await act(a,'settings');await act(a,'wipe');assert(await a.locator('button[type=submit]').isEnabled());assert(!(await sheet(a)).includes(lost));await shut(a)
 console.log('Speicherabzug, Sicherung, GPS, Beispielbereich und Zurücksetzen OK')
 // Ohne Web Crypto, wie über http im lokalen Netz.
 const real=mode==='http'&&engine==='chromium',p=await profile({},real?origin.replace('127.0.0.1','fahrtspur.example'):origin)
 if(!real)await p.evaluate(()=>Object.defineProperty(crypto,'subtle',{value:undefined}))
 assert.equal(await p.evaluate(()=>typeof crypto.subtle),'undefined');await act(p,'nav:team');await act(p,'keys');has(await toast(p),'unter dieser Adresse nicht verfügbar')
 await load(p,item('age-encryption.org/v1\n-> mlkem768x25519 x\n','x.age'));has(await problem(p),'unter dieser Adresse nicht verfügbar');await p.context().close()
 console.log('Fehlendes Web Crypto mit deutscher Meldung OK')
}
// Ein Tab mit der älteren Fassung bleibt offen, während dieselbe Adresse schon die neue liefert. Er kennt keine Kontakte und darf sie beim Speichern nicht mitnehmen.
async function staleTab(B){
 const url=mode==='file'?pathToFileURL(swap).href:origin+'wechsel'
 for(const place of ['IndexedDB','localStorage']){
  fs.copyFileSync(before,swap)
  const first=await profile({},url),c=first.context();await first.close()
  if(place==='localStorage')await c.addInitScript(()=>Object.defineProperty(globalThis,'indexedDB',{get(){throw Error('kein Speicher')}}))
  const old=await open(c,url),car=async name=>{await act(old,'nav:car');await act(old,'newcar');await fill(old,'name',name);await fill(old,'base','10');await ok(old);assert.equal(await toast(old),'Fahrzeug gespeichert')}
  await car('Demowagen 01');fs.copyFileSync(app,swap)
  const fresh=await open(c,url),cars=n=>fresh.waitForFunction(n=>data.cars.length===n,n,{timeout:4000}),synced=async()=>old.waitForFunction(n=>rev===n,await fresh.evaluate(()=>rev),{timeout:4000})
  const names=()=>fresh.evaluate(()=>contacts.map(c=>[c.name,c.id])),kept=()=>place==='IndexedDB'?stored(fresh):fresh.evaluate(()=>JSON.stringify(localStorage)),known=[['Prüfstelle 01',B.print]]
  assert.equal(await fresh.evaluate(()=>storageMode),place);await cars(1);await contact(fresh,B,'Prüfstelle 01');await synced()
  await car('Demowagen 02');await cars(2);assert.deepEqual(await names(),known,'Kontakt nach dem Speichern im alten Tab')
  await fresh.reload();await fresh.locator(css('add')).waitFor();await cars(2);assert.deepEqual(await names(),known,'Kontakt nach dem Neuladen')
  // Auch das Zurücksetzen dort lässt sie stehen. Hier sind sie weiter zu sehen und zu entfernen.
  await act(old,'settings');await act(old,'wipe');await ok(old);await cars(0);assert.deepEqual(await names(),known)
  const remove=async()=>{await act(fresh,'nav:team');await act(fresh,'keys');await starts(fresh,'delcontact:');await ok(fresh)}
  // Im Ausweichspeicher sind es zwei Einträge. Scheitert der zweite, bleibt der erste wie er war.
  if(place==='localStorage'){
   const was=await kept();await fresh.evaluate(()=>{const real=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===cloneKey())throw new DOMException('voll','QuotaExceededError');return real.call(this,k,v)}})
   await remove();has(await problem(fresh),'Speicher voll');assert.equal(await kept(),was);assert.deepEqual(await names(),known);await fresh.reload();await fresh.locator(css('add')).waitFor()
   // Firefox meldet den nachgestellten Fehler aus der Speichersperre zusätzlich als Seitenfehler, obwohl die App ihn abfängt. Das war schon vorher so.
   errors=errors.filter(e=>e!=='voll')
  }
  has(await kept(),'Prüfstelle 01');await remove();assert.deepEqual(await names(),[]);assert(!/Prüfstelle|pruef1|kontakte/.test(await kept()));await c.close()
 }
 console.log('Offener Tab mit der älteren Fassung lässt Kontakte stehen, IndexedDB und localStorage OK')
}
async function main(){
 // Baustein wortgleich, Inhaltsrichtlinie unverändert.
 assert.equal(createHash('sha256').update(html.match(/<script id="schutz">([^]*?)<\/script>/)[1]).digest('hex'),libs)
 const csp=/http-equiv="Content-Security-Policy" content="[^"]+"/;assert.equal(html.match(csp)[0],fs.readFileSync(before,'utf8').match(csp)[0])
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const url=`http://127.0.0.1:${server.address().port}/`
 for(engine of ['chromium','webkit','firefox']){
  if(process.env.ONLY&&!process.env.ONLY.includes(engine))continue
  browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&{args:['--host-resolver-rules=MAP fahrtspur.example 127.0.0.1']})})
  for(mode of ['file','http']){
   if(process.env.ONLY&&!process.env.ONLY.includes(engine+mode))continue
   console.log(engine,browser.version(),mode)
   origin=mode==='file'?pathToFileURL(app).href:url;older=mode==='file'?pathToFileURL(before).href:url+'vorher'
   await unchanged()
   const [a,b,c]=[await profile(),await profile(),await profile()]
   await setup(a);const [A,B,C]=await keysAndContacts(a,b,c)
   await attacks(a,b,c,A,B,C,await way(a,b,A,B,C));await rest(a,A);await staleTab(B)
   assert.deepEqual(errors,[]);for(const p of [a,b,c])await p.context().close()
  }
  await browser.close()
 }
 console.log('OK',folder)
}
main().catch(async e=>{
 console.error(e,errors)
 if(last&&!last.isClosed()){console.error((await last.locator('body').innerText()).slice(-800));await last.screenshot({path:'Ausgabe/Fehler.png'})}
 process.exitCode=1
}).finally(async()=>{await browser?.close();server.close()})
