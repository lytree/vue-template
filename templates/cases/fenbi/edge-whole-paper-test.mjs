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
 await c('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false})
 const suffix=(dark?'dark':'light')+'-'+width
 await nav('Android-2-2',true,dark)
 assert(await until('document.querySelectorAll("[data-whole-question]").length===12'))
 assert(await ev('document.querySelector("[data-whole-question=\\"1\\"] .fb-whole-option").getBoundingClientRect().height>=48'),'touch target')
 assert.equal(await ev('getComputedStyle(document.querySelector(".fb-whole-material-pane")).display!=="none"'),width===1440)
 await shot('android-reading-'+suffix);await changeSelect('[aria-label="跳至题号"]','5');assert(await ev('document.querySelector(".fb-whole-material-pane").innerText.includes("城市公共服务统计")'));await shot('android-material-'+suffix);await changeSelect('[aria-label="跳至题号"]','1')
 await click('[data-whole-question="1"] [aria-label^="C "]');await click('[data-whole-question="2"] [aria-label^="A "]');await click('[data-whole-question="2"] [aria-label^="C "]');await click('[data-whole-question="3"] [aria-label^="A "]')
 await input('[aria-label="第 4 题填空答案"]','20');await input('[aria-label="第 11 题主观答案"]','合成作答')
 assert(await ev('document.querySelector(".fb-whole-summary").innerText.includes("5/12")'))
 await button('答题卡');assert.equal(await ev('document.querySelectorAll(".fb-sheet-cell").length'),12);await shot('android-answer-sheet-'+suffix)
 await click('[aria-label^="第 12 题，"]');await button('单题');assert(await ev('document.querySelectorAll("[data-whole-question]").length===1&&!!document.querySelector("[data-whole-question=\\"12\\"]")'))
 await button('整套连续');await button('交卷');assert(await until('document.querySelector(".fb-submit-summary")?.innerText.includes("未作答题号")'));await shot('android-confirm-'+suffix)
 await click('[data-submit-confirm]');assert(await ev('document.querySelectorAll("button.fb-whole-option").length===0'));await button('待评');assert.equal(await ev('document.querySelectorAll("[data-whole-question]").length'),1);await noOverflow('Android '+suffix);checks++

 await nav('Web-48-2',true,dark);assert(await until('document.querySelectorAll("[data-whole-question]").length===12'));await button('载入已交卷示例')
 assert(await ev('document.querySelector(".fb-whole-results").innerText.includes("67%")'));await shot('web-review-'+suffix);await button('错题')
 assert.deepEqual(await ev('[...document.querySelectorAll("[data-whole-question]")].map(e=>e.dataset.wholeQuestion)'),['2','8','10'])
 assert(await ev('[...document.querySelectorAll(".fb-whole-option")].every(e=>getComputedStyle(e).backgroundColor==="rgba(0, 0, 0, 0)")'))
 assert(await ev('document.querySelectorAll(".fb-whole-option .fb-abc.fb-correct").length>0'))
 await click('[aria-label="收藏第 10 题"]');await click('[aria-label="第 10 题笔记"]');await input('[aria-label="第 10 题笔记内容"]','记录合成解题思路');await click('[aria-label="第 10 题笔记"]');await button('收藏');assert(await ev('document.querySelector("[data-whole-question=\\"10\\"]").innerText.includes("记录合成解题思路")'));await button('未答');assert.equal(await ev('document.querySelectorAll("[data-whole-question]").length'),1)
 await button('答题卡');assert(await ev('!!document.querySelector(".fb-answer-sheet")&&!document.querySelector(".fb-sheet-submit-inline")'));await button('继续查看');await noOverflow('Web '+suffix);checks++

 await nav('-80-3',false,dark);assert(await until('document.querySelectorAll("[data-whole-question]").length===12'));assert(await ev('document.querySelectorAll("button.fb-whole-option").length===0'));await button('显示答案');assert(await ev('!!document.querySelector(".fb-whole-option .fb-correct")'));await shot('editor-full-'+suffix)
 await button('A4 样张');assert(await until('document.querySelectorAll("[data-a4-page]").length===4'));const pages=await checkA4(4);assert.deepEqual(pages.flatMap(x=>x.questions),Array.from({length:12},(_,i)=>i+1));await shot('editor-a4-'+suffix)
 await button('教师版');await checkA4(4);assert(await ev('document.querySelector("[data-a4-page=\\"4\\"]").innerText.includes("人工评阅参考")'));await noOverflow('Editor '+suffix);checks++

 await nav('Android-19-19',false,dark);assert(await until('!!document.querySelector("[data-a4-page=\\"1\\"]")'));await checkA4(1);await click('[aria-label="下一页"]');await checkA4(1);assert(await ev('!!document.querySelector(".fb-whole-diagram")'));await click('[aria-label="下一页"]');await click('[aria-label="下一页"]');const print=await checkA4(1);assert.deepEqual(print[0].questions,[10,11,12]);assert(await ev('document.querySelector("[aria-label=\\"下一页\\"]").disabled'));await shot('android-a4-page4-'+suffix);await noOverflow('Android print '+suffix);checks++

 await nav('-89-12',false,dark);await button('打开导出');await button('逐页预览');assert(await until('document.querySelectorAll("[data-a4-page]").length===4'));const exported=await checkA4(4);assert.deepEqual(exported.flatMap(x=>x.questions),Array.from({length:12},(_,i)=>i+1));await button('125%');await checkA4(4);await shot('web-export-'+suffix);await button('模拟会话切换');assert(await ev('document.querySelectorAll("[data-a4-page]").length===0'));await noOverflow('Export '+suffix);checks++
 console.log(JSON.stringify({width,dark,checks,ok:true}))
}
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[])
const external=net.filter(u=>!u.startsWith(base)&&!u.startsWith('data:')&&!u.startsWith('blob:'));assert.deepEqual(external,[])
console.log(JSON.stringify({checks,errors,warnings,externalRequests:external.length}));ws.close()
