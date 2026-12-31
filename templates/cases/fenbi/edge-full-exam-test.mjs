import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const base=process.env.FENBI_CASE_APP||'http://127.0.0.1:5198/'
const debug=process.env.FENBI_WHOLE_CDP||'http://127.0.0.1:49198'
const shotDir=process.env.FENBI_WHOLE_SCREEN_DIR
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let target
for(let i=0;i<90&&!target;i++){try{target=(await(await fetch(debug+'/json/list')).json()).find(t=>t.type==='page'&&t.url.includes(new URL(base).host))}catch{}if(!target)await sleep(100)}
assert(target,'isolated Edge target')
const ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map(),errors=[],warnings=[],net=[]
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
let n=0
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const f=pending.get(m.id);pending.delete(m.id);f?.(m)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&['warning','error'].includes(m.params.type))warnings.push(m.params.args.map(x=>x.value||x.description).join(' '));else if(m.method==='Network.requestWillBeSent')net.push(m.params.request.url)}
const c=(method,params={})=>new Promise((r,j)=>{const id=++n;pending.set(id,m=>m.error?j(m.error):r(m.result));ws.send(JSON.stringify({id,method,params}))})
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const until=async expr=>{for(let i=0;i<60;i++){if(await ev(expr))return true;await sleep(75)}return false}
const click=async sel=>{assert(await until('!!document.querySelector('+JSON.stringify(sel)+')'),sel);await ev('document.querySelector('+JSON.stringify(sel)+').click()');await sleep(180)}
const button=async label=>{const expr='[...document.querySelectorAll(".fb-content button, .fb-sync-export button")].find(x=>x.textContent.trim()==='+JSON.stringify(label)+'&&x.getClientRects().length>0&&!x.disabled)';assert(await until('!!('+expr+')'),label);await ev(expr+'.click()');await sleep(180)}
const changeSelect=async(sel,value)=>{await ev('(()=>{const el=document.querySelector('+JSON.stringify(sel)+');el.value='+JSON.stringify(value)+';el.dispatchEvent(new Event("change",{bubbles:true}))})()');await sleep(200)}
const input=async(sel,value)=>{await ev('(()=>{const el=document.querySelector('+JSON.stringify(sel)+');el.value='+JSON.stringify(value)+';el.dispatchEvent(new Event("input",{bubbles:true}))})()');await sleep(70)}
const nav=async(id,whole,dark)=>{await c('Page.navigate',{url:base+'?view='+encodeURIComponent(id)+(whole?'&whole=sample':'')+'#case/fenbi'});await sleep(140);await c('Page.reload',{ignoreCache:true});assert(await until('!!document.querySelector(".fb-device")'),id);if(await ev('document.documentElement.classList.contains("dark")')!==dark)await click('[aria-label="切换案例明暗主题"]')}
const shot=async name=>{if(!shotDir)return;await mkdir(shotDir,{recursive:true});const r=await c('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(join(shotDir,name+'.png'),Buffer.from(r.data,'base64'))}
const noOverflow=async name=>assert(await ev('document.documentElement.scrollWidth<=innerWidth+1'),name+' page overflow')
const checkA4=async(expected)=>{
 const rows=await ev('[...document.querySelectorAll(".fb-whole-a4")].map(e=>({page:e.dataset.a4Page,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,client:e.querySelector(".fb-whole-a4-body").clientHeight,scroll:e.querySelector(".fb-whole-a4-body").scrollHeight,questions:[...e.querySelectorAll("[data-print-question]")].map(q=>Number(q.dataset.printQuestion))}))')
 assert.equal(rows.length,expected)
 for(const row of rows){assert(Math.abs(row.h/row.w-297/210)<0.025,JSON.stringify(row));assert(row.scroll<=row.client+2,'A4 contents overflow: '+JSON.stringify(row))}
 return rows
}
await c('Runtime.enable');await c('Page.enable');await c('Network.enable')
let checks=0
for(const dark of [false,true])for(const width of [1440,390]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
 const suffix=(dark?'dark':'light')+'-'+width
 await c('Page.navigate',{url:base+'?view='+(width===390?'Android-2-2':'Web-48-2')+'&whole=1#case/fenbi'})
 await sleep(180);await c('Page.reload',{ignoreCache:true})
 assert(await until('document.querySelectorAll(".fb-full-exam [data-exam-question]").length===130'))
 if(await ev('document.documentElement.classList.contains("dark")')!==dark)await click('[aria-label="切换案例明暗主题"]')
 const layout=await ev('(()=>{const r=document.querySelector(".fb-full-exam").getBoundingClientRect(),h=document.querySelector(".fb-full-exam-top").getBoundingClientRect(),s=document.querySelector(".fb-full-exam-scroll");return {x:r.x,y:r.y,w:r.width,h:r.height,top:h.top,scroll:s.scrollHeight,client:s.clientHeight,sw:s.scrollWidth,cw:s.clientWidth,chapters:document.querySelectorAll(".fb-full-exam-chapter").length}})()')
 assert.equal(layout.x,0);assert.equal(layout.y,0);assert.equal(layout.w,width);assert.equal(layout.h,900);assert.equal(layout.top,0);assert.equal(layout.chapters,5);assert(layout.scroll>layout.client*10);assert(layout.sw<=layout.cw+1)
 await shot('full-exam-start-'+suffix)
 await click('[data-exam-question="1"] .fb-option:nth-child(3)')
 await click('.fb-full-exam [aria-label="标记第 1 题"]')
 assert(await ev('document.querySelector(".fb-full-sheet-trigger").textContent.includes("1/130")'))
 await click('[aria-label="暂停计时"]');const elapsed=await ev('document.querySelector("[aria-label=演示已用时间]").textContent');await sleep(1100);assert.equal(await ev('document.querySelector("[aria-label=演示已用时间]").textContent'),elapsed)
 await click('[aria-label="继续计时"]');await sleep(1150);assert.notEqual(await ev('document.querySelector("[aria-label=演示已用时间]").textContent'),elapsed)
 await click('.fb-full-sheet-trigger');assert.equal(await ev('document.querySelectorAll(".fb-full-exam .fb-sheet-cell").length'),130);assert(await ev('!!document.querySelector(".fb-full-exam .fb-sheet-cell.is-marked")'));await shot('full-exam-sheet-'+suffix)
 await click('.fb-full-exam .fb-sheet-cell:last-child'); // last in first matching chapter can differ; explicit last via all
 await click('.fb-full-sheet-trigger');await ev('[...document.querySelectorAll(".fb-full-exam .fb-sheet-cell")].at(-1).click()');await sleep(230)
 assert(await ev('[...document.querySelectorAll("[data-exam-question]")].at(-1).getBoundingClientRect().bottom<=innerHeight+5'))
 await shot('full-exam-last-'+suffix)
 await ev('[...document.querySelectorAll(".fb-full-exam-top button")].find(x=>x.textContent.trim()==="交卷").click()');assert(await until('!!document.querySelector(".fb-full-exam .fb-submit-dialog")'));await shot('full-exam-confirm-'+suffix)
 await click('.fb-full-exam [data-submit-confirm]');assert(await until('document.querySelector(".fb-full-exam-top").textContent.includes("已交卷")'));assert.equal(await ev('document.querySelectorAll(".fb-full-exam [data-exam-question] button.fb-option").length'),0);await shot('full-exam-review-'+suffix)
 await noOverflow(suffix);checks++
}
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert(net.every(u=>u.startsWith(base)||u.startsWith('data:')||u.startsWith('blob:')),JSON.stringify(net.filter(u=>!u.startsWith(base))))
console.log('Full exam real Edge:',checks,'/4; no JS errors, warnings, external requests or overflow');ws.close()
