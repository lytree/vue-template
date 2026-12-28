import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const debug=process.env.OPENLIST_CDP||'http://127.0.0.1:49114'
const url=process.env.OPENLIST_APP||'http://127.0.0.1:49105/#case/openlist'
const targets=await (await fetch(debug+'/json/list')).json()
const target=targets.find(t=>t.type==='page')
const socket=new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject})
let seq=0
const pending=new Map(),errors=[]
socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const fn=pending.get(m.id);pending.delete(m.id);fn?.(m)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)}
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,m=>m.error?reject(m.error):resolve(m.result));socket.send(JSON.stringify({id,method,params}))})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const js=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const click=async s=>{await js(`document.querySelector(${JSON.stringify(s)}).click()`);await wait(30)}
const byText=async(sel,t)=>{await js(`[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.textContent.trim()===${JSON.stringify(t)}).click()`);await wait(35)}
const nav=t=>byText('.ol-case-catalog nav button',t)
await send('Runtime.enable');await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url});await send('Page.reload',{ignoreCache:true});await wait(1000)
for(let i=0;i<80;i++){if(await js('!!document.querySelector(".ol-case-catalog")'))break;await wait(200)}
assert(await js('!!document.querySelector(".ol-case-catalog")'))
const labels=await js('[...document.querySelectorAll(".ol-case-catalog nav button")].map(x=>x.textContent.trim())')
assert.equal(labels.length,42)
let count=0
if(process.env.OPENLIST_CAPTURE){ await nav('文件列表 / 网格 / 图墙'); const img=await send('Page.captureScreenshot',{format:'png'}); await writeFile(new URL('./qa-resources.png',import.meta.url),Buffer.from(img.data,'base64')); await nav('媒体墙'); const media=await send('Page.captureScreenshot',{format:'png'}); await writeFile(new URL('./qa-media.png',import.meta.url),Buffer.from(media.data,'base64')) }
for(const width of [1440,390]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:false})
  for(const dark of [false,true]){
    const isDark=await js('document.documentElement.classList.contains("dark")')
    if(isDark!==dark)await click('button[aria-label="切换案例明暗主题"]')
    assert.equal(await js('document.documentElement.classList.contains("dark")'),dark)
    for(const label of labels){
      await nav(label)
      const visible=await js('document.querySelector(".ol-case-content").innerText.trim().length>1')
      assert(visible,label)
      assert(await js('document.documentElement.scrollWidth<=innerWidth+1'),width+' overflow: '+label)
      count++
    }
  }
}
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await nav('文件列表 / 网格 / 图墙')
await click('input[aria-label="选择 山间晨雾.jpg"]')
await click('button[aria-label="设置到媒体库"]')
assert(await js('document.querySelector("[role=dialog]").innerText.includes("不复制或移动源文件")'))
await click('[role=dialog] .ol-case-primary')
await nav('媒体墙')
assert(await js('document.querySelector(".ol-case-content").innerText.includes("山间晨雾")'))
await nav('文件列表 / 网格 / 图墙')
await click('input[aria-label="选择 山间晨雾.jpg"]')
await click('button[aria-label="设置到媒体库"]')
assert(await js('document.querySelector("[role=dialog]").innerText.includes("取消媒体关联")'))
await click('[role=dialog] .ol-case-primary')
assert(await js('!![...document.querySelectorAll("tr")].find(x=>x.innerText.includes("山间晨雾.jpg"))'))
await nav('媒体墙')
assert.equal(await js('document.querySelector(".ol-case-content").innerText.includes("山间晨雾")'),false)
await nav('沉浸播放')
const before=await js('document.querySelector(".ol-case-stage .ol-case-toolbar strong").innerText')
await click('button[aria-label="模拟自然结束"]')
assert.equal(await js('document.querySelector(".ol-case-stage .ol-case-toolbar strong").innerText'),before)
await click('button[aria-label="下一项"]')
assert.notEqual(await js('document.querySelector(".ol-case-stage .ol-case-toolbar strong").innerText'),before)
await nav('文件预览')
const coords=()=>js('[...document.querySelector(".ol-case-content > .ol-case-toolbar").querySelectorAll("button")].map(x=>[x.getAttribute("aria-label"),x.getBoundingClientRect().x])')
const a=await coords();assert(a.length>=7);await byText('.ol-case-content .ol-case-toolbar button','视频');assert.deepEqual(await coords(),a)
await click('button[aria-label="当前目录文件"]')
await byText('.ol-case-listpanel button','上一级列表')
await byText('.ol-case-listpanel button','摄影作品')
await byText('[role=dialog] footer button','取消')
assert(await js('document.querySelector(".ol-case-breadcrumb").innerText.includes("共享资料")'))
await byText('.ol-case-listpanel button','摄影作品')
await click('[role=dialog] .ol-case-primary')
assert(await js('document.querySelector(".ol-case-breadcrumb").innerText.includes("摄影作品")'))
assert.equal(errors.length,0,errors.join(','))
console.log(JSON.stringify({views:count,labels:labels.length,interactionChecks:6,errors:errors.length}))
socket.close()
