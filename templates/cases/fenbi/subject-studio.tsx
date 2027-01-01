import {defineComponent,reactive,ref,type PropType} from 'vue'
import {ArrowUp,ArrowDown,RotateCw,Crop,Camera,Highlighter,Trash2} from '@lucide/vue'
import {frame,button as btn,ic} from './workflows'
import type {Screen} from './catalog'
import {subjects,options,deadline,accepts,type Receipt} from './subject-data'
import ExamCalculator from './exam-calculator'
import {WritingArea,promptDefaults,paperDefaults,resolveRules,invalidSpec,paperFields,PromptFields,englishAttrs} from './subject-fields'
import './subject-studio.css'

type Photo={id:number,state:Receipt,turn:number,crop:boolean}
export const SubjectStudio=defineComponent({
 props:{screen:{type:Object as PropType<Screen>,required:true}},
 setup(p){
 const id=Number(p.screen.id.slice(-1)),editor=p.screen.layout==='editor'
 const data=reactive(structuredClone(subjects[id]!)),choices=reactive(structuredClone(options))
 const paper=reactive(paperDefaults(id)),calculator=ref(false),materialOpen=ref(false)
 const q=ref(0),mode=ref('练习'),phase=ref('作答'),solo=ref(false),expired=ref(false)
 const entries=reactive(data.tasks.map((_,i)=>({spec:promptDefaults(id,i),steps:[''],draft:'',ink:[] as string[],marked:[] as number[],evidence:[1,0,2,-1,-1][i]??-1,confirmed:false,photos:[] as Photo[]})))
 const words=reactive(['','']),message=ref(''),common=ref('填空'),fill=ref(''),pair=ref(''),order=ref(['结果','原因'])
 let serial=0
 const field=(label:string,value:string,set:(v:string)=>void,rows=2)=><label>{label}<textarea rows={rows} value={value} onInput={e=>set((e.target as HTMLTextAreaElement).value)}/></label>
 const select=(label:string,value:string,list:string[],set:(v:string)=>void)=><label>{label}<select value={value} onChange={e=>set((e.target as HTMLSelectElement).value)}>{list.map(v=><option key={v} value={v}>{v}</option>)}</select></label>
 const draw=(e:PointerEvent,start:boolean)=>{
 const svg=e.currentTarget as SVGSVGElement
 if(start)svg.setPointerCapture(e.pointerId)
 else if(!svg.hasPointerCapture(e.pointerId))return
 const box=svg.getBoundingClientRect(),points=entries[q.value]!.ink
 const xy=(e.clientX-box.left)*300/box.width+' '+(e.clientY-box.top)*150/box.height
 if(start)points.push('M'+xy)
 else if(points.length)points[points.length-1]+=' L'+xy
 }
 const jump=(i:number)=>{q.value=i;materialOpen.value=false;solo.value=id===0&&i===3&&window.matchMedia?.('(max-width: 700px)')?.matches===true;message.value=''}
 const invalid=()=>editor&&(entries.some(e=>invalidSpec(e.spec))||!data.tasks.every(t=>t.trim())||!data.refs.every(t=>t.trim())||id===3&&choices.some(group=>group.some(v=>!v.trim())||new Set(group).size!==group.length))
 const finish=(timeout=false)=>{
 expired.value=timeout
 entries.forEach(e=>e.photos.forEach(f=>f.state=deadline(f.state)))
 phase.value='复盘';solo.value=false;message.value=''
 }
 const summary=(i:number)=>id===3&&i===0?words.map(x=>x||'未填').join(' / '):entries[i]!.steps.join('\n').trim()||'无文字'
 const photo=(f:Photo,i:number,list:Photo[],locked:boolean)=>{
 const move=(to:number)=>{list.splice(i,1);list.splice(to,0,f)}
 return <article key={f.id}><strong>第 {i+1} 页 · {f.state}</strong>
 {f.state!=='超时未收件'||!locked?<div class="ss-paper"><div style={{transform:'rotate('+f.turn*90+'deg) scale('+(f.crop?1.35:1)+')'}}>草纸扫描 #{f.id}<br/>a² + b² = c²</div></div>:<p>未计入本卷</p>}
 {!locked&&<div class="ss-row">{ic(Crop,'切换居中裁剪',()=>f.crop=!f.crop,f.crop)}{ic(RotateCw,'旋转',()=>f.turn++)}{ic(ArrowUp,'上移',()=>move(i-1),false,!i)}{ic(ArrowDown,'下移',()=>move(i+1),false,i===list.length-1)}{ic(Trash2,'移除',()=>list.splice(i,1))}
 {f.state==='上传中'?(['已收件','回执延迟','上传失败'] as const).map(s=>btn('模拟'+s,()=>f.state=s)):f.state==='回执延迟'?btn('查询回执',()=>f.state='已收件'):f.state!=='已收件'&&btn(f.state==='上传失败'?'重传':'上传',()=>f.state='上传中',true)}</div>}
 {locked&&f.state==='回执延迟'&&<>{btn('查到截止前收件',()=>f.state='已收件')}{btn('未查到收件',()=>f.state='超时未收件')}</>}
 </article>}
 return ()=> {
 const n=q.value,a=entries[n]!,review=phase.value==='复盘',preview=phase.value==='预览',locked=review||preview
 const cloze=id===3&&n===0,math=id===2,chinese=id===1,writing=a.spec.taskKind==='essay'
 const numeric=math&&n===2,blank=id===3&&(n===2||n===5)||chinese&&n===3
 const spec=a.spec,rules=resolveRules(spec,paper,id)
 const hint=numeric?(!spec.unit?'输入数值':spec.required?'输入数值与单位（如 12 '+spec.unit+'）':'输入数值（可省略单位 '+spec.unit+'）'):id===3?'输入英文答案':'输入答案'
 const match=(text:string)=>{
  if(numeric){
   const parts=text.trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+))\s*(.*)$/)
   return !!parts&&Number(parts[1])===Number(data.refs[n])&&(parts[2]===spec.unit||!spec.required&&!parts[2])
  }
  const clean=(s:string)=>{
   const v=spec.ignorePunctuation?s.trim().replace(/\p{P}/gu,''):s.trim()
   return spec.caseSensitive?v:v.toLowerCase()
  }
  return clean(text)===clean(data.refs[n])
 }
 const popup=paper.layout==='弹出'&&!cloze&&!locked
 const confirm=(all:boolean)=>{
 entries.forEach((e,i)=>{if((all||i===n)&&!(id===3&&!i)&&e.steps.some(s=>s.trim()))e.confirmed=true})
 message.value=(all?'已确认有文字作答的题':'已确认')+(id===3?' · 完形仅交卷后判分':'')
 }
 const paragraph=(s:string,i:number)=>{
 if(math&&i!==n||chinese&&(n===3||n===4||(n===2)!==(i===2)))return null
 const active=review?a.evidence===i&&chinese:a.marked.includes(i)
 return <p key={i}>{!locked&&ic(Highlighter,'圈画第'+(i+1)+'段',()=>a.marked=active?a.marked.filter(x=>x!==i):[...a.marked,i],active)}{active?<mark>{s}</mark>:s}</p>
 }
 return frame(p.screen,<div class={['ss',editor&&'ss-edit',solo.value&&!locked&&!editor&&'ss-focus']}>
 <div class="ss-row">{select('题目',String(n+1)+' · '+data.tasks[n],data.tasks.map((t,i)=>(i+1)+' · '+t),v=>jump(parseInt(v)-1))}
 {!locked&&select('模式',mode.value,['练习','考试'],v=>mode.value=v)}
 {!locked&&id===0&&btn(solo.value?'材料同屏':'全屏写作',()=>solo.value=!solo.value)}
 {math&&!locked&&mode.value==='考试'&&btn('模拟截止',()=>finish(true),false,invalid())}
 {paper.calculator&&!locked&&btn('计算器',()=>calculator.value=!calculator.value,calculator.value)}
 {popup&&btn(materialOpen.value?'收起材料':'查看材料',()=>materialOpen.value=!materialOpen.value)}</div>
 {paper.calculator&&calculator.value&&!locked&&<ExamCalculator onClose={()=>calculator.value=false}/>}
 {editor&&!locked&&<details><summary>卷级设置与学习工具</summary>{paperFields(paper)}</details>}
 {editor&&!locked&&<details open><summary>编辑题面与答案 · 下方实时试答</summary>
 {field('题干',data.tasks[n]!,v=>data.tasks[n]=v)}
 {cloze&&<p>文章模板 · The library [1] at nine. May [2] there every day.</p>}
 {!cloze&&data.text.map((t,i)=>field('材料 '+(i+1),t,v=>data.text[i]=v))}
 {chinese&&n<3&&select('复盘依据',String(a.evidence+1),['0',...(n===2?['3']:['1','2'])],v=>a.evidence=Number(v)-1)}
 {cloze&&choices.map((group,i)=>group.map((word,j)=>field('空 '+(i+1)+' · '+(j+1),word,v=>{const keys=data.refs[0]!.split(' / ');if(keys[i]===group[j]){keys[i]=v;data.refs[0]=keys.join(' / ')}group[j]=v;words[i]=''},1)))}
 {cloze?choices.map((group,i)=>select('正确项 '+(i+1),data.refs[0]!.split(' / ')[i]!,group,v=>{const keys=data.refs[0]!.split(' / ');keys[i]=v;data.refs[0]=keys.join(' / ')})):field('参考过程或答案',data.refs[n]!,v=>data.refs[n]=v)}
 {cloze?<p>完形填空 · 整卷交卷前可改选，不反馈正误。</p>:<PromptFields key={n} spec={spec} id={id} blank={blank} numeric={numeric}/>}
 {entries.some((e,i)=>i!==n&&invalidSpec(e.spec))&&<p role="alert">请检查第 {entries.findIndex(e=>invalidSpec(e.spec))+1} 题的作答要求。</p>}
 {invalid()&&!entries.some(e=>invalidSpec(e.spec))&&<p role="alert">请补齐题干、答案和选项，选项不可重复。</p>}</details>}
 {preview?<article><h3>交卷预览 · 草稿不提交</h3>{entries.map((e,i)=><p>{data.tasks[i]} · {summary(i)} {e.photos.map(f=>f.state).join(' ')} {btn('返回修改',()=>{phase.value='作答';jump(i)})}</p>)}
 {math&&<p>仅计入已收件照片。回执延迟以服务端记录为准，未收件无宽限。</p>}
 {btn('确认整卷交卷',()=>finish(),true)}</article>:<>
 {review&&<h3>{expired.value?'已截止 · ':''}整卷复盘</h3>}
 <div class={['ss-grid',(solo.value||paper.layout==='内联'||popup)&&'ss-solo']}>
 {!solo.value&&(!popup||materialOpen.value)&&<article><strong>{cloze?'在原文选词':math?'题面':n===3&&chinese?'背诵提示':'阅读材料'}</strong>
 {cloze?<p>The library {choices.map((group,i)=><span>{review?words[i]||'未填':select('空 '+(i+1),words[i]!,['',...group],v=>words[i]=v)}{i?' there every day.':' at nine. May '}</span>)}</p>:data.text.map(paragraph)}
 {chinese&&n>=3&&<p>{data.tasks[n]}</p>}
 {review&&chinese&&a.evidence>=0&&<small>本题解题依据</small>}</article>}
 <article><strong>{data.tasks[n]}</strong>
 {review?<><p>我的作答 · {summary(n)}</p><p>参考 · {data.refs[n]}{numeric&&spec.unit&&' '+spec.unit}</p>{(blank||numeric)&&<p>{!a.steps[0].trim()?'未作答':match(a.steps[0])?'正确':'错误'}</p>}{!cloze&&!blank&&!numeric&&<p>待人工评分</p>}{cloze&&<p>答对 {words.filter((w,i)=>w&&w===data.refs[0]!.split(' / ')[i]).length} / 2</p>}</>:cloze?<><p>已填 {words.filter(Boolean).length} / 2 · {words.every(Boolean)?'全部完成':words.some(Boolean)?'部分完成':'未作答'} · 交卷前可改选</p>
 {btn('定位漏空',()=>document.querySelectorAll<HTMLSelectElement>('.ss-grid select')[words.indexOf('')]?.focus(),false,words.every(Boolean))}</>:<>
 {blank||numeric?<><label>正式作答<input {...(id===3?englishAttrs:{})} placeholder={hint} value={a.steps[0]} onInput={e=>{a.steps[0]=e.target.value;a.confirmed=false}}/></label>
 {blank&&id===3&&<p>判分 · {spec.caseSensitive?'区分大小写':'不区分大小写'} · {spec.ignorePunctuation?'忽略标点':'标点参与比较'}</p>}</>:
 <WritingArea key={n} rules={rules} entries={a.steps} english={id===3} writing={writing} onChange={(steps:string[])=>{a.steps=steps;a.confirmed=false}}/>}
 {math&&!numeric&&<div class="ss-row">{btn('添加步骤',()=>a.steps.push(''))}{ic(Camera,'拍摄模拟照片',()=>a.photos.push({id:++serial,state:'已拍摄',crop:false,turn:0}))}</div>}
 <small>{a.confirmed?'已确认':'保存在本页'}</small>
 {paper.scratch&&<details><summary>{math?'个人手写批注与草稿 · 不提交':'草稿 · 不提交'}</summary>{math&&<><svg aria-label="手写草稿" viewBox="0 0 300 150" style={{touchAction:'none',background:'var(--fb-well)',width:'100%'}} onPointerdown={e=>draw(e,true)} onPointermove={e=>draw(e,false)}>{a.ink.map(path=><path d={path} stroke="currentColor" fill="none" stroke-width="2"/>)}</svg>{btn('撤销一笔',()=>a.ink.pop(),false,!a.ink.length)}</>}{field('个人笔记',a.draft,v=>a.draft=v)}</details>}</>}
 {math&&a.photos.map((f,i)=>photo(f,i,a.photos,review))}
 </article></div>
 <div class="ss-row">{btn('上一题',()=>jump(n-1),false,!n)}{btn('下一题',()=>jump(n+1),false,n===entries.length-1)}
 {!review&&<>{!cloze&&btn('确认本题',()=>confirm(false),false,!a.steps.some(x=>x.trim()))}{btn('批量确认',()=>confirm(true))}{btn('交卷预览',()=>phase.value='预览',true,invalid())}</>}</div>
 <small role="status">{message.value}</small></>}
 {editor&&!locked&&<details><summary>通用题型试答</summary>{select('题型',common.value,['填空','配对','排序'],v=>common.value=v)}
 {common.value==='填空'?<>{field("输入 it's 或 12 cm",fill.value,v=>fill.value=v,1)}{fill.value&&(accepts(fill.value,"it's")||accepts(fill.value,'12 cm',true)?'匹配':'不匹配')}</>:common.value==='配对'?<>{select('春',pair.value,['','summer','spring'],v=>pair.value=v)}{pair.value&&('夏 · '+(pair.value==='spring'?'summer':'spring'))}</>:<>{order.value.join(' → ')}{btn('交换顺序',()=>order.value.reverse())}</>}</details>}
 </div>)
 }
 }
})
