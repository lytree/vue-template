import {computed,defineComponent,ref,type PropType} from 'vue'
import {BookOpen,ChevronRight,Clock,RefreshCw} from '@lucide/vue'
import type {Screen} from './catalog'
import {button,empty,frame,ic} from './workflows'
import './drill-workflows.css'

type Word={id:string;word:string;meaning:string;comparison:string;collocation:string;example:string}
type Choice={id:string;stem:string;options:string[];correct:string;explanation:string}
type Group={id:string;path:string;version:number;words:Word[];choices:Choice[]}
export const demoContrastCatalog:Group[]=[
 {id:'precision',path:'实词辨析 / 表达准确性',version:1,words:[
  {id:'exact',word:'精确',meaning:'细致而准确，误差小。',comparison:'侧重数量或测量的精细程度。',collocation:'精确计算、精确测量',example:'实验要求精确测量每个数值。'},
  {id:'accurate',word:'准确',meaning:'符合实际，没有差错。',comparison:'侧重事实或判断与实际一致。',collocation:'准确判断、准确信息',example:'请准确记录调查结果。'},
 ],choices:[{id:'choice1',stem:'实验设备可以（　）测量到微米级。',options:['exact','accurate'],correct:'exact',explanation:'这里强调测量精细到很小的单位，选“精确”。'},{id:'choice2',stem:'报告应（　）反映调查的实际情况。',options:['exact','accurate'],correct:'accurate',explanation:'强调事实一致、真实无误，选“准确”。'}]},
 {id:'system',path:'实词辨析 / 组织与结构',version:1,words:[
  {id:'sys',word:'系统',meaning:'彼此关联、相互作用的若干部分组成的整体。',comparison:'强调组成部分相互联系。',collocation:'交通系统、信息系统',example:'完善城市交通系统。'},
  {id:'structure',word:'体系',meaning:'相互关联的事物组成的完整结构或整体。',comparison:'强调组织成有层次的结构。',collocation:'知识体系、制度体系',example:'建立完整的知识体系。'},
 ],choices:[]}
]
const catalog=demoContrastCatalog
type Mode='self-assessment'|'choice'|'mixed'
type Task={kind:'self';word:Word}|{kind:'choice';choice:Choice}
type Item={kind:'self';word:Word;value:'known'|'unsure'}|{kind:'choice';choice:Choice;selected:string|null}
type History={id:number;group:Group;mode:Mode;items:Item[]}
const modes:Record<Mode,string>={'self-assessment':'揭示自评',choice:'选词练习',mixed:'混合练习'}
const completed=(items:Item[])=>items.filter(row=>row.kind==='self'||row.selected!==null).length
const objective=(items:Item[])=>items.filter((row):row is Extract<Item,{kind:'choice'}>=>row.kind==='choice'&&row.selected!==null)
const stats=(items:Item[])=>({count:completed(items),known:items.filter(x=>x.kind==='self'&&x.value==='known').length,unsure:items.filter(x=>x.kind==='self'&&x.value==='unsure').length,answered:objective(items).length,correct:objective(items).filter(x=>x.selected===x.choice.correct).length})
export const ContrastWorkflow=defineComponent({name:'FenbiContrastWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const phase=ref<'catalog'|'compare'|'round'|'history'|'detail'>('catalog'),selected=ref(''),mode=ref<Mode>('self-assessment'),tasks=ref<Task[]>([]),index=ref(0),revealed=ref(false),answered=ref(false),items=ref<Item[]>([]),history=ref<History[]>([]),detail=ref<History>(),notice=ref(''),exitConfirm=ref(false)
 const group=computed(()=>catalog.find(g=>g.id===selected.value)),current=computed(()=>tasks.value[index.value]),done=computed(()=>index.value>=tasks.value.length),currentStats=computed(()=>stats(items.value)),last=computed(()=>items.value[items.value.length-1])
 const open=(id:string)=>{selected.value=id;phase.value='compare';notice.value=''}
 const start=(m:Mode)=>{const g=group.value;if(!g||m!=='self-assessment'&&!g.choices.length)return;mode.value=m;tasks.value=[...(m==='choice'?[]:g.words.map(word=>({kind:'self' as const,word}))),...(m==='self-assessment'?[]:g.choices.map(choice=>({kind:'choice' as const,choice})))];index.value=0;revealed.value=false;answered.value=false;items.value=[];phase.value='round';notice.value=''}
 const self=(v:'known'|'unsure')=>{const t=current.value;if(!t||t.kind!=='self'||!revealed.value||answered.value)return;items.value=[...items.value,{kind:'self',word:t.word,value:v}];answered.value=true}
 const choose=(id:string|null)=>{const t=current.value;if(!t||t.kind!=='choice'||answered.value||id!==null&&!t.choice.options.includes(id))return;items.value=[...items.value,{kind:'choice',choice:t.choice,selected:id}];answered.value=true;revealed.value=true}
 const next=()=>{const t=current.value;if(!t||t.kind==='choice'&&!answered.value)return;index.value++;revealed.value=false;answered.value=false}
 const submit=()=>{const g=group.value;if(!g||!items.value.length)return;history.value=[{id:history.value.length+1,group:JSON.parse(JSON.stringify(g)),mode:mode.value,items:JSON.parse(JSON.stringify(items.value))},...history.value];items.value=[];phase.value='history';notice.value='仅本次合成会话记录，未发送中心'}
 const exit=()=>{if(items.value.length){exitConfirm.value=true;return}phase.value='catalog'}
 const abandon=()=>{items.value=[];tasks.value=[];phase.value='catalog';exitConfirm.value=false;notice.value='已退出本次合成练习'}
 const heading=(g:Group)=><div class="fb-row"><div><h3>{g.path}</h3><span class="fb-muted">背诵工作集 · 版本 {g.version} · {g.words.length} 词</span></div></div>
 const definition=(w:Word)=><div class="fb-contrast-definition"><h3>{w.word}</h3><p>{w.meaning}</p><p><b>辨析：</b>{w.comparison}</p><p><b>搭配：</b>{w.collocation}</p><p><b>例句：</b>{w.example}</p></div>
 const wordName=(g:Group,id:string|null)=>id===null?'未作答':g.words.find(w=>w.id===id)?.word??'快照缺失'
 const itemView=(g:Group,item:Item)=><article class="fb-card fb-contrast-record">{item.kind==='self'?<><span class="fb-tag">自评 · {item.value==='known'?'已掌握':'不确定'}</span>{definition(item.word)}</>:<><p>{item.choice.stem}</p><div class="fb-row"><span class="fb-good">正确：{wordName(g,item.choice.correct)}</span><span class={item.selected===item.choice.correct?'fb-good':item.selected===null?'fb-muted':'fb-danger'}>我的答案：{wordName(g,item.selected)}</span></div><p>{item.choice.explanation}</p></>}</article>
 const directory=()=> <section class="fb-contrast-directory"><div class="fb-row"><div><h3>实词辨析</h3><small class="fb-muted">对照、揭示、自评与选词</small></div><div class="fb-actions">{ic(RefreshCw,'刷新合成词组',()=>notice.value='当前合成目录已刷新')}{button('学习历史',()=>phase.value='history')}</div></div><p class="fb-muted">背诵工作集 · 当前可用词组</p><div class="fb-contrast-cards">{catalog.map(g=><article class="fb-card" key={g.id}>{heading(g)}<p>{g.words.map(w=>w.word).join('、')}</p><span class="fb-tag">{g.choices.length?g.choices.length+' 道已确认选词题':'对照与自评'}</span><div class="fb-actions">{button('查看词组',()=>open(g.id),true)}<ChevronRight size={16}/></div></article>)}</div></section>
 const compare=()=>group.value&&<section>{heading(group.value)}<div class="fb-contrast-cards">{group.value.words.map(w=><article class="fb-card" key={w.id}>{definition(w)}</article>)}</div><p class="fb-muted">只对照浏览不会计为学习结果。选择或自评后提交才记录。</p><div class="fb-actions">{button('揭示自评',()=>start('self-assessment'),true)}{group.value.choices.length>0&&<>{button('选词练习',()=>start('choice'))}{button('混合练习',()=>start('mixed'))}</>}{button('返回词组',()=>phase.value='catalog')}</div></section>
 const roundView=()=>group.value&&<section>{heading(group.value)}<p>进度 {Math.min(index.value+1,tasks.value.length)}/{tasks.value.length} · 已记录 {currentStats.value.count} 次学习</p>{done.value?<article class="fb-card"><h3>已完成该组</h3><p>主动完成 {currentStats.value.count} 项</p></article>:current.value?.kind==='self'?<article class="fb-card fb-contrast-question"><span class="fb-tag">自评</span><h2>{current.value.word.word}</h2>{revealed.value?definition(current.value.word):button('揭示释义',()=>revealed.value=true,true)}{revealed.value&&!answered.value&&<div class="fb-actions">{button('已掌握',()=>self('known'),true)}{button('不确定',()=>self('unsure'))}</div>}{answered.value&&<p class="fb-good">自评已记录</p>}{button(answered.value?'下一项':'仅浏览，下一项',next)}</article>:current.value?.kind==='choice'?<article class="fb-card fb-contrast-question"><span class="fb-tag">人工确认选词</span><h3>{current.value.choice.stem}</h3><div class="fb-contrast-options">{current.value.choice.options.map(id=><button type="button" class="fb-btn" key={id} disabled={answered.value} onClick={()=>choose(id)}>{wordName(group.value!,id)}</button>)}</div>{answered.value&&last.value?itemView(group.value,last.value):button('跳过此题',()=>choose(null))}{answered.value&&button('下一项',next)}</article>:null}<div class="fb-actions">{button(done.value?'提交本组':'结束并提交已完成项',submit,true,!items.value.length)}{button('退出本页练习',exit)}</div></section>
 const records=()=> <section><div class="fb-row"><h3>学习历史</h3>{button('词组',()=>phase.value='catalog')}</div>{!history.value.length?empty('暂无辨析学习历史'):history.value.map(h=>{const s=stats(h.items);return <article class="fb-card" key={h.id}><h3>{h.group.path} · 版本 {h.group.version}</h3><p>完成 {s.count} · 已掌握 {s.known} · 不确定 {s.unsure} · 选词 {s.answered?`${s.correct}/${s.answered}（${Math.round(s.correct/s.answered*100)}%）`:'未作答'}</p>{button('查看历史快照',()=>{detail.value=h;phase.value='detail'})}</article>})}</section>
 const detailView=()=>detail.value&&<section><div class="fb-row"><h3>历史快照 · 版本 {detail.value.group.version}</h3>{button('返回历史',()=>phase.value='history')}</div><p class="fb-muted">只读回看原有词义、选项和结果，不使用当前词组重新判分。</p>{detail.value.items.map(item=>itemView(detail.value!.group,item))}</section>
 return()=>frame(props.screen,<>{notice.value&&<p class="fb-notice" role="status">{notice.value}</p>}{phase.value==='catalog'?directory():phase.value==='compare'?compare():phase.value==='round'?roundView():phase.value==='history'?records():detailView()}{exitConfirm.value&&<div class="fb-modalback"><section class="fb-modal fb-drill-dialog" role="dialog" aria-label="退出本页练习"><h3>放弃本次尚未提交的合成练习？</h3><p>只影响本次合成未提交内容，已记录历史保留。</p><div class="fb-actions">{button('继续练习',()=>exitConfirm.value=false)}{button('放弃本次',abandon,true)}</div></section></div>}</>,<span class="fb-label" data-contrast-state={phase.value}>合成词语辨析 · 本次会话</span>)
}})