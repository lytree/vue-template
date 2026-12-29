import assert from 'node:assert/strict'
const base=process.env.FENBI_CASE_APP||'http://127.0.0.1:5182/'
const cdp=process.env.FENBI_OPTIONS_CDP||'http://127.0.0.1:49139'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
let target
for(let i=0;i<100&&!target;i++){try{target=(await(await fetch(cdp+'/json/list')).json()).find(t=>t.type==='page'&&t.url.includes(new URL(base).host))}catch{}if(!target)await wait(150)}
assert(target,'isolated Edge unavailable')
const ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map(),errors=[]
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
let n=0;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)}
const c=(method,params={})=>new Promise((r,j)=>{const id=++n;pending.set(id,m=>m.error?j(m.error):r(m.result));ws.send(JSON.stringify({id,method,params}))})
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const text=async(sel,label)=>{await ev('[...document.querySelectorAll('+JSON.stringify(sel)+')].find(x=>x.textContent.trim()==='+JSON.stringify(label)+').click()');await wait(250)}
const click=async(sel)=>{await ev('document.querySelector('+JSON.stringify(sel)+').click()');await wait(250)}
const read='[...document.querySelectorAll(".fb-option")].slice(0,4).map(e=>{const b=e.querySelector(".fb-abc"),s=getComputedStyle(e),cs=getComputedStyle(b);return {row:s.backgroundColor,txt:getComputedStyle(e.lastElementChild).color,h:e.getBoundingClientRect().height,bg:cs.backgroundColor,border:cs.borderColor,fg:cs.color,w:b.getBoundingClientRect().width,shape:cs.borderRadius,picked:b.classList.contains("fb-picked"),right:b.classList.contains("fb-correct"),wrong:b.classList.contains("fb-wrong")}})'
await c('Runtime.enable');await c('Page.enable')
await c('Page.navigate',{url:base+'#case/fenbi'})
for(let i=0;i<100&&!await ev('!!document.querySelector(".fb-platforms")');i++)await wait(200)
let checks=0
for(const dark of [false,true]){
 if(await ev('document.documentElement.classList.contains("dark")')!==dark)await click('[aria-label="切换案例明暗主题"]')
 for(const width of [1440,390]){
  await c('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false})
  for(const p of ['Android','学习 Web / 桌面']){
   await text('.fb-platforms button',p);await text('.fb-index .fb-navitem','材料左右分屏')
   if(!await ev('document.querySelector(".fb-option:nth-child(4) .fb-abc").classList.contains("fb-picked")'))await click('.fb-option:nth-child(4)')
   const answer=await ev(read)
   assert.equal(answer.length,4);assert(answer.every(x=>x.row==='rgba(0, 0, 0, 0)'&&x.txt===answer[0].txt&&x.h>=(p==='Android'?48:44)&&x.shape==='50%'))
   assert(answer[3].picked&&answer[3].bg!=='rgba(0, 0, 0, 0)');assert(answer.slice(0,3).every(x=>x.bg==='rgba(0, 0, 0, 0)'))
   await text('.fb-index .fb-navitem',p==='Android'?'解析首页':'全卷解析')
   const review=await ev(read)
   assert.equal(review.length,4);assert(review.every(x=>x.row==='rgba(0, 0, 0, 0)'&&x.txt===review[0].txt))
   const good=review.filter(x=>x.right),bad=review.filter(x=>x.wrong);assert.equal(good.length,1);assert.equal(bad.length,1);assert(good[0].bg!==bad[0].bg&&good[0].bg!=='rgba(0, 0, 0, 0)'&&bad[0].bg!=='rgba(0, 0, 0, 0)')
   assert(review.filter(x=>!x.right&&!x.wrong).every(x=>x.bg==='rgba(0, 0, 0, 0)'))
   assert(await ev('document.documentElement.scrollWidth<=innerWidth+1'))
   checks+=2
   console.log(JSON.stringify({p,width,dark,answer:answer[3],review:[bad[0],good[0]]}))
  }
 }
}
assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,errors}));ws.close()
