import {computed,defineComponent,ref,type PropType} from 'vue'
import type {Screen} from './catalog'
import {button,frame} from './workflows'
import './study-setup-export.css'

const total=15
const modes={paper_practice:'练习',paper_exam:'考试',recite:'背题'} as const
type Mode=keyof typeof modes
export type PaceRow={id:number;name:string;range:string;seconds:number}
export function checkPace(rows:PaceRow[],count:number,budget:number){
  const seen=new Set<number>();let sum=0
  if(!rows.length)return '至少设置一个模块'
  for(const row of rows){
    if(!row.name.trim()||!Number.isSafeInteger(row.seconds)||row.seconds<=0)return '模块名称和预算秒数无效'
    sum+=row.seconds
    const spans=row.range.split(/[,，、]/).map(x=>x.trim()).filter(Boolean)
    if(!spans.length)return '模块没有设置题号范围'
    for(const x of spans){const m=/^(\d+)(?:-(\d+))?$/.exec(x);if(!m)return '题号范围格式错误';const a=+m[1]!,b=+(m[2]??m[1]!);if(a<1||b<a||b>count)return '题号范围超出本次题集';for(let n=a;n<=b;n++){if(seen.has(n))return '题号重复分配';seen.add(n)}}
  }
  if(seen.size!==count)return '必须覆盖全部本次题目'
  if(budget&&sum!==budget)return '模块预算合计须等于整卷预算'
  return ''
}
const select=(label:string,value:string,opts:readonly (readonly [string,string])[],change:(v:string)=>void)=><label class="fb-setup-field"><span>{label}</span><select aria-label={label} value={value} onChange={e=>change((e.target as HTMLSelectElement).value)}>{opts.map(([v,t])=><option value={v} key={v}>{t}</option>)}</select></label>
const num=(label:string,value:number,min:number,change:(v:number)=>void,max?:number)=><label class="fb-setup-field"><span>{label}</span><input aria-label={label} type="number" min={min} max={max} step="1" value={value} onInput={e=>change(Number((e.target as HTMLInputElement).value))}/></label>
export const StudySetupWorkflow=defineComponent({name:'FenbiStudySetupWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const mode=ref<Mode>('paper_practice'),order=ref('paper'),countMode=ref('all'),count=ref(1),feedback=ref('immediate'),auto=ref(true),error=ref(''),phase=ref<'setup'|'pace'|'summary'|'closed'>('setup'),warning=ref(60),name=ref('示例整卷配时'),rows=ref<PaceRow[]>([]),nextId=ref(0),summary=ref('')
 const actual=computed(()=>countMode.value==='all'?total:count.value),budget=computed(()=>actual.value*60)
 const clear=()=>{error.value='';summary.value=''}
 const reset=()=>{mode.value='paper_practice';order.value='paper';countMode.value='all';count.value=1;feedback.value='immediate';clear();phase.value='setup'}
 const valid=()=>{if(!Number.isInteger(actual.value)||actual.value<1||actual.value>total){error.value=`题量必须在 1～${total} 之间的整数`;return false}return true}
 const start=(paced=false)=>{clear();if(!valid())return;if(paced){if(!name.value.trim()||!Number.isSafeInteger(warning.value)||warning.value<0){error.value='模板名称或提醒秒数无效';return}error.value=checkPace(rows.value,actual.value,budget.value);if(error.value)return}summary.value=`${paced?'模块控时考试':modes[mode.value]} · ${actual.value} 题 · ${order.value==='paper'?'原顺序':'随机顺序'}`;phase.value='summary'}
 const pace=()=>{clear();if(!valid())return;rows.value=[{id:++nextId.value,name:'模块 1',range:`1-${actual.value}`,seconds:budget.value}];phase.value='pace'}
 const setup=()=> <section class="fb-card fb-study-setup" role="dialog" aria-label="开考设置"><h3>开考设置</h3><p class="fb-muted">合成示例整卷 · {total} 道可用题</p>{select('模板',mode.value,Object.entries(modes),v=>{mode.value=v as Mode;clear()})}<div class="fb-setup-grid">{select('顺序',order.value,[['paper','原顺序'],['random','随机顺序']],v=>order.value=v)}{select('题量',countMode.value,[['all',`全部（${total} 题）`],['custom','指定题量']],v=>{countMode.value=v;clear()})}</div>{countMode.value==='custom'&&num('实际开考题量',count.value,1,v=>{count.value=v;clear()},total)}{mode.value==='paper_practice'&&<div class="fb-card fb-setup-practice">{select('判题方式',feedback.value,[['immediate','选择后立即判题'],['after_confirm','点「确认本题」']],v=>feedback.value=v)}<small class="fb-muted">立即判题仅适用单选／判断，多选、填空仍需确认。</small><label><input type="checkbox" checked={auto.value} onChange={e=>auto.value=(e.target as HTMLInputElement).checked}/> 答对后自动下一题</label></div>}<p class="fb-muted">{mode.value==='paper_exam'?'考试交卷前不能查看答案或解析。':mode.value==='recite'?'背题直接显示答案与解析，不写成绩或复习记录。':'练习保存作答与成绩；随机顺序不更改原试卷。'}</p>{error.value&&<p role="alert" class="fb-danger">{error.value}</p>}<div class="fb-actions">{button('取消',()=>phase.value='closed')}{mode.value==='paper_exam'&&button('模块控时设置',pace)}{button('开始'+modes[mode.value],()=>start(),true)}</div></section>
 const paceView=()=> <section class="fb-card fb-study-setup" role="dialog" aria-label="模块控时设置"><h3>模块控时</h3><p>合成示例整卷 · {actual.value} 题 · 整卷 {budget.value} 秒</p><p class="fb-muted">按最终题序分配题号；预算耗尽只提醒，不强制跳题。</p><label class="fb-setup-field">模板名称<input value={name.value} onInput={e=>name.value=(e.target as HTMLInputElement).value}/></label>{num('提前提醒（秒）',warning.value,0,v=>warning.value=v)}{rows.value.map((r,i)=><fieldset class="fb-card fb-pace-row" key={r.id}><legend>模块 {i+1}</legend><label class="fb-setup-field">模块名称<input aria-label={`模块 ${i+1} 名称`} value={r.name} onInput={e=>r.name=(e.target as HTMLInputElement).value}/></label><label class="fb-setup-field">题号范围<input aria-label={`模块 ${i+1} 题号范围`} placeholder="1-10,12" value={r.range} onInput={e=>r.range=(e.target as HTMLInputElement).value}/></label>{num(`模块 ${i+1} 预算（秒）`,r.seconds,1,v=>r.seconds=v)}{button('移除模块',()=>rows.value.splice(i,1),false,rows.value.length<=1)}</fieldset>)}{button('添加模块',()=>rows.value.push({id:++nextId.value,name:'新模块',range:'',seconds:60}))}<p>预算合计 {rows.value.reduce((s,r)=>s+r.seconds,0)} 秒</p>{error.value&&<p role="alert" class="fb-danger">{error.value}</p>}<div class="fb-actions">{button('取消',()=>{clear();phase.value='setup'})}{button('开始控时考试',()=>start(true),true)}</div><small class="fb-muted">合成原型不保存正式控时模板。</small></section>
 return()=>frame(props.screen,<>{phase.value==='setup'?setup():phase.value==='pace'?paceView():<section class="fb-card"><h3>{phase.value==='summary'?'已确认本次合成配置':'已关闭开考设置'}</h3>{summary.value&&<p>{summary.value}</p>}<p class="fb-muted">只演示配置确认，不创建实际成绩或答题会话。</p>{button('重新配置',reset,true)}</section>}</>,<span class="fb-label" data-setup-state={phase.value}>合成设置</span>)
}})

type ExportTemplate='redo-paper'|'review-book'|'fold'
type Ref={id:number;label:string;source:string;issue?:string}
const references:Ref[]=[{id:1,label:'资料分析第 3 题',source:'历史快照 · v2'},{id:2,label:'言语理解第 8 题',source:'历史快照 · v1'},{id:3,label:'判断推理第 12 题',source:'历史快照缺失',issue:'缺少历史快照'}]
const wordGroups=[{id:'precise',label:'表达准确性 · v1',words:[{id:11,label:'精确',meaning:'细致而准确'},{id:12,label:'准确',meaning:'符合实际'}]},{id:'system',label:'组织与结构 · v1',words:[{id:21,label:'系统',meaning:'相互关联的整体'},{id:22,label:'体系',meaning:'相互联系的整体结构'}]}]
export const StudyExportWorkflow=defineComponent({name:'FenbiStudyExportWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const template=ref<ExportTemplate>('redo-paper'),selected=ref<number[]>([1,2,3]),group=ref('precise'),words=ref<number[]>([]),frozen=ref<Ref[]>([]),preflight=ref<'none'|'ready'|'failed'>('none'),job=ref<'none'|'queued'|'rendering'|'ready'|'cancelled'>('none'),page=ref(1),note=ref('')
 const fold= computed(()=>template.value==='fold'),issues=computed(()=>frozen.value.filter(x=>x.issue)),pages=computed(()=>Math.max(1,frozen.value.length)),allWords=wordGroups.flatMap(g=>g.words.map(w=>({...w,source:g.label})))
 const chosen=computed(()=>fold.value?words.value.map(id=>allWords.find(w=>w.id===id)!).map(w=>({id:w.id,label:w.label,source:w.source})):selected.value.map(id=>references.find(r=>r.id===id)!))
 const invalidate=()=>{preflight.value='none';frozen.value=[];note.value=''}
 const switchTemplate=(v:string)=>{template.value=v as ExportTemplate;invalidate()}
 const toggle=(list:number[],id:number)=>{const at=list.indexOf(id);if(at>=0)list.splice(at,1);else list.push(id);invalidate()}
 const move=(i:number,d:number)=>{const next=i+d;if(next<0||next>=words.value.length)return;const [v]=words.value.splice(i,1);words.value.splice(next,0,v!);invalidate()}
 function check(){frozen.value=chosen.value.map(r=>({...r}));preflight.value=frozen.value.length&&!issues.value.length?'ready':'failed';note.value=frozen.value.length?'':'至少选择一项'}
 function create(){if(preflight.value!=='ready')return;job.value='queued';page.value=1}
 function refresh(){if(job.value==='queued')job.value='rendering';else if(job.value==='rendering')job.value='ready'}
 const reset=()=>{job.value='none';page.value=1;invalidate()}
 const labels={none:'',queued:'排队中',rendering:'排版中',ready:'已生成',cancelled:'已取消'}
 const selection=()=> <section class="fb-card fb-study-export"><h3>学习导出</h3>{select('模板',template.value,[['redo-paper','错题重做卷（隐藏答案）'],['review-book','错题复盘册（含解析）'],['fold','A4 对折记忆纸']],switchTemplate)}{fold.value?<><p class="fb-muted">可跨组选择当前词条、调整排版顺序；不导出个人笔记。</p>{select('词组',group.value,wordGroups.map(g=>[g.id,g.label]),v=>group.value=v)}<div class="fb-setup-grid">{wordGroups.find(g=>g.id===group.value)?.words.map(w=><label class="fb-card" key={w.id}><input type="checkbox" checked={words.value.includes(w.id)} onChange={()=>toggle(words.value,w.id)}/>{w.label}</label>)}</div><h4>排版顺序</h4>{words.value.map((id,i)=><div class="fb-listrow" key={id}><span>{allWords.find(w=>w.id===id)?.label}</span><div class="fb-actions">{button('上移',()=>move(i,-1),false,i===0)}{button('下移',()=>move(i,1),false,i===words.value.length-1)}{button('移除',()=>toggle(words.value,id))}</div></div>)}</>:<><p class="fb-muted">明确选择历史题次；不自动替换缺失快照，默认不含个人笔记。</p>{references.map(r=><label class="fb-listrow" key={r.id}><span><input type="checkbox" checked={selected.value.includes(r.id)} onChange={()=>toggle(selected.value,r.id)}/> {r.label}</span><small class={r.issue?'fb-danger':'fb-muted'}>{r.source}</small></label>)}</>}<p>已选择 {chosen.value.length} 项</p>{button('预检选材',check,true,preflight.value==='ready')}{preflight.value!=='none'&&<section class="fb-card"><p role="status">{preflight.value==='ready'?`预检通过 · ${frozen.value.length} 项`:'预检未通过，整份不生成'}</p>{issues.value.map(r=><p class="fb-danger" key={r.id}>{r.label}：{r.issue}</p>)}{note.value&&<p role="alert">{note.value}</p>}{preflight.value==='ready'&&button('生成 PDF',create,true)}</section>}</section>
 const jobView=()=> <section class="fb-card fb-study-export"><h3>学习导出作业</h3><p role="status">{labels[job.value]}</p><div class="fb-actions">{button('刷新状态',refresh)}{(job.value==='queued'||job.value==='rendering')&&button('取消作业',()=>job.value='cancelled')}</div>{job.value==='ready'&&<><div class="fb-row">{button('上一页',()=>page.value--,false,page.value<=1)}<b>{page.value}/{pages.value}</b>{button('下一页',()=>page.value++,false,page.value>=pages.value)}</div><article class="fb-export-sample"><h3>{template.value==='fold'?'对折记忆纸':template.value==='review-book'?'错题复盘册':'错题重做卷'}</h3><p class="fb-muted">合成排版预览 · {page.value}</p><h4>{frozen.value[page.value-1]?.label}</h4>{template.value==='fold'?<div class="fb-fold-sample"><p>记忆侧：{frozen.value[page.value-1]?.label}</p><p>核对侧：{allWords.find(w=>w.id===frozen.value[page.value-1]?.id)?.meaning}</p></div>:<p>{template.value==='review-book'?'原历史解析位置（合成示例）':'答题留空区（不显示答案）'}</p>}</article><p class="fb-muted">仅合成设计预览，不生成或下载实际 PDF。</p></>}{(job.value==='ready'||job.value==='cancelled')&&button('重新选择/生成',reset,true)}</section>
 return()=>frame(props.screen,job.value==='none'?selection():jobView(),<span class="fb-label" data-export-state={job.value==='none'?preflight.value:job.value}>合成导出</span>)
}})
