import assert from 'node:assert/strict'
const base=process.env.FENBI_CASE_APP||'http://127.0.0.1:5197/'
const debug=process.env.FENBI_SYNC_CDP||'http://127.0.0.1:49197'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
let target
for(let i=0;i<80&&!target;i++){try{target=(await(await fetch(debug+'/json/list')).json()).find(t=>t.type==='page'&&t.url.includes(new URL(base).host))}catch{}if(!target)await wait(100)}
assert(target,'isolated Edge target')
const ws=new WebSocket(target.webSocketDebuggerUrl), pending=new Map(), errors=[]
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
let n=0
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const f=pending.get(m.id);pending.delete(m.id);f?.(m)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)}
const c=(method,params={})=>new Promise((r,j)=>{const id=++n;pending.set(id,m=>m.error?j(m.error):r(m.result));ws.send(JSON.stringify({id,method,params}))})
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const until=async expression=>{for(let i=0;i<60;i++){if(await ev(expression))return true;await wait(80)}return false}
const click=async sel=>{assert(await until('!!document.querySelector('+JSON.stringify(sel)+')'),sel);await ev('document.querySelector('+JSON.stringify(sel)+').click()');await wait(260)}
const button=async label=>{const expr='[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==='+JSON.stringify(label)+')';assert(await until('!!('+expr+')'),label);await ev(expr+'.click()');await wait(260)}
const select=async(sel,val)=>{await ev('(()=>{const e=document.querySelector('+JSON.stringify(sel)+');e.value='+JSON.stringify(val)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');await wait(100)}
const navigate=async(id)=>{await c('Page.navigate',{url:base+'?view='+encodeURIComponent(id)+'#case/fenbi'});await wait(150);await c('Page.reload',{ignoreCache:true});assert(await until('!!document.querySelector(".fb-device")'),id)}
await c('Runtime.enable');await c('Page.enable')
let checks=0
const cases=[
 ['-100-23','.fb-sync-table',async()=>{await select('[aria-label="任务来源"]','服务端');assert.equal(await ev('document.querySelectorAll(".fb-sync-table-row").length'),2);await button('详情');assert(await ev('!!document.querySelector(".fb-task-inspector")'))}],
 ['-89-12','.fb-sync-export',async()=>{await button('打开导出');await button('逐页预览');assert(await until('document.querySelectorAll(".fb-sync-a4").length===3'));await button('模拟会话切换');assert(await ev('document.querySelectorAll(".fb-sync-a4").length===0'))}],
 ['Android-19-19','.fb-sync-a4',async()=>{await click('[aria-label="下一页"]');assert(await ev('!!document.querySelector("[aria-label=\'第 2 页\']")'))}],
 ['-82-5','.fb-sync-config',async()=>{await button('打开卷配置');assert(await until('!!document.querySelector("[aria-label=\'高级 JSON\']")'));await ev('(()=>{const e=document.querySelector("[aria-label=\'高级 JSON\']");e.value="{";e.dispatchEvent(new Event("input",{bubbles:true}))})()');assert(await until('document.body.innerText.includes("配置须为有效 JSON 对象")'))}],
 ['Web-67-21','.fb-geometry',async()=>{await select('[aria-label="历史模型来源状态"]','缺少来源版本');assert(await ev('document.body.innerText.includes("历史来源不可验证")'))}],
 ['-107-0','.fb-admin-grid',async()=>{await button('远程');assert(await until('document.body.innerText.includes("已连接")'));assert(await ev('[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==="启动").disabled'))}],
 ['Web-56-10','.fb-stats',async()=>{await button('仅汇总');assert(await ev('[...document.querySelectorAll(".fb-tile")].filter(x=>x.innerText.includes("答错")||x.innerText.includes("正确率")).every(x=>x.innerText.includes("—"))'))}],
 ['Web-47-1','.fb-sync-login',async()=>{assert(await ev('!!document.querySelector("[aria-label=\'服务地址\']")'))}],
 ['Web-46-0','.fb-banklist',async()=>{await select('[aria-label="模拟主观题服务能力"]','available');assert.equal(await ev('document.querySelectorAll("button[aria-label^=\'严格计时 \']").length'),2);await select('[aria-label="模拟主观题服务能力"]','unknown');assert.equal(await ev('document.querySelectorAll("button[aria-label^=\'严格计时 \']").length'),0)}],
 ['Web-60-14','.fb-study-calcrows',async()=>{assert(await ev('document.querySelectorAll(".fb-calc-record").length>0'))}],
]
for(const dark of [false,true])for(const width of [1440,390]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false})
 for(const [id,selector,action] of cases){
  await navigate(id)
  if(await ev('document.documentElement.classList.contains("dark")')!==dark)await click('[aria-label="切换案例明暗主题"]')
  await action()
  assert(await until('!!document.querySelector('+JSON.stringify(selector)+')'),id+' view')
  assert(await ev('document.documentElement.scrollWidth<=innerWidth+1'),id+' horizontal overflow '+width)
  checks++;console.log(JSON.stringify({id,width,dark,ok:true}))
 }
}

// Keyboard focus is tested through the shared dialog, not by replacing it with a custom modal.
for(const [id,label,selector] of [['-89-12','打开导出','.fb-sync-export'],['-82-5','打开卷配置','.fb-sync-config']]){
 await navigate(id)
 const trigger='[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==='+JSON.stringify(label)+')'
 await ev('('+trigger+').focus()')
 await button(label)
 assert(await until('!!document.querySelector('+JSON.stringify(selector)+')'))
 await c('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27})
 await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27})
 assert(await until('!document.querySelector('+JSON.stringify(selector)+')'),'Escape closes '+id)
 assert(await until('document.activeElement===('+trigger+')'),'focus returns '+id)
 checks++;console.log(JSON.stringify({id,keyboardFocus:true}))
}
assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,errors}));ws.close()
