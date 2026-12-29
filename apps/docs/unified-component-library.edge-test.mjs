import assert from 'node:assert/strict'
const debug=process.env.MIST_LIBRARY_CDP||'http://127.0.0.1:49132',base=process.env.MIST_LIBRARY_APP||'http://127.0.0.1:5181/'
const t=await(await fetch(debug+'/json/new?'+encodeURIComponent(base+'?library='+Date.now()+'#components'),{method:'PUT'})).json()
const w=new WebSocket(t.webSocketDebuggerUrl),pending=new Map(),errors=[],passed=[];let id=0
await new Promise((r,j)=>{w.onopen=r;w.onerror=j})
w.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')for(const a of m.params.args)if(a.subtype==='error')errors.push(a.description||a.className)}
const c=(method,params={})=>new Promise((r,j)=>{let n=++id;pending.set(n,m=>m.error?j(m.error):r(m.result));w.send(JSON.stringify({id:n,method,params}))})
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function until(name,expr){for(let i=0;i<90;i++){try{if(await ev(expr)){passed.push(name);return}}catch{}await wait(65)}throw Error(name+' '+expr+' '+errors.join('; '))}
const hash=async h=>{await ev('location.hash='+JSON.stringify(h));await wait(80)}
const click=async s=>{await c('Runtime.evaluate',{expression:'document.querySelector('+JSON.stringify(s)+').click()',userGesture:true});await wait(150)}
const tap=async s=>{const r=await ev('(()=>{const e=document.querySelector('+JSON.stringify(s)+');e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()');await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[r]});await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(150)}
const key=async k=>{for(const type of ['keyDown','keyUp'])await c('Input.dispatchKeyEvent',{type,key:k,code:k,windowsVirtualKeyCode:k==='Escape'?27:13});await wait(150)}
const fill=async(s,v)=>{await ev('(()=>{const e=document.querySelector('+JSON.stringify(s)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("input",{bubbles:true}))})()');await wait(100)}
await c('Runtime.enable');await c('Page.enable');await c('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await until('single top component navigation','document.querySelectorAll(".cd-card").length===80&&document.querySelector(".cl-header h1").textContent==="组件库"&&![...document.querySelectorAll(".top nav a")].some(a=>["#native","#integrations"].includes(a.getAttribute("href")))')
const vxe=await ev('[...document.querySelectorAll(".cd-card")].map(a=>a.getAttribute("href")).filter(h=>h.startsWith("#components/third-party/"))')
assert.equal(vxe.length,9)
await fill('.cd-search input','VxeGrid');await until('VXE in normal Web search','[...document.querySelectorAll(".cd-card")].some(a=>a.getAttribute("href")==="#components/third-party/grid")')
const selectors={'date-picker':'.mt-vxe-date','date-range-picker':'.mt-vxe-range','number-input':'.mt-vxe-number','select':'.mt-vxe-select','multi-select':'.mt-vxe-multi','cascader':'.mt-vxe-cascader','tree':'.vxe-tree','color-picker':'.mt-vxe-color','grid':'.vxe-grid'}
for(const mode of ['light','dark']){
 await ev('document.documentElement.classList.toggle("dark",'+String(mode==='dark')+')')
 for(const width of [1440,390]){
  await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width===390})
  for(const href of vxe){const slug=href.split('/').at(-1);await hash(href);await until('isolated VXE '+mode+'/'+width+'/'+slug,'document.querySelector(".mt-integrations")?.dataset.integrationDemo==='+JSON.stringify(slug)+'&&!!document.querySelector('+JSON.stringify(selectors[slug])+')&&document.documentElement.scrollWidth<=innerWidth+2&&document.querySelectorAll("[data-demo-title]").length===1&&!!document.querySelector(".cd-api")');assert.equal(await ev('[...document.querySelectorAll(".mt-integrations")].length'),1)}
 }
}
await hash('#components/third-party/number-input');await until('number input ready','!!document.querySelector(".mt-vxe-number input")');await click('.mt-vxe-number .vxe-number-input--plus-btn');await until('actual VXE number increment','document.querySelector(".mt-vxe-number input").value==="9"')
await hash('#components/third-party/grid');await until('grid ready','!!document.querySelector(".vxe-grid")');await fill('[aria-label="搜索任务"]','组件');await until('actual VXE search','document.querySelectorAll(".vxe-body--row").length===1');await ev('[...document.querySelectorAll(".mt-integration-action")].find(x=>x.textContent==="恢复示例").click()');await until('actual VXE reset','document.querySelectorAll(".vxe-body--row").length===4')
await hash('#components/android');await until('mobile catalog','document.querySelectorAll(".mf-cards a").length===82&&document.querySelector(".cl-root").dataset.componentPlatform==="android"')
const slugs=await ev('[...document.querySelectorAll(".mf-cards a")].map(a=>a.getAttribute("href").split("/").at(-1))')
for(const platform of ['android','ios']){
 await c('Emulation.setDeviceMetricsOverride',{width:platform==='android'?1440:390,height:900,deviceScaleFactor:1,mobile:platform==='ios'})
 for(const slug of slugs){await hash('#components/'+platform+'/'+slug);await until('mobile '+platform+'/'+slug,'document.querySelector(".cl-root")?.dataset.componentPlatform==='+JSON.stringify(platform)+'&&document.querySelector(".mf-root")?.dataset.nativeSlug==='+JSON.stringify(slug)+'&&!!document.querySelector(".mf-device.mf-'+platform+' .mf-demo")&&document.documentElement.scrollWidth<=innerWidth+2')}
}
await hash('#components/android/stepper');await until('Android same component','!!document.querySelector(".mf-demo output")')
await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});await tap('.cl-platform-link[href="#components/ios/stepper"]');await until('real touch switches platform and preserves component','location.hash==="#components/ios/stepper"&&!!document.querySelector(".mf-device.mf-ios")')
await ev('document.querySelector(".cl-platform-link[href=\\"#components/android/stepper\\"]").focus()');await key('Enter');await until('keyboard switches platform','location.hash==="#components/android/stepper"')
await hash('#integrations');await until('old integrations normalized','location.hash==="#components/third-party"&&document.querySelectorAll(".cd-card").length===9')
await hash('#native/mobile/passcode-input');await until('old mobile link normalized','location.hash==="#components/android/passcode-input"&&!!document.querySelector(".mf-numpad")')
await hash('#native');await until('old lab normalized','location.hash==="#components/lab"&&!!document.querySelector(".nc-root")')
assert.deepEqual(errors,[]);console.log(JSON.stringify({webDocs:80,vxeDocs:vxe.length,vxeViews:36,mobileDocs:slugs.length,mobilePlatformViews:slugs.length*2,checks:passed.length,errors},null,2));w.close()
