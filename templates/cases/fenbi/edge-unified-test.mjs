import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const base=process.env.FENBI_CASE_APP||'http://127.0.0.1:5181/'
const cdp=process.env.FENBI_UNIFIED_CDP||'http://127.0.0.1:49126'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
let target
for(let i=0;i<80&&!target;i++){try{target=(await(await fetch(cdp+'/json/list')).json()).find(t=>t.type==='page'&&t.url.includes('5181'))}catch{}if(!target)await wait(100)}
assert(target,'isolated Edge unavailable')
const ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map(),errors=[],checks=[]
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
let n=0;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)}
const c=(method,params={})=>new Promise((r,j)=>{const id=++n;pending.set(id,m=>m.error?j(m.error):r(m.result));ws.send(JSON.stringify({id,method,params}))})
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const check=async(name,expr)=>{for(let i=0;i<65;i++){try{if(await ev(expr)){checks.push(name);return}}catch{}await wait(100)}throw Error(name)}
const click=async sel=>{await ev('document.querySelector('+JSON.stringify(sel)+').click()');await wait(120)}
const text=async(sel,label)=>{await ev('[...document.querySelectorAll('+JSON.stringify(sel)+')].find(x=>x.textContent.trim()==='+JSON.stringify(label)+').click()');await wait(120)}
const value=async(sel,v,type='input')=>{await ev('(()=>{const e=document.querySelector('+JSON.stringify(sel)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event('+JSON.stringify(type)+',{bubbles:true}))})()');await wait(120)}
const select=p=>text('.fb-platforms button',p),nav=t=>text('.fb-index .fb-navitem',t)
const checkNoSeparate=()=>check('no standalone module','![...document.querySelectorAll(".fb-index h4,.fb-index .fb-navitem")].some(x=>x.textContent.includes("申论"))')
await c('Runtime.enable');await c('Page.enable')
await c('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await c('Page.navigate',{url:base+'?test='+Date.now()+'#case/fenbi'});await wait(900)
await check('full merged catalog','document.querySelectorAll(".fb-bankpaper").length===17&&document.querySelectorAll(".fb-papergroup").length===9')
await checkNoSeparate()
for(const dark of [false,true]){
 if(await ev('document.documentElement.classList.contains("dark")')!==dark)await click('[aria-label="切换案例明暗主题"]')
 for(const width of [1440,390]){
  await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
  for(const p of ['Android','学习 Web / 桌面','编辑后台']){
   await select(p);await check(p+'/'+width+'/'+dark+' catalog','document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector(".fb-banklist").scrollWidth<=document.querySelector(".fb-banklist").clientWidth+2&&document.querySelectorAll(".fb-bankpaper").length===17')
   await checkNoSeparate()
   if(p==='编辑后台'){await nav('主观题评分规则');await check(p+'/'+width+'/'+dark+' embedded signature','!!document.querySelector(\'[aria-label="人工评分规则"]\')&&document.documentElement.scrollWidth<=innerWidth+1')}
   else{await nav('主观题原稿'+(p==='Android'?'管理':'上传'));await check(p+'/'+width+'/'+dark+' shared subject block','!!document.querySelector(".fb-original-list")&&!!document.querySelector(".fb-split")&&document.documentElement.scrollWidth<=innerWidth+1')}
  }
 }
}
await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await select('Android')
await value('[aria-label="题型筛选"]','主观题','change');await check('subjective filter same catalog','document.querySelectorAll(".fb-bankpaper").length===2')
await click('[aria-label="查看 综合分析 · 专项模拟"]');await text('.fb-bank button','开始练习');await check('pure subjective ordinary route','document.querySelector(".fb-head h2").innerText==="普通答题"&&!!document.querySelector(\'[aria-label="主观题答案"]\')&&!document.querySelector(".fb-option")')
await value('[aria-label="主观题答案"]','本地合成的主观答题内容')
await text('.fb-question button','原稿');await click('[aria-label="添加示例原稿"]');await check('originals in same answer block','document.querySelectorAll(".fb-pagecard").length===1')
await text('.fb-head button','交卷');await text('.fb-flow-dialog button','确认交卷');await check('subject-only frozen pending grade','document.querySelector(".fb-stats").innerText.includes("待批改")&&!document.querySelector(".fb-stats").innerText.includes("客观题得分")&&document.querySelector(\'[aria-label="添加示例原稿"]\').disabled')
await select('学习 Web / 桌面');await value('[aria-label="题型筛选"]','混合题型','change');await check('mixed type filter','document.querySelectorAll(".fb-bankpaper").length===1')
await click('[aria-label="查看 星期二 · 综合练习"]');await text('.fb-bank button','开始练习');await check('mixed ordinary route','document.querySelector(".fb-head h2").innerText==="普通作答"&&!!document.querySelector(".fb-option")')
await ev('window.__sharedMaterial=document.querySelector(".fb-material")');await click('.fb-option:nth-child(2)');await click('[aria-label="答题卡"]');await value('[aria-label="答题卡题型筛选"]','主观题','change');await text('.fb-numbergrid button','5')
await check('type jump preserves shared material','window.__sharedMaterial===document.querySelector(".fb-material")&&!!document.querySelector(\'[aria-label="主观题答案"]\')')
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
const point=await ev('(()=>{let e=[...document.querySelectorAll(".fb-question button")].find(x=>x.textContent.trim()==="原稿");e.scrollIntoView({block:"center",behavior:"instant"});let r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}})()');assert(point.hit)
await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y}]});await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await check('actual narrow touch opens same-question original tool','!!document.querySelector(\'[aria-label="添加示例原稿"]\')')
await c('Emulation.setTouchEmulationEnabled',{enabled:false});await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
await text('.fb-question button','答题');await value('[aria-label="主观题答案"]','示例答复');await text('.fb-head button','交卷');await text('.fb-flow-dialog button','确认交卷')
await check('mixed freeze correct separation','document.querySelector(".fb-stats").innerText.includes("1/4")&&document.querySelector(".fb-stats").innerText.includes("待批改")&&document.querySelector(\'[aria-label="主观题答案"]\').disabled')
if(process.env.FENBI_UNIFIED_SCREENSHOT){await ev('window.scrollTo(0,0)');const img=await c('Page.captureScreenshot',{format:'png'});await writeFile(process.env.FENBI_UNIFIED_SCREENSHOT,Buffer.from(img.data,'base64'))}
await nav('学习记录');await value('[aria-label="题型范围"]','主观题','change');await check('record filtering common list','document.querySelectorAll(".fb-listrow").length===3')
await click('.fb-listrow');await check('no fabricated subjective rate','document.querySelector(".fb-record-detail").innerText.includes("等待人工评分")')
await nav('错题与收藏');await value('[aria-label="作答题型"]','主观题','change');await check('subjective review common list','document.querySelectorAll(".fb-study-row").length===2')
await click('.fb-study-row-main');await check('subjective original feedback','document.querySelector(".fb-study-detail").innerText.includes("人工点评")&&!document.querySelector(".fb-option")')
console.log(JSON.stringify({checks:checks.length,errors,passed:checks},null,2));assert.deepEqual(errors,[]);ws.close()
