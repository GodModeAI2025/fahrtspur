const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const http=require('node:http')
const app=resolve(process.env.APP||'index.html')
const name='fahrtspur_rechner'
const input={meter:1000,milliEuroJeKm:305}
const server=http.createServer((request,response)=>{
 if(request.url!=='/'){response.writeHead(404);response.end();return}
 response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
 response.end(fs.readFileSync(app))
})
async function run(browser,url,enabled,screenshot){
 const file=url.startsWith('file:')
 const context=await browser.newContext({locale:'de-DE',offline:file,viewport:{width:390,height:844}})
 const requests=[],errors=[]
 try{
  await context.route('**/*',route=>{
   if(route.request().url()===url)return route.continue()
   requests.push(route.request().resourceType())
   return route.abort()
  })
  const p=await context.newPage()
  p.setDefaultTimeout(5000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url)
  await p.locator('[data-do=add]').waitFor()
  const methods=await p.evaluate(()=>['registerTool','getTools','executeTool'].map(k=>typeof document.modelContext?.[k]))
  const tools=()=>p.evaluate(async()=>(await document.modelContext.getTools()).map(t=>t.name))
  const settings=async()=>{
   await p.locator('[data-do=settings]').click()
   await p.getByText('Browsercheck und WebMCP',{exact:true}).click()
  }
  const action=p.locator('[data-do=agent]')
  const label=browser.version()+' '+(file?'file offline':'HTTP lokal')
  if(!enabled){
   assert.deepEqual(methods,['undefined','undefined','undefined'])
   await settings()
   assert.equal(await action.count(),0)
   await p.getByText('WebMCP ist hier nicht verfügbar.',{exact:false}).waitFor()
   await p.locator('[data-do=close]').click()
   await p.locator('[data-do="nav:report"]').click()
   await p.locator('[data-do=rate]').waitFor()
   console.log(label,'Standardprofil ohne API, Hinweis und Berichte OK')
  }else{
   assert.deepEqual(methods,['function','function','function'])
   const before=await tools()
   assert.deepEqual(before,[])
   await settings()
   await p.getByRole('button',{name:'Rechner freigeben'}).waitFor()
   assert.deepEqual(await tools(),[])
   await action.evaluate(button=>button.click())
   assert.deepEqual(await tools(),[],'Kein Skriptklick darf die Registrierung freigeben')
   await action.click()
   await p.getByRole('button',{name:'Rechner deaktivieren'}).waitFor()
   if(screenshot)await p.screenshot({path:screenshot})
   const active=await tools()
   assert.deepEqual(active,[name])
   const tool=await p.evaluateHandle(async()=>(await document.modelContext.getTools())[0])
   const execute=args=>p.evaluate(({tool,args})=>document.modelContext.executeTool(tool,args),{tool,args})
   const output=await execute(input)
   const decode=value=>typeof value==='string'?JSON.parse(value):value
   console.log(label,'executeTool',JSON.stringify(input),'→',typeof output,JSON.stringify(output))
   assert.deepEqual(decode(output),{cent:31})
   assert.deepEqual(decode(await execute({meter:12500,milliEuroJeKm:320})),{cent:400})
   assert.deepEqual(decode(await execute({meter:0,milliEuroJeKm:320})),{cent:0})
   await assert.rejects(execute({meter:-1,milliEuroJeKm:320}))
   await assert.rejects(execute({...input,extra:1}))
   await p.locator('[data-do=close]').click()
   await settings()
   await p.getByRole('button',{name:'Rechner deaktivieren'}).click()
   await p.getByRole('button',{name:'Rechner freigeben'}).waitFor()
   const after=await tools()
   assert.deepEqual(after,[])
   await assert.rejects(execute(input))
   await action.click()
   await p.getByRole('button',{name:'Rechner deaktivieren'}).waitFor()
   assert.deepEqual(await tools(),[name])
   await assert.rejects(execute(input))
   await tool.dispose()
   await p.reload()
   await p.locator('[data-do=add]').waitFor()
   assert.deepEqual(await tools(),[])
   console.log(label,'getTools',JSON.stringify({before,active,after}),'Eingabeprüfung, alter Verweis, neue Freigabe und Neuladen OK')
  }
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
 }finally{await context.close()}
}
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const configs=[
  {args:[]},
  {args:['--enable-blink-features=WebMCP']}
 ]
 if(process.env.TEST_CHROME==='1')configs.push({channel:'chrome',args:['--enable-features=WebMCP']})
 if(process.env.OTHER_CHROMIUM)configs.push({executablePath:process.env.OTHER_CHROMIUM,args:['--enable-blink-features=WebMCP']})
 for(const config of configs){
  const browser=await chromium.launch({headless:true,...config})
  try{
   console.log('Start',browser.version(),config.args.join(' ')||'ohne WebMCP-Flag')
   const enabled=config.args.length>0
   await run(browser,pathToFileURL(app).href,enabled,config===configs[1]&&process.env.MCP_SCREENSHOT)
   await run(browser,`http://127.0.0.1:${server.address().port}/`,enabled)
  }finally{await browser.close()}
 }
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
