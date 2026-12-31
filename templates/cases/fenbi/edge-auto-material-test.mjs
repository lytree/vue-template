import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const base=process.env.FENBI_CASE_APP||'http://127.0.0.1:5213/'
const debug=process.env.FENBI_WHOLE_CDP||'http://127.0.0.1:49213'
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
const click=async sel=>{assert(await until('!!document.querySelector('+JSON.stringify(sel)+')'),sel);await ev('document.querySelector('+JSON.stringify(sel)+').click()');await sleep(110)}
const shot=async name=>{if(!shotDir)return;await mkdir(shotDir,{recursive:true});const r=await c('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(join(shotDir,name+'.png'),Buffer.from(r.data,'base64'))}
const metrics=async(width,height)=>{await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await sleep(180)}
const nav=async(view,whole,dark)=>{await c('Page.navigate',{url:base+'?view='+view+(whole?'&whole='+whole:'')+'#case/fenbi'});await sleep(150);await c('Page.reload',{ignoreCache:true});assert(await until('!!document.querySelector(".fb-device")'));if(await ev('document.documentElement.classList.contains("dark")')!==dark)await click('[aria-label="切换案例明暗主题"]')}
const group=async(id)=>ev('(()=>{const g=[...document.querySelectorAll("[data-material-id="+JSON.stringify('+JSON.stringify(id)+')+"]")].find(x=>x.getClientRects().length>0),p=g.querySelector(".fb-auto-material-panel"),b=g.querySelector(".fb-auto-material-body"),q=g.querySelector(".fb-auto-material-questions"),h=g.closest(".fb-material-host"),s=getComputedStyle(g),pr=p.getBoundingClientRect(),qr=q.getBoundingClientRect();return {columns:s.gridTemplateColumns,split:pr.right<qr.left&&Math.abs(pr.top-qr.top)<650,position:getComputedStyle(p).position,overflow:getComputedStyle(b).overflowY,container:h.clientWidth,host:h.dataset.materialSplit,materialCount:g.querySelectorAll(".fb-auto-material-panel").length,qCount:q.children.length,stacked:pr.bottom<=qr.top+1,bodyHeight:b.clientHeight,bodyScroll:b.scrollHeight}})()')
const expectMode=async(id,split,questionCount)=>{const d=await group(id);assert.equal(d.materialCount,1);assert.equal(d.qCount,questionCount);assert.equal(d.columns.split(' ').length,split?2:1,JSON.stringify(d));assert.equal(d.position,split?'sticky':'static',JSON.stringify(d));if(split)assert.equal(d.overflow,'auto');else assert(d.stacked,JSON.stringify(d));return d}
const sheetJump=async n=>{await click('.fb-full-exam .fb-full-sheet-trigger');assert.equal(await ev('document.querySelectorAll(".fb-full-exam .fb-sheet-cell").length'),130);await click('.fb-full-exam [aria-label^="第 '+n+' 题，"]');await sleep(225)}
const noOverflow=async()=>assert(await ev('document.documentElement.scrollWidth<=innerWidth+1&&(!document.querySelector(".fb-full-exam-scroll")||document.querySelector(".fb-full-exam-scroll").scrollWidth<=document.querySelector(".fb-full-exam-scroll").clientWidth+1)'))
await c('Runtime.enable');await c('Page.enable');await c('Network.enable')
let checks=0,independent=0
for(const dark of [false,true])for(const [width,height,split] of [[1440,900,true],[1024,768,true],[820,900,false],[390,844,false],[320,568,false],[1600,360,false],[2600,600,false]]){
 await metrics(width,height);const suffix=(dark?'dark':'light')+'-'+width+'x'+height
 await nav('Web-48-2','1',dark);assert(await until('document.querySelectorAll(".fb-full-exam [data-exam-question]").length===130'))
 assert(await ev('document.querySelector("[data-exam-question=\\"1\\"]").closest("[data-material-id]")===null'))
 await sheetJump(111);const first=await expectMode('data',split,5);await shot('material-data-'+suffix)
 if(split){
  const before=await ev('(()=>{const h=document.querySelector(".fb-full-exam-scroll"),p=document.querySelector(" .fb-full-exam [data-material-id=data] .fb-auto-material-panel");return {scroll:h.scrollTop,top:p.getBoundingClientRect().top}})()')
  await ev('document.querySelector(".fb-full-exam-scroll").scrollTop+=75');await sleep(120)
  const after=await ev('(()=>{const h=document.querySelector(".fb-full-exam-scroll"),p=document.querySelector(" .fb-full-exam [data-material-id=data] .fb-auto-material-panel");return {scroll:h.scrollTop,top:p.getBoundingClientRect().top}})()')
  assert(after.scroll>before.scroll&&Math.abs(after.top-before.top)<=4,JSON.stringify({before,after,first}))
  if(first.bodyScroll>first.bodyHeight+5){const a=await ev('document.querySelector(".fb-full-exam-scroll").scrollTop');await ev('document.querySelector(" .fb-full-exam [data-material-id=data] .fb-auto-material-body").scrollTop=55');await sleep(90);assert(await ev('document.querySelector(" .fb-full-exam [data-material-id=data] .fb-auto-material-body").scrollTop>0'));assert.equal(await ev('document.querySelector(".fb-full-exam-scroll").scrollTop'),a);independent++}
 }
 await click('[data-exam-question="111"] button.fb-option:first-child');await sheetJump(116);await expectMode('essay',split,3);await shot('material-essay-'+suffix)
 await sheetJump(119);assert(await ev('document.querySelector("[data-exam-question=\\"119\\"]").closest("[data-material-id]")===null'));await shot('ordinary-'+suffix)
 await sheetJump(111);assert(await ev('document.querySelector("[data-exam-question=\\"111\\"] button.fb-option:first-child").getAttribute("aria-pressed")==="true"'));await noOverflow()
 checks++;console.log(suffix,'full exam',split?'SPLIT':'STACK','PASS',JSON.stringify(first))
}
assert(independent>0,'at least one real left material overflows and scrolls independently')
await metrics(1440,900);await nav('Web-48-2','1',false);await sheetJump(111);await expectMode('data',true,5);await click('[data-exam-question="111"] button.fb-option:first-child');await metrics(390,844);await expectMode('data',false,5);assert(await ev('document.querySelector("[data-exam-question=\\"111\\"] button.fb-option:first-child").getAttribute("aria-pressed")==="true"'));await metrics(1440,900);await expectMode('data',true,5)
for(const dark of [false,true])for(const [width,height] of [[1800,1000],[390,844],[1800,360]]){
 await metrics(width,height);await nav('Web-48-2','sample',dark);assert(await until('document.querySelectorAll("[data-whole-question]").length===12'))
 const sample=await group('data'),expected=sample.container>=760&&sample.host==='auto';await expectMode('data',expected,5);assert.equal(await ev('!!document.querySelector("[aria-label=材料排版]")'),false)
 await ev('(()=>{const s=document.querySelector("[aria-label=题号选择]");if(s){s.value="5";s.dispatchEvent(new Event("change",{bubbles:true}))}})()');await sleep(180)
 await shot('sample-'+(dark?'dark':'light')+'-'+width+'x'+height)
 await nav('Web-52-6',null,dark);assert(await until('document.querySelectorAll("[data-study-question]").length===5'))
 const study=await group('study-shared'),expectedStudy=study.container>=760&&study.host==='auto';await expectMode('study-shared',expectedStudy,5);assert.equal(await ev('!!document.querySelector("[aria-label=收起材料]")'),false)
 await click('[data-study-question="0"] .fb-option:first-child');await click('[aria-label="下一题"]');await click('[aria-label="上一题"]');assert(await ev('document.querySelector("[data-study-question=\\"0\\"] .fb-option:first-child").getAttribute("aria-pressed")==="true"'));await shot('study-'+(dark?'dark':'light')+'-'+width+'x'+height);await noOverflow();checks+=2
 console.log('sample/study',width,height,dark?'dark':'light',expected,expectedStudy)
}
await metrics(1440,900);await nav('Android-2-2','1',false);assert(await until('document.querySelectorAll(".fb-full-exam[data-exam-platform=android] [data-exam-question]").length===130'));assert.equal(await ev('!!document.querySelector(".fb-full-exam .fb-auto-material-run")'),false)
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert(net.every(u=>u.startsWith(base)||u.startsWith('data:')||u.startsWith('blob:')),JSON.stringify(net.filter(u=>!u.startsWith(base))))
console.log('Automatic material real Edge:',checks,'/26; independent material scroll',independent,'cases; live resize + Android mobile unchanged; no JS errors, warnings, external requests or overflow');ws.close()
