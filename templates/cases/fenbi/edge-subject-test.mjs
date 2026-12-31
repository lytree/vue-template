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
await c('Runtime.enable');await c('Page.enable')
const report=[]
try{
for(const [platform,width,height] of [['android',320,568],['android',820,1180],['web',1600,900],['web',1024,440],['editor',1366,900]])for(const dark of [false,true])for(let i=0;i<4;i++){
 const view='subject-'+platform+'-'+i
 await metrics(width,height);await nav(view,null,dark)
 assert(await until('!!document.querySelector(".ss-grid")'),view)
 await ev('document.querySelector(".ss").scrollIntoView({block:"start"})')
 await sleep(220)
 const size=await ev('(()=>{const a=document.querySelector(".ss");return [a.clientWidth,a.scrollWidth,document.documentElement.scrollWidth,document.documentElement.classList.contains("dark"),getComputedStyle(a.querySelector(".ss-grid")).gridTemplateColumns]})()')
 console.log(view,width,dark,size)
 report.push({view,width,height,dark,size})
 await shot(view+'-'+width+'-'+(dark?'dark':'light'))
assert.equal(size[4].split(" ").length,width===320?1:2)
if(platform==='android'&&width===320){
 const press=async label=>{assert(await ev('(()=>{const b=[...document.querySelectorAll(".ss button")].find(x=>x.innerText.trim()==='+JSON.stringify(label)+'||x.title==='+JSON.stringify(label)+');if(!b)return false;b.click();return true})()'),label);await sleep(90)}
 const choose=async (selector,index)=>{await ev('(()=>{const s=document.querySelector('+JSON.stringify(selector)+');s.selectedIndex='+index+';s.dispatchEvent(new Event("change",{bubbles:true}))})()');await sleep(90)}
 if(i===0){await choose('.ss select',3);assert(await ev('!!document.querySelector(".ss-focus")'));await press('材料同屏')}
 if(i===1){
 await ev('(()=>{const a=document.querySelector(".ss textarea");a.value="雨夜";a.dispatchEvent(new Event("input",{bubbles:true}))})()')
 await press('确认本题');assert(await ev('!document.querySelector(".ss mark")&&!document.querySelector(".ss").innerText.includes("等待末班车")'))
 await press('交卷预览');await press('确认整卷交卷');assert(await ev('document.querySelector(".ss mark").innerText.includes("末班车")'))
 }
 if(i===2){await choose('.ss-row label:nth-child(2) select',1);await press('拍摄模拟照片');await press('上传');await press('模拟截止');assert(await ev('document.querySelector(".ss").innerText.includes("超时未收件")'))}
 if(i===3){await choose('.ss-grid select',1);await press('批量确认');await choose('.ss-grid select',2);assert(await ev('document.querySelector(".ss-grid select").value==="opens"&&!document.querySelector(".ss").innerText.includes("答对")'));await press('定位漏空');assert(await ev('document.activeElement===document.querySelectorAll(".ss-grid select")[1]'))}
 await shot(view+'-interaction-'+(dark?'dark':'light'))
}
}
await writeFile(join(shotDir,'report.json'),JSON.stringify({report,errors},null,2))
assert(report.every(({size,width,dark})=>size[0]>0&&size[1]<=size[0]+1&&size[2]<=width+1&&size[3]===dark))
assert.equal(errors.length,0)
}catch(e){console.error(errors,await ev("location.href+document.body.innerText.slice(0,300)"));throw e}finally{ws.close()}