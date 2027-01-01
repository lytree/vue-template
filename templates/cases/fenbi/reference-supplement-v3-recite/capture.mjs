import {spawn,spawnSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const sha=x=>createHash('sha256').update(x).digest('hex')
const git=(...args)=>{const r=spawnSync('git',['--no-replace-objects',...args],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim()}
const source=process.env.FENBI_SOURCE||git('rev-parse','HEAD'),tree=git('rev-parse',source+'^{tree}')
assert.equal(git('diff','--name-only',source,'--','templates/cases/fenbi/index.tsx','templates/cases/fenbi/recite-workflow.tsx','templates/cases/fenbi/recite-workflow.css','apps/docs','packages/ui','packages/tokens'),'')
const dist=path.resolve(process.env.FENBI_DOCS_DIST||'apps/docs/dist'),out=fs.mkdtempSync(path.join(tmpdir(),'FenbiRefV3Recite-'))
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'}
const server=createServer((req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(dist,'.'+decodeURIComponent(u.pathname));if(p!==dist&&!p.startsWith(dist+path.sep)){res.writeHead(403);res.end();return}const f=fs.existsSync(p)&&fs.statSync(p).isFile()?p:path.join(dist,'index.html');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(500);res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port,base='http://127.0.0.1:'+port
const profile=path.join(out,'edge-profile');fs.mkdirSync(profile)
const browser=spawn(process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),wait=async(fn,label)=>{let end=Date.now()+20000;let last;while(Date.now()<end){try{const result=await fn();if(result)return result}catch(e){last=e}await sleep(100)}throw Error(label+(last?' '+last.message:''))}
let ws,seq=0;const pending=new Map(),errors=[],network=[],captures=[],checks=[]
try{
 const fp=path.join(profile,'DevToolsActivePort');await wait(()=>fs.existsSync(fp),'debug');const dp=Number(fs.readFileSync(fp,'utf8').split(/\r?\n/)[0]);const target=(await(await fetch('http://127.0.0.1:'+dp+'/json/list')).json()).find(x=>x.type==='page')
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.requestWillBeSent')network.push(m.params.request.url)}
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error(method))},15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})
 const js=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 const ready=()=>js('(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return true})()')
 const check=async(e,label)=>{await wait(()=>js(e),label);checks.push(label)}
 const nav=async(id,title,theme)=>{await send('Page.navigate',{url:base+'/?view='+id+'#case/fenbi'});await check('document.querySelector(".fb-index .fb-active")?.textContent.trim()==='+JSON.stringify(title),'route '+id+' '+theme);await check('document.documentElement.classList.contains("dark")==='+String(theme==='dark'),'theme '+theme);await ready()}
 const click=async sel=>{assert(await js('(()=>{const x=document.querySelector('+JSON.stringify(sel)+');if(!x||x.disabled)return false;x.click();return true})()'),sel);await ready()}
 const btn=async label=>{assert(await js('(()=>{const x=[...document.querySelectorAll(".fb-content button")].find(b=>!b.disabled&&b.textContent.trim()==='+JSON.stringify(label)+');if(!x)return false;x.click();return true})()'),label);await ready()}
 const val=async(sel,v)=>{assert(await js('(()=>{const x=document.querySelector('+JSON.stringify(sel)+');if(!x)return false;x.value='+JSON.stringify(v)+';x.dispatchEvent(new Event("input",{bubbles:true}));return true})()'),sel);await ready()}
 const capture=async(id,theme,kind)=>{
  await js('window.scrollTo(0,0)');await ready()
  const state=await js('(()=>{const d=document.querySelector(".fb-device"),c=d.querySelector(".fb-content"),r=d.getBoundingClientRect(),cs=getComputedStyle(c),copy=c.cloneNode(true);copy.querySelector(".fb-head")?.remove();return {route:location.pathname+location.search+location.hash,title:document.querySelector(".fb-index .fb-active").textContent.trim(),source:document.querySelector(".fb-context code").textContent,theme:document.documentElement.className,device:d.className,rect:{x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height},viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},font:{family:cs.fontFamily,size:cs.fontSize,status:document.fonts.status,faces:[...document.fonts].map(f=>({family:f.family,status:f.status}))},body:copy.textContent,text:c.innerText,controls:[...c.querySelectorAll("button,input,textarea")].map(x=>({tag:x.tagName,aria:x.getAttribute("aria-label"),text:x.textContent.trim(),value:x.type==="password"?"[hidden]":x.value,checked:x.checked??null,pressed:x.getAttribute("aria-pressed"),disabled:!!x.disabled})),animations:document.getAnimations().map(a=>({state:a.playState}))}})()')
  assert.equal(state.viewport.dpr,1);assert.equal(state.font.status,'loaded')
  const r=state.rect,x=Math.floor(r.x),y=Math.floor(r.y),clip={x,y,width:Math.ceil(r.x+r.width)-x,height:Math.ceil(r.y+r.height)-y,scale:1}
  const get=async()=>Buffer.from((await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip})).data,'base64')
  let png=await get(),stable=false
  for(let i=0;i<6;i++){await sleep(350);await ready();const next=await get();stable=sha(png)===sha(next);png=next;if(stable)break}
  assert(stable,id+' '+theme+' unstable');assert.equal(png.readUInt32BE(16),clip.width);assert.equal(png.readUInt32BE(20),clip.height)
  const file=id+'-'+theme+'-'+kind+'.png';fs.writeFileSync(path.join(out,file),png)
  captures.push({id,theme,kind,file,sha256:sha(png),width:clip.width,height:clip.height,clip,stable,fixtureHash:sha(JSON.stringify({body:state.body,controls:state.controls})),state,strictAccepted:false})
 }
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
 for(const theme of ['light','dark']){
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:'reduce'}]})
  await send('Page.navigate',{url:base+'/?view=Web-62-16#case/fenbi'});await wait(()=>js('!!document.querySelector(".fb-device")'),'theme base');await js('localStorage.clear();localStorage.setItem("vue-antd-template:theme",'+JSON.stringify(theme)+')');await send('Page.reload',{ignoreCache:true})
  await nav('Web-62-16','背诵工作集',theme)
  await check('document.querySelectorAll(".fb-recite-space").length===2&&document.querySelector(".fb-recite-space").innerText.includes("已掌握 1 / 3")','actual workspace directory '+theme)
  await capture('Web-62-16',theme,'reference-directory')
  await btn('归档');await check('document.querySelectorAll(".fb-recite-space").length===1','local archive hides workspace')
  await btn('归档列表');await check('document.querySelectorAll(".fb-recite-space").length===1','archive directory contains one')
  await btn('取消归档');await check('document.querySelector(".fb-recite-directory").innerText.includes("暂无已归档工作集")','restore archive locally')
  await btn('返回总目录');await btn('复习 2')
  await check('document.querySelectorAll(".fb-recite-entry").length===2','review subset 2')
  await capture('Web-62-16',theme,'entries')
  await val('[aria-label="搜索当前工作集"]','不存在');await check('document.querySelector(".fb-recite-entries").innerText.includes("暂无符合筛选的条目")','search no fake entries')
  await val('[aria-label="搜索当前工作集"]','');await btn('开始背诵')
  await check('document.querySelector(".fb-recite-focus").innerText.includes("第 1 / 2 条")','filtered session frozen 2')
  await btn('背会了');await check('document.querySelector(".fb-recite-focus").innerText.includes("第 2 / 2 条")&&document.querySelector(".fb-recite-flash").innerText.includes("比重")','mark first does not skip second')
  await btn('还不熟');await check('document.querySelector(".fb-recite-summary").innerText.includes("背会了")&&document.querySelector(".fb-recite-summary").innerText.includes("还不熟")','real summary')
  await capture('Web-62-16',theme,'session-summary')
  await btn('只练还不熟');await check('document.querySelector(".fb-recite-focus").innerText.includes("第 1 / 1 条")&&document.querySelector(".fb-recite-flash").innerText.includes("比重")','retry only hard original stable ID')
  await btn('退出聚焦');await check('document.querySelectorAll(".fb-recite-entry").length===2&&document.querySelector(".fb-recite-entry").innerText.includes("已掌握")','directory retains assessed state')
  await nav('Web-63-17','背诵练习',theme)
  await check('document.querySelector(".fb-recite-focus")?.innerText.includes("第 1 / 3 条")&&!document.querySelector(".fb-recite-answer")','direct drill hidden answer')
  await capture('Web-63-17',theme,'reference-hidden')
  await btn('显示答案');await check('document.querySelector(".fb-recite-answer")?.innerText.includes("基期量")','explicit reveal')
  await capture('Web-63-17',theme,'revealed')
  await btn('收藏');await check('[...document.querySelectorAll(".fb-recite-focus button")].some(b=>b.textContent.trim()==="已收藏"&&b.getAttribute("aria-pressed")==="true")','favorite separate from marks')
  await btn('下一条');await check('document.querySelector(".fb-recite-focus").innerText.includes("第 2 / 3 条")&&!document.querySelector(".fb-recite-answer")','next hides again')
  await btn('常显答案');await check('!!document.querySelector(".fb-recite-answer")','always reveal explicit')
  await btn('还不熟');await check('document.querySelector(".fb-recite-focus").innerText.includes("第 3 / 3 条")&&!!document.querySelector(".fb-recite-answer")','always stays across next')
  await btn('切换自测');await check('!document.querySelector(".fb-recite-answer")','return self-test')
  await btn('背会了');await check('!!document.querySelector(".fb-recite-summary")&&[...document.querySelectorAll(".fb-recite-summary .fb-tile")].some(x=>x.innerText.includes("未评价")&&x.innerText.includes("1"))','summary leaves skipped unrated')
  await btn('再背一遍');await check('document.querySelector(".fb-recite-focus").innerText.includes("第 1 / 3 条")&&[...document.querySelectorAll(".fb-recite-focus button")].some(b=>b.textContent.trim()==="已收藏")','repeat original scope, favorite retained')
  const refs=captures.filter(x=>x.theme===theme&&x.kind.startsWith('reference'));assert.equal(refs.length,2);assert.equal(new Set(refs.map(x=>x.fixtureHash)).size,2)
 }
 const externalRequests=network.filter(u=>/^https?:/.test(u)&&!u.startsWith(base));assert.deepEqual(errors,[]);assert.deepEqual(externalRequests,[])
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({baseline:'02df4d563ece89e83e96fb0fc264211a9cfb6323',source,tree,port,viewport:{width:1440,height:900,dpr:1},captures,checks,errors,externalRequests,strictAccepted:false},null,2));console.log('FENBI_WEB_RECITE_REFERENCE_V3_PASS '+out+' '+port+' '+captures.length+' '+checks.length)
}finally{ws?.close();if(browser.exitCode===null)browser.kill();await new Promise(r=>server.close(r))}
