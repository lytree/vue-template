import assert from 'node:assert/strict'
const debug=process.env.MIST_DOCS_CDP||'http://127.0.0.1:49128',base=process.env.MIST_DOCS_APP||'http://127.0.0.1:5181/'
const target=await(await fetch(debug+'/json/new?'+encodeURIComponent(base+'#components'),{method:'PUT'})).json()
const ws=new WebSocket(target.webSocketDebuggerUrl), pending=new Map(), errors=[]
let id=0
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)}
const c=(method,params={})=>new Promise((r,j)=>{const i=++id;pending.set(i,m=>m.error?j(m.error):r(m.result));ws.send(JSON.stringify({id:i,method,params}))})
const ev=async expression=>{const v=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(v.exceptionDetails.text);return v.result.value}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function until(expr){for(let i=0;i<80;i++){try{if(await ev(expr))return}catch{}await wait(70)}throw Error(expr)}
await c('Runtime.enable');await c('Page.enable');await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
await until('document.querySelectorAll(".cd-card").length>20')
const cards=await ev('[...document.querySelectorAll(".cd-card")].map(a=>({href:a.getAttribute("href"),name:a.querySelector("strong").textContent.trim()}))')
assert.equal(cards.length,80);assert.equal(cards.filter(a=>a.href.startsWith("#components/third-party/")).length,9);assert.equal(new Set(cards.map(a=>a.href)).size,cards.length)
assert(!cards.some(a=>["Table","Tree","Select","Combobox","NumberField"].includes(a.name)))
const fails=[]
for(const card of cards){await ev('location.hash='+JSON.stringify(card.href));try{await until('document.querySelector(".cd-intro h2")?.textContent.trim()==='+JSON.stringify(card.name)+'&&document.querySelectorAll("[data-demo-title]").length===1&&!!document.querySelector(".cd-api")&&document.querySelectorAll(".cd-example").length===2')}catch(e){fails.push(card)}}
await ev('location.hash="#components"');await until('document.querySelectorAll(".cd-card").length>20')
await ev('(()=>{const e=document.querySelector(".cd-search input");e.value="Tooltip";e.dispatchEvent(new Event("input",{bubbles:true}))})()')
await until('document.querySelectorAll(".cd-card").length<10&&[...document.querySelectorAll(".cd-card strong")].some(x=>x.textContent.trim()==="Tooltip")')
await ev('location.hash="#components/feedback/Tooltip"');await until('document.querySelectorAll("[data-demo-title]").length===1')
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await until('document.documentElement.scrollWidth<=innerWidth+1')
await c('Page.navigate',{url:base+'?studio=1&check='+Date.now()+'#preview/saas/table'})
await until('!!document.querySelector(".vxe-grid")')
console.log(JSON.stringify({individualDocs:cards.length,failed: fails,errors,search:true,mobile:true,saasVxe:true},null,2))
assert.deepEqual(fails,[]);assert.deepEqual(errors,[])
ws.close()
