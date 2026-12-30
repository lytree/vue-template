import assert from 'node:assert/strict'
const cdp=process.env.OPENLIST_CDP||'http://127.0.0.1:49119'
const app=process.env.OPENLIST_APP||'http://127.0.0.1:5181/#case/openlist'
const targets=await (await fetch(cdp+'/json/list')).json()
const ws=new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl)
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const pending=new Map(),errors=[]
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)}
const cmd=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,m=>m.error?j(m.error):r(m.result));ws.send(JSON.stringify({id:n,method,params}))})
const sleep=n=>new Promise(r=>setTimeout(r,n))
const js=async e=>{const r=await cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const button=async(label,selector='.ol-linkage button')=>{assert(await js(`!![...document.querySelectorAll(${JSON.stringify(selector)})].find(b=>b.textContent.trim()===${JSON.stringify(label)})`),label);await js(`[...document.querySelectorAll(${JSON.stringify(selector)})].find(b=>b.textContent.trim()===${JSON.stringify(label)}).click()`);await sleep(70)}
const click=async s=>{await js(`document.querySelector(${JSON.stringify(s)}).click()`);await sleep(70)}
const set=async (s,v)=>{await js(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`);await sleep(70)}
const nav=l=>button(l,'.ol-case-catalog nav button')
await cmd('Runtime.enable');await cmd('Page.enable');await cmd('Page.navigate',{url:app});for(let i=0;i<50;i++){if(await js('!!document.querySelector(".ol-case-catalog")'))break;await sleep(100)}
const labels=['媒体库配置','入库工作台','内容分级','处理策略','目录规则','来源修复']
let views=0;for(const width of [1440,390])for(const dark of [false,true]){
 await cmd('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false})
 if(await js('document.documentElement.classList.contains("dark")')!==dark)await click('button[aria-label="切换案例明暗主题"]')
 for(const label of labels){await nav(label);assert(await js('!!document.querySelector(".ol-linkage")'));assert(await js('document.documentElement.scrollWidth<=innerWidth+1'),label+' overflow');views++}
}
await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
await nav('文件列表 / 网格 / 图墙');await click('input[aria-label="选择 山间晨雾.jpg"]');await click('button[aria-label="设置到媒体库"]')
await set('select[aria-label="模拟挂载状态"]','挂载离线');await button('生成处理预览');assert(await js('document.querySelector(".ol-linkage [role=alert]").innerText.includes("暂不执行")'))
await set('select[aria-label="模拟挂载状态"]','正常');await button('生成处理预览');await button('确认并加入任务');await button('返回资源库');assert(await js('[...document.querySelectorAll("tr")].some(r=>r.innerText.includes("山间晨雾.jpg")&&r.innerText.includes("已关联"))'))
await click('input[aria-label="选择 山间晨雾.jpg"]');await click('button[aria-label="设置到媒体库"]');await button('生成处理预览');await button('确认并加入任务');await button('返回资源库');assert(await js('[...document.querySelectorAll("tr")].some(r=>r.innerText.includes("山间晨雾.jpg")&&!r.innerText.includes("已关联"))'))
await nav('媒体库配置');await set('input[aria-label="添加已有存储根"]','/示例云盘/照片/冬天');await button('添加根');assert(await js('document.querySelector(".ol-linkage [role=alert]").innerText.includes("重叠")'))
await nav('处理策略');assert(await js('document.querySelector("input[aria-label=\\\"启用 在线元数据\\\"]").disabled'));await set('select[aria-label="处理模式"]','自定义');await click('input[aria-label="启用 在线元数据"]');await button('预览策略');await button('确认保存策略')
await nav('内容分级');await set('select[aria-label="内容分级"]','限制展示');await button('预览分级影响');await button('确认保存分级');assert(await js('document.querySelector(".ol-link-table").innerText.includes("限制展示")'))
await nav('目录规则');await button('预览目录规则');await button('确认保存规则')
await nav('来源修复');await set('select[aria-label="校验结果（合成）"]','挂载离线');await button('验证候选并预览');assert(await js('document.querySelector(".ol-linkage [role=alert]").innerText.includes("保留原关联")'))
assert.deepEqual(errors,[]);console.log(JSON.stringify({views,workflowChecks:7,errors:errors.length}));ws.close()
