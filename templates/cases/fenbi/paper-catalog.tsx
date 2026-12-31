import { computed, defineComponent, ref, type PropType } from 'vue'
import { Archive, ChevronDown, ChevronRight, Download, FileText, Play, Plus, RefreshCw, Search, X } from '@lucide/vue'
import { frame, button, ic, empty, type PaperQuestionMode } from './workflows'
import type { Screen } from './catalog'
import { lectureHref } from './lecture-model'
import { Dialog } from '../../../src/ui/components/Dialog'

export type Paper = {id:string;title:string;kind:string;questionType:PaperQuestionMode;total:number;minutes:number;done:number;source:'本地'|'服务端';sections?:{title:string;count:number;materials?:{title:string;count:number}[]}[]}
export type SetNode = {id:string;title:string;children?:SetNode[];papers?:Paper[];archived?:boolean;draft?:boolean}
const paper=(id:string,title:string,kind:string,total:number,minutes:number,done=0,source:Paper['source']='本地',questionType:PaperQuestionMode='客观题'):Paper=>({
 id,title,kind,questionType,total,minutes,done,source,sections:total>=20?[
 {title:questionType==='主观题'?'材料阅读与作答':'第一部分 · '+kind,count:Math.ceil(total/2),materials:[{title:'材料一',count:Math.ceil(total/4)},{title:'材料二',count:Math.ceil(total/2)-Math.ceil(total/4)}]},
 {title:questionType==='主观题'?'综合写作':'第二部分 · 综合练习',count:Math.floor(total/2)}
 ]:undefined
})
export const catalogSeed:SetNode[]=[
 {id:'weekly',title:'周练套卷',children:[
  {id:'week1',title:'第一周',papers:[paper('w11','星期一 · 资料分析（上）','资料分析',20,30,20),paper('w12','星期二 · 判断推理','判断推理',20,25,12),paper('w13','星期三 · 言语理解','言语理解',30,35),paper('w14','星期四 · 资料分析（下）','资料分析',20,30,5)]},
  {id:'week2',title:'第二周',papers:[paper('w21','星期一 · 数量关系','数量关系',20,30),paper('w22','星期二 · 综合练习','综合练习',40,60,0,'服务端','混合题型')]}
 ]},
 {id:'special',title:'专项训练',papers:[paper('e1','综合分析 · 专项模拟','综合练习',3,60,0,'本地','主观题'),paper('e2','归纳概括 · 材料训练','综合练习',4,60,0,'服务端','主观题')],children:[
  {id:'data',title:'资料分析',papers:[paper('s11','增长量与增长率 · 专项 01','资料分析',20,30,14),paper('s12','综合材料 · 专项 02','资料分析',20,30)]},
  {id:'logic',title:'判断推理',papers:[paper('s21','图形推理 · 专项 01','判断推理',15,20),paper('s22','逻辑判断 · 专项 02','判断推理',20,25,20)]},
  {id:'words',title:'言语理解',papers:[paper('s31','选词填空 · 专项 01','言语理解',20,25)]},
  {id:'math',title:'数量关系',papers:[paper('s41','数量关系 · 专项 01','数量关系',15,25,0,'服务端')]}
 ]},
 {id:'tests',title:'历年真题（演示）',papers:[paper('t1','国考行测 · 2026 示例卷','综合练习',130,120,0,'服务端'),paper('t2','省考行测 · 2025 示例卷','综合练习',120,120,40),paper('t3','国考行测 · 2024 示例卷','综合练习',130,120,130)]},
 {id:'archive',title:'已归档周练（演示）',archived:true,papers:[paper('a1','已归档 · 周练 01','综合练习',20,30,20)]},
 {id:'draft',title:'本机草稿（演示）',draft:true,papers:[paper('d1','待编辑示例卷','资料分析',20,30)]}
]
export const allPapers=(sets:SetNode[]):Paper[]=>sets.flatMap(s=>[...(s.papers||[]),...allPapers(s.children||[])])
export const allSets=(sets:SetNode[]):SetNode[]=>sets.flatMap(s=>[s,...allSets(s.children||[])])
export const summarize=(sets:SetNode[])=>{const ps=allPapers(sets);return {papers:ps.length,questions:ps.reduce((n,p)=>n+p.total,0),done:ps.reduce((n,p)=>n+p.done,0)}}
export type CatalogState={query:string;source:'全部'|'本地'|'服务端';status:'全部'|'未练习'|'进行中'|'已完成';questionType:'全部'|PaperQuestionMode;tab:'全部套卷'|'归档'|'本机草稿';collapsed:string[];opened:string[];essayAccess:'closed'|'available'|'unknown';catalog:SetNode[]}
export const createCatalogState=():CatalogState=>({query:'',source:'全部',status:'全部',questionType:'全部',tab:'全部套卷',collapsed:[],opened:[],essayAccess:'closed',catalog:structuredClone(catalogSeed)})
const statusOf=(p:Paper)=>p.done===0?'未练习':p.done===p.total?'已完成':'进行中'

/** 与 Learner / Android 一致的标题下五段弧形进度；弧长只按真实比例计算。 */
export const CatalogArcProgress = (props:{done:number;total:number;label?:string;showCount?:boolean}) => {
 if(props.total<=0)return null
 const fraction=Math.max(0,Math.min(1,props.done/props.total))
 const arcs=[0,1,2,3,4].map(i=>`M ${11+i*12} 14 A 5.5 5.5 0 0 1 ${13+i*12} 14`)
 return <span class="fb-arc-progress" role="img" aria-label={props.showCount===false?props.label||"已练":(props.label||"已练")+" "+props.done+"/"+props.total} data-answered={props.done} data-total={props.total} title={`进度 ${props.done}/${props.total}`}>
  <svg width="78" height="16" viewBox="0 0 78 16" aria-hidden="true">
   {arcs.map((d,i)=>{const filled=Math.min(1,Math.max(0,fraction*5-i));return <g key={i}><path class="fb-arc-track" d={d} pathLength={100} stroke-dasharray="83"/><path class="fb-arc-fill" d={d} pathLength={100} stroke-dasharray={`${(filled*83).toFixed(2)} 100`} style={filled<=0?{display:'none'}:undefined}/></g>})}
  </svg>
  <span>{props.label||'已练'}{props.showCount!==false?' '+props.done+'/'+props.total:''}</span>
 </span>
}
export function filterCatalog(sets:SetNode[],state:CatalogState):SetNode[]{
 const q=state.query.trim().toLocaleLowerCase()
 const visit=(node:SetNode,ancestorMatch=false):SetNode|null=>{
  const own=ancestorMatch||!q||node.title.toLocaleLowerCase().includes(q)
  const papers=(node.papers||[]).filter(p=>(own||[p.title,p.kind,p.questionType].join(' ').toLocaleLowerCase().includes(q))&&(state.source==='全部'||p.source===state.source)&&(state.status==='全部'||statusOf(p)===state.status)&&(state.questionType==='全部'||p.questionType===state.questionType))
  const children=(node.children||[]).map(c=>visit(c,own)).filter((x):x is SetNode=>!!x)
  return papers.length||children.length||own&&state.source==='全部'&&state.status==='全部'&&state.questionType==='全部'&&!node.papers?.length&&!node.children?.length?{...node,papers,children}:null
 }
 return sets.filter(s=>state.tab==='归档'?!!s.archived:state.tab==='本机草稿'?!!s.draft:!s.archived&&!s.draft).map(s=>visit(s)).filter((x):x is SetNode=>!!x)
}
export const PaperCatalogWorkflow=defineComponent({name:'FenbiPaperCatalogWorkflow',props:{
 screen:{type:Object as PropType<Screen>,required:true},
 state:{type:Object as PropType<CatalogState>,required:true},
 paper:{type:Object as PropType<Paper|null>,default:null},
 pick:{type:Function as PropType<(p:Paper)=>void>,required:true},
 navigate:{type:Function as PropType<(title:string)=>void>,required:true},onOpenWhole:Function as PropType<()=>void>
},setup(p){
 const roots=computed(()=>p.state.catalog),notice=ref(''),download=ref<Paper|null>(null),newSet=ref(false),name=ref(''),error=ref('')
 const admin=computed(()=>p.screen.platform==='编辑后台'),android=computed(()=>p.screen.platform==='Android'),detail=computed(()=>p.screen.title==='试卷详情')
 const visible=computed(()=>filterCatalog(roots.value,p.state))
 const total=computed(()=>summarize(roots.value.filter(x=>p.state.tab==='归档'?x.archived:p.state.tab==='本机草稿'?x.draft:!x.archived&&!x.draft)))
 const counts=computed(()=>summarize(visible.value))
 const searchActive=computed(()=>!!p.state.query.trim())
 const clear=()=>{p.state.query='';p.state.status='全部';p.state.source='全部';p.state.questionType='全部'}
 const toggle=(items:string[],id:string)=>items.includes(id)?items.filter(x=>x!==id):[...items,id]
 const toggleSet=(id:string)=>p.state.collapsed=toggle(p.state.collapsed,id)
 const togglePaper=(id:string)=>p.state.opened=toggle(p.state.opened,id)
 const select=(item:Paper)=>{p.pick(item);p.navigate(admin.value?'试卷编辑工作台':'试卷详情')}
 const findNav=(mode:'practice'|'exam'|'record'|'preview')=>{
   if(mode==='record'){p.navigate(android.value?'历史记录':'学习记录');return}
   if(mode==='preview'){p.navigate(android.value?'试卷打印预览':'练习配置');return}
   p.navigate(mode==='exam'&&!android.value?'练习配置':android.value?'普通答题':'普通作答')
 }
 const start=(item:Paper,exam=false)=>{p.pick(item);if(android.value&&item.source==='服务端'){download.value=item;return}findNav(exam?'exam':'practice')}
 const strictAvailable=(item:Paper)=>p.state.essayAccess==='available'&&['e2','w22'].includes(item.id)&&item.questionType!=='客观题'
 const strictStart=(item:Paper)=>{p.pick(item);p.navigate('严格计时')}
 const sourceLabel=(item:Paper)=>item.source==='本地'?'已下载':'待下载'
 const groupRow=(s:SetNode,depth:number)=>{
  const sum=summarize([s]),expanded=searchActive.value||!p.state.collapsed.includes(s.id),branch=!!(s.children?.length||s.papers?.length)
  const direct=s.papers||[],directCount=direct.reduce((n,x)=>n+x.total,0)
  return <div class="fb-papergroup" key={s.id} data-set={s.id}><div class="fb-bankrow fb-bankgroup" style={{'--bank-depth':String(Math.min(depth,3))}}>
    <button type="button" class={['fb-bankexpand',depth>0&&'is-child']} aria-expanded={branch?expanded:undefined} aria-label={(expanded?'收起 ':'展开 ')+s.title} disabled={!branch||searchActive.value} onClick={()=>toggleSet(s.id)}><span class="fb-banktoggle-icon">{branch?(expanded?<ChevronDown size={14}/>:<ChevronRight size={14}/>):<FileText size={12}/>}</span></button>
    <span class="fb-bankname"><span class="fb-banktitle"><strong>{s.title}</strong></span><small class="fb-bankheading-sub">{sum.questions>0&&<CatalogArcProgress done={sum.done} total={sum.questions} label={admin.value||android.value?"已练":"最近作答汇总"}/>}<span>{admin.value?'直属 '+direct.length+' 卷 · '+directCount+' 题'+(s.children?.length?' · 含子级 '+sum.papers+' 卷 · '+sum.questions+' 题':''):sum.papers+' 份试卷 · '+sum.questions+' 题'}</span></small></span>
    {admin.value&&<span class="fb-bankmeta"><span class="fb-label">{s.children?.length?'套卷目录':'套卷'}</span></span>}
    {admin.value&&<button type="button" class="fb-bankaction" disabled={!branch} onClick={()=>toggleSet(s.id)}>{expanded?'收起':'展开'}</button>}
  </div>{expanded&&<div class="fb-bankchildren">{direct.map(item=>paperRow(item,depth+1))}{s.children?.map(child=>groupRow(child,depth+1))}</div>}</div>
 }
 const paperRow=(item:Paper,depth:number)=>{
  const opened=p.state.opened.includes(item.id)
  return <div class="fb-bankpaper" key={item.id} data-paper={item.id}><div class="fb-bankrow" style={{'--bank-depth':String(Math.min(depth,3))}}>
   <button type="button" class="fb-bankexpand is-child" disabled={!item.sections?.length} aria-expanded={item.sections?.length?opened:undefined} aria-label={(opened?'收起 ':'展开 ')+item.title+'题目结构'} onClick={()=>togglePaper(item.id)}><span class="fb-banktoggle-icon">{item.sections?.length?(opened?<ChevronDown size={14}/>:<ChevronRight size={14}/>):<FileText size={12}/>}</span></button>
   <button type="button" class="fb-bankname fb-bankpapername" onClick={()=>select(item)} aria-label={'查看 '+item.title}><span class="fb-banktitle"><strong>{item.title}</strong></span><small class="fb-bankheading-sub">{!admin.value&&<CatalogArcProgress done={item.done} total={item.total} label={android.value?"已练":item.done?"最近作答":"暂无作答记录"} showCount={android.value||item.done>0}/>}<span>{item.kind} · {item.questionType} · {item.total} 题 · {item.minutes} 分钟{!admin.value&&' · '+statusOf(item)}</span></small></button>
   <span class="fb-bankmeta">{admin.value?<span class="fb-label">试卷</span>:<span class="fb-label">{sourceLabel(item)}</span>}</span>
   {admin.value?<><button type="button" class="fb-bankaction" aria-label={'编辑 '+item.title} onClick={()=>select(item)}>编辑</button><a class="fb-bankaction" title="生成讲解" aria-label={'生成讲解 '+item.title} href={lectureHref(item.id)} target="_blank" rel="noopener"><Play size={15}/></a></>:<button type="button" class="fb-bankaction" aria-label={(item.source==='服务端'&&android.value?'下载 ':item.done>0&&item.done<item.total?'继续 ':'开始 ')+item.title} onClick={()=>start(item)}>{item.source==='服务端'&&android.value?<Download size={15}/>:<Play size={15}/>}<span>{item.source==='服务端'&&android.value?'下载':item.done>0&&item.done<item.total?'继续':'练习'}</span></button>}{!admin.value&&strictAvailable(item)&&<button class="fb-bankaction" aria-label={'严格计时 '+item.title} title="严格计时（合成可用状态）" onClick={()=>strictStart(item)}>严格计时</button>}
  </div>{opened&&item.sections?.map((section,i)=><div key={i} class="fb-banksection" style={{'--bank-depth':String(Math.min(depth+1,3))}}><div><b>{section.title}</b><small>{section.count} 题</small></div>{section.materials?.map(m=><div class="fb-bankmaterial" key={m.title}><span>{m.title}</span><small>{m.count} 题</small></div>)}</div>)}</div>
 }
 const addSet=()=>{const v=name.value.trim();if(!v||allSets(roots.value).some(s=>s.title===v)){error.value=v?'已存在同名套卷':'请输入套卷名称';return}roots.value.push({id:'local-'+roots.value.length,title:v,papers:[]});p.state.tab='全部套卷';clear();newSet.value=false;notice.value='已新增合成套卷'}
 const detailView=()=>{
  const item=p.paper||allPapers(roots.value)[0]!
  return frame(p.screen,<><button class="fb-btn" onClick={()=>p.navigate('学习首页')}><ChevronRight class="fb-bankback" size={16}/> 返回全部套卷</button><div class="fb-card fb-bankdetail"><span class="fb-label">{item.kind} · {item.questionType} · {sourceLabel(item)}</span><h3>{item.title}</h3><p class="fb-muted">{item.total} 道题 · 建议 {item.minutes} 分钟 · 合成示例</p><div class="fb-bankdetailstats"><div><small>已练习</small><strong>{item.done}/{item.total}</strong></div><div><small>状态</small><strong>{statusOf(item)}</strong></div></div><p class="fb-detail-progress"><CatalogArcProgress done={item.done} total={item.total} label={android.value?"练习进度":item.done?"最近作答":"暂无作答记录"} showCount={android.value||item.done>0}/></p><div class="fb-actions">{button(item.source==='服务端'&&android.value?'下载':item.done>0&&item.done<item.total?'继续作答':'开始练习',()=>start(item),true)}{button('模拟考试',()=>start(item,true))}{p.onOpenWhole&&button('整套试卷',()=>{p.pick(item);p.onOpenWhole!()})}{strictAvailable(item)&&button('严格计时',()=>strictStart(item))}{button('学习记录',()=>findNav('record'))}<a class="fb-btn" href={lectureHref(item.id)} target="_blank" rel="noopener">生成讲解</a>{android.value&&button('整卷预览',()=>findNav('preview'))}</div><p class="fb-muted">{item.questionType!=='客观题'&&(strictAvailable(item)?'合成已发布配置，当前会话能力可用':'严格计时入口仅在当前账号已发布配置且能力可用时显示。')}</p></div><div class="fb-tablecard">{(item.sections||[{title:'整卷作答',count:item.total}]).map((section,i)=><div class="fb-listrow" key={i}><FileText size={18}/><span class="fb-listlabel"><b>{section.title}</b><small>{section.count} 题</small></span></div>)}</div></>)
 }
 return ()=>{
  const actions=admin.value?<>{button('导入试卷',()=>p.navigate('导入试卷'))}{ic(Plus,'新建套卷',()=>{newSet.value=true;name.value='';error.value=''})}</>:ic(RefreshCw,'刷新套卷',()=>notice.value='合成目录已刷新，展开状态保留')
  const body=detail.value?detailView():frame(p.screen,<><div class="fb-banktoolbar"><div class="fb-segments" role="group" aria-label="套卷范围">{(['全部套卷','归档',...(admin.value?['本机草稿']:[])] as CatalogState['tab'][]).map(label=><button type="button" class={['fb-btn',p.state.tab===label&&'fb-primary']} aria-pressed={p.state.tab===label} onClick={()=>{p.state.tab=label;clear()}}>{label==='归档'?<Archive size={14}/>:null}{label}</button>)}</div><div class="fb-bankfilter"><label class="fb-search"><Search size={16}/><input aria-label="搜索套卷或试卷" placeholder="搜索套卷、试卷名称" value={p.state.query} onInput={(e:any)=>p.state.query=e.target.value}/>{p.state.query&&ic(X,'清除搜索',()=>p.state.query='')}</label><select aria-label="题型筛选" value={p.state.questionType} onChange={(e:any)=>p.state.questionType=e.target.value}>{['全部','客观题','主观题','混合题型'].map(x=><option value={x}>{x==='全部'?'全部题型':x}</option>)}</select>{!admin.value&&<><select aria-label="模拟主观题服务能力" title="合成能力场景；默认关闭" value={p.state.essayAccess} onChange={(e:any)=>p.state.essayAccess=e.target.value}><option value="closed">严格计时：能力关闭</option><option value="unknown">严格计时：未知/旧服务</option><option value="available">严格计时：模拟已发布</option></select><select aria-label="试卷来源" value={p.state.source} onChange={(e:any)=>p.state.source=e.target.value}>{['全部','本地','服务端'].map(x=><option value={x}>{x==='全部'?'全部来源':x}</option>)}</select><select aria-label="练习状态" value={p.state.status} onChange={(e:any)=>p.state.status=e.target.value}>{['全部','未练习','进行中','已完成'].map(x=><option value={x}>{x==='全部'?'全部状态':x}</option>)}</select></>}{ic(ChevronDown,'全部展开',()=>p.state.collapsed=[],false,searchActive.value)}{ic(ChevronRight,'全部收起',()=>p.state.collapsed=allSets(visible.value).map(x=>x.id),false,searchActive.value)}</div></div><div class="fb-banksummary" role="status"><b>{allSets(visible.value).length} 个套卷 / 目录 · {counts.value.papers} 份试卷</b><span>{counts.value.questions} 题{counts.value.papers!==total.value.papers?' · 共 '+total.value.papers+' 份':''}</span></div>{visible.value.length?<div class="fb-banklist" aria-label="完整套卷列表">{visible.value.map(s=>groupRow(s,0))}</div>:empty('没有匹配的套卷或试卷',button('清除筛选',clear,true))}</>,actions)
  return <div class="fb-bank">{body}{notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}<Dialog.Root open={!!download.value||newSet.value} onOpenChange={v=>{if(!v){download.value=null;newSet.value=false}}}><Dialog.Backdrop/><Dialog.Popup class="fb-bank-popup" size="md"><Dialog.Title>{download.value?'下载此试卷？':'新建套卷'}</Dialog.Title><Dialog.Description>{download.value?download.value.title+' · '+download.value.total+' 道题。仅模拟离线下载状态，不调用真实服务。':'只创建内存合成目录，不向正式题库写入。'}</Dialog.Description>{download.value?<div class="fb-actions">{button('取消',()=>download.value=null)}{button('确认下载',()=>{download.value!.source='本地';p.pick(download.value!);download.value=null;p.navigate('试卷详情')},true)}</div>:<><label>套卷名称<input class="fb-input" aria-label="套卷名称" value={name.value} onInput={(e:any)=>name.value=e.target.value}/></label>{error.value&&<p role="alert" class="fb-bad">{error.value}</p>}<div class="fb-actions">{button('取消',()=>newSet.value=false)}{button('确认新建',addSet,true)}</div></>}</Dialog.Popup></Dialog.Root></div>
 }
}})
