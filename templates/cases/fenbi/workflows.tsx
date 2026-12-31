import { defineComponent, ref, computed, onUnmounted, watch, TransitionGroup, h, type PropType } from 'vue'
import { ChevronLeft, ChevronRight, List, X, Pencil, Eraser, Undo2, Redo2, Plus, Trash2, Upload, FileText, Clock, ArrowUp, ArrowDown, Image, RefreshCw, PanelLeft, Download, AlertCircle, MoreHorizontal, Search, PenLine } from '@lucide/vue'
import type { Screen } from './catalog'

import { questionFixtures as mixed, materialText, materialRows, type Kind, type Question } from './question-fixtures'
const ABCD=['A','B','C','D']
import { lectureHref, writeLectureSource, type LectureSource } from './lecture-model'
export const button=(label:string,fn:()=>void,primary=false,disabled=false)=><button type="button" class={['fb-btn',primary&&'fb-primary']} onClick={fn} disabled={disabled}>{label}</button>
export const ic=(Icon:any,label:string,fn:()=>void,active=false,disabled=false)=><button type="button" aria-label={label} title={label} class={['fb-icon',active&&'fb-active']} disabled={disabled} onClick={fn}><Icon size={17}/></button>
const material=()=><section class="fb-material"><div class="fb-row"><span class="fb-label">共享材料 · 1</span><span class="fb-muted">合成示例</span></div><p>{materialText}</p><table class="fb-table"><thead><tr><th>服务分类</th><th>上期</th><th>本期</th></tr></thead><tbody>{[['社区服务',10,13],['预约服务',5,5],['流动服务',4,6],['其他服务',2,2]].map(r=><tr>{r.map(v=><td>{v}</td>)}</tr>)}</tbody></table><div class="fb-bars">{[64,83,26,39].map((v,i)=><div><span style={{height:v+'px'}}/><small>{['社区','社区本期','流动','流动本期'][i]}</small></div>)}</div></section>
const taskTag=(label:string)=><span class={['fb-label','fb-task-tag',label==='已完成'&&'is-success',(label==='待处理'||label==='待批改')&&'is-warning']}>{label}</span>
type TaskPanelKind=''|'import'|'grade'|'records'
export const TaskCenterWorkflow=defineComponent({name:'FenbiTaskCenterWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true},navigate:{type:Function as PropType<(title:string)=>void>,required:true}},setup(props){
 const query=ref(''),status=ref('全部'),source=ref('全部来源'),selected=ref('t1'),panel=ref<TaskPanelKind>(''),notice=ref('')
 const tasks=[
  {id:'t1',title:'资料分析专项 · 第 12 套',type:'解析任务',status:'进行中',progress:64,source:'服务端',kind:'import' as const,updated:'刚刚'},
  {id:'t2',title:'2026 国考行测真题 · 申论小题',type:'人工批改',status:'待处理',progress:35,source:'本地',kind:'grade' as const,updated:'12 分钟前'},
  {id:'t3',title:'判断推理高频错题回练',type:'历史答卷',status:'已完成',progress:100,source:'本地',kind:'records' as const,updated:'今天 10:18'}
 ]
 const statuses=['全部','进行中','待处理','已完成']
 const filtered=computed(()=>tasks.filter(t=>(status.value==='全部'||t.status===status.value)&&(source.value==='全部来源'||t.source===source.value)&&(!query.value.trim()||t.title.includes(query.value.trim())||t.type.includes(query.value.trim()))))
 const activeTask=computed(()=>tasks.find(t=>t.id===selected.value))
 const meta:Record<Exclude<TaskPanelKind,''>,{title:string;target:string}>= {import:{title:'文件导入与校对',target:'导入试卷'},grade:{title:'人工批改',target:'评分管理'},records:{title:'历史答卷',target:'答题记录与统计'}}
 const openPanel=(kind:Exclude<TaskPanelKind,''>)=>{panel.value=kind;notice.value=''}
 const openCurrent=()=>{if(activeTask.value)openPanel(activeTask.value.kind)}
 return()=>{
  if(panel.value){
   const current=meta[panel.value]
   return frame(props.screen,<>
    <div class="fb-task-subhead">{button('返回任务中心',()=>panel.value='')}<strong>{current.title}</strong>{button('打开完整工作台',()=>props.navigate(current.target),true)}</div>
    <div class="fb-task-workpanel">
     {panel.value==='import'&&<><div class="fb-task-drop"><Upload size={26}/><strong>拖入题包或点击选择文件</strong><span>支持 ZIP / JSON / Markdown · 校验通过后才写入题库</span></div>{['2026 国考行测真题包.zip · 120 题','资料分析月考补充卷.json · 40 题'].map(name=><div class="fb-listrow" key={name}><FileText size={18}/><span class="fb-listlabel"><b>{name}</b><small>文件结构校验通过，可进入导入预览校对</small></span></div>)}</>}
     {panel.value==='grade'&&[['申论小题 · 综合概括','待批改','12 分'],['主观题原稿 · 第 3 题','复核中','15 分'],['案例分析 · 第 2 题','已确认','10 分']].map(([title,tag,score])=><div class="fb-listrow" key={title}><PenLine size={18}/><span class="fb-listlabel"><b>{title}</b><small>满分 {score} · 显示评分细则与原稿证据</small></span>{taskTag(tag)}</div>)}
     {panel.value==='records'&&[['2026 国考行测真题','86 分','正确率 82%'],['言语理解专项 · 第 11 套','78 分','正确率 76%'],['资料分析每日一练','92 分','正确率 90%']].map(([title,score,rate])=><div class="fb-listrow" key={title}><List size={18}/><span class="fb-listlabel"><b>{title}</b><small>仅统计已提交且已评分记录</small></span><strong>{score} · {rate}</strong></div>)}
    </div>{notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}
   </>)
  }
  const body=<div class="fb-task-workbench">
   <div class="fb-task-filterbar">
    <div class="fb-task-statuses" role="group" aria-label="任务状态筛选">{statuses.map(label=><button type="button" class={['fb-task-chip',status.value===label&&'is-active']} aria-pressed={status.value===label} onClick={()=>status.value=label}>{label}<small>{label==='全部'?tasks.length:tasks.filter(t=>t.status===label).length}</small></button>)}</div>
    <div class="fb-task-filtertools"><label class="fb-search"><Search size={15}/><input aria-label="搜索任务" placeholder="搜索任务名称或类型" value={query.value} onInput={(e:any)=>query.value=e.target.value}/></label><select aria-label="任务来源" value={source.value} onChange={(e:any)=>source.value=e.target.value}><option>全部来源</option><option>本地</option><option>服务端</option></select></div>
   </div>
   <div class="fb-task-shortcuts" aria-label="任务快捷入口">
    {([['import',Upload,'导入试卷','文件导入与校对'],['grade',PenLine,'批改工作台','主观题原稿与评分'],['records',List,'作答记录','历史答卷与统计']] as const).map(([kind,Icon,title,desc])=><button type="button" class={['fb-task-shortcut',kind==='import'&&'is-primary']} onClick={()=>openPanel(kind)}><span class="fb-task-shortcut-icon"><Icon size={18}/></span><span><strong>{title}</strong><small>{desc}</small></span><ChevronRight size={16} class="fb-task-shortcut-arrow"/></button>)}
   </div>
   <div class="fb-task-body">
    <div class="fb-task-list" aria-label="任务目录">{filtered.value.length?filtered.value.map(t=><button type="button" class={['fb-task-item',selected.value===t.id&&'is-selected']} aria-pressed={selected.value===t.id} onClick={()=>selected.value=t.id}><span class="fb-task-item-icon"><FileText size={17}/></span><span class="fb-task-item-main"><strong>{t.title}</strong><small>{t.type} · {t.source} · {t.updated}</small></span><span class="fb-task-item-state">{taskTag(t.status)}<small>{t.progress}%</small></span></button>):<p class="fb-muted fb-task-empty">没有符合条件的任务</p>}</div>
    {activeTask.value&&<aside class="fb-task-inspector" aria-label="任务详情"><div class="fb-task-inspector-head"><strong>任务详情</strong>{ic(X,'关闭任务详情',()=>selected.value='')}</div>{taskTag(activeTask.value.status)}<h3>{activeTask.value.title}</h3><p class="fb-muted">{activeTask.value.type} · {activeTask.value.source}</p><progress value={activeTask.value.progress} max={100} aria-label="任务执行进度"/><p class="fb-task-inspector-note">当前进度 {activeTask.value.progress}% · {activeTask.value.updated}更新</p><div class="fb-actions">{button('继续处理',openCurrent,true)}</div></aside>}
   </div>
   <div class="fb-task-footer"><span>本机会话作业不自动重放；服务端作业可持续执行。</span><span>{filtered.value.length} 个任务</span></div>
  </div>
  return frame(props.screen,<div>{body}{notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}</div>,ic(RefreshCw,'刷新任务',()=>notice.value='任务列表已刷新'))
 }
 }
})
export const frame=(s:Screen,children:any,actions?:any)=><><header class="fb-head"><div><div class="fb-kicker">{s.group} · 交互原型</div><h2>{s.title}</h2></div><div class="fb-actions">{actions}</div></header>{children}</>
export const empty=(label:string,action?:any)=><div class="fb-flow-empty"><FileText size={28}/><b>{label}</b><span>合成示例 · 不访问本地文件或服务</span>{action}</div>
const modal=(name:string,close:()=>void,children:any)=><div class="fb-flow-shade" onClick={close}><section class="fb-flow-dialog" role="dialog" aria-modal="true" aria-label={name} onClick={e=>e.stopPropagation()}><div class="fb-row"><h3>{name}</h3>{ic(X,'关闭',close)}</div>{children}</section></div>
type Page={id:number;title:string;lines:string[]}
export type PaperQuestionMode='客观题'|'主观题'|'混合题型'
const examplePages=():Page[]=>[{id:1,title:'原稿 01',lines:['一、问题概括','社区服务覆盖仍需完善。','流动服务资源需要优化配置。']},{id:2,title:'原稿 02',lines:['二、对策建议','建立需求评估和资源调配机制。','完善服务信息发布与反馈。']}]
type SheetEntry={index:number;label:string;answered:boolean;pending:boolean;marked:boolean}
const formatSheetNumbers=(positions:number[],max=30)=>{const shown=positions.slice(0,max).map(n=>n+1).join(',');return positions.length>max?`${shown} …（共 ${positions.length} 题）`:shown}

/** 与产品对齐的答题卡弹层：Android 圆形浅灰/浅蓝格+通栏交卷，Web 状态胶囊+当前外描边+图例与双按钮底栏。 */
export const AnswerSheetSurface=defineComponent({name:'FenbiAnswerSheetSurface',props:{
 android:{type:Boolean,default:false},entries:{type:Array as PropType<SheetEntry[]>,required:true},position:{type:Number,required:true},
 statusFilter:{type:String,required:true},moduleFilter:{type:String,required:true},contained:{type:Boolean,default:false},
 onStatus:{type:Function as PropType<(v:string)=>void>,required:true},onModule:{type:Function as PropType<(v:string)=>void>,required:true},
 onPick:{type:Function as PropType<(i:number)=>void>,required:true},onNextBlank:{type:Function as PropType<()=>void>,required:true},
 onClose:{type:Function as PropType<()=>void>,required:true},onSubmit:{type:Function as PropType<()=>void>,required:true}
},setup(props){
 const total=computed(()=>props.entries.length)
 const answeredCount=computed(()=>props.entries.filter(x=>x.answered).length)
 const markedCount=computed(()=>props.entries.filter(x=>x.marked).length)
 const pendingCount=computed(()=>props.entries.filter(x=>x.pending).length)
 const labels=computed(()=>[...new Set(props.entries.map(x=>x.label))])
 const visible=computed(()=>props.entries.filter(x=>(props.statusFilter==='all'||props.statusFilter==='answered'&&x.answered||props.statusFilter==='unanswered'&&!x.answered||props.statusFilter==='marked'&&x.marked||props.statusFilter==='pending'&&x.pending)&&(props.moduleFilter==='全部题型'||x.label===props.moduleFilter)))
 const groups=computed(()=>{const out:{label:string;items:SheetEntry[]}[]=[];for(const item of visible.value){let g=out[out.length-1];if(!g||g.label!==item.label){g={label:item.label,items:[]};out.push(g)}g.items.push(item)}return out})
 const cell=(x:SheetEntry)=>{
  const stateLabel=x.pending?'待评分':x.answered?'已作答':'未作答',num=x.index+1
  return <button type="button" class={['fb-sheet-cell',x.answered?'is-answered':'is-blank',x.index===props.position&&'is-current',x.marked&&'is-marked',x.pending&&'is-pending']} aria-current={x.index===props.position?'step':undefined} aria-label={`第 ${num} 题，${stateLabel}${x.marked?'，已标记':''}${x.index===props.position?'，当前题':''}`} onClick={()=>props.onPick(x.index)}><span>{num}</span>{x.marked?<small class="fb-cell-badge">标</small>:x.pending?<small class="fb-cell-badge">待</small>:null}</button>
 }
 return()=>{
  const blank=total.value-answeredCount.value,full=answeredCount.value
  const stats=props.android?`已答 ${full} / ${total.value}    ·    未答 ${blank}    ·    标记 ${markedCount.value} 项`:`已答 ${answeredCount.value} · 未答 ${blank} · 标记 ${markedCount.value}`
  const quick=[['all','全部',total.value],['answered','已答',answeredCount.value],['unanswered','未答',blank],['marked','标记',markedCount.value],['pending','待评',pendingCount.value]] as const
  const legend=[['is-current','当前题'],['is-answered','已作答'],['is-blank','未作答'],['is-marked',props.android?'标记':'标记（角标“标”）'],['is-pending',props.android?'待评 / 部分作答':'待评分（角标“待”）']] as const
  const submitBtn=h('button',{type:'button',class:'fb-sheet-submit',onClick:props.onSubmit},'交卷')
  const inlineSubmit=h('button',{type:'button',class:'fb-btn fb-primary fb-sheet-submit-inline',onClick:props.onSubmit},`交卷（${blank} 题未答）`)
  return <div class={['fb-sheet-backdrop',props.android&&'is-android',props.contained&&'is-contained']} onClick={props.onClose}>
   <section class="fb-answer-sheet fb-flow-dialog" role="dialog" aria-modal="true" aria-label="答题卡" onClick={e=>e.stopPropagation()}>
    <header class="fb-sheet-head"><h3>答题卡</h3>{ic(X,'关闭答题卡',props.onClose)}</header>
    <p class="fb-sheet-stats">{stats}</p>
    {!props.android&&<div class="fb-sheet-body">
     <div class="fb-sheet-quick" role="group" aria-label="按作答状态筛选答题卡">{quick.map(([v,l,n])=><button type="button" class={props.statusFilter===v&&'is-on'} aria-pressed={props.statusFilter===v} aria-label={`${l} ${n} 题`} data-count={n} onClick={()=>props.onStatus(v)}><span>{l}</span><b>{n}</b></button>)}</div>
     <label class="fb-sheet-filter"><span>按题型 / 模块定位</span><select aria-label="答题卡题型筛选" value={props.moduleFilter} onChange={(e:any)=>props.onModule(e.target.value)}>{['全部题型',...labels.value].map(x=><option key={x} value={x}>{x}</option>)}</select></label>
    </div>}
    <div class="fb-sheet-grid-wrap">
     {!visible.value.length&&<div class="fb-sheet-empty" role="status"><span>当前筛选下没有题目。</span>{button('清除筛选',()=>{props.onStatus('all');props.onModule('全部题型')})}</div>}
     {groups.value.map(g=><section class="fb-sheet-chapter" key={g.label}><h4 class="fb-sheet-group"><span>{g.label}</span><small>{g.items.length} 题</small></h4><div class="fb-numbergrid">{g.items.map(cell)}</div></section>)}
    </div>
    <div class="fb-sheet-legend" aria-label="答题卡图例">{legend.map(([cls,label])=><span key={cls}><i class={cls}/>{label}</span>)}</div>
    {props.android?<footer class="fb-sheet-footer is-android">{submitBtn}</footer>:<footer class="fb-sheet-footer">{blank>0?button('下一未答',props.onNextBlank):button('继续作答',props.onClose)}{inlineSubmit}</footer>}
   </section>
  </div>
 }
 }
})

/** 交卷确认样式：Web 仅有未答题时确认「仍然交卷」，Android 始终给出完整题号与计时摘要。 */
export const SubmitConfirmDialog=defineComponent({name:'FenbiSubmitConfirmDialog',props:{
 android:{type:Boolean,default:false},contained:{type:Boolean,default:false},paperTitle:{type:String,required:true},total:{type:Number,required:true},
 unanswered:{type:Array as PropType<number[]>,default:()=>[]},partial:{type:Array as PropType<number[]>,default:()=>[]},
 marked:{type:Array as PropType<number[]>,default:()=>[]},subjective:{type:Array as PropType<number[]>,default:()=>[]},
 timeText:{type:String,default:'剩余时间：不限时'},onCancel:{type:Function as PropType<()=>void>,required:true},onConfirm:{type:Function as PropType<()=>void>,required:true}
},setup(props){
 return()=>{
  const answered=props.total-props.unanswered.length,fully=answered-props.partial.length,un=props.unanswered.length
  const title=props.android?'确认交卷':`还有 ${un} 题未作答`
  const summary=[`试卷：${props.paperTitle}`,`已作答 ${answered} / ${props.total}；完全作答 ${fully}；部分作答 ${props.partial.length}；未作答 ${un}`,...(un?[`未作答题号：${formatSheetNumbers(props.unanswered)}`]:[]),...(props.partial.length?[`部分作答题号：${formatSheetNumbers(props.partial)}`]:[]),`已标记复查 ${props.marked.length} 题：${props.marked.length?formatSheetNumbers(props.marked):'无'}`,...(props.subjective.length?[`已作答主观题 ${props.subjective.length} 题：${formatSheetNumbers(props.subjective)}；交卷后进入待人工确认`]:[]),props.timeText,'交卷后不能再修改本次作答。'].join('\n')
  const okLabel=props.android?(un>0?'仍然交卷':'交卷'):'仍然交卷'
  const ok=h('button',{type:'button',class:'fb-btn fb-primary','data-submit-confirm':'true',onClick:props.onConfirm},okLabel)
  return <div class={['fb-submit-backdrop',props.contained&&'is-contained']} onClick={props.onCancel}>
   <section class="fb-submit-dialog fb-flow-dialog" role="dialog" aria-modal="true" aria-label={title} onClick={e=>e.stopPropagation()}>
    <div class="fb-row"><h3>{title}</h3>{ic(X,'关闭确认框',props.onCancel)}</div>
    {props.android?<div class="fb-submit-summary">{summary}</div>:<><p class="fb-submit-webmsg">未答题目会按未作答记录。交卷后不能再修改答案；主观题将进入待人工评分。</p><p class="fb-muted">当前已完成 {answered}/{props.total} 题，未答 {un} 题。</p></>}
    <div class="fb-submit-actions">{button(props.android?'继续答题':'取消',props.onCancel)}{ok}</div>
   </section>
  </div>
 }
 }
})

/** 侧边栏独立「答题卡 / 答题卡与交卷」设计视图：内嵌舞台完整展示弹层与交卷视觉。 */
export const AnswerSheetWorkflow=defineComponent({name:'FenbiAnswerSheetWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const android=computed(()=>props.screen.platform==='Android')
 const items=mixed
 const position=ref(2),answers=ref<Record<number,string>>({0:'B',1:'AC',4:'社区服务需要进一步下沉资源。'}),marked=ref<number[]>([2]),pending=ref<Record<number,boolean>>({4:true})
 const sheetOpen=ref(true),submitOpen=ref(false),submitted=ref(false),notice=ref(''),statusFilter=ref('all'),moduleFilter=ref('全部题型')
 const isAnswered=(i:number)=>!!answers.value[i]?.trim()
 const answeredCount=computed(()=>items.filter((_,i)=>isAnswered(i)).length)
 const blankNumbers=computed(()=>items.map((_,i)=>i).filter(i=>!isAnswered(i)))
 const entries=computed(()=>items.map((q,i)=>({index:i,label:q.label,answered:isAnswered(i),pending:!!pending.value[i],marked:marked.value.includes(i)})))
 const requestSubmit=()=>{sheetOpen.value=false;if(!android.value&&blankNumbers.value.length===0){submitNow();return}submitOpen.value=true}
 const submitNow=()=>{submitOpen.value=false;sheetOpen.value=false;submitted.value=true;notice.value=''}
 const resetDemo=()=>{position.value=2;answers.value={0:'B',1:'AC',4:'社区服务需要进一步下沉资源。'};marked.value=[2];pending.value={4:true};sheetOpen.value=true;submitOpen.value=false;submitted.value=false;notice.value='';statusFilter.value='all';moduleFilter.value='全部题型'}
 const nextBlank=()=>{const blanks=blankNumbers.value;if(!blanks.length){sheetOpen.value=false;return}const next=blanks.find(i=>i>position.value)??blanks[0]!;position.value=next;sheetOpen.value=false;notice.value=`已跳转至第 ${next+1} 题`}
 const toggleMarkCurrent=()=>{const i=position.value;marked.value=marked.value.includes(i)?marked.value.filter(n=>n!==i):[...marked.value,i]}
 return()=>{
  const cur=items[position.value]!
  const openSheetPill=h('button',{type:'button',class:'fb-ans-pill',onClick:()=>{submitted.value=false;sheetOpen.value=true}},['答题卡 ',h('b',`${position.value+1}/${items.length}`)])
  return frame(props.screen,<>
   <div class="fb-ans-caption"><span>{android.value?'Android 底部弹层 · 圆形题号与通栏交卷':'学习 Web 底部弹层 · 状态筛选与当前外描边'}</span><div class="fb-actions">{button('重置演示',resetDemo)}{!sheetOpen.value&&!submitted.value&&button('打开答题卡',()=>sheetOpen.value=true,true)}</div></div>
   <div class="fb-ans-stage">
    <div class="fb-ans-topbar"><div><strong>{props.screen.title==='答题卡'?'资料分析专项': '资料分析 · 综合练习'}</strong><small>{items.length} 题 · 当前 {position.value+1}/{items.length} · 已答 {answeredCount.value}</small></div><div class="fb-actions">{openSheetPill}{!submitted.value&&button('交卷',requestSubmit,true)}</div></div>
    <div class="fb-ans-context"><div class="fb-question"><div class="fb-row"><b>{position.value+1}. <span class="fb-label">{cur.label}</span></b>{button(marked.value.includes(position.value)?'已标记':'标记',toggleMarkCurrent)}</div><h3>{cur.stem}</h3>{cur.options?<div class="fb-options">{cur.options.map((v,j)=><div class="fb-option"><span class={['fb-abc',cur.kind==='multi'&&'fb-multi',cur.kind==='judge'&&'fb-tf']}>{cur.kind==='judge'?(j===0?'✓':'✗'):ABCD[j]}</span><span>{v}</span></div>)}</div>:<div class="fb-subsection"><span class="fb-muted">{answers.value[position.value]||'尚未填写文字答案'}</span></div>}</div></div>
    {notice.value&&<p role="status" class="fb-notice fb-ans-notice">{notice.value}</p>}
    {submitted.value&&<div class="fb-ans-submitted" role="status"><b>已交卷</b><p>答卷已冻结；客观题按答案判定，主观题进入待人工评分。</p>{button('重新演示',resetDemo,true)}</div>}
    {sheetOpen.value&&!submitted.value&&<AnswerSheetSurface android={android.value} contained entries={entries.value} position={position.value} statusFilter={statusFilter.value} moduleFilter={moduleFilter.value} onStatus={v=>statusFilter.value=v} onModule={v=>moduleFilter.value=v} onPick={i=>{position.value=i;sheetOpen.value=false;notice.value=`已跳转至第 ${i+1} 题`}} onNextBlank={nextBlank} onClose={()=>sheetOpen.value=false} onSubmit={requestSubmit}/>}
    {submitOpen.value&&<SubmitConfirmDialog android={android.value} contained paperTitle="资料分析 · 综合练习" total={items.length} unanswered={blankNumbers.value} marked={marked.value} subjective={items.map((q,i)=>q.kind==='subjective'&&isAnswered(i)?i:-1).filter(i=>i>=0)} timeText={android.value?'剩余时间：不限时':'已用时：00:53'} onCancel={()=>submitOpen.value=false} onConfirm={submitNow}/>}
   </div>
  </>)
 }
 }
})

export const MixedWorkflow=defineComponent({name:'FenbiUnifiedPaperDemo',props:{screen:{type:Object as ()=>Screen,required:true},paperType:{type:String as ()=>PaperQuestionMode,default:'混合题型'},paperTitle:{type:String,default:''}},setup(props){
const strict=props.screen.title.includes('严格计时')
const grading=props.screen.title.includes('评分')||props.screen.title.includes('阅卷')
const originals=props.screen.title.includes('原稿'),study=props.screen.title.includes('摘录')||props.screen.title.includes('提纲')
const reviewed=props.screen.layout==='review'||grading||props.screen.title.includes('原稿查看')
const previewSubject=props.screen.title.includes('主观')||originals||study||grading
const questions=props.paperTitle&&!previewSubject&&props.paperType==='客观题'?mixed.filter(q=>q.kind!=='subjective'):props.paperTitle&&!previewSubject&&props.paperType==='主观题'?mixed.filter(q=>q.kind==='subjective'):mixed
const focusKind:Record<string,Kind>={'单选题':'single','多选题':'multi','判断题':'judge','填空题':'fill'}
const targetKind=previewSubject?'subjective':focusKind[props.screen.title]
const first=Math.max(0,questions.findIndex(q=>q.kind===targetKind))
const position=ref(first),answer=ref<Record<number,string[]>>(reviewed?Object.fromEntries(questions.map((q,i)=>[i,i===0&&q.kind==='single'?['A']:q.correct??[]])):{}),draft=ref<Record<number,string>>(reviewed?Object.fromEntries(questions.map((q,i)=>[i,q.kind==='subjective'?'示例作答：优化社区资源与反馈机制。':q.kind==='fill'?q.correct?.[0]||'':''])):{}),skips=ref<number[]>([]),isSubmitted=ref(reviewed),materialShown=ref(true),dialog=ref(''),status=ref('')
const questionDirection=ref<'none'|'next'|'previous'>('none')
const originalIndex=questions.findIndex(q=>q.kind==='subjective'),pages=ref<Page[]>(originals||grading||reviewed&&originalIndex>=0?examplePages():[]),nextId=ref(3),selectedPage=ref(1),pageState=ref<'normal'|'loading'|'error'>('normal')
const active=ref<'答题'|'原稿'|'材料摘录'|'提纲'>(originals?'原稿':study?'材料摘录':'答题')
const notes=ref<Record<string,string>>({}),scoreInput=ref(''),confirmed=ref(false),note=ref(''),filter=ref('全部题型'),sheetStatus=ref('all')
const timeEnabled=ref(strict),remaining=ref(60),running=ref(false)
let handle:ReturnType<typeof setInterval>|undefined,loadHandle:ReturnType<typeof setTimeout>|undefined
const stop=()=>{if(handle!==undefined)clearInterval(handle);handle=undefined;running.value=false}
const freeze=(timed=false)=>{stop();if(loadHandle!==undefined){clearTimeout(loadHandle);loadHandle=undefined;pageState.value='normal'}dialog.value='';isSubmitted.value=true;status.value=(timed?'计时结束，':'')+'已冻结整份示例答卷'+(originalIndex>=0?' · 主观题待人工评分':'')}
const startTimer=()=>{if(running.value||isSubmitted.value)return;timeEnabled.value=true;running.value=true;const deadline=Date.now()+remaining.value*1000;handle=setInterval(()=>{remaining.value=Math.max(0,Math.ceil((deadline-Date.now())/1000));if(remaining.value===0)freeze(true)},200)}
onUnmounted(()=>{stop();if(loadHandle!==undefined)clearTimeout(loadHandle)})
watch(position,(current,previous)=>{questionDirection.value=current>previous?'next':current<previous?'previous':'none'},{flush:'sync'})
const answered=(x:Question,i:number)=>x.options?(answer.value[i]?.length||0)>0:!!draft.value[i]?.trim()||x.kind==='subjective'&&pages.value.length>0
const count=computed(()=>questions.filter(answered).length)
const objectiveTotal=questions.filter(q=>q.kind!=='subjective').length
const move=(i:number)=>{position.value=Math.max(0,Math.min(questions.length-1,i))}
const isAndroidCase=computed(()=>props.screen.platform==='Android')
const nextBlankInSheet=()=>{const blanks=questions.map((q,i)=>!answered(q,i)?i:-1).filter(i=>i>=0);if(!blanks.length){dialog.value='';return}const next=blanks.find(i=>i>position.value)??blanks[0]!;move(next);dialog.value=''}
const requestSubmit=()=>{if(isSubmitted.value)return;const blank=questions.length-count.value;if(!isAndroidCase.value&&blank===0){freeze();return}dialog.value='交卷确认'}
const submitFromSheet=()=>{dialog.value='';requestSubmit()}
const toggle=(idx:number,key:string)=>{if(isSubmitted.value)return;const old=answer.value[idx]||[];answer.value={...answer.value,[idx]:questions[idx]?.kind==='multi'?(old.includes(key)?old.filter(x=>x!==key):[...old,key]):[key]}}
const reset=()=>{stop();position.value=0;questionDirection.value='none';answer.value={};draft.value={};skips.value=[];pages.value=[];notes.value={};active.value='答题';isSubmitted.value=false;status.value='';scoreInput.value='';confirmed.value=false;remaining.value=60;filter.value='全部题型';sheetStatus.value='all'}
const score=computed(()=>questions.reduce((total,x,i)=>{if(x.kind==='subjective')return total;const values=x.options?answer.value[i]||[]:[draft.value[i]?.trim()||''];return total+(values.slice().sort().join(',')===x.correct?.slice().sort().join(',')?1:0)},0))
const selected=computed(()=>pages.value.find(p=>p.id===selectedPage.value))
const addPage=()=>{if(isSubmitted.value)return;pageState.value='loading';loadHandle=setTimeout(()=>{loadHandle=undefined;if(isSubmitted.value)return;pages.value=[...pages.value,{id:nextId.value++,title:'新增示例原稿',lines:['合成示例页面','无真实文件读取。']}];pageState.value='normal';status.value='示例页已添加'},350)}
const movePage=(i:number,d:number)=>{if(isSubmitted.value)return;const p=[...pages.value];if(i+d<0||i+d>=p.length)return;[p[i],p[i+d]]=[p[i+d]!,p[i]!];pages.value=p}
const pageList=()=> <div class="fb-subsection"><div class="fb-row"><h3>原稿 <span class="fb-label">{pages.value.length} 页</span></h3><div class="fb-actions">{ic(Upload,'添加示例原稿',addPage,false,isSubmitted.value||pageState.value==='loading')}{ic(RefreshCw,'示例状态',()=>dialog.value='加载状态',false,isSubmitted.value)}</div></div>{pageState.value==='loading'?<div class="fb-flow-empty" role="status"><span class="fb-spinner"/>加载示例原稿…</div>:pageState.value==='error'?<div class="fb-flow-empty" role="alert"><AlertCircle size={24}/><b>原稿预览失败</b>{button('重试',()=>pageState.value='normal',true)}</div>:pages.value.length===0?empty('暂无原稿',button('添加示例原稿',addPage,true,isSubmitted.value)):<TransitionGroup tag="div" name="fb-orig" class="fb-original-list">{pages.value.map((p,i)=><article key={p.id} class={['fb-pagecard',selectedPage.value===p.id&&'fb-page-selected']}><button class="fb-page-placeholder" onClick={()=>{selectedPage.value=p.id;dialog.value='原稿预览'}} aria-label={'查看 '+p.title}><FileText size={28}/><small>{String(i+1).padStart(2,'0')}</small></button><div class="fb-page-detail"><b>{p.title}</b><small>{isSubmitted.value?'已冻结 · 只读':'合成原稿 · 可排序'}</small></div><div class="fb-actions">{ic(ArrowUp,'上移 '+p.title,()=>movePage(i,-1),false,isSubmitted.value||i===0)}{ic(ArrowDown,'下移 '+p.title,()=>movePage(i,1),false,isSubmitted.value||i===pages.value.length-1)}{ic(Trash2,'移除 '+p.title,()=>{selectedPage.value=p.id;dialog.value='移除原稿'},false,isSubmitted.value)}</div></article>)}</TransitionGroup>}</div>
const evidence=()=> <div class="fb-card"><div class="fb-row"><h3>本题人工评分与证据</h3><span class="fb-label">{confirmed.value?'已人工确认':'待人工确认'}</span></div><p class="fb-muted">示例评分规则（20 分）：问题概括 8 分；措施建议 8 分；表达 4 分。</p><div class="fb-subsection"><b>证据 · 材料段落</b><p>社区服务增量及流动服务数量变化。</p></div><div class="fb-subsection"><label>人工分数（0–20）<input aria-label="人工评分" class="fb-input" type="number" min="0" max="20" step=".5" disabled={confirmed.value} value={scoreInput.value} onInput={(e:any)=>scoreInput.value=e.target.value}/></label><label>人工审核意见<textarea aria-label="人工审核意见" disabled={confirmed.value} value={note.value} onInput={(e:any)=>note.value=e.target.value}/></label></div>{button(confirmed.value?'已确认':'确认示例评分',()=>{confirmed.value=true;status.value='人工确认 '+scoreInput.value+' / 20'},true,confirmed.value||!scoreInput.value||Number(scoreInput.value)<0||Number(scoreInput.value)>20)}</div>
const subjective=(i:number)=><><div class="fb-segments" role="group" aria-label="主观题答题工具">{(['答题','原稿','材料摘录','提纲'] as const).map(x=>button(x,()=>active.value=x,active.value===x))}</div>{active.value==='答题'?<><textarea class="fb-essaytext" aria-label="主观题答案" disabled={isSubmitted.value} maxlength={200} value={draft.value[i]||''} onInput={(e:any)=>draft.value={...draft.value,[i]:e.target.value}} placeholder="输入示例作答内容"/><div class="fb-row fb-muted"><span>{(draft.value[i]||'').length} / 200 字</span><span>{isSubmitted.value?'已冻结 · 只读':'本地草稿'}</span></div>{pages.value.length>0&&<span class="fb-label">原稿 {pages.value.length} 页</span>}</>:active.value==='原稿'?pageList():<><h3>{active.value}</h3><textarea aria-label={active.value} value={notes.value[active.value]||''} disabled={isSubmitted.value} onInput={(e:any)=>notes.value={...notes.value,[active.value]:e.target.value}} placeholder="记录人工摘录或提纲"/>{button('保存示例',()=>status.value='已保存本地示例',true,isSubmitted.value)}</>}{grading&&isSubmitted.value&&evidence()}</>
const question=(x:Question,i:number)=><section class="fb-question" key={i}><div class="fb-row"><span><b>{i+1}.</b> <span class="fb-label">{x.label}</span></span>{button(skips.value.includes(i)?'已标记':'标记',()=>skips.value=skips.value.includes(i)?skips.value.filter(n=>n!==i):[...skips.value,i],false,isSubmitted.value)}</div><h3>{x.stem}</h3>{x.options?<div class="fb-options">{x.options.map((v,j)=>{const key=ABCD[j]||'';const picked=answer.value[i]?.includes(key),correct=x.correct?.includes(key);const badgeLabel=x.kind==='judge'?(key==='A'?'正确':'错误'):key;return <button type="button" aria-pressed={!!picked} aria-label={isSubmitted.value?badgeLabel+' '+v+(correct?'，正确答案':picked?'，你的答案，错误':''):undefined} class={['fb-option',!isSubmitted.value&&picked&&'fb-selected']} onClick={()=>toggle(i,key)} disabled={isSubmitted.value}><span class={['fb-abc',x.kind==='multi'&&'fb-multi',x.kind==='judge'&&'fb-tf',!isSubmitted.value&&picked&&'fb-picked',isSubmitted.value&&correct&&'fb-correct',isSubmitted.value&&picked&&!correct&&'fb-wrong']}>{x.kind==='judge'?(key==='A'?'✓':'✗'):key}</span><span>{v}</span></button>})}</div>:x.kind==='fill'?<input class="fb-input" aria-label="填空答案" disabled={isSubmitted.value} value={draft.value[i]||''} onInput={(e:any)=>draft.value={...draft.value,[i]:e.target.value}} placeholder="输入数字"/>:subjective(i)}{isSubmitted.value&&<><div class="fb-answer-summary">{x.kind==='subjective'?<span>主观题 · {confirmed.value?'人工确认 '+scoreInput.value+'/20':'待人工评分'}</span>:<><span>正确答案 <b class="fb-good">{x.correct?.join('、')}</b></span><span>你的答案 <b>{x.options?answer.value[i]?.join('、')||'未答':draft.value[i]||'未答'}</b></span></>}</div>{x.kind!=='subjective'&&<div class="fb-subsection"><b>解析</b><p class="fb-muted">根据共享材料核对信息并计算，示例题答案如上。</p></div>}</>}</section>
return()=>frame(props.screen,<>{props.paperTitle&&<p class="fb-unified-context"><b>{props.paperTitle}</b> · {props.paperType} · 合成题型示例</p>}{status.value&&<div role="status" class="fb-notice">{status.value}</div>}{timeEnabled.value&&<div class="fb-row fb-flow-timer"><span class="fb-label"><Clock size={14}/> {isSubmitted.value?'冻结':running.value?'运行中':'未开始'}</span><strong aria-live="polite">{Math.floor(remaining.value/60).toString().padStart(2,'0')}:{(remaining.value%60).toString().padStart(2,'0')}</strong>{button(running.value?'计时中':'开始 60 秒示例',startTimer,true,running.value||isSubmitted.value)}</div>}{isSubmitted.value&&<div class="fb-stats">{objectiveTotal>0&&<div class="fb-tile"><small>客观题得分</small><strong>{score.value}/{objectiveTotal}</strong></div>}<div class="fb-tile"><small>已答</small><strong>{count.value}/{questions.length}</strong></div>{originalIndex>=0&&<div class="fb-tile"><small>主观题</small><strong>{confirmed.value?scoreInput.value+'/20':'待批改'}</strong></div>}</div>}<div class={['fb-split',!materialShown.value&&'fb-single']}>{materialShown.value&&material()}<div class="fb-questionpane"><div key={position.value} class="fb-question-motion" data-motion-direction={questionDirection.value}>{question(questions[position.value]!,position.value)}</div></div></div><footer class="fb-foot"><span>{position.value+1} / {questions.length}</span>{ic(ChevronLeft,'上一题',()=>move(position.value-1),false,position.value===0)}{position.value===questions.length-1&&!isSubmitted.value?button('交卷',requestSubmit,true):ic(ChevronRight,'下一题',()=>move(position.value+1),false,position.value===questions.length-1)}</footer>{dialog.value==='答题卡'&&<AnswerSheetSurface android={isAndroidCase.value} entries={questions.map((q,i)=>({index:i,label:q.label,answered:answered(q,i),pending:q.kind==='subjective'&&confirmed.value,marked:skips.value.includes(i)}))} position={position.value} statusFilter={sheetStatus.value} moduleFilter={filter.value} onStatus={v=>sheetStatus.value=v} onModule={v=>filter.value=v} onPick={i=>{move(i);dialog.value=''}} onNextBlank={nextBlankInSheet} onClose={()=>dialog.value=''} onSubmit={submitFromSheet}/>}{dialog.value==='交卷确认'&&<SubmitConfirmDialog android={isAndroidCase.value} paperTitle={props.paperTitle||'资料分析 · 综合练习'} total={questions.length} unanswered={questions.map((_,i)=>i).filter(i=>!answered(questions[i]!,i))} marked={[...skips.value]} subjective={questions.map((q,i)=>q.kind==='subjective'&&answered(q,i)?i:-1).filter(i=>i>=0)} timeText={timeEnabled.value?`剩余时间：${String(Math.floor(remaining.value/60)).padStart(2,'0')}:${String(remaining.value%60).padStart(2,'0')}`:'剩余时间：不限时'} onCancel={()=>dialog.value=''} onConfirm={()=>freeze()}/>}{dialog.value==='移除原稿'&&modal('移除原稿',()=>dialog.value='',<><p>仅删除本次合成演示页，不影响任何实际文件。</p><div class="fb-actions">{button('取消',()=>dialog.value='')}{button('确认移除',()=>{if(!isSubmitted.value)pages.value=pages.value.filter(p=>p.id!==selectedPage.value);dialog.value=''},true)}</div></>)}{dialog.value==='原稿预览'&&modal('原稿预览',()=>dialog.value='',<div class="fb-paper"><h3>{selected.value?.title||'页面不存在'}</h3>{selected.value?.lines.map(x=><p>{x}</p>)}<span class="fb-label">{isSubmitted.value?'只读冻结':'页内容预览'}</span></div>)}{dialog.value==='加载状态'&&modal('加载状态',()=>dialog.value='',<><p>模拟异常状态，不调用网络。</p><div class="fb-actions">{button('模拟预览失败',()=>{pageState.value='error';dialog.value=''})}{button('清空示例原稿',()=>{pages.value=[];dialog.value=''})}</div></>)}</>,<>{ic(PanelLeft,materialShown.value?'收起材料':'展开材料',()=>materialShown.value=!materialShown.value)}{ic(List,'答题卡',()=>dialog.value='答题卡')}{!isSubmitted.value&&!timeEnabled.value&&ic(Clock,'开启计时',()=>timeEnabled.value=true)}{isSubmitted.value?(grading?<span class="fb-tag">人工审核 · AI 未调用</span>:button('重新练习',reset)):button('交卷',requestSubmit,true)}</>)
}})


export const EditorWorkflow=defineComponent({name:'FenbiEditorDemo',props:{screen:{type:Object as ()=>Screen,required:true},paperId:{type:String,default:'editor-demo'},paperTitle:{type:String,default:'资料分析 · 编辑示例卷'},paperTotal:{type:Number,default:5},paperType:{type:String as ()=>PaperQuestionMode,default:'混合题型'}},setup(props){
const shared=props.screen.title.includes('共享材料')
const preview=props.screen.title.includes('整卷')
const mode=ref('分屏'),content=ref(materialText),saved=ref(materialText),question=ref(props.screen.title.includes('主观题评分规则')&&props.paperType==='混合题型'?4:0),dirty=ref(false),showAnswer=ref(false),dialog=ref(''),status=ref(''),image=ref(true),previewLoading=ref(false),previewError=ref(false)
const editorQuestions=ref((props.paperType==='客观题'?mixed.filter(x=>x.kind!=='subjective'):props.paperType==='主观题'?mixed.filter(x=>x.kind==='subjective'):mixed).map(x=>({...x,answerKey:x.correct?.join(',')||'',rule:'',wordLimit:'200'})))
const currentEditor=computed(()=>editorQuestions.value[question.value]!)
const stem=computed({get:()=>currentEditor.value.stem,set:v=>currentEditor.value.stem=v})
const questionType=computed<Kind>({get:()=>currentEditor.value.kind,set:v=>{currentEditor.value.kind=v;currentEditor.value.label=mixed.find(x=>x.kind===v)?.label||'题目'}})
const answerKey=computed({get:()=>currentEditor.value.answerKey,set:v=>currentEditor.value.answerKey=v})
const rule=computed({get:()=>currentEditor.value.rule,set:v=>currentEditor.value.rule=v})
const wordLimit=computed({get:()=>currentEditor.value.wordLimit,set:v=>currentEditor.value.wordLimit=v})
let timer:ReturnType<typeof setTimeout>|undefined
onUnmounted(()=>{if(timer!==undefined)clearTimeout(timer)})
const save=()=>{saved.value=content.value;dirty.value=false;dialog.value='';status.value=shared?'共享材料已更新至组内 '+editorQuestions.value.length+' 题 · 题干与答案不变':'示例草稿已保存'}
const insert=(x:string)=>{content.value+='\n'+x;dirty.value=true}
const paper=()=> <div class="fb-paper"><h2>资料分析 · 合成试卷</h2><p>{editorQuestions.value.length} 道题 · 模拟练习 · {showAnswer.value?'显示答案':'不显示答案'}</p><hr/><h3>材料一</h3><p class="fb-source-text">{saved.value}</p>{image.value&&<table class="fb-table"><thead><tr><th>服务分类</th><th>上期</th><th>本期</th></tr></thead><tbody><tr><td>社区服务</td><td>10</td><td>13</td></tr><tr><td>流动服务</td><td>4</td><td>6</td></tr></tbody></table>}{editorQuestions.value.map((x,i)=><article class="fb-question"><h3>{i+1}. {x.stem}</h3><span class="fb-label">{x.label}</span>{x.kind!=='subjective'&&x.kind!=='fill'&&x.options?.map((v,j)=><p class="fb-paper-option"><span class={['fb-abc',x.kind==='multi'&&'fb-multi',x.kind==='judge'&&'fb-tf',showAnswer.value&&x.answerKey.split(',').includes(ABCD[j]!)&&'fb-correct']}>{x.kind==='judge'?(j===0?'✓':'✗'):ABCD[j]}</span> {v}</p>)}{showAnswer.value&&<div class="fb-answer-summary"><span>{x.kind==='subjective'?'人工评分规则：'+(x.rule||'待配置')+' · 字数上限 '+x.wordLimit:'正确答案：'+(x.answerKey||'未配置')}</span></div>}</article>)}</div>
const generateLesson=(e:MouseEvent)=>{
 const source:LectureSource={id:props.paperId,name:props.paperTitle,declaredCount:props.paperTotal,origin:'editor',material:content.value,table:image.value?materialRows.map(r=>r.map(String)):[],questions:editorQuestions.value.map((x,i)=>({id:'q'+(i+1),kind:x.kind,label:x.label,stem:x.stem,options:x.kind==='subjective'||x.kind==='fill'?[]:[...(x.options||[])],answer:x.kind==='subjective'?x.rule||'人工评阅 · 参考要点待配置':x.answerKey,note:x.kind==='subjective'?'字数上限 '+x.wordLimit+'；人工确认参考评分规则。':'请人工补充讲解步骤'}))}
 if(writeLectureSource(source)){status.value='已从当前编辑内容创建讲解来源快照，原试卷保持不变。'}else{e.preventDefault();status.value='无法保存讲解来源快照，请检查浏览器存储。'}
}
const previewPane=()=> previewError.value?<div role="alert" class="fb-flow-empty"><AlertCircle size={28}/><b>预览生成失败</b>{button('重新生成',()=>{previewError.value=false;previewLoading.value=true;timer=setTimeout(()=>previewLoading.value=false,300)},true)}</div>:previewLoading.value?<div role="status" class="fb-flow-empty"><span class="fb-spinner"/>生成合成试卷预览…</div>:paper()
const editorPane=()=> <main><div class="fb-row"><b>{shared?'组内共享材料（'+editorQuestions.value.length+' 题）':'题干 / 共享材料'}</b><span class="fb-label">{dirty.value?'未保存':'已保存'}</span></div>{!shared&&<label class="fb-field">第 {question.value+1} 题题干<textarea value={stem.value} onInput={(e:any)=>{stem.value=e.target.value;dirty.value=true}}/></label>}{!shared&&<div class="fb-unified-editor-fields"><label>题型<select aria-label="编辑题型" value={questionType.value} onChange={(e:any)=>{questionType.value=e.target.value;dirty.value=true}}>{mixed.map(x=><option value={x.kind}>{x.label}</option>)}</select></label>{questionType.value==='subjective'?<><label>字数上限<input class="fb-input" aria-label="字数上限" type="number" min="1" value={wordLimit.value} onInput={(e:any)=>{wordLimit.value=e.target.value;dirty.value=true}}/></label><label>人工评分规则<textarea aria-label="人工评分规则" value={rule.value} onInput={(e:any)=>{rule.value=e.target.value;dirty.value=true}} placeholder="评分要点、分值与参考答案"/></label></>:<label>答案<input class="fb-input" aria-label="客观题答案" value={answerKey.value} onInput={(e:any)=>{answerKey.value=e.target.value;dirty.value=true}} placeholder={questionType.value==='fill'?'填写标准答案':'例如 A 或 A,C'}/></label>}</div>}<div class="fb-editor-tools">{[{I:Pencil,label:'加粗',value:'**重点内容**'},{I:List,label:'列表',value:'- 条目'},{I:Image,label:'合成图片',value:'![示意图](demo-image)'},{I:Plus,label:'表格',value:'| 项目 | 数值 |'},{I:Undo2,label:'撤销到已保存',value:''}].map(x=>ic(x.I,x.label,()=>{if(x.label==='撤销到已保存'){content.value=saved.value;dirty.value=false}else insert(x.value)}))}</div><textarea class="fb-material-editor" aria-label="共享材料编码" value={content.value} onInput={(e:any)=>{content.value=e.target.value;dirty.value=true}}/><div class="fb-row"><span class="fb-muted">Markdown 示例 · 不读取图库</span>{button(image.value?'隐藏示例表格':'显示示例表格',()=>image.value=!image.value)}</div>{shared&&<p class="fb-muted">所有组内子题同步更新，题干、选项及答案不变。</p>}</main>
return()=>frame(props.screen,<>{status.value&&<div role="status" class="fb-notice">{status.value}</div>}{preview||mode.value==='整卷预览'?<><div class="fb-row fb-preview-head"><span class="fb-label">独立整卷预览 · A4</span><div class="fb-actions">{button(showAnswer.value?'隐藏答案':'显示答案',()=>showAnswer.value=!showAnswer.value)}{ic(RefreshCw,'重新生成',()=>{previewLoading.value=true;timer=setTimeout(()=>previewLoading.value=false,300)})}{ic(MoreHorizontal,'预览异常状态',()=>previewError.value=true)}</div></div>{previewPane()}</>:<><div class="fb-segments">{['编辑','分屏','预览'].map(x=>button(x,()=>mode.value=x,mode.value===x))}</div><div class={['fb-editbody','fb-deep-edit',mode.value==='编辑'&&'fb-editor-only',mode.value==='预览'&&'fb-preview-only']}>{!shared&&<aside><b>题目目录</b>{editorQuestions.value.map((x,i)=><button class={['fb-navitem',i===question.value&&'fb-active']} onClick={()=>{question.value=i}}>{i+1}. {x.label}</button>)}</aside>}{mode.value!=='预览'&&editorPane()}{mode.value!=='编辑'&&<aside class="fb-editor-preview"><b>材料预览</b><p class="fb-source-text">{content.value}</p>{image.value&&<table class="fb-table"><tbody><tr><th>示例分类</th><th>本期</th></tr><tr><td>社区服务</td><td>13</td></tr><tr><td>流动服务</td><td>6</td></tr></tbody></table>}<p class="fb-muted">更新前仅本地草稿，不同步真实数据。</p></aside>}</div></>}{dialog.value==='确认更新'&&modal('确认更新共享材料',()=>dialog.value='',<><p>本示例中仅更新材料组的正文；{editorQuestions.value.length} 道子题题干和答案保持不变。</p><div class="fb-actions">{button('取消',()=>dialog.value='')}{button('更新材料',save,true)}</div></>)}</>,<>{!preview&&<>{button(mode.value==='整卷预览'?'回到编辑':'整卷预览',()=>mode.value=mode.value==='整卷预览'?'分屏':'整卷预览')}{button(shared?'更新材料':'保存示例',()=>shared?dialog.value='确认更新':save(),true,!dirty.value)}</>}<a class="fb-btn fb-primary" href={lectureHref(props.paperId,false,true)} target="_blank" rel="noopener" onClick={generateLesson}>生成讲解课件</a>{ic(Download,'导出示例',()=>status.value='仅示意 PDF / PPTX 导出选项，未生成真实文件')}</>)
}})
type Point={x:number;y:number};type Stroke={points:Point[];color:string;size:number}
export const LessonWorkflow=defineComponent({name:'FenbiLessonDemo',props:{screen:{type:Object as ()=>Screen,required:true}},setup(props){
const page=ref(0),board=ref(false),pen=ref('画笔'),color=ref('#0a84ff'),weight=ref(4),strokes=ref<Stroke[]>([]),redo=ref<Stroke[]>([]),active=ref<Stroke|null>(null),dialog=ref(''),status=ref(''),annotation=ref(true)
const pageStrokes=ref<Record<number,Stroke[]>>({})
const step=(d:number)=>{pageStrokes.value={...pageStrokes.value,[page.value]:strokes.value};page.value=Math.max(0,Math.min(4,page.value+d));strokes.value=pageStrokes.value[page.value]||[];redo.value=[]}
const coords=(ev:PointerEvent):Point=>{const bounds=(ev.currentTarget as SVGSVGElement).getBoundingClientRect();return{x:(ev.clientX-bounds.left)/bounds.width*600,y:(ev.clientY-bounds.top)/bounds.height*360}}
const down=(ev:PointerEvent)=>{if(!annotation.value)return;(ev.currentTarget as SVGSVGElement).setPointerCapture(ev.pointerId);if(pen.value==='橡皮'){const p=coords(ev);const hit=strokes.value.findIndex(s=>s.points.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<24));if(hit>=0){redo.value=[...redo.value,strokes.value[hit]!];strokes.value=strokes.value.filter((_,i)=>i!==hit)};return}active.value={points:[coords(ev)],color:color.value,size:pen.value==='荧光笔'?15:weight.value}}
const move=(ev:PointerEvent)=>{if(active.value)active.value={...active.value,points:[...active.value.points,coords(ev)]}}
const end=()=>{if(active.value){strokes.value=[...strokes.value,active.value];active.value=null;redo.value=[]}}
const path=(s:Stroke)=><polyline points={s.points.map(p=>p.x+','+p.y).join(' ')} stroke={s.color} stroke-width={s.size} opacity={s.size>=15?.35:1} stroke-linecap="round" stroke-linejoin="round" fill="none"/>
const clear=()=>{strokes.value=[];redo.value=[];dialog.value=''}
const undo=()=>{const last=strokes.value.at(-1);if(last){redo.value=[...redo.value,last];strokes.value=strokes.value.slice(0,-1)}}
const doRedo=()=>{const last=redo.value.at(-1);if(last){strokes.value=[...strokes.value,last];redo.value=redo.value.slice(0,-1)}}
return()=>frame(props.screen,<><div class="fb-slide fb-deep-slide"><div class="fb-slide-content" key={String(board.value)+page.value}><span class="fb-kicker">{board.value?'下拉白板 · 合成示例':'独立整卷讲解 · 示例课件'}</span><h2>{board.value?'白板书写':'资料分析 · '+['增长量','增长率','比重','平均数','综合分析'][page.value]}</h2>{!board.value&&<><p>示例第 {page.value+1} 题 · 教学步骤</p><div class="fb-formula">增长量 = 现期量 ÷ (1 + r) × r</div><div class="fb-teach-steps"><span>① 定位材料</span><span>② 列式</span><span>③ 计算核验</span></div></>}</div><svg class={['fb-inklayer',!annotation.value&&'fb-inkinactive']} viewBox="0 0 600 360" preserveAspectRatio="none" aria-label="可绘制示例批注层" onPointerdown={down} onPointermove={move} onPointerup={end} onPointercancel={end}>{strokes.value.map(path)}{active.value&&path(active.value)}</svg></div><div class="fb-inktools fb-deep-inktools">{ic(X,'退出标注',()=>annotation.value=!annotation.value,!annotation.value)}{ic(Pencil,'画笔',()=>{annotation.value=true;pen.value='画笔'},pen.value==='画笔'&&annotation.value)}{ic(Eraser,'橡皮',()=>{annotation.value=true;pen.value='橡皮'},pen.value==='橡皮'&&annotation.value)}{ic(Undo2,'撤销',undo,false,!strokes.value.length)}{ic(Redo2,'重做',doRedo,false,!redo.value.length)}{ic(Trash2,'清除',()=>dialog.value='清除批注',false,!strokes.value.length)}{ic(PanelLeft,'白板',()=>board.value=!board.value,board.value)}{ic(MoreHorizontal,'画笔设置',()=>dialog.value='画笔设置')}</div>{status.value&&<p role="status" class="fb-notice">{status.value}</p>}<p class="fb-muted">模拟批注层：支持本地画线、撤销、重做及按页暂存，不连接 WPS / Office，不写批注文件。</p>{dialog.value==='清除批注'&&modal('清除本页批注',()=>dialog.value='',<div class="fb-actions">{button('取消',()=>dialog.value='')}{button('确认清除',clear,true)}</div>)}{dialog.value==='画笔设置'&&modal('画笔设置',()=>dialog.value='',<><div class="fb-segments">{['画笔','荧光笔','橡皮'].map(x=>button(x,()=>pen.value=x,pen.value===x))}</div><div class="fb-color-row">{['#0a84ff','#ff453a','#30d158','#ffd60a','#bf9df0'].map(x=><button type="button" aria-label={'颜色 '+x} class="fb-color" style={{background:x,outline:x===color.value?'2px solid var(--fb-primary)':'none'}} onClick={()=>color.value=x}/>)}</div><label>线宽 {weight.value}<input aria-label="画笔线宽" type="range" min="2" max="12" value={weight.value} onInput={(e:any)=>weight.value=Number(e.target.value)}/></label><div class="fb-actions">{button('完成',()=>dialog.value='',true)}</div></>)}</>,<>{ic(ChevronLeft,'上一页',()=>step(-1),false,page.value===0)}<span class="fb-label">{page.value+1}/5</span>{ic(ChevronRight,'下一页',()=>step(1),false,page.value===4)}{button('导出 PPTX 示例',()=>status.value='仅示意导出操作，未创建真实课件')}</>)
}})
