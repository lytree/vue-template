import { computed, defineComponent, ref, type PropType } from 'vue'
import type { Screen } from './catalog'
import { button, frame } from './workflows'
import { demoContrastCatalog } from './contrast-workflow'
import './android-contrast-workflow.css'
type Group=typeof demoContrastCatalog[number]
type Word=Group['words'][number]
type Choice=Group['choices'][number]
type Item={kind:'self';word:Word;assessed:'已掌握'|'不确定'}|{kind:'choice';choice:Choice;selected:string|null}
type History={group:Group;items:Item[]}
const complete=(items:Item[])=>items.filter(x=>x.kind==='self'||x.selected!==null).length
const summary=(items:Item[])=>({self:items.filter(x=>x.kind==='self').length,answered:items.filter(x=>x.kind==='choice'&&x.selected!==null).length,correct:items.filter(x=>x.kind==='choice'&&x.selected===x.choice.correct).length})
const freeze=<T,>(data:T):T=>JSON.parse(JSON.stringify(data))
export const AndroidContrastWorkflow=defineComponent({name:'FenbiAndroidContrastWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const phase=ref<'catalog'|'overview'|'self'|'choice'|'history'|'mistakes'|'saved'>('catalog'),groupId=ref(''),position=ref(0),reveal=ref(false),answered=ref(false),items=ref<Item[]>([]),history=ref<History[]>([]),detail=ref<number|null>(null),exit=ref(false),gate=ref<'enabled'|'disabled'|'denied'>('enabled'),notice=ref('')
 const group=computed(()=>demoContrastCatalog.find(g=>g.id===groupId.value)),word=computed(()=>group.value?.words[position.value]),choice=computed(()=>group.value?.choices[position.value]),stats=computed(()=>summary(items.value)),last=computed(()=>items.value.at(-1))
 function showOverview(){phase.value='overview';answered.value=false;reveal.value=false}
 function open(g:Group){if(gate.value!=='enabled')return;groupId.value=g.id;items.value=[];notice.value='';showOverview()}
 function study(mode:'self'|'choice',index=0){if(gate.value!=='enabled'||!group.value)return;const arr=mode==='self'?group.value.words:group.value.choices;if(index>=arr.length){showOverview();return}position.value=index;phase.value=mode;answered.value=false;reveal.value=false}
 function assess(value:'已掌握'|'不确定'){if(!word.value||!reveal.value||answered.value)return;items.value.push({kind:'self',word:freeze(word.value),assessed:value});answered.value=true}
 function choose(id:string|null){if(!choice.value||answered.value||id!==null&&!choice.value.options.includes(id))return;items.value.push({kind:'choice',choice:freeze(choice.value),selected:id});answered.value=true}
 function finish(){if(!group.value||!items.value.length||gate.value!=='enabled')return;history.value.unshift({group:freeze(group.value),items:freeze(items.value)});items.value=[];phase.value='saved';notice.value='仅合成冻结练习已保存，未发送中心'}
 function goDirectory(){if(items.value.length){exit.value=true;return}phase.value='catalog';groupId.value=''}
 function changeGate(value:'enabled'|'disabled'|'denied'){gate.value=value;phase.value='catalog';groupId.value='';detail.value=null;exit.value=false;items.value=[];notice.value=''}
 const name=(g:Group,id:string|null)=>id===null?'未作答':g.words.find(w=>w.id===id)?.word||'快照缺失'
 const definition=(w:Word)=><section class="fb-card fb-ac-definition"><h3>{w.word}</h3><p>{w.meaning}</p><p><b>辨析：</b>{w.comparison}</p><p><b>搭配：</b>{w.collocation}</p><p><b>例句：</b>{w.example}</p></section>
 const review=(g:Group,i:Item)=><section class="fb-card">{i.kind==='self'?<><b>自评 · {i.assessed}</b>{definition(i.word)}</>:<><p>{i.choice.stem}</p><b class="fb-good">正确答案：{name(g,i.choice.correct)}</b><p>你的答案：{name(g,i.selected)}</p><p>{i.choice.explanation}</p></>}</section>
 const directory=()=> <section data-android-contrast="directory"><div class="fb-card fb-ac-stack"><h3>实词对比辨析</h3>{gate.value==='denied'?<p>学习空间或访问权限已改变，请返回重新进入。</p>:<><p>辨析记录待同步：合成示例不发送数据</p>{button('学习记录 / 易混历史',()=>{detail.value=null;phase.value='history'})}{button('刷新目录与同步',()=>notice.value='仅刷新合成目录')}{gate.value==='enabled'?<><p class="fb-muted">工作集词组 · 当前合成学习空间</p>{demoContrastCatalog.map(g=><button class="fb-card fb-ac-row" type="button" onClick={()=>open(g)}><span>{g.path}</span><small>{g.words.length} 词 · 可训练</small></button>)}</>:<p class="fb-muted">当前服务未开放或未确认辨析能力；既有历史仅回看。</p>}</>}</div><label class="fb-ac-field">合成能力状态<select aria-label="合成辨析能力" value={gate.value} onChange={e=>changeGate((e.target as HTMLSelectElement).value as typeof gate.value)}><option value="enabled">已确认</option><option value="disabled">未开放</option><option value="denied">访问变化</option></select></label></section>
 const mistakes=()=> <section data-android-contrast="mistakes"><h3>易混错例</h3>{history.value.flatMap(h=>h.group.id===groupId.value?h.items.filter((i):i is Extract<Item,{kind:'choice'}>=>i.kind==='choice'&&i.selected!==null&&i.selected!==i.choice.correct).map(i=>review(h.group,i)):[])}{!history.value.some(h=>h.group.id===groupId.value&&h.items.some(i=>i.kind==='choice'&&i.selected!==null&&i.selected!==i.choice.correct))&&<p>暂无错例</p>}{button('返回对照',showOverview)}</section>
 const overview=()=>group.value&&<section data-android-contrast="overview"><h3>{group.value.path}</h3><p class="fb-muted">{group.value.words.length} 个词 · 版本 {group.value.version}</p><div class="fb-ac-stack">{button('遮挡自评',()=>study('self'),true)}{group.value.choices.length?button(`确认选词 · ${group.value.choices.length} 题`,()=>study('choice')):<p class="fb-muted">尚无人工确认的选词题，可对照阅读、自评。</p>}{button('易混错例',()=>phase.value='mistakes')}</div>{group.value.words.map(definition)}{button('返回',goDirectory)}</section>
 const selfView=()=>word.value&&<section data-android-contrast="self"><h3>遮挡学习 {position.value+1}/{group.value?.words.length}</h3>{reveal.value?definition(word.value):<div class="fb-card"><h2>{word.value.word}</h2></div>}
  {!reveal.value&&button('揭示释义',()=>reveal.value=true,true)}
  {reveal.value&&!answered.value&&<div class="fb-actions">{button('已掌握',()=>assess('已掌握'),true)}{button('不确定',()=>assess('不确定'))}</div>}
  {answered.value&&last.value?.kind==='self'&&<p class="fb-good">已记录：{last.value.assessed}</p>}
  <div class="fb-actions">{button(answered.value?'下一词':'换下一词（不计次）',()=>study('self',position.value+1))}{button('返回对照',showOverview)}</div></section>
 const choiceView=()=>choice.value&&group.value&&<section data-android-contrast="choice"><h3>确认选词 {position.value+1}/{group.value.choices.length}</h3><div class="fb-card"><p>{choice.value.stem}</p></div>
  {!answered.value?<div class="fb-ac-stack">{choice.value.options.map(id=>button(name(group.value!,id),()=>choose(id)))}{button('跳过（不计完成）',()=>choose(null))}</div>:last.value?.kind==='choice'&&<><p>{last.value.selected===null?'已跳过':last.value.selected===choice.value.correct?'回答正确':'回答错误'}</p>{review(group.value,last.value)}{button('下一题',()=>study('choice',position.value+1),true)}</>}
  {button('返回对照',showOverview)}</section>
 const records=()=> <section data-android-contrast="history"><h3>学习记录 / 易混历史</h3>{detail.value===null?<>{history.value.length?history.value.map((h,i)=><section class="fb-card"><b>{h.group.path} · 版本 {h.group.version}</b><p>完成 {complete(h.items)} 次 · 自评 {summary(h.items).self} 次 · 选词 {summary(h.items).correct}/{summary(h.items).answered}</p>{button('查看历史快照',()=>detail.value=i)}</section>):<p>暂无学习记录</p>}{button('返回目录',()=>phase.value='catalog')}</>:history.value[detail.value]&&<>{history.value[detail.value]!.items.map(i=>review(history.value[detail.value!]!.group,i))}{button('返回历史',()=>detail.value=null)}</>}</section>
 return()=>frame(props.screen,<section class="fb-ac" data-candidate="android-contrast">{phase.value==='catalog'?directory():phase.value==='overview'?overview():phase.value==='self'?selfView():phase.value==='choice'?choiceView():phase.value==='mistakes'?mistakes():phase.value==='history'?records():<section class="fb-card" data-android-contrast="saved"><h3>练习已完成</h3><p>{notice.value}</p>{button('学习记录 / 易混历史',()=>{detail.value=null;phase.value='history'},true)}{button('返回目录',()=>phase.value='catalog')}</section>}
  {['overview','self','choice','mistakes'].includes(phase.value)&&<div class="fb-card fb-ac-footer"><p>本次 {complete(items.value)} 次 · 自评 {stats.value.self} 次 · 选词 {stats.value.correct}/{stats.value.answered}</p>{button('完成练习',finish,true,!items.value.length)}</div>}
  {notice.value&&phase.value!=='saved'&&<p class="fb-notice" role="status">{notice.value}</p>}
  {exit.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label="本次辨析尚未保存"><h3>本次辨析尚未保存</h3><p>返回将放弃合成本次练习；已完成的历史不删除。</p><div class="fb-actions">{button('继续练习',()=>exit.value=false)}{button('放弃本次',()=>{items.value=[];exit.value=false;phase.value='catalog';groupId.value=''})}</div></section></div>}
  <p class="fb-muted">仅合成词组。对照阅读不计次，揭示后自评、人工确认选词独立；跳过不计完成。真实持久保存、1 MiB 分场、账号签名和网络不由此原型验证。</p></section>,<span class="fb-label">Android 实词辨析</span>)
}})
