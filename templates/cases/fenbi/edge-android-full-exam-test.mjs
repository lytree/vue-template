import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const base=process.env.FENBI_CASE_APP||'http://127.0.0.1:5208/'
const debug=process.env.FENBI_WHOLE_CDP||'http://127.0.0.1:49208'
const shotDir=process.env.FENBI_WHOLE_SCREEN_DIR
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let target
for(let i=0;i<90&&!target;i++){try{target=(await(await fetch(debug+'/json/list')).json()).find(t=>t.type==='page'&&t.url.includes(new URL(base).host))}catch{}if(!target)await sleep(100)}
assert(target,'isolated Edge target')
const ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map(),errors=[],warnings=[],net=[]
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let n=0
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const f=pending.get(m.id);pending.delete(m.id);f?.(m)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&['warning','error'].includes(m.params.type))warnings.push(m.params.args.map(x=>x.value||x.description).join(' '));else if(m.method==='Network.requestWillBeSent')net.push(m.params.request.url)}
const c=(method,params={})=>new Promise((r,j)=>{const id=++n;pending.set(id,m=>m.error?j(m.error):r(m.result));ws.send(JSON.stringify({id,method,params}))})
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const until=async expr=>{for(let i=0;i<80;i++){if(await ev(expr))return true;await sleep(75)}return false}
const click=async sel=>{assert(await until('!!document.querySelector('+JSON.stringify(sel)+')'),sel);await ev('document.querySelector('+JSON.stringify(sel)+').click()');await sleep(140)}
const tap=async sel=>{const b=await ev('(()=>{const r=document.querySelector('+JSON.stringify(sel)+').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[b]});await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(200)}
const shot=async name=>{if(!shotDir)return;await mkdir(shotDir,{recursive:true});const r=await c('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(join(shotDir,name+'.png'),Buffer.from(r.data,'base64'))}
await c('Runtime.enable');await c('Page.enable');await c('Network.enable');await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
let checks=0
for(const dark of [false,true])for(const [width,height] of [[360,800],[800,1280],[1280,800]]){
 await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
 const suffix=(dark?'dark':'light')+'-'+width+'x'+height
 await c('Page.navigate',{url:base+'?view=Android-2-2&whole=1#case/fenbi'});await sleep(160);await c('Page.reload',{ignoreCache:true})
 assert(await until('document.querySelectorAll(".fb-full-exam[data-exam-platform=android] [data-exam-question]").length===130'))
 if(await ev('document.documentElement.classList.contains("dark")')!==dark)await click('[aria-label="切换案例明暗主题"]')
 const layout=await ev('(()=>{const r=document.querySelector(".fb-full-exam").getBoundingClientRect(),h=document.querySelector("[data-android-exam-toolbar]").getBoundingClientRect(),s=document.querySelector(".fb-full-exam-scroll"),b=document.querySelector(".fb-full-exam-bottom").getBoundingClientRect(),q=document.querySelector("[data-exam-question]");const targets=[...document.querySelectorAll(".fb-android-exam-top button, .fb-full-sheet-trigger, [data-exam-question] .fb-icon")];return {x:r.x,y:r.y,w:r.width,h:r.height,top:h.top,bottom:b.bottom,scroll:s.scrollHeight,client:s.clientHeight,sw:s.scrollWidth,cw:s.clientWidth,chapters:document.querySelectorAll(".fb-full-exam-chapter").length,targets:targets.every(e=>{const r=e.getBoundingClientRect();return r.width>=47.9&&r.height>=47.9}),gesture:!!document.querySelector(".fb-android-gesture"),options:getComputedStyle(q.querySelector(".fb-option")).backgroundColor}})()')
 assert.equal(layout.x,0);assert.equal(layout.y,0);assert.equal(layout.w,width);assert.equal(layout.h,height);assert.equal(layout.top,0);assert.equal(layout.bottom,height);assert.equal(layout.chapters,5);assert(layout.scroll>layout.client*10);assert(layout.sw<=layout.cw+1,JSON.stringify(layout));assert(layout.targets,JSON.stringify(layout));assert(layout.gesture)
 await shot('android-start-'+suffix)
 await click('[data-exam-question="1"] .fb-option:first-child');assert.equal(await ev('document.querySelector(".fb-full-exam progress").value'),1)
 await click('.fb-full-exam [aria-label="标记第 1 题"]')
 await click('.fb-full-exam [aria-label="收藏第 1 题"]')
 await click('.fb-full-exam [aria-label="第 1 题笔记"]')
 await ev('(()=>{const t=document.querySelector("[aria-label=\\"第 1 题笔记内容\\"]");t.value="Android 独立整卷验证";t.dispatchEvent(new Event("input",{bubbles:true}))})()')
 await click('.fb-full-exam [aria-label="第 1 题笔记"]')
 assert(await ev('document.querySelector(".fb-full-sheet-trigger").textContent.includes("1/130")'))
 await click('[aria-label="暂停计时"]');const elapsed=await ev('document.querySelector("[aria-label=演示已用时间]").textContent');await sleep(1100);assert.equal(await ev('document.querySelector("[aria-label=演示已用时间]").textContent'),elapsed)
 await click('[aria-label="继续计时"]');await sleep(1150);assert.notEqual(await ev('document.querySelector("[aria-label=演示已用时间]").textContent'),elapsed)
 await click('.fb-full-sheet-trigger');assert.equal(await ev('document.querySelectorAll(".fb-sheet-backdrop.is-android .fb-sheet-cell").length'),130);assert(await ev('!!document.querySelector(".fb-full-exam .fb-sheet-cell.is-marked")'));assert(await ev('[...document.querySelectorAll(".fb-sheet-cell")].every(e=>{const r=e.getBoundingClientRect();return r.width>=47.9&&r.height>=47.9})'));assert(await ev('(()=>{const b=document.querySelector(".fb-full-exam .fb-sheet-submit"),s=getComputedStyle(b),lum=c=>{const a=c.match(/[0-9.]+/g).slice(0,3).map(x=>{x=Number(x)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};return (Math.max(lum(s.color),lum(s.backgroundColor))+.05)/(Math.min(lum(s.color),lum(s.backgroundColor))+.05)>=4.5})()'));await shot('android-sheet-'+suffix)
 await ev('[...document.querySelectorAll(".fb-full-exam .fb-sheet-cell")].at(-1).click()');await sleep(240)
 assert(await ev('document.querySelector(".fb-android-exam-position").textContent.includes("130 / 130")'));await shot('android-last-'+suffix)
 await click('[data-android-exam-toolbar] [aria-label="交卷"]');assert(await until('!!document.querySelector(".fb-full-exam .fb-submit-dialog")'));assert(await ev('(()=>{const d=document.querySelector(".fb-full-exam .fb-submit-dialog");return d.scrollWidth<=d.clientWidth+1})()'));await shot('android-confirm-'+suffix)
 await click('.fb-full-exam [data-submit-confirm]');assert(await until('document.querySelector(".fb-android-exam-top").textContent.includes("已交卷")'));assert.equal(await ev('document.querySelectorAll(".fb-full-exam [data-exam-question] button.fb-option").length'),0);await shot('android-review-'+suffix)
 assert(await ev('document.documentElement.scrollWidth<=innerWidth+1'));checks++
 console.log(suffix,'Android 130-card immersive exam PASS')
}
await c('Emulation.setTouchEmulationEnabled',{enabled:false});await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
await c('Page.navigate',{url:base+'?view=Web-48-2&whole=1#case/fenbi'});await sleep(160);await c('Page.reload',{ignoreCache:true})
assert(await until('document.querySelectorAll(".fb-full-exam[data-exam-platform=web] [data-exam-question]").length===130'));assert.equal(await ev('!!document.querySelector("[data-android-exam-toolbar]")'),false)
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert(net.every(u=>u.startsWith(base)||u.startsWith('data:')||u.startsWith('blob:')),JSON.stringify(net.filter(u=>!u.startsWith(base))))
console.log('Android real Edge:',checks,'/6; Web chrome regression PASS; no JS errors, warnings, external requests or overflow');ws.close()
