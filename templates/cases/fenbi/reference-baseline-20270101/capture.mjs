import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { stripTypeScriptTypes } from 'node:module'
const here=path.dirname(fileURLToPath(import.meta.url)), repo=path.resolve(here,'../../../..')
const sha=x=>createHash('sha256').update(x).digest('hex')
const frozen='1f679ee7cb341f01c2d5de4627ea0929aa590443', tree='52ca57668a46576e29667639b91af642dc718140'
const git=(...args)=>{const r=spawnSync('git',['--no-replace-objects',...args],{cwd:repo,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim()}
assert.equal(git('rev-parse',frozen+'^{tree}'),tree)
assert.equal(git('diff','--name-only',frozen,'--','templates/cases/fenbi/catalog.ts','templates/cases/fenbi/index.tsx','templates/cases/fenbi/study-workflows.tsx','templates/cases/fenbi/workflows.tsx','apps/docs','packages/ui','packages/tokens'),'')
const catalogDir=path.dirname(here)
const sourceUrl=source=>'data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source,{mode:'transform'})).toString('base64')
const subjectsUrl=sourceUrl(fs.readFileSync(path.join(catalogDir,'subject-data.ts'),'utf8'))
const catalogSource=fs.readFileSync(path.join(catalogDir,'catalog.ts'),'utf8').replace("'./subject-data'",JSON.stringify(subjectsUrl))
const {screens,resolveScreen}=await import(sourceUrl(catalogSource))
const old=JSON.parse(fs.readFileSync(path.join(here,'original-109-index.json'),'utf8').replace(/^\uFEFF/,''))
assert.equal(old.length,109);assert.equal(new Set(old.map(x=>x.id)).size,109)
const dedicated=new Map([
 ['完整性检查','BatchReview'],['服务与同步','LearningSync'],['设置及同步','LearningSync'],['学习客户端管理','LearningSync'],
 ['试卷详情','PaperCatalogWorkflow'],['整卷单独预览','WholePaperWorkflow'],['答题卡','AnswerSheetWorkflow'],['答题卡与交卷','AnswerSheetWorkflow'],['任务中心与版本','TaskCenterCase'],
 ['试卷导出','ExportPreviewCase'],['试卷打印预览','ExportPreviewCase'],['成绩报告','ReportCase'],['答题记录与统计','ReportCase'],['服务概览','RemoteAdminCase'],
 ['立体图形','GeometryCase'],['复杂静态模型','GeometryCase'],['服务登录','LoginCase'],['试卷设置','PaperConfigCase'],
 ['学习首页','PaperCatalogWorkflow'],['整卷列表','PaperCatalogWorkflow'],['套卷工作台','PaperCatalogWorkflow'],
 ['错题本','CollectionWorkflow'],['收藏与笔记','CollectionWorkflow'],['错题与收藏','CollectionWorkflow'],['速算复盘','CalcReplayWorkflow'],['速算回放','CalcReplayWorkflow'],
 ['历史记录','RecordsWorkflow'],['学习记录','RecordsWorkflow'],['共享材料编辑','EditorWorkflow'],['试卷编辑工作台','EditorWorkflow'],['主观题评分规则','EditorWorkflow']
])
const mixedSpecific=new Set(['普通答题','普通作答','单选题','多选题','判断题','填空题','主观题录入','混合卷练习','材料左右分屏','解析首页','全卷解析','严格计时','主观题原稿管理','主观题原稿上传','原稿查看','材料摘录与提纲','阅卷与评分','人工评分及建议','评分管理'])
const action={
 'Android-12-12':{from:'Android-11-11',button:'交卷',reason:'交卷确认从真实答题卡按钮打开'},
 '-103-2':{aria:'白板',expect:'白板书写',reason:'点白板进入真实模拟状态'},
 '-105-4':{aria:'画笔设置',expect:'画笔设置',reason:'点画笔设置打开实际合成色板'},
 '-95-18':{button:'5. 主观题',expect:'人工评分规则',reason:'显式选主观题而不是默认客观题'}
}
function classify(s){if(!s)return ['missing-catalog','未有精确目录映射'];if(dedicated.has(s.title))return ['specific',dedicated.get(s.title)]
 if(s.title==='讲解编辑'||s.title==='独立整卷讲解')return ['link-placeholder','目录入口只显示独立讲解跳转，非该工作台图']
 if(s.layout==='exam'||s.layout==='review')return mixedSpecific.has(s.title)?['specific','MixedWorkflow']:['shared-state-diagnostic','MixedWorkflow 未定义该名称的独立状态']
 if(s.layout==='lesson')return ['shared-state-diagnostic','LessonWorkflow 通用合成讲解，未声明该专属原生状态']
 if(['结构化日志'].includes(s.title))return ['specific','logs']
 return ['generic-diagnostic','通用 '+s.layout+' 渲染，未有该专属交互页面']
}
const inventory=old.map(o=>{const s=screens.find(x=>x.id===o.id);const r=resolveScreen(o.id);const [category,reason]=classify(s);let classification=category,note=reason
 if(action[o.id]){classification='state-action';note=action[o.id].reason}
 return {id:o.id,platform:o.platform,originalView:o.view,oldReferenceSize:o.referenceSize,route:'/?view='+o.id+'#case/fenbi',catalog:s||null,resolvedId:r.id,classification,note,action:action[o.id]||null,strictAccepted:false}
})
const catalogSet=new Set(old.map(x=>x.id))
const inventoryDoc={baseline:frozen,tree,oldSourceCsvSha256:'BC379CCD23F8E7698FABD0BF64EDF5318898BDAEBA8B41C34D66B4A751FA864F',total:inventory.length,exact:inventory.filter(i=>i.catalog&&i.id===i.resolvedId).length,additional:screens.filter(s=>!catalogSet.has(s.id)),inventory}
const out=process.env.FENBI_BASELINE_OUT||fs.mkdtempSync(path.join(tmpdir(),'FenbiRef109-'));fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(path.join(out,'inventory.json'),JSON.stringify(inventoryDoc,null,2))
if(process.argv.includes('--inventory')){console.log(JSON.stringify({out,exact:inventoryDoc.exact,total:inventory.length,additional:inventoryDoc.additional.length,groups:Object.fromEntries([...new Set(inventory.map(s=>s.classification))].map(k=>[k,inventory.filter(s=>s.classification===k).length]))}));process.exit(0)}
const dist=path.resolve(process.env.FENBI_DOCS_DIST||path.join(repo,'apps/docs/dist'));assert(fs.existsSync(path.join(dist,'index.html')))
const artifactFiles=[]
function walk(dir){for(const x of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,x.name);if(x.isDirectory())walk(p);else if(x.isFile())artifactFiles.push({file:path.relative(dist,p).replaceAll('\\','/'),sha256:sha(fs.readFileSync(p))})}}
walk(dist);artifactFiles.sort((a,b)=>a.file.localeCompare(b.file));fs.writeFileSync(path.join(out,'build-files.json'),JSON.stringify(artifactFiles,null,2))
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.webp':'image/webp'}
const server=createServer((req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(dist,'.'+decodeURIComponent(u.pathname));if(p!==dist&&!p.startsWith(dist+path.sep)){res.writeHead(403);res.end();return}const f=fs.existsSync(p)&&fs.statSync(p).isFile()?p:path.join(dist,'index.html');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(500);res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const port=server.address().port,base='http://127.0.0.1:'+port
const profile=path.join(out,'edge-profile');fs.mkdirSync(profile,{recursive:true})
const browser=spawn(process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'})
let ws,seq=0;const pending=new Map(),errors=[],network=[],captures=[],failures=[]
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),wait=async(fn,label)=>{const end=Date.now()+15000;let error;while(Date.now()<end){try{const v=await fn();if(v)return v}catch(e){error=e}await sleep(80)}throw Error(label+(error?' '+error.message:''))}
const retryKeys=process.env.FENBI_BASELINE_RETRY?new Set(JSON.parse(fs.readFileSync(process.env.FENBI_BASELINE_RETRY,'utf8')).captures.filter(x=>!x.stable).map(x=>x.theme+'|'+x.id)):null
const save=()=>fs.writeFileSync(path.join(out,'manifest.partial.json'),JSON.stringify({baseline:frozen,tree,viewport:{width:1440,height:900,dpr:1},port,captures,failures,errors,externalRequests:network.filter(u=>/^https?:/.test(u)&&!u.startsWith(base))},null,2))
try{
 const fp=path.join(profile,'DevToolsActivePort');await wait(()=>fs.existsSync(fp),'debug port')
 const dp=Number(fs.readFileSync(fp,'utf8').split(/\r?\n/)[0]);const target=(await(await fetch('http://127.0.0.1:'+dp+'/json/list')).json()).find(x=>x.type==='page')
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.requestWillBeSent')network.push(m.params.request.url)}
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error(method))},15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})
 const js=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 const ready=()=>js('(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return true})()')
 const click=async (a)=>{let expr=a.aria?'x.getAttribute("aria-label")==='+JSON.stringify(a.aria):'x.textContent.trim()==='+JSON.stringify(a.button);return js('(()=>{const x=[...document.querySelectorAll(".fb-device button")].find(x=>!x.disabled&&('+expr+'));if(!x)return false;x.click();return true})()')}
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
 const version=await send('Browser.getVersion')
 for(const theme of ['light','dark']){
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:'reduce'}]})
  await send('Page.navigate',{url:base+'/?view=Web-60-14#case/fenbi'});await wait(()=>js('!!document.querySelector(".fb-device")'),'theme base')
  await js('localStorage.clear();localStorage.setItem("vue-antd-template:theme",'+JSON.stringify(theme)+')')
  for(const row of inventory){
   if(retryKeys&&!retryKeys.has(theme+'|'+row.id))continue
   if(!row.catalog||row.resolvedId!==row.id){failures.push({id:row.id,theme,reason:'missing exact catalog route'});save();continue}
   const startErrors=errors.length
   try{
    const a=row.action
    // Alternate actual state is not silently relabelled; capture only the exact catalog's direct diagnostic.
    await send('Page.navigate',{url:base+row.route})
    await wait(()=>js('document.querySelector(".fb-index .fb-active")?.textContent.trim()==='+JSON.stringify(row.catalog.title)+' && document.querySelector(".fb-context code")?.textContent.trim()==='+JSON.stringify(row.catalog.source)+' && document.querySelector(".fb-platforms .fb-active")?.textContent.trim()==='+JSON.stringify(row.catalog.platform)),'exact route title/platform/source')
    await wait(()=>js('document.documentElement.classList.contains("dark")==='+String(theme==='dark')),'theme')
    await ready()
    let classification=row.classification,note=row.note,actionApplied=false
    if(a?.from){classification='shared-state-diagnostic';note+='；该ID直接入口非确认态；另一路径 '+a.from+' 不替代本图'}else if(a){actionApplied=await click(a);await ready();if(!actionApplied||a.expect&&!await js('document.querySelector(".fb-device")?.innerText.includes('+JSON.stringify(a.expect)+')')){classification='state-action-unverified';note+='；真实入口动作或预期内容未证';}}
    await js('window.scrollTo(0,0)');await ready()
    const state=await js('(()=>{const d=document.querySelector(".fb-device"),c=d.querySelector(".fb-content"),r=d.getBoundingClientRect(),cs=getComputedStyle(c),copy=c.cloneNode(true);copy.querySelector(".fb-head")?.remove();const inputs=[...c.querySelectorAll("input,select,textarea")].map(x=>({tag:x.tagName,type:x.type,aria:x.getAttribute("aria-label"),value:x.type==="password"?"[hidden]":x.value,checked:x.checked??null}));return {title:document.querySelector(".fb-index .fb-active").textContent.trim(),source:document.querySelector(".fb-context code").textContent,platform:document.querySelector(".fb-platforms .fb-active").textContent.trim(),actualRoute:location.pathname+location.search+location.hash,themeClasses:document.documentElement.className,deviceClasses:d.className,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},rect:{x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height},font:{family:cs.fontFamily,size:cs.fontSize,status:document.fonts.status,faces:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight}))},text:c.innerText,bodyText:copy.textContent,controls:[...c.querySelectorAll("button,[role=button]")].map(x=>({text:x.textContent.trim(),aria:x.getAttribute("aria-label"),disabled:!!x.disabled})),inputs,animations:document.getAnimations().map(a=>({state:a.playState,playbackRate:a.playbackRate})),scroll:{x:scrollX,y:scrollY},deviceScroll:{width:d.scrollWidth,height:d.scrollHeight},modalCount:c.querySelectorAll("[role=dialog]").length}})()')
    assert.equal(state.actualRoute,row.route);assert.equal(state.viewport.dpr,1);assert.equal(state.font.status,'loaded')
    if(errors.length!==startErrors)throw Error('JS exception during this route')
    const r=state.rect,x=Math.floor(r.x),y=Math.floor(r.y),w=Math.ceil(r.x+r.width)-x,h=Math.ceil(r.y+r.height)-y
    assert(w>0&&h>0&&w<4000&&h<12000)
    const clip={x,y,width:w,height:h,scale:1}
    const get=async()=>Buffer.from((await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip})).data,'base64')
    let png=await get(),stable=false;for(let i=0;i<(retryKeys?6:1);i++){await sleep(retryKeys?350:120);await ready();const second=await get();stable=sha(png)===sha(second);png=second;if(stable)break}
    assert.equal(png.readUInt32BE(16),w);assert.equal(png.readUInt32BE(20),h)
    if(!stable){classification='unstable-diagnostic';note+='；连续截图原始PNG哈希不同'}
    if(row.classification==='state-action'&&actionApplied&&classification==='state-action')classification='specific-state-action'
    const rel=(classification==='specific'||classification==='specific-state-action'?'candidates':'diagnostic')+'/'+theme+'/'+row.id+'.png'
    const file=path.join(out,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,png)
    const fixtureHash=sha(JSON.stringify({body:state.bodyText,inputs:state.inputs,controls:state.controls}))
    const meta={id:row.id,theme,classification,note,route:row.route,oldReferenceSize:row.oldReferenceSize,actualRoute:state.actualRoute,title:state.title,source:state.source,platform:state.platform,deviceClasses:state.deviceClasses,themeClasses:state.themeClasses,fixtureHash,sha256:sha(png),file:rel,width:w,height:h,clip,stable,actionApplied,viewport:state.viewport,font:state.font,animations:state.animations,scroll:state.scroll,deviceScroll:state.deviceScroll,modalCount:state.modalCount,contentState:{text:state.text,controls:state.controls,inputs:state.inputs},strictAccepted:false}
    captures.push(meta);save()
   }catch(e){failures.push({id:row.id,theme,reason:e.message});save()}
  }
  console.log(theme+' completed '+captures.length+' captures '+failures.length+' failures')
 }
 const dupe=new Map();for(const c of captures){const k=c.theme+'|'+c.platform+'|'+c.fixtureHash;const list=dupe.get(k)||[];list.push(c.id);dupe.set(k,list)}
 for(const c of captures){const group=dupe.get(c.theme+'|'+c.platform+'|'+c.fixtureHash);if(group.length>1)c.duplicateStateIds=group}
 const final={baseline:frozen,tree,browser:version,viewport:{width:1440,height:900,dpr:1},port,buildFilesManifestSha256:sha(fs.readFileSync(path.join(out,'build-files.json'))),captures,failures,errors,externalRequests:network.filter(u=>/^https?:/.test(u)&&!u.startsWith(base)),strictAccepted:false}
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(final,null,2));console.log('FENBI_REF109_CAPTURE '+out+' '+port+' '+captures.length+' '+failures.length)
}finally{ws?.close();if(browser.exitCode===null)browser.kill();await new Promise(r=>server.close(r))}
