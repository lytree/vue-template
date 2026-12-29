import assert from 'node:assert/strict'
const debug=process.env.MIST_EXPANSION_CDP||'http://127.0.0.1:49130'
const base=process.env.MIST_EXPANSION_APP||'http://127.0.0.1:5181/'
const admin=process.env.MIST_EXPANSION_ADMIN||'http://127.0.0.1:5183/'
const wait=ms=>new Promise(r=>setTimeout(r,ms)), errors=[], checks=[]
const target=await(await fetch(debug+'/json/new?'+encodeURIComponent(base+'?audit=1#templates/saas/dashboard'),{method:'PUT'})).json()
const w=new WebSocket(target.webSocketDebuggerUrl), pending=new Map();let id=0
await new Promise((r,j)=>{w.onopen=r;w.onerror=j});w.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==="Runtime.consoleAPICalled"&&m.params.type==="error"){for(const a of m.params.args)if(a.subtype==="error")errors.push(a.description||a.className)}}
const c=(method,params={})=>new Promise((r,j)=>{const i=++id;pending.set(i,m=>m.error?j(m.error):r(m.result));w.send(JSON.stringify({id:i,method,params}))})
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
async function until(name,expr){for(let n=0;n<80;n++){try{if(await ev(expr)){checks.push(name);return}}catch{}await wait(65)}throw Error(name+' '+expr)}
const nav=async(url)=>{await c('Page.navigate',{url});await wait(120)}
const click=async(sel)=>{await ev('document.querySelector('+JSON.stringify(sel)+').click()');await wait(80)}
const txt=async(sel,label)=>{await ev('[...document.querySelectorAll('+JSON.stringify(sel)+')].find(e=>e.textContent.trim()==='+JSON.stringify(label)+').click()');await wait(80)}
const fill=async(sel,v,event='input')=>{await ev('(()=>{const e=document.querySelector('+JSON.stringify(sel)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event('+JSON.stringify(event)+',{bubbles:true}))})()');await wait(80)}
await c('Runtime.enable');await c('Page.enable');await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
await until('template directory 42','document.querySelectorAll(".rail a").length===42')
const links=await ev('[...document.querySelectorAll(".rail a")].map(x=>x.getAttribute("href").replace("#templates/",""))')
await until('patterns navigation removed','![...document.querySelectorAll("a")].some(x=>x.getAttribute("href")==="#patterns")')
await fill('[aria-label="搜索界面模板"]','成员')
await until('template search','document.querySelectorAll(".rail a").length===1')
await fill('[aria-label="搜索界面模板"]','')
let count=0
for(const mode of ['light','dark']){await ev('localStorage.setItem("mist-demo",'+JSON.stringify(mode)+')')
 for(const width of [1440,390]){await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
  for(const link of links){await nav(base+'?audit='+mode+width+'#preview/'+link);await until('preview '+mode+'/'+width+'/'+link,'!!document.querySelector(".mt,.ext-page,.mist-workbench,.sx-root,.cx-page")&&document.documentElement.scrollWidth<=innerWidth+2&&document.documentElement.classList.contains("dark")==='+String(mode==='dark')+'&&document.documentElement.dataset.template==='+JSON.stringify(link));count++}
 }
}
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
await nav(base+'?check=workbench#preview/saas/dashboard');await until('workbench current','!!document.querySelector(".wb-heading")')
await txt('.wb-segments button','近 7 日');await until('period changes metrics','document.querySelector(".wb-value").textContent.includes("85,623")')
await fill('[aria-label="搜索动态"]','not found');await until('workbench empty search','!!document.querySelector(".wb-empty")');await click('.wb-empty button');await until('workbench clear filter','document.querySelectorAll(".wb-events li").length===5')
await nav(base+'?check=notifications#preview/android/notifications');await until('notification page','document.querySelectorAll(".ext-row").length===3');await click('.ext-secondary');await until('all read','[...document.querySelectorAll(".ext-chip")].every(x=>x.textContent==="已读")')
await nav(base+'?check=offline#preview/android/offline');await until('offline page','document.querySelectorAll(".ext-icon").length===2');await click('.ext-icon');await until('offline failure preserves','document.querySelector(".ext-status").textContent.includes("保留原文件")');await click('.ext-summary button');await click('.ext-icon');await until('online recovery','document.querySelector(".ext-status").textContent.includes("模拟同步完成")')
await nav(base+'?check=collection#preview/consumer/collection');await until('collection page','document.querySelectorAll(".ext-tile").length===3');await click('.ext-icon');await click('.ext-status button');await until('collection undo','document.querySelectorAll(".ext-tile").length===3')
await nav(base+'?check=members#preview/saas/members');await until('members page','document.querySelectorAll(".ext-row").length===4');await click('.ext-row button');await click('.ext-confirm .ext-primary');await until('member status confirmation','document.querySelector(".ext-status").textContent.includes("已停用")')
await nav(base+'?check=jobs#preview/saas/jobs');await until('jobs page','document.querySelectorAll(".ext-card button").length===3');await txt('.ext-card button','暂停');await until('task pause','document.querySelector(".ext-status").textContent.includes("已暂停")');await txt('.ext-card button','继续');await until('task resume','document.querySelector(".ext-status").textContent.includes("已恢复")')
await nav(base+'?check=mobile#components/android');await until('mobile functional catalog','document.querySelectorAll(".mf-cards a").length>65')
const items=await ev('[...document.querySelectorAll(".mf-cards a")].map(x=>x.getAttribute("href"))')
let docs=0
for(const mode of ['Android','iOS']){await c('Emulation.setDeviceMetricsOverride',{width:mode==='Android'?1440:390,height:900,deviceScaleFactor:1,mobile:mode==='iOS'})
 for(const itemHref of items){const href=itemHref.replace('#components/android','#components/'+mode.toLowerCase());await ev('location.hash='+JSON.stringify(href));await until('mobile '+mode+'/'+href,'!!document.querySelector(".mf-device .mf-demo")&&document.documentElement.scrollWidth<=innerWidth+2&&document.querySelector(".mf-root").dataset.nativeSlug==='+JSON.stringify(href.split('/').at(-1)));await until('touch size '+mode+'/'+href,'document.querySelector(".mf-device").classList.contains("mf-'+(mode==='Android'?'android':'ios')+'")');docs++}
}
await ev('location.hash="#components/android/stepper"');await until('stepper component','!!document.querySelector(".mf-demo output")');await txt('.mf-demo button','+');await until('stepper increment','document.querySelector(".mf-demo output").textContent==="2"')
await ev('location.hash="#components/android/passcode-input"');await until('passcode','!!document.querySelector(".mf-numpad")');await txt('.mf-numpad button','7');await txt('.mf-numpad button','2');await until('passcode input','document.querySelector(".mf-code").value==="72"')
await ev('location.hash="#components/android/dialog"');await until('dialog entry','!!document.querySelector(".mf-demo button")');await click('.mf-demo button');await until('dialog opens','!!document.querySelector("[role=dialog]")');await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await until('dialog escapes','!document.querySelector("[role=dialog]")')
if(process.env.MIST_EXPANSION_ADMIN!=='skip'){
 await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await nav(admin+'dashboard');await until('actual app dashboard','!!document.querySelector(".mist-workbench")&&!!document.querySelector(".wb-shortcuts")');await click('.wb-shortcuts a');await until('actual app navigation','location.pathname.endsWith("/list/table")&&!!document.querySelector(".vxe-grid")')
}
console.log(JSON.stringify({templateViews:count,mobileFunctionPages:items.length,mobilePlatformViews:docs,checks:checks.length,errors},null,2));assert.deepEqual(errors,[]);w.close()
