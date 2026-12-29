import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const app=process.env.FENBI_APP||'http://127.0.0.1:5181/'
const cdp=process.env.FENBI_CDP||'http://127.0.0.1:49117'
const targets=await (await fetch(cdp+'/json/list')).json()
const target=targets.find(t=>t.type==='page')
const socket=new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j})
let seq=0;const pending=new Map(),errors=[]
socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const fn=pending.get(m.id);pending.delete(m.id);fn?.(m)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)}
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,m=>m.error?reject(Error(method+":" +JSON.stringify(m.error))):resolve(m.result));socket.send(JSON.stringify({id,method,params}))})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const js=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const click=async sel=>{await js('document.querySelector('+JSON.stringify(sel)+').click()');await wait(35)}
const byText=async(sel,t)=>{await js('[...document.querySelectorAll('+JSON.stringify(sel)+')].find(x=>x.textContent.trim()==='+JSON.stringify(t)+').click()');await wait(35)}
const textButton=t=>byText('.fb-content button',t)
const set=async(sel,val)=>{await js('(()=>{const x=document.querySelector('+JSON.stringify(sel)+');x.value='+JSON.stringify(val)+';x.dispatchEvent(new Event(x.tagName==="SELECT"?"change":"input",{bubbles:true}))})()');await wait(35)}
const nav=t=>byText('.fb-index .fb-navitem',t)
const platform=t=>byText('.fb-platforms button',t)
const isText=t=>js('document.querySelector(".fb-content").innerText.includes('+JSON.stringify(t)+')')
const testLayout=async name=>assert(await js('document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector(".fb-device").scrollWidth<=document.querySelector(".fb-device").clientWidth+1'),name+' overflow')
await send('Runtime.enable');await send('Page.enable')
const firstUrl=new URL('?view=Android-21-1#case/fenbi',app).href
if(await js('location.href')===firstUrl){await send('Page.reload',{ignoreCache:true})}else await send('Page.navigate',{url:firstUrl})
await wait(1200)
for(let i=0;i<70;i++){if(await js('!!document.querySelector(".fb-index")'))break;await wait(150)}
assert(await js('!!document.querySelector(".fb-index")'));assert.equal(await js('document.querySelector(".fb-index .fb-active").textContent.trim()'),'错题本')
const steps=[['Android',['错题本','收藏与笔记','历史记录','速算复盘']],['学习 Web / 桌面',['错题与收藏','学习记录','速算回放']]]
let layouts=0
for(const width of [1440,390]){
 await send('Emulation.setDeviceMetricsOverride',{width,height:960,deviceScaleFactor:1,mobile:false})
 await wait(150);assert.equal(await js('innerWidth'),width)
 for(const dark of [false,true]){
  if(await js('document.documentElement.classList.contains("dark")')!==dark)await click('button[aria-label="切换案例明暗主题"]')
  for(const [p,names] of steps){await platform(p);for(const name of names){await nav(name);await wait(230);assert(await js('document.querySelector(".fb-content h2").textContent')===name);await testLayout(width+'/'+dark+'/'+name);layouts++}}
 }
}
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:960,deviceScaleFactor:1,mobile:false})
await platform('Android');await nav('错题本');await textButton('全选本页');await click('[aria-label="下一页"]');assert(await isText('已选 6 题'));await click('.fb-study-row-main');assert(await isText('原题解析'))
const colors=await js('[...document.querySelectorAll(".fb-study-detail .fb-option")].map(x=>getComputedStyle(x).backgroundColor)')
assert.equal(new Set(colors).size,1)
await set('[aria-label="复习笔记"]','Edge 合成笔记');await textButton('保存笔记');await click('[aria-label="关闭详情"]');await click('.fb-study-row-main');assert.equal(await js('document.querySelector("[aria-label=复习笔记]").value'),'Edge 合成笔记')
await textButton('标为掌握');await textButton('取消');await textButton('标为掌握');await textButton('确认变更');assert(await isText('原作答记录保留'))
await set('[aria-label="搜索复习题目"]','没匹配的关键词');assert(await isText('暂无符合筛选的题目'));await textButton('重置筛选')
if(process.env.FENBI_CAPTURE){await click('.fb-study-row-main');const img=await send('Page.captureScreenshot',{format:'png'});await writeFile(process.env.FENBI_CAPTURE+'-review.png',Buffer.from(img.data,'base64'))}
await nav('速算复盘');await textButton('原答错误');await click('[aria-label="选择原题 128 × 25"]');await textButton('开始原题重练');await set('[aria-label="重练答案"]','3200');await js('document.querySelector("[aria-label=重练答案]").focus()');await send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await send('Input.dispatchKeyEvent',{type:'char',key:'Enter',code:'Enter',text:'\r',unmodifiedText:'\r',windowsVirtualKeyCode:13});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await wait(300);assert(await isText('已达标'));assert(await isText('原答 3100'));await textButton('查看重练报告');await textButton('返回复盘列表');await textButton('原答错误');assert(await isText('3100 · 7 秒'));assert(await isText('3200 ·'))
if(process.env.FENBI_CAPTURE){const img=await send('Page.captureScreenshot',{format:'png'});await writeFile(process.env.FENBI_CAPTURE+'-calc.png',Buffer.from(img.data,'base64'))}
await nav('历史记录');assert.equal(await js('document.querySelectorAll("[aria-expanded=true]").length'),1);await click('[aria-expanded=false]');assert.equal(await js('document.querySelectorAll("[aria-expanded=true]").length'),2)
await platform('学习 Web / 桌面');await nav('学习记录');await click('[aria-label="下一页"]');assert(await isText('7–12'));await set('[aria-label="状态"]','待人工评阅');await click('.fb-listrow');assert(await isText('主观答卷等待人工评分'));await textButton('返回学习记录');await textButton('失败态');assert(await isText('学习记录加载失败'));await textButton('重试');assert.equal(await js('!!document.querySelector(".fb-content [role=alert]")'),false)
await send('Emulation.setDeviceMetricsOverride',{width:390,height:920,deviceScaleFactor:1,mobile:false})
await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});await wait(200);assert.equal(await js('innerWidth'),390)
await send('Page.navigate',{url:new URL('?view=Android-22-2#case/fenbi',app).href});await wait(1400);for(let i=0;i<40&&!await js('!!document.querySelector(".fb-study-row-main")');i++)await wait(150);assert.equal(await js('document.querySelector(".fb-index .fb-active").textContent.trim()'),'收藏与笔记');assert.equal(await js('innerWidth'),390)
assert(await js('[...document.querySelectorAll(".fb-study-check,.fb-study-row-main,.fb-study-select select")].every(x=>x.getBoundingClientRect().height>=48)'))
await js('document.querySelector(".fb-study-row-main").scrollIntoView({block:"center",behavior:"instant"})');await wait(300)
const bounds=await js('(()=>{const r=document.querySelector(".fb-study-row-main").getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()')
assert.equal(await js('innerWidth'),390);assert(await js('!!document.elementFromPoint('+bounds.x+','+bounds.y+')?.closest(".fb-study-row-main")'),'touch target must be visible');await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[bounds]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(200);assert(await isText('原题解析'))
await testLayout('touch detail')
assert.deepEqual(errors,[])
console.log(JSON.stringify({layouts,interactionGroups:5,touch:true,keyboard:true,errors:errors.length}))
socket.close()
