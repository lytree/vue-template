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
const click=async s=>{for(let i=0;i<30;i++){if(await js(`!!document.querySelector(${JSON.stringify(s)})`))break;await wait(50)};assert(await js(`!!document.querySelector(${JSON.stringify(s)})`),`missing target: ${s}; page ${await js(`document.querySelector(".ol-case-catalog [aria-current=page]")?.textContent`)}; content ${await js(`document.querySelector(".ol-case-content")?.innerText.slice(0,240)`)}`);await js(`document.querySelector(${JSON.stringify(s)}).click()`);await wait(50)}
const byText=async(sel,t)=>{await js(`[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.textContent.trim()===${JSON.stringify(t)}).click()`);await wait(35)}
const nav=t=>byText('.ol-case-catalog nav button',t)
await send('Runtime.enable');await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
if(await js('location.href')===url)await send('Page.reload',{ignoreCache:true});else await send('Page.navigate',{url});await wait(1000)
for(let i=0;i<80;i++){if(await js('!!document.querySelector(".ol-case-catalog")'))break;await wait(200)}
assert(await js('!!document.querySelector(".ol-case-catalog")'))
const labels=await js('[...document.querySelectorAll(".ol-case-catalog nav button")].map(x=>x.textContent.trim())')
assert.equal(labels.length,47)
if(process.env.OPENLIST_PALETTE_ONLY==="1"){
  let checks=0
  const styles='(()=>{const read=sel=>{const c=getComputedStyle(document.querySelector(sel));return [c.backgroundColor,c.color,c.borderColor,c.boxShadow]};return {stage:read(".ol-case-stage"),panel:read(".ol-case-listpanel"),current:read(".ol-case-listpanel [aria-current=true]")}})()'
  for(const width of [1440,390])for(const dark of [false,true]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:false})
    if(await js('document.documentElement.classList.contains("dark")')!==dark)await click('button[aria-label="切换案例明暗主题"]')
    await nav('文件预览')
    if(!await js('!!document.querySelector(".ol-case-listpanel")'))await click('button[aria-label="当前目录文件"]')
    await byText('.ol-case-content > .ol-case-toolbar button','图片');await wait(250);const image=await js(styles)
    await byText('.ol-case-content > .ol-case-toolbar button','视频');await wait(250);const video=await js(styles)
    assert.deepEqual(video,image)
    assert.equal(video.stage[0],'rgb(0, 0, 0)')
    checks++
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,errors}));socket.close();process.exit(0)
}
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
      assert(await js('[...document.querySelectorAll(".ol-case-top button")].every(b=>!["资源库","媒体库"].includes(b.textContent.trim()))'), 'duplicate library switch: '+label)
      assert(await js('document.documentElement.scrollWidth<=innerWidth+1'),width+' overflow: '+label)
      count++
    }
  }
}
if(process.env.OPENLIST_NAV_ONLY){
  await nav('文件列表 / 网格 / 图墙')
  assert(await js('[...document.querySelectorAll(".ol-case-catalog nav h4")].some(h=>h.textContent.includes("资源库"))'))
  await click('.ol-case-top button[aria-label="媒体搜索"]')
  assert(await js('document.querySelector(".ol-case-catalog [aria-current=page]").textContent.includes("全站媒体搜索")'))
  await click('.ol-case-top button[aria-label="管理"]')
  assert(await js('document.querySelector(".ol-case-catalog [aria-current=page]").textContent.includes("概览")'))
  await nav('媒体墙');await nav('文件列表 / 网格 / 图墙')
  assert.equal(errors.length,0,errors.join(','))
  console.log(JSON.stringify({navigationViews:count,errors:errors.length,independentEntries:true}))
  socket.close();process.exit(0)
}
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await nav('文件列表 / 网格 / 图墙')
await click('input[aria-label="选择 山间晨雾.jpg"]')
await click('button[aria-label="设置到媒体库"]')
assert(await js('document.querySelector(".ol-linkage").innerText.includes("不复制或移动源文件")'))
await byText('.ol-linkage button','生成处理预览')
await byText('.ol-linkage button','确认并加入任务')
await nav('媒体墙')
assert(await js('document.querySelector(".ol-case-content").innerText.includes("山间晨雾")'))
await nav('文件列表 / 网格 / 图墙')
await click('input[aria-label="选择 山间晨雾.jpg"]')
await click('button[aria-label="设置到媒体库"]')
assert(await js('document.querySelector("select[aria-label=处理动作]").value==="解除展示关联"'))
await byText('.ol-linkage button','生成处理预览')
await byText('.ol-linkage button','确认并加入任务')
await byText('.ol-linkage button','返回资源库')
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
const set=async(sel,val)=>{await js('(()=>{const x=document.querySelector('+JSON.stringify(sel)+');x.value='+JSON.stringify(val)+';x.dispatchEvent(new Event(x.tagName==="SELECT"?"change":"input",{bubbles:true}))})()');await wait(35)}
const manage=t=>byText('.ol-case-management button',t)
await nav('用户');await manage('编辑');await set('input[aria-label="用户名"]','case-admin');await click('input[aria-label="允许 LDAP 登录"]');await manage('保存')
assert(await js('document.querySelector(".ol-case-management table").innerText.includes("case-admin")'))
await set('select[aria-label="管理示例状态"]','请求失败');assert(await js('document.querySelector(".ol-case-status").innerText.includes("无法加载")'));await manage('重试')
await set('select[aria-label="管理示例状态"]','加载中');assert(await js('document.querySelector(".ol-case-status").innerText.includes("正在加载")'))
await set('select[aria-label="管理示例状态"]','空列表');assert(await js('document.querySelector(".ol-case-status").innerText.includes("暂无记录")'))
await nav('存储');await manage('新增挂载');await manage('保存配置');assert(await js('document.querySelector(".ol-case-management .ol-case-formerror").innerText.includes("必填")'))
await set('select[aria-label="存储驱动"]','WebDAV');await set('input[aria-label="挂载路径"]','/design');await set('input[aria-label="WebDAV 地址"]','https://example.invalid/dav');await set('input[aria-label="根目录路径"]','/demo')
if(process.env.OPENLIST_CAPTURE){const img=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('./qa-storage-config.png',import.meta.url),Buffer.from(img.data,'base64'))}
await manage('保存配置');assert(await js('document.querySelector(".ol-case-management table").innerText.includes("/design")'))
await nav('元信息');await manage('新增元信息');await set('input[aria-label="路径"]','/sample');await set('textarea[aria-label="隐藏规则"]','^test');await click('input[aria-label="隐藏规则应用到子目录"]');await manage('保存');assert(await js('document.querySelector(".ol-case-management table").innerText.includes("/sample")'))
await nav('任务');await manage('需确认');await manage('确认完成');await click('.ol-case-management [role=dialog] button.ol-case-primary');await manage('已完成');assert(await js('document.querySelector(".ol-case-management table").innerText.includes("示例离线下载")'))
await nav('备份恢复');await manage('新增计划');await set('input[aria-label="名称"]','验证计划');await set('input[aria-label="备份目录"]','/samples');await manage('保存')
assert(await js('document.querySelector(".ol-case-management").innerText.includes("验证计划")'))
if(process.env.OPENLIST_CAPTURE){const img=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('./qa-backup-plan.png',import.meta.url),Buffer.from(img.data,'base64'))}
await manage('恢复');await manage('选择合成备份样本');await manage('恢复示例');await click('.ol-case-management [role=dialog] button.ol-case-primary');assert(await js('document.querySelector(".ol-case-management").innerText.includes("新增 2")'))
await nav('文件列表 / 网格 / 图墙');await set('select[aria-label="内容示例状态"]','请求失败');assert(await js('document.querySelector(".ol-case-status").innerText.includes("无法加载")'));await byText('.ol-case-status button','重试')
await click('input[aria-label="选择 雪山.jpg"]');await click('button[aria-label="复制到"]');await set('select[aria-label="目标目录"]','/本地存储/共享资料');await click('.ol-case-dialog button.ol-case-primary');assert(await js('document.querySelector(".ol-case-tablewrap").innerText.includes("雪山.jpg")'))
await nav('媒体墙');await click('button[aria-label="媒体筛选"]');await set('select[aria-label="类型"]','风景');assert(await js('document.querySelectorAll(".ol-case-media-card").length<7'));await set('select[aria-label="内容示例状态"]','请求失败');assert(await js('document.querySelector(".ol-case-status").innerText.includes("无法加载")'));await byText('.ol-case-status button','重试')
await nav('媒体详情');await byText('.ol-case-detailtabs button','元数据');assert(await js('document.querySelector(".ol-case-facts").innerText.includes("合成示例")'))
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
await js('document.documentElement.classList.remove("hig-motion-off")')
await nav('文件列表 / 网格 / 图墙')
await click('button[aria-label="网格"]')
assert(await js('getComputedStyle(document.querySelector(".ol-case-motion-content")).animationName==="ol-case-fade-in"'))
await click('button[aria-label="列表"]')
assert(await js('getComputedStyle(document.querySelector(".ol-case-motion-content")).animationName==="ol-case-fade-in"'))
await nav('沉浸播放')
const bar=()=>js('[...document.querySelectorAll(".ol-case-stage .ol-case-toolbar button")].map(b=>[b.getAttribute("aria-label"),b.getBoundingClientRect().x,b.getBoundingClientRect().y])')
const b0=await bar()
await click('button[aria-label="下一项"]')
assert(await js('getComputedStyle(document.querySelector(".ol-case-motion-item")).animationName==="ol-case-item-in"'))
assert.deepEqual(await bar(),b0)
await click('button[aria-label="上一项"]')
assert(await js('document.querySelector(".ol-case-motion-item").classList.contains("ol-case-motion-back")'))
assert.deepEqual(await bar(),b0)
await js('document.documentElement.classList.add("hig-motion-off")')
await click('button[aria-label="下一项"]')
assert.equal(await js('getComputedStyle(document.querySelector(".ol-case-motion-item")).animationName'),'none')
await js('document.documentElement.classList.remove("hig-motion-off")')
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await click('button[aria-label="上一项"]')
assert.equal(await js('getComputedStyle(document.querySelector(".ol-case-motion-item")).animationName'),'none')
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
assert.equal(errors.length,0,errors.join(','))
console.log(JSON.stringify({views:count,labels:labels.length,interactionChecks:14,motionChecks:6,errors:errors.length}))
socket.close()
