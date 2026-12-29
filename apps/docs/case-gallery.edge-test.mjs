import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const base=process.env.MIST_CASE_APP||'http://127.0.0.1:5181/'
const debug=process.env.MIST_CASE_CDP||'http://127.0.0.1:49122'
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let target
for(let i=0;i<50&&!target;i++){try{target=(await(await fetch(debug+'/json/list')).json()).find(t=>t.type==='page')}catch{}if(!target)await wait(150)}
assert(target,'Edge CDP target not found')
const ws=new WebSocket(target.webSocketDebuggerUrl), pending=new Map(), errors=[], checks=[]
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
let serial=0
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);p?.(m)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)}
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;pending.set(id,m=>m.error?reject(m.error):resolve(m.result));ws.send(JSON.stringify({id,method,params}))})
const js=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const until=async expr=>{for(let i=0;i<80;i++){if(await js(expr))return true;await wait(70)}return false}
const check=async(name,expr)=>{const ok=await until(expr);checks.push({name,ok});assert(ok,name)}
const click=async sel=>{await js('document.querySelector('+JSON.stringify(sel)+').click()');await wait(100)}
const text=async label=>{await js('[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==='+JSON.stringify(label)+').click()');await wait(100)}
const fill=async(sel,value)=>{await js('(()=>{const el=document.querySelector('+JSON.stringify(sel)+');el.value='+JSON.stringify(value)+';el.dispatchEvent(new Event("input",{bubbles:true}))})()');await wait(100)}
const choose=async(sel,value)=>{await js('(()=>{const el=document.querySelector('+JSON.stringify(sel)+');el.value='+JSON.stringify(value)+';el.dispatchEvent(new Event("change",{bubbles:true}))})()');await wait(100)}
const navigate=async path=>{await send('Page.navigate',{url:new URL(path,base).href});await wait(500);await send('Page.reload',{ignoreCache:true});await wait(500)}
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await navigate('#brand');await check('generic palette only','document.body.innerText.includes("设计基础")&&!document.body.innerText.includes("粉笔 App · 用色参考")&&document.body.innerText.includes("字体与尺度")');await navigate('#cases');await check('gallery loads','!!document.querySelector(".project-gallery")&&document.querySelectorAll(".pc-row").length===16')
await check('all cases total','document.querySelector(".pc-tabbar").innerText.includes("154 个视图")')
await click('[aria-label="下一页案例"]');await check('pagination 17–32','document.querySelector(".pc-index > div:last-child .pc-paging:last-child").innerText.includes("17–32")')
await fill('input[aria-label="搜索全部设计案例"]','媒体 审核'); await check('combined words','document.querySelectorAll(".pc-row").length===1&&document.querySelector(".pc-row").innerText.includes("媒体审核")')
const mediaLink=await js('document.querySelector(".pc-row-main").getAttribute("href")')
await click('button[aria-label="界面说明 媒体审核"]');await check('per-screen docs','document.querySelector(".pc-screen-spec").innerText.includes("治理")||document.querySelector(".pc-screen-spec").innerText.includes("置信度")')
await check('component docs included','document.querySelector(".pc-document").innerText.includes("COMPONENTS.md")')
await js('[...document.querySelectorAll(".pc-document summary")].find(x=>x.textContent.includes("COMPONENTS.md")).click()');await check('rendered component API table','!!document.querySelector("details[open] .pc-document-table table")&&document.querySelector("details[open] .pc-document-table").innerText.includes("GovernanceDataTable")')
await text('组件映射');await check('governance mapping','document.querySelector(".pc-component-grid").innerText.includes("媒体元数据治理")')
await text('界面索引'); await choose('select[aria-label="筛选产品"]','fenbi');await fill('input[aria-label="搜索全部设计案例"]','QuestionReviewActivity');await choose('select[aria-label="筛选平台或模块"]','Android');await check('Fenbi source + Android filter','document.querySelectorAll(".pc-row").length>0&&[...document.querySelectorAll(".pc-row")].every(x=>x.innerText.includes("Android")&&x.innerText.includes("QuestionReviewActivity"))')
const fenbiLink=await js('document.querySelector(".pc-row-main").getAttribute("href")')
await choose('select[aria-label="案例链接配色"]','mist');await check('MIST links','document.querySelector(".pc-row-main").getAttribute("href").includes("palette=mist")')
await fill('input[aria-label="搜索全部设计案例"]','完全不存在的样例');await check('empty state','!!document.querySelector(".pc-empty")');await text('清除筛选');await check('reset search','document.querySelectorAll(".pc-row").length===16')
await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await check('keyboard focus','document.activeElement!==document.body')
for(const dark of [false,true]){
 if(await js('document.documentElement.classList.contains("dark")')!==dark)await click('button[aria-label="切换明暗预览"]')
 for(const width of [1440,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
   for(const label of ['界面索引','组件映射','界面文档']){await text(label);await check(width+' '+dark+' '+label,'document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector(".pc-index").scrollWidth<=document.querySelector(".pc-index").clientWidth+2')}
 }
}
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
const point=await js('(()=>{const b=[...document.querySelectorAll(".pc-tabs button")].find(x=>x.textContent.trim()==="界面索引");b.scrollIntoView({block:"center"});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()')
await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
await check('real touch tab + touch target','!!document.querySelector(".pc-row")&&[...document.querySelectorAll(".pc-tabs button,.pc-doc-icon")].every(x=>x.getBoundingClientRect().height>=43.8)')
if(process.env.MIST_CASE_SCREENSHOT){const i=await send('Page.captureScreenshot',{format:'png'});await writeFile(process.env.MIST_CASE_SCREENSHOT,Buffer.from(i.data,'base64'))}
await send('Emulation.setTouchEmulationEnabled',{enabled:false});await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
await navigate(mediaLink);await check('OpenList direct link','!!document.querySelector(".ol-case-catalog")&&document.querySelector(".ol-case-content").innerText.includes("媒体审核")')
await navigate(fenbiLink);await check('Fenbi direct link','!!document.querySelector(".fb-case")&&!!document.querySelector(".fb-content")&&document.querySelector(".fb-platforms .fb-active").textContent.includes("Android")')
console.log(JSON.stringify({passed:checks.length,total:checks.length,checks,errors},null,2));assert.deepEqual(errors,[]);ws.close()
