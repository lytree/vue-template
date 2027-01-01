import {computed,defineComponent,onMounted,onUnmounted,ref,type PropType} from 'vue'
import {BookOpen,ChevronRight,RefreshCw,Search} from '@lucide/vue'
import {button,empty,frame,ic} from './workflows'
import type {Screen} from './catalog'
import './recite-workflow.css'

type Entry={id:string;title:string;prompt:string;answer:string;category:string}
type Space={id:string;name:string;kind:string;entries:Entry[]}
type EntryState={favorite:boolean;review:boolean;mastered:boolean}
type Filter='all'|'favorites'|'review'|'mastered'
const spaces:Space[]=[
 {id:'space-analysis',name:'资料分析 · 速记工作集',kind:'知识卡片',entries:[
  {id:'rate',title:'增长率',prompt:'现期量与基期量已知，增长率怎样计算？',answer:'（现期量 − 基期量）÷ 基期量 × 100%。',category:'基础公式'},
  {id:'share',title:'比重',prompt:'部分量与总体量已知，比重怎样计算？',answer:'部分量 ÷ 总体量 × 100%。',category:'基础公式'},
  {id:'balance',title:'平均数',prompt:'总体量和总份数已知，怎样求平均数？',answer:'总体量 ÷ 总份数。',category:'计算方法'},
 ]},
 {id:'space-language',name:'言语理解 · 易混词语工作集',kind:'文字条目',entries:[
  {id:'precise',title:'精确与准确',prompt:'“精确”和“准确”在表达侧重点上有什么不同？',answer:'精确强调细致严密、误差小；准确强调事实正确、没有偏差。',category:'词语辨析'},
  {id:'systematic',title:'系统与体系',prompt:'用一句话区分“系统”与“体系”的常见用法。',answer:'系统强调相互作用的组成部分；体系强调具有结构的组织或理论整体。',category:'词语辨析'},
 ]}
]
const labels:ReadonlyArray<readonly [Filter,string]>=[['all','全部'],['favorites','收藏'],['review','待复习'],['mastered','已掌握']]
const allEntries=spaces.flatMap(s=>s.entries)
const initialState=():Record<string,EntryState>=>Object.fromEntries(allEntries.map(e=>[e.id,{favorite:e.id==='share',review:e.id==='rate'||e.id==='share',mastered:e.id==='balance'}]))
export const ReciteWorkflow=defineComponent({name:'FenbiReciteWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const directDrill=props.screen.id==='Web-63-17'
 const selected=ref(directDrill?spaces[0]!.id:''),archived=ref<string[]>([]),archiveView=ref(false),filter=ref<Filter>('all'),query=ref(''),state=ref(initialState()),notice=ref('')
 const session=ref<string[]>(directDrill?spaces[0]!.entries.map(e=>e.id):[]),originalScope=ref([...session.value]),index=ref(0),shown=ref(false),always=ref(false),marks=ref<Record<string,boolean>>({})
 const space=computed(()=>spaces.find(s=>s.id===selected.value))
 const visibleSpaces=computed(()=>spaces.filter(s=>archived.value.includes(s.id)===archiveView.value))
 const entries=computed(()=>(space.value?.entries||[]).filter(e=>(filter.value==='all'||state.value[e.id]![filter.value==='favorites'?'favorite':filter.value])&&(!query.value.trim()||[e.title,e.category,e.prompt].join(' ').includes(query.value.trim()))))
 const finished=computed(()=>index.value>=session.value.length)
 const current=computed(()=>finished.value?undefined:allEntries.find(e=>e.id===session.value[index.value]))
 const hard=computed(()=>session.value.filter(id=>marks.value[id]===false))
 const mastered=computed(()=>session.value.filter(id=>marks.value[id]===true).length)
 const evaluated=computed(()=>session.value.filter(id=>Object.hasOwn(marks.value,id)).length)
 const visible=computed(()=>shown.value||always.value)
 const update=(id:string,key:keyof EntryState,value:boolean)=>{state.value={...state.value,[id]:{...state.value[id]!,[key]:value}}}
 const count=(s:Space,key:keyof EntryState)=>s.entries.filter(e=>state.value[e.id]![key]).length
 const openSpace=(id:string,f:Filter='all')=>{selected.value=id;filter.value=f;query.value='';notice.value=''}
 const backDirectory=()=>{selected.value='';query.value='';filter.value='all'}
 const move=(i:number)=>{if(i<0||i>session.value.length)return;index.value=i;shown.value=false}
 const start=(rows:Entry[],anchor?:string)=>{if(!rows.length)return;session.value=rows.map(e=>e.id);originalScope.value=[...session.value];marks.value={};always.value=false;move(anchor?Math.max(0,session.value.indexOf(anchor)):0)}
 const repeat=(ids:string[])=>{session.value=[...ids];marks.value={};move(0)}
 const mark=(done:boolean)=>{const e=current.value;if(!e)return;marks.value={...marks.value,[e.id]:done};update(e.id,'mastered',done);move(index.value+1)}
 const close=()=>{session.value=[];originalScope.value=[];marks.value={};shown.value=false;always.value=false;index.value=0}
 const toggleArchive=(id:string)=>{archived.value=archived.value.includes(id)?archived.value.filter(x=>x!==id):[...archived.value,id];notice.value='仅本次合成目录已更新'}
 const key=(e:KeyboardEvent)=>{if(!session.value.length||e.altKey||e.ctrlKey||e.metaKey||['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement)?.tagName))return;if(e.key==='Escape')close();else if(current.value&&e.key==='ArrowLeft')move(index.value-1);else if(current.value&&e.key==='ArrowRight')move(index.value+1);else return;e.preventDefault()}
 onMounted(()=>window.addEventListener('keydown',key));onUnmounted(()=>window.removeEventListener('keydown',key))
 const directory=()=> <section class="fb-recite-directory"><div class="fb-row fb-section-label"><h3>{archiveView.value?'归档列表':'我的工作集'}</h3><div class="fb-actions">{ic(RefreshCw,'刷新合成目录',()=>notice.value='已重新读取本次合成目录')}{button(archiveView.value?'返回总目录':'归档列表',()=>archiveView.value=!archiveView.value)}</div></div>{!visibleSpaces.value.length?empty(archiveView.value?'暂无已归档工作集':'暂无工作集'):<div class="fb-library">{visibleSpaces.value.map(s=><article class="fb-card fb-recite-space" key={s.id}><button class="fb-feature" onClick={()=>openSpace(s.id)}><span class="fb-square"><BookOpen size={20}/></span><span class="fb-listlabel"><small>{s.kind}</small><b>{s.name}</b><small>已掌握 {count(s,'mastered')} / {s.entries.length}</small></span><ChevronRight size={16}/></button><div class="fb-progress"><span>掌握</span><div><i style={{width:count(s,'mastered')/s.entries.length*100+'%'}}/></div><b>{count(s,'mastered')}/{s.entries.length}</b></div><div class="fb-actions">{button('收藏 '+count(s,'favorite'),()=>openSpace(s.id,'favorites'))}{button('复习 '+count(s,'review'),()=>openSpace(s.id,'review'))}{button(archiveView.value?'取消归档':'归档',()=>toggleArchive(s.id))}</div></article>)}</div>}</section>
 const list=()=> <section class="fb-card fb-recite-entries"><div class="fb-row">{button('返回总目录',backDirectory)}<h3>{space.value?.name}</h3><span class="fb-label">{entries.value.length} 条</span></div><label class="fb-search"><Search size={16}/><input aria-label="搜索当前工作集" placeholder="搜索当前工作集" value={query.value} onInput={(e:any)=>query.value=e.target.value}/></label><div class="fb-segments" role="group" aria-label="工作集条目筛选">{labels.map(([f,label])=><button class={['fb-btn',filter.value===f&&'fb-primary']} aria-pressed={filter.value===f} onClick={()=>filter.value=f}>{label}</button>)}</div><div class="fb-row"><span class="fb-muted">本轮冻结当前筛选条目</span>{button('开始背诵',()=>start(entries.value),true,!entries.value.length)}</div>{!entries.value.length?empty('暂无符合筛选的条目'):entries.value.map(e=><div class="fb-subsection" key={e.id}><button class="fb-listrow fb-recite-entry" onClick={()=>start(entries.value,e.id)}><span class="fb-listlabel"><b>{e.title}</b><small>{e.category}</small></span><span class="fb-tag">{state.value[e.id]!.mastered?'已掌握':'待学习'}</span><ChevronRight size={15}/></button><div class="fb-actions">{(['favorite','review','mastered'] as const).map((k,i)=><button class={['fb-btn',state.value[e.id]![k]&&'fb-primary']} aria-pressed={state.value[e.id]![k]} onClick={()=>update(e.id,k,!state.value[e.id]![k])}>{['收藏','待复习','已掌握'][i]}</button>)}</div></div>)}</section>
 const drill=()=>{return !finished.value&&current.value?<section key={current.value.id} class="fb-card fb-recite-focus" aria-label="聚焦背诵"><div class="fb-row"><div><span class="fb-label">第 {index.value+1} / {session.value.length} 条</span><h3>{space.value?.name}</h3><small class="fb-muted">{current.value.category}</small></div>{button('退出聚焦',close)}</div><div class="fb-progress"><span>本轮进度</span><div><i style={{width:(index.value+1)/session.value.length*100+'%'}}/></div><b>{index.value+1}/{session.value.length}</b></div><button type="button" class="fb-card fb-recite-flash" aria-expanded={visible.value} aria-label="背诵卡片" onClick={()=>{if(!always.value)shown.value=!shown.value}}><h2>{current.value.title}</h2><p>{current.value.prompt}</p>{visible.value?<p class="fb-recite-answer">{current.value.answer}</p>:<p class="fb-muted">答案已隐藏 · 轻点卡片揭示</p>}</button><div class="fb-actions">{button('上一条',()=>move(index.value-1),false,index.value===0)}{!always.value&&button(visible.value?'隐藏答案':'显示答案',()=>shown.value=!shown.value)}<button class={['fb-btn',always.value&&'fb-primary']} aria-pressed={always.value} onClick={()=>{always.value=!always.value;shown.value=false}}>{always.value?'切换自测':'常显答案'}</button><button class={['fb-btn',state.value[current.value.id]!.favorite&&'fb-primary']} aria-pressed={state.value[current.value.id]!.favorite} onClick={()=>update(current.value!.id,'favorite',!state.value[current.value!.id]!.favorite)}>{state.value[current.value.id]!.favorite?'已收藏':'收藏'}</button>{button(index.value+1===session.value.length?'查看小结':'下一条',()=>move(index.value+1))}</div><div class="fb-row fb-study-toolbar"><span class="fb-muted">自我评估 · 不计考试成绩</span><div class="fb-actions">{button('还不熟',()=>mark(false))}{button('背会了',()=>mark(true),true)}</div></div></section>:<section key="summary" class="fb-card fb-recite-summary"><h3>本轮小结</h3><div class="fb-stats"><div class="fb-tile"><small>共</small><strong>{session.value.length} 条</strong></div><div class="fb-tile"><small>背会了</small><strong>{mastered.value}</strong></div><div class="fb-tile"><small>还不熟</small><strong>{hard.value.length}</strong></div><div class="fb-tile"><small>未评价</small><strong>{session.value.length-evaluated.value}</strong></div></div><div class="fb-actions">{hard.value.length>0&&button('只练还不熟',()=>repeat(hard.value),true)}{button('再背一遍',()=>repeat(originalScope.value))}{button('返回列表',close)}</div></section>
 }
 return()=>frame(props.screen,<>{notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}<div class="fb-recite-body">{session.value.length?drill():space.value?list():directory()}</div></>,<span class="fb-label">合成学习 · 本次会话</span>)
}})
