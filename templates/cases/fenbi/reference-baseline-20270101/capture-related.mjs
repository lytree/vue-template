import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const sha=x=>createHash('sha256').update(x).digest('hex')
const dist=path.resolve(process.env.FENBI_DOCS_DIST||'apps/docs/dist')
const out=fs.mkdtempSync(path.join(tmpdir(),'FenbiRef109Related-'))
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'}
const server=createServer((req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(dist,'.'+decodeURIComponent(u.pathname));if(p!==dist&&!p.startsWith(dist+path.sep)){res.writeHead(403);res.end();return}const f=fs.existsSync(p)&&fs.statSync(p).isFile()?p:path.join(dist,'index.html');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(500);res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port,base='http://127.0.0.1:'+port
const profile=path.join(out,'edge-profile');fs.mkdirSync(profile)
const browser=spawn(process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),wait=async(fn,label)=>{let end=Date.now()+15000;let last;while(Date.now()<end){try{const v=await fn();if(v)return v}catch(e){last=e}await sleep(100)}throw Error(label+(last?' '+last.message:''))}
let ws,seq=0;const pending=new Map(),errors=[],network=[],captures=[],failures=[]
try{
 const fp=path.join(profile,'DevToolsActivePort');await wait(()=>fs.existsSync(fp),'debug');const dp=Number(fs.readFileSync(fp,'utf8').split(/\r?\n/)[0]);const target=(await(await fetch('http://127.0.0.1:'+dp+'/json/list')).json()).find(x=>x.type==='page')
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.requestWillBeSent')network.push(m.params.request.url)}
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error(method))},15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})
 const js=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 const ready=()=>js('(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));await Promise.race([new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),new Promise(r=>setTimeout(r,500))]);return true})()')
 const check=(e,label)=>wait(()=>js(e),label)
 const nav=async(relative,sel)=>{await send('Page.bringToFront');await send('Page.navigate',{url:new URL(relative,base).href});await check('!!document.querySelector('+JSON.stringify(sel)+')','route '+relative);await ready()}
 const click=async sel=>{assert(await js('(()=>{const x=document.querySelector('+JSON.stringify(sel)+');if(!x)return false;x.click();return true})()'),sel);await ready()}
 const btn=async(sel,label)=>{assert(await js('(()=>{const x=[...document.querySelectorAll('+JSON.stringify(sel)+')].find(b=>!b.disabled&&b.textContent.trim()==='+JSON.stringify(label)+');if(!x)return false;x.click();return true})()'),label);await ready()}
 const value=async(sel,v)=>{assert(await js('(()=>{const x=document.querySelector('+JSON.stringify(sel)+');if(!x)return false;x.value='+JSON.stringify(v)+';x.dispatchEvent(new Event("change",{bubbles:true}));return true})()'),sel);await ready()}
 const capture=async(id,theme,source,action,selector,proof,region)=>{
  await ready();await js('window.scrollTo(0,0)')
  const state=await js('(()=>{const e=document.querySelector('+JSON.stringify(selector)+'),r=e.getBoundingClientRect(),cs=getComputedStyle(e);return {route:location.pathname+location.search+location.hash,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},themeClasses:document.documentElement.className,rect:{x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height},text:e.innerText,fonts:{family:cs.fontFamily,size:cs.fontSize,status:document.fonts.status,faces:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight}))},scroll:{x:scrollX,y:scrollY},stageTheme:document.querySelector(".lc-stage")?.dataset.theme,controls:[...e.querySelectorAll("button,[role=button],select")].map(x=>({text:x.textContent.trim(),aria:x.getAttribute("aria-label"),value:x.tagName==="SELECT"?x.value:null}))}})()')
  assert.equal(state.fonts.status,'loaded');assert.equal(state.viewport.dpr,1)
  const r=state.rect,clip=region==='viewport'?{x:0,y:0,width:1440,height:900,scale:1}:{x:Math.floor(r.x),y:Math.floor(r.y),width:Math.ceil(r.x+r.width)-Math.floor(r.x),height:Math.ceil(r.y+r.height)-Math.floor(r.y),scale:1}
  const get=async()=>Buffer.from((await send('Page.captureScreenshot',{format:'png',...(region==='viewport'?{captureBeyondViewport:false}:{captureBeyondViewport:true,clip})})).data,'base64')
  let png=await get(),stable=false;for(let i=0;i<6;i++){await sleep(350);await ready();const next=await get();stable=sha(png)===sha(next);png=next;if(stable)break}
  assert.equal(png.readUInt32BE(16),clip.width);assert.equal(png.readUInt32BE(20),clip.height)
  const file=theme+'-'+id+'.png';fs.writeFileSync(path.join(out,file),png)
  captures.push({id,theme,source,action,actualRoute:state.route,proof,region,clip,width:clip.width,height:clip.height,sha256:sha(png),stable,file,classification:stable?'proposed-alternate-state':'unstable-diagnostic',state,strictAccepted:false})
 }
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
 for(const theme of (process.env.FENBI_RELATED_THEME?[process.env.FENBI_RELATED_THEME]:['light','dark'])){
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:'reduce'}]})
  await nav('/?view=Android-11-11#case/fenbi','.fb-device');await js('localStorage.clear();localStorage.setItem("vue-antd-template:theme",'+JSON.stringify(theme)+')')
  try{
   await send('Page.reload',{ignoreCache:true});await check('!!document.querySelector(".fb-device")','reloaded');await check('document.documentElement.classList.contains("dark")==='+String(theme==='dark'),'theme')
   await btn('.fb-device button','交卷');await check('!!document.querySelector(".fb-device [role=dialog]")','submit confirmation dialog')
   const proof=await js('document.querySelector(".fb-device [role=dialog]").innerText');assert(proof.includes('交卷')&&proof.includes('未作答'))
   await capture('Android-12-12',theme,'/?view=Android-11-11#case/fenbi','实际答题卡→交卷按钮→确认对话框（未确认）','.fb-device',proof,'viewport')
  }catch(e){failures.push({id:'Android-12-12',theme,reason:e.message})}
  for(const mode of (process.env.FENBI_RELATED_ONLY==='submit'?[]:['editor','player'])){
   const id=mode==='editor'?'-101-0':'-102-1'
   try{
    await nav('/?view='+id+'#case/fenbi','.fb-device')
    const href=await js('document.querySelector(".fb-content a[target=_blank]")?.getAttribute("href")');assert(href?.includes('#lecture/fenbi'))
    await js('localStorage.removeItem("fenbi-lecture-draft-v1:lecture-demo");localStorage.removeItem("fenbi-lecture-play-v1:lecture-demo")')
    await nav(href,'.lc-studio');await check('document.querySelectorAll(".lc-slide-row").length===6','six generated slides')
    await btn('.lc-segments button','整卷配置');await value('[aria-label="画布主题"]',theme);await check('document.querySelector(".lc-stage").dataset.theme==='+JSON.stringify(theme),'canvas theme')
    if(mode==='editor'){await btn('.lc-segments button','当前页配置');await capture(id,theme,'/?view='+id+'#case/fenbi','真实目录链接→独立讲解编辑→整卷配置主题→当前页配置','.lc-studio','6合成讲解页，实际舞台主题='+theme+'；含独立编辑配置','viewport')}
    else{
     const playHref=await js('document.querySelector(".lc-header a[target=_blank]").getAttribute("href")');assert(playHref?.includes('#lecture/play'))
     await js('document.querySelector(".lc-header a[target=_blank]").click()');await send('Page.bringToFront');await check('!!localStorage.getItem("fenbi-lecture-play-v1:lecture-demo")','real player snapshot')
     await nav(playHref,'.lc-player');await check('!!document.querySelector(".lc-stage")&&!document.querySelector(".lc-config")&&document.querySelector(".lc-stage").dataset.theme==='+JSON.stringify(theme),'separate player correct theme')
     await capture(id,theme,'/?view='+id+'#case/fenbi','真实目录链接→独立讲解编辑→主题→放映链接生成快照→独立播放页','.lc-player','独立player、无编辑配置、冻结快照、实际舞台主题='+theme,'viewport')
    }
   }catch(e){failures.push({id,theme,reason:e.message})}
  }
 }
 const externalRequests=network.filter(u=>/^https?:/.test(u)&&!u.startsWith(base));fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({baseline:'1f679ee7cb341f01c2d5de4627ea0929aa590443',tree:'52ca57668a46576e29667639b91af642dc718140',port,captures,failures,errors,externalRequests,strictAccepted:false},null,2));console.log('FENBI_REF109_RELATED '+out+' '+port+' '+captures.length+' '+failures.length)
}finally{ws?.close();if(browser.exitCode===null)browser.kill();await new Promise(r=>server.close(r))}
