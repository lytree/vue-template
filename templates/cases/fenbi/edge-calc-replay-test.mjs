import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
const root=path.resolve(process.env.FENBI_DOCS_DIST||'apps/docs/dist')
assert(fs.existsSync(path.join(root,'index.html')))
const out=fs.mkdtempSync(path.join(tmpdir(),'FenbiReplayDesign-'))
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'}
const server=createServer((req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403);res.end();return}const file=fs.existsSync(p)&&fs.statSync(p).isFile()?p:path.join(root,'index.html');res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file))}catch{res.writeHead(500);res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const port=server.address().port,base='http://127.0.0.1:'+port
const profile=path.join(out,'edge-profile');fs.mkdirSync(profile)
const browser=spawn(process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const wait=async(fn,label)=>{let end=Date.now()+20000;while(Date.now()<end){try{const v=await fn();if(v)return v}catch{}await sleep(100)}throw Error(label)}
let ws,seq=0
const pending=new Map(),errors=[],network=[],results=[]
try{
 const fp=path.join(profile,'DevToolsActivePort');await wait(()=>fs.existsSync(fp),'debug port')
 const dp=Number(fs.readFileSync(fp,'utf8').split(/\r?\n/)[0])
 const target=(await(await fetch('http://127.0.0.1:'+dp+'/json/list')).json()).find(x=>x.type==='page')
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.requestWillBeSent')network.push(m.params.request.url)}
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error(method))},15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})
 const js=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 const until=(expr,label)=>wait(()=>js(expr),label)
 const btn=async(label)=>{assert(await js('(()=>{const x=[...document.querySelectorAll(".fb-content button")].find(b=>!b.disabled&&b.textContent.trim()==='+JSON.stringify(label)+');if(!x)return false;x.click();return true})()'),label);await sleep(100)}
 const click=async(sel)=>{assert(await js('(()=>{const x=document.querySelector('+JSON.stringify(sel)+');if(!x)return false;x.click();return true})()'),sel);await sleep(100)}
 const rows=()=>js('[...document.querySelectorAll(".fb-calc-record")].map(x=>({prompt:x.querySelector("b").textContent,caption:x.querySelector("small").textContent,answers:[...x.querySelectorAll("dd")].map(d=>d.textContent),state:x.querySelector(".fb-tag").textContent}))')
 const snap=async name=>{await sleep(150);const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(r.data,'base64'))}
 const three=['128 × 25','48 × 15','305 − 147']
 const check=async expected=>assert.deepEqual((await rows()).map(r=>r.prompt),expected)
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable')
 await send('Emulation.setDeviceMetricsOverride',{width:1179,height:652,deviceScaleFactor:1,mobile:false})
 for(const theme of ['dark','light']){
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme}]})
  await send('Page.navigate',{url:base+'/?view=Web-60-14#case/fenbi'});await until('!!document.querySelector(".fb-study-calcrows")','reference loaded')
  await js('localStorage.setItem("vue-antd-template:theme",'+JSON.stringify(theme)+')');await send('Page.reload');await until('!!document.querySelector(".fb-study-calcrows")','reference reloaded')
  await until('document.documentElement.classList.contains("dark")==='+String(theme==='dark'),'theme')
  await js('document.querySelector(".fb-study-filters").scrollIntoView({block:"start",behavior:"instant"})')
  await check(three);const initial=await rows();assert(initial.every(x=>x.caption.includes('已练 1 次')&&x.answers[0]===x.answers[1]));await snap(theme+'-pending')
  await btn('全部');await check(three);await snap(theme+'-all')
  await btn('原答超时');await check(three.slice(1))
  await btn('原答错误');await check([three[0],three[2]]);await snap(theme+'-wrong')
  await click('[aria-label="选择原题 128 × 25"]');await btn('开始原题重练');await btn('跳过');await btn('查看重练报告');await btn('返回复盘列表')
  assert.deepEqual((await rows())[0],initial[0])
  await click('[aria-label="选择原题 128 × 25"]');await btn('开始原题重练')
  await js('(()=>{const x=document.querySelector("[aria-label=重练答案]");x.value="3200";x.dispatchEvent(new Event("input",{bubbles:true}))})()')
  await btn('确认答案');await btn('查看重练报告');await btn('返回复盘列表')
  const retry=(await rows())[0];assert(retry.caption.includes('已练 2 次'));assert.equal(retry.answers[0],initial[0].answers[0]);assert(retry.answers[1].startsWith('3200 ·'));assert.equal(retry.state,'已达标')
  await click('[aria-label="选择原题 128 × 25"]');await btn('开始原题重练');await btn('跳过');await btn('查看重练报告');await btn('返回复盘列表')
  assert.deepEqual((await rows())[0],retry);await snap(theme+'-after-retry-skip')
  await btn('待复盘');await check(three.slice(1))
  await btn('已达标');await check([three[0]])
  await btn('未判定');await check([])
  results.push({theme,initial,retry,viewport:await js('({width:innerWidth,height:innerHeight,dpr:devicePixelRatio})')})
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network.filter(u=>/^https?:/.test(u)&&!u.startsWith(base)),[])
 fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({port,results,errors,externalRequests:0},null,2))
 console.log('FENBI_REPLAY_SYNC_PASS '+out+' '+port)
}finally{ws?.close();if(browser.exitCode===null)browser.kill();await new Promise(r=>server.close(r))}
