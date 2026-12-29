import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const base=process.env.FENBI_CASE_APP||'http://127.0.0.1:5181/'
const cdp=process.env.FENBI_BANK_CDP||'http://127.0.0.1:49124'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let target
for(let i=0;i<80&&!target;i++){try{target=(await(await fetch(cdp+'/json/list')).json()).find(t=>t.type==='page'&&t.url.includes('5181'))}catch{}if(!target)await sleep(100)}
assert(target,'isolated Edge page unavailable')
const ws=new WebSocket(target.webSocketDebuggerUrl), pending=new Map(),errors=[],checks=[]
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
let n=0;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)}
const c=(method,params={})=>new Promise((r,j)=>{const id=++n;pending.set(id,m=>m.error?j(m.error):r(m.result));ws.send(JSON.stringify({id,method,params}))})
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const until=async expr=>{for(let i=0;i<70;i++){try{if(await ev(expr))return true}catch{}await sleep(100)}return false}
const check=async(name,expr)=>{assert(await until(expr),name);checks.push(name)}
const click=async sel=>{await ev('document.querySelector('+JSON.stringify(sel)+').click()');await sleep(120)}
const text=async(sel,label)=>{await ev('[...document.querySelectorAll('+JSON.stringify(sel)+')].find(x=>x.textContent.trim()==='+JSON.stringify(label)+').click()');await sleep(120)}
const value=async(sel,v,type='input')=>{await ev('(()=>{const e=document.querySelector('+JSON.stringify(sel)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event('+JSON.stringify(type)+',{bubbles:true}))})()');await sleep(120)}
const platforms=['Android','学习 Web / 桌面','编辑后台']
const select=label=>text('.fb-platforms button',label)
await c('Runtime.enable');await c('Page.enable')
await c('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await c('Page.navigate',{url:base+'#case/fenbi'});await sleep(1000)
await check('Android initial actual list','document.querySelectorAll(".fb-bankpaper").length===17&&document.querySelectorAll(".fb-papergroup").length===10')
for(const dark of [false,true]){
 if(await ev('document.documentElement.classList.contains("dark")')!==dark)await click('[aria-label="切换案例明暗主题"]')
 for(const width of [1440,390]){
   await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
   for(const p of platforms){await select(p);await check(p+'/'+width+'/'+dark,'document.querySelectorAll(".fb-bankpaper").length===17&&document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector(".fb-banklist").scrollWidth<=document.querySelector(".fb-banklist").clientWidth+2')}
 }
}
await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await select('Android')
await click('[aria-label="全部收起"]');await check('collapse all','document.querySelectorAll(".fb-bankpaper").length===0')
await value('[aria-label="搜索套卷或试卷"]','星期四');await check('search auto opens ancestors','document.querySelectorAll(".fb-bankpaper").length===1&&document.querySelector(".fb-bankpaper").innerText.includes("星期四")')
await click('[aria-label="清除搜索"]');await check('previous collapse kept','document.querySelectorAll(".fb-bankpaper").length===0')
await click('[aria-label="全部展开"]');await click('[aria-label="展开 星期一 · 资料分析（上）题目结构"]');await check('sections and materials','document.querySelector("[data-paper=w11]").innerText.includes("材料一")')
await click('[aria-label="查看 星期四 · 资料分析（下）"]');await check('paper detail follows row','document.querySelector(".fb-bankdetail h3").innerText.includes("星期四")')
await text('.fb-bank button','返回全部套卷');await check('return preserves list','document.querySelectorAll(".fb-bankpaper").length===17&&document.querySelector("[data-paper=w11]").innerText.includes("材料一")')
await value('[aria-label="试卷来源"]','服务端','change');await check('server filter','document.querySelectorAll(".fb-bankpaper").length===4')
await click('[aria-label="下载 星期二 · 综合练习"]');await check('download confirmation','document.querySelector("[role=dialog]").innerText.includes("下载此试卷")')
await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
await check('Escape cancels without mutation','!document.querySelector("[role=dialog]")&&document.querySelectorAll(".fb-bankpaper").length===4')
await click('[aria-label="下载 星期二 · 综合练习"]');await text('[role=dialog] button','确认下载');await check('download state follows detail','document.querySelector(".fb-bankdetail").innerText.includes("已下载")')
await text('.fb-bank button','返回全部套卷');await check('download updates filtered list','document.querySelectorAll(".fb-bankpaper").length===3')
await select('学习 Web / 桌面');await value('[aria-label="练习状态"]','已完成','change');await check('web progress filter','document.querySelectorAll(".fb-bankpaper").length===3')
await select('编辑后台');await text('.fb-banktoolbar button','归档');await check('archive separate','document.querySelectorAll(".fb-bankpaper").length===1&&document.querySelector(".fb-bankpaper").innerText.includes("归档")')
await text('.fb-banktoolbar button','本机草稿');await check('local drafts separate','document.querySelector(".fb-bankpaper").innerText.includes("待编辑示例卷")')
await click('[aria-label="新建套卷"]');await value('[role=dialog] [aria-label="套卷名称"]','演示新套卷');await text('[role=dialog] button','确认新建');await check('new synthetic set visible','document.querySelector(".fb-banklist").innerText.includes("演示新套卷")')
await select('Android');await value('[aria-label="试卷来源"]','全部','change');await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
const point=await ev('(()=>{let e=document.querySelector(\'[aria-label="查看 星期四 · 资料分析（下）"]\');e.scrollIntoView({block:"center",behavior:"instant"});let r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}})()')
assert(point.hit&&point.h>=48,'Android target hit and size')
await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y}]});await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await check('actual CDP touch opens paper','document.querySelector(".fb-bankdetail h3").innerText.includes("星期四")')
if(process.env.FENBI_BANK_SCREENSHOT){const img=await c('Page.captureScreenshot',{format:'png'});await writeFile(process.env.FENBI_BANK_SCREENSHOT,Buffer.from(img.data,'base64'))}
console.log(JSON.stringify({checks:checks.length,passed:checks,errors},null,2));assert.deepEqual(errors,[]);ws.close()
