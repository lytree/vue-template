import assert from 'node:assert/strict'
const debug=process.env.OPENLIST_GOV_CDP||'http://127.0.0.1:49119'
const base=process.env.OPENLIST_GOV_APP||'http://127.0.0.1:5181/'
const targets=(await(await fetch(debug+'/json/list')).json());const target=targets.find(t=>t.type==='page'&&t.url.startsWith(base))||targets.find(t=>t.type==='page'&&t.url==='about:blank')
const socket=new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject})
let seq=0
const pending=new Map(),errors=[]
socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const done=pending.get(m.id);pending.delete(m.id);done?.(m)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)}
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,m=>m.error?reject(m.error):resolve(m.result));socket.send(JSON.stringify({id,method,params}))})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const js=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const click=async s=>{await js(`document.querySelector(${JSON.stringify(s)}).click()`);await wait(55)}
const byText=async(sel,t)=>{await js(`[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.textContent.trim()===${JSON.stringify(t)}).click()`);await wait(55)}
const nav=t=>byText('.ol-case-catalog nav button',t)
const set=async(sel,val)=>{await js(`(()=>{const x=document.querySelector(${JSON.stringify(sel)});x.value=${JSON.stringify(val)};x.dispatchEvent(new Event(x.tagName==="SELECT"?"change":"input",{bubbles:true}))})()`);await wait(55)}
const touch=async s=>{const rect=await js(`(()=>{const x=document.querySelector(${JSON.stringify(s)});x.scrollIntoView({block:"center",inline:"center"});const r=x.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,200),width:innerWidth}})()`);console.log('touch point',rect);await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x,y:rect.y}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(100)}
const key=async(k,code=k)=>{await send('Input.dispatchKeyEvent',{type:k==='Enter'?'keyDown':'rawKeyDown',key:k,code,windowsVirtualKeyCode:{Enter:13,Tab:9,Escape:27}[k],nativeVirtualKeyCode:{Enter:13,Tab:9,Escape:27}[k],...(k==='Enter'?{text:'\r',unmodifiedText:'\r'}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:{Enter:13,Tab:9,Escape:27}[k]});await wait(100)}
const dlg='.ol-governance-dialog'
const gov='.ol-governance'
const check=()=>js('document.documentElement.scrollWidth<=innerWidth+1')
await send('Runtime.enable')
await send('Page.enable');await send('Page.bringToFront')
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:950,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url:base+'?view=manage-media-items#case/openlist'});await send('Page.reload',{ignoreCache:true})
await wait(500)
for(let i=0;i<80;i++){if(await js('!!document.querySelector(".ol-governance")'))break;await wait(125)}
assert(await js('document.querySelector(".ol-governance h2").innerText==="媒体项目"'),'深链接')
let views=0
const all=['媒体项目','媒体审核','清理','标签']
for(const width of [1440,390]){
 await send('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:false})
 for(const dark of [false,true]){
  if(await js('document.documentElement.classList.contains("dark")')!==dark)await click('button[aria-label="切换案例明暗主题"]')
  for(const label of all){
   await nav(label)
   assert(await check(),width+' '+label+' 页面横向溢出')
   assert(await js('document.querySelector(".ol-governance h2").innerText')===label)
   views++
  }
 }
}
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:950,deviceScaleFactor:1,mobile:false})
await nav('媒体项目')
await click('input[aria-label="选择媒体 旅行记录"]')
await click('button[aria-label="下一页"]')
assert(await js('[...document.querySelectorAll(".ol-governance button")].find(x=>x.textContent==="批量编辑").disabled'))
await click('button[aria-label="上一页"]')
await click('input[aria-label="选择媒体 旅行记录"]')
await byText(gov+' button','批量编辑')
await set(dlg+' input[aria-label="评分"]','15')
await byText(dlg+' button','保存');assert(await js('document.querySelector(".ol-governance-dialog [role=alert]").innerText.includes("0–10")'))
await set(dlg+' input[aria-label="评分"]','9')
await byText(dlg+' button','保存')
assert(await js('document.querySelector(".ol-governance-table").innerText.includes("人工持有")'))
await click('button[aria-label="文件 旅行记录"]')
assert(await js('document.querySelector(".ol-governance-dialog").innerText.includes("旅行记录.srt")'))
await click('input[aria-label="旅行记录.mp4 允许刮削"]')
assert.equal(await js('document.querySelector(\'input[aria-label="旅行记录.mp4 允许刮削"]\').checked'),false)
await byText(dlg+' button','完成')
await nav('媒体审核')
await set('select[aria-label="置信度阈值"]','50%')
await js('document.querySelector(\'button[aria-label="修正 森林小径"]\').focus()')
await key('Enter')
assert(await js('!!document.querySelector(".ol-governance-dialog[data-open]")'))
await key('Tab')
assert(await js('document.querySelector(".ol-governance-dialog").contains(document.activeElement)'))
await key('Escape')
await wait(350)
assert(await js('document.activeElement.getAttribute("aria-label")==="修正 森林小径"'))
await click('button[aria-label="修正 森林小径"]')
await set(dlg+' input[aria-label="年份"]','1500')
await byText(dlg+' button','保存')
assert(await js('document.querySelector(".ol-governance-dialog [role=alert]").innerText.includes("1800–2200")'))
await set(dlg+' input[aria-label="年份"]','2026')
await byText(dlg+' button','保存')
assert(await js('document.querySelector(".ol-case-status").innerText.includes("暂无记录")'))
await nav('标签')
await click('input[aria-label="选择标签 旅行"]');await click('input[aria-label="选择标签 风景"]')
await byText(gov+' button','合并所选标签')
await set(dlg+' select[aria-label="合并目标"]','新建目标')
await set(dlg+' input[aria-label="目标名称"]','户外')
await byText(dlg+' button','保存')
assert(await js('document.querySelector(".ol-governance-associated").innerText.includes("海岸步道")'))
await nav('清理');await byText(gov+' button','回收站');assert(await js('document.querySelector(".ol-case-status").innerText.includes("请选择单个媒体库")'))
await set('select[aria-label="清理范围"]','旅行记录')
await byText(gov+' button','恢复预览');assert(await js('document.querySelector(".ol-governance-dialog").innerText.includes("→")'));await byText(dlg+' button','确认')
await byText(gov+' button','整理记录');await byText(gov+' button','撤销');await byText(dlg+' button','确认')
assert(await js('document.querySelector(".ol-governance-table").innerText.includes("已撤销")'))
await send('Emulation.setDeviceMetricsOverride',{width:390,height:950,deviceScaleFactor:1,mobile:false})
await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
await nav('媒体项目')
await wait(500)
await touch('input[aria-label="选择媒体 旅行记录"]')
assert(await js('document.querySelector(\'input[aria-label="选择媒体 旅行记录"]\').checked'))
await touch('button[aria-label="文件 旅行记录"]')
assert(await js('!!document.querySelector(".ol-governance-dialog[data-open]")'))
assert(await js('document.querySelector(".ol-governance-dialog").getBoundingClientRect().width<=innerWidth'))
assert(await check())
assert.equal(errors.length,0,errors.join(','))
console.log(JSON.stringify({views,workflowChecks:5,keyboardFocus:true,touch:true,errors:errors.length}))
socket.close()
