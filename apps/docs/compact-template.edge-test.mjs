import assert from 'node:assert/strict'
const debug=process.env.MIST_COMPACT_CDP||'http://127.0.0.1:49134',base=process.env.MIST_COMPACT_APP||'http://127.0.0.1:5181/',admin=process.env.MIST_COMPACT_ADMIN||'http://127.0.0.1:5183/'
const target=await(await fetch(debug+'/json/new?'+encodeURIComponent(base+'?compact='+Date.now()+'#templates'),{method:'PUT'})).json()
const ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map(),errors=[],passed=[];let seq=0
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')for(const a of m.params.args)if(a.subtype==='error')errors.push(a.description||a.className)}
const c=(method,params={})=>new Promise((r,j)=>{let i=++seq;pending.set(i,m=>m.error?j(m.error):r(m.result));ws.send(JSON.stringify({id:i,method,params}))})
const ev=async expression=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function until(name,expr){for(let i=0;i<100;i++){try{if(await ev(expr)){passed.push(name);return}}catch{}await wait(60)}throw Error(name+' :: '+expr+' :: '+errors.join('; '))}
const nav=async path=>{await c('Page.navigate',{url:base+path});await wait(100)}
const click=async sel=>{await c('Runtime.evaluate',{expression:'document.querySelector('+JSON.stringify(sel)+').click()',userGesture:true});await wait(100)}
const text=async(sel,label)=>{await c('Runtime.evaluate',{expression:'[...document.querySelectorAll('+JSON.stringify(sel)+')].find(e=>e.textContent.trim()==='+JSON.stringify(label)+').click()',userGesture:true});await wait(100)}
const fill=async(sel,value,event='input')=>{await ev('(()=>{const e=document.querySelector('+JSON.stringify(sel)+');e.value='+JSON.stringify(value)+';e.dispatchEvent(new Event('+JSON.stringify(event)+',{bubbles:true}))})()');await wait(100)}
const key=async(k,code)=>{for(const type of ['keyDown','keyUp'])await c('Input.dispatchKeyEvent',{type,key:k,code:k,windowsVirtualKeyCode:code});await wait(100)}
const tap=async sel=>{const p=await ev('(()=>{const e=document.querySelector('+JSON.stringify(sel)+');e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()');await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(100)}
await c('Runtime.enable');await c('Page.enable');await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
await until('42 unique templates','document.querySelectorAll(".rail a").length===42')
const ids=await ev('[...document.querySelectorAll(".rail a")].map(x=>x.getAttribute("href").replace("#templates/",""))')
assert.equal(new Set(ids).size,42);assert.equal(ids.filter(x=>x.startsWith('saas/')).length,14)
await until('mobile directory renamed','[...document.querySelectorAll(".rail strong")].some(x=>x.textContent==="Android / iOS")')
await hashTemplate('android/calendar')
await until('mobile platform selector','!!document.querySelector("[aria-label=移动端预览平台]")')
await fill('[aria-label="移动端预览平台"]','ios','change')
await until('iOS iframe switches','document.querySelector("iframe").src.includes("mobile=ios")')
await hashTemplate('saas/import')
await until('import source dependencies','[...document.querySelectorAll(".content details summary")].some(e=>e.textContent.includes("import-model.ts"))&&[...document.querySelectorAll(".content details summary")].some(e=>e.textContent.includes("extended-saas.css"))')
async function hashTemplate(id){await ev('location.hash="#templates/'+id+'"');await wait(100)}
let views=0,compact=0,iosViews=0,rowMeasures=[]
for(const mode of ['light','dark']){
 await ev('localStorage.setItem("mist-demo",'+JSON.stringify(mode)+')')
 for(const width of [1440,390]){
  await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
  for(const id of ids){
   await nav('?density='+mode+width+'#preview/'+id)
   await until('template '+mode+'/'+width+'/'+id,'document.documentElement.dataset.template==='+JSON.stringify(id)+'&&!!document.querySelector(".mt,.ext-page,.mist-workbench,.sx-root,.cx-page")&&document.documentElement.scrollWidth<=innerWidth+2&&document.documentElement.classList.contains("dark")==='+String(mode==='dark'))
   views++
   if(id.startsWith('saas/')){
    const control=width===390?44:32
    await until('compact '+mode+'/'+width+'/'+id,'document.documentElement.dataset.appleDensity==="compact"&&document.querySelector(".hig-desktop-shell").dataset.appleDensity==="compact"&&parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--apple-table-row-height"))==='+control+'&&document.querySelector(".hig-desktop-sidebar a").getBoundingClientRect().height>='+control)
    compact++
    if(['saas/table','saas/resources','saas/roles'].includes(id)){
     await until('VXE row available '+id,'!!document.querySelector(".vxe-body--row")')
     const h=await ev('document.querySelector(".vxe-body--row").getBoundingClientRect().height')
     rowMeasures.push({id,width,mode,h});assert(h<=(width===390?52:36),id+' row '+h)
    }
   }
  }
  if(width===390)for(const id of ids.filter(x=>x.startsWith('android/'))){
   await nav('?density='+mode+'&mobile=ios#preview/'+id)
   await until('iOS mobile '+mode+'/'+id,'document.documentElement.dataset.template==='+JSON.stringify(id)+'&&document.querySelector(".hig-ios-shell")?.dataset.mobilePlatform==="iOS"&&parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--apple-tap-size"))===44&&document.documentElement.scrollWidth<=innerWidth+2')
   iosViews++
  }
 }
}
await nav('?studio=1&mobile=android&test=platform#preview/android/calendar')
await until('Android size','document.querySelector(".hig-android-shell")?.dataset.mobilePlatform==="Android"&&parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--apple-tap-size"))===48')
await fill('[aria-label="移动预览平台"]','iOS','change')
await until('standalone preserves route when switching','location.hash==="#preview/android/calendar"&&document.querySelector(".hig-ios-shell")?.dataset.mobilePlatform==="iOS"&&new URLSearchParams(location.search).get("mobile")==="ios"')
await nav('?studio=1&test=iosalias#preview/ios/calendar')
await until('iOS public alias','document.documentElement.dataset.template==="android/calendar"&&!!document.querySelector(".hig-ios-shell")')
await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
await nav('?workflow=resource#preview/saas/resources');await until('resources','!!document.querySelector(".sx-table-inner .vxe-grid")')
await text('.sx-entry','设计资料');await until('folder navigation','document.querySelector(".sx-table-inner").innerText.includes("组件规范.fig")')
await click('[aria-label="上一级"]');await until('parent folder','document.querySelector(".sx-table-inner").innerText.includes("设计资料")')
await text('button','新建目录');await until('resource dialog','!!document.querySelector("[aria-label=目录名称]")');await fill('[aria-label="目录名称"]','测试目录');await text('[role=dialog] button','创建');await until('created folder','document.querySelector(".sx-table-inner").innerText.includes("测试目录")')
await nav('?workflow=import#preview/saas/import');await until('import','!!document.querySelector("textarea")')
await fill('[aria-label="导入 CSV"]','编号,名称,角色\nA,一,不支持');await text('button','校验数据');await until('import invalid','document.querySelector(".sx-table-inner").innerText.includes("角色不受支持")&&[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==="确认导入示例").disabled')
await text('button','恢复示例');await text('button','校验数据');await text('button','确认导入示例');await text('[role=dialog] button','确认导入');await until('import validated and confirmed','document.querySelector(".sx-status").innerText.includes("3 条")')
await nav('?workflow=approval#preview/saas/approvals');await until('approval','!!document.querySelector("[aria-label=审批意见]")');await fill('[aria-label="审批意见"]','示例资料不完整');await text('button','驳回');await text('[role=dialog] button','确认');await until('approval rejected','document.querySelector(".sx-status").innerText.includes("驳回")')
await nav('?workflow=kanban#preview/saas/kanban');await until('kanban','document.querySelectorAll(".sx-column").length===3');await click('[aria-label="向后移动 梳理访问权限"]');await until('kanban keyboard-compatible move','document.querySelectorAll(".sx-column")[1].innerText.includes("梳理访问权限")')
await nav('?workflow=roles#preview/saas/roles');await until('roles','[...document.querySelectorAll("input")].some(x=>x.getAttribute("aria-label")==="资源 管理")');await click('[aria-label="资源 管理"]');await until('role hierarchy and dirty','["资源 管理","资源 查看","资源 编辑"].every(n=>[...document.querySelectorAll("input")].find(x=>x.getAttribute("aria-label")===n)?.checked)');await text('button','保存权限');await text('[role=dialog] button','确认');await until('role save','document.querySelector(".sx-status").innerText.includes("已保存")')
await nav('?workflow=record#preview/saas/record');await until('record','!!document.querySelector(".sx-record-head")');await text('button','编辑资料');await until('record dialog','!!document.querySelector("[aria-label=项目名称]")');await key('Escape',27);await until('keyboard closes record dialog','!document.querySelector("[role=dialog]")')
await text('button','编辑资料');await fill('[aria-label="项目名称"]','已调整项目');await text('[role=dialog] button','保存修改');await until('record save','document.querySelector(".sx-record-head h2").innerText==="已调整项目"')
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
await nav('?workflow=touch#preview/saas/kanban');await until('touch ready','[...document.querySelectorAll("button")].some(x=>x.getAttribute("aria-label")==="向后移动 梳理访问权限")');await tap('[aria-label="向后移动 梳理访问权限"]');await until('real touch mobile action','document.querySelectorAll(".sx-column")[1].innerText.includes("梳理访问权限")')
if(process.env.MIST_COMPACT_ADMIN!=='skip'){await c('Emulation.setTouchEmulationEnabled',{enabled:false});await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await c('Page.navigate',{url:admin+'dashboard'});await until('actual admin compact','!!document.querySelector(".mist-workbench")&&document.documentElement.dataset.appleDensity==="compact"');await click('.wb-shortcuts a');await until('actual admin VXE compact','location.pathname.endsWith("/list/table")&&!!document.querySelector(".vxe-body--row")&&document.querySelector(".vxe-body--row").getBoundingClientRect().height<=36');await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});await until('actual admin touch row','document.querySelector(".vxe-body--row").getBoundingClientRect().height>=44')}
assert.deepEqual(errors,[]);console.log(JSON.stringify({templates:ids.length,templateViews:views,compactSaasViews:compact,iosViews,rowMeasures,checks:passed.length,errors},null,2));ws.close()
