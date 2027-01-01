import { computed, defineComponent, nextTick, ref, type PropType } from 'vue'
import { ChevronLeft, ChevronRight, List, PanelLeft, Star, Pencil, Maximize2 } from '@lucide/vue'
import { button, frame, ic } from './workflows'
import { materialText, materialRows, questionFixtures } from './question-fixtures'
import type { Screen } from './catalog'
import './android-review-workflow.css'
type Mode='multi'|'single'|'split'
const sample=[
 {answer:['A'],text:'',status:'wrong',time:'32 秒',label:'错误'},
 {answer:['A'],text:'',status:'partial',time:'45 秒',label:'部分正确'},
 {answer:[],text:'',status:'blank',time:'未答',label:'未作答'},
 {answer:[],text:'4',status:'wrong',time:'28 秒',label:'错误'},
 {answer:[],text:'建议优化社区与流动网点资源配置，并完善公众反馈机制。',status:'pending',time:'2 分钟',label:'待人工评分'},
] as const
const letters=['A','B','C','D']
const explanation=['本期 13 万家 − 上期 10 万家 = 3 万家。','本期社区服务及流动服务数量增加。','本期为 13 万家，上期为 10 万家。','两类增量为 3 万家加 2 万家，共 5 万家。','原主观题作答保留，人工评阅待确认。']
export const AndroidReviewWorkflow=defineComponent({name:'FenbiAndroidReviewWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const wrongOnly=props.screen.id==='Android-16-16'
 const positions=wrongOnly?sample.flatMap((r,i)=>r.status==='wrong'||r.status==='partial'?[i]:[]):questionFixtures.map((_,i)=>i)
 const mode=ref<Mode>(props.screen.id==='Android-15-15'?'split':'multi'),ratio=ref(42),current=ref(positions[0]!),notes=ref<Record<number,string>>({1:'合成笔记：区分漏选。'}),favorites=ref<number[]>([1]),dialog=ref<'sheet'|'material'|'note'|''>(''),noteId=ref(0),noteDraft=ref(''),host=ref<HTMLElement|null>(null)
 const index=computed(()=>positions.indexOf(current.value)),visible=computed(()=>mode.value==='single'?[current.value]:positions)
 function jump(id:number){if(!positions.includes(id))return;current.value=id;dialog.value='';void nextTick(()=>{if(mode.value!=='single')host.value?.querySelector<HTMLElement>('[data-original-position="'+(id+1)+'"]')?.scrollIntoView({block:'nearest'})})}
 function step(delta:number){const id=positions[index.value+delta];if(id!==undefined)jump(id)}
 function setMode(v:Mode){mode.value=v;dialog.value=''}
 function star(id:number){favorites.value=favorites.value.includes(id)?favorites.value.filter(x=>x!==id):[...favorites.value,id]}
 function openNote(id:number){noteId.value=id;noteDraft.value=notes.value[id]||'';dialog.value='note'}
 function resize(value:number){ratio.value=Math.max(25,Math.min(65,Math.round(value)))}
 let dragging=false
 const pointerDown=(e:PointerEvent)=>{dragging=true;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)}
 const pointerMove=(e:PointerEvent)=>{if(!dragging||!host.value)return;const r=host.value.getBoundingClientRect();if(r.width)resize((e.clientX-r.left)/r.width*100)}
 const material=()=> <section class="fb-ar-material" data-review-material><div class="fb-row"><span class="fb-label">材料 1 · 合成统计</span>{ic(Maximize2,'整页查看材料',()=>dialog.value='material')}</div><p>{materialText}</p><table class="fb-table"><thead><tr>{materialRows[0]!.map(v=><th>{v}</th>)}</tr></thead><tbody>{materialRows.slice(1).map(r=><tr>{r.map(v=><td>{v}</td>)}</tr>)}</tbody></table><p class="fb-muted">原卷材料 · 只读示意</p></section>
 const card=(n:number)=>{const q=questionFixtures[n]!,r=sample[n]!,given=q.options?r.answer.join('、')||'未作答':r.text||'未作答',correct=q.correct?.join('、')||'待人工评分';return <article key={n} class="fb-question fb-ar-card" data-original-position={n+1} data-current={n===current.value?'true':undefined} onFocusin={()=>current.value=n}>
   <div class="fb-row"><b>{n+1}. <span class="fb-label">{q.label}</span></b><div class="fb-actions">{ic(Star,favorites.value.includes(n)?'取消收藏第 '+(n+1)+' 题':'收藏第 '+(n+1)+' 题',()=>star(n),favorites.value.includes(n))}{ic(Pencil,'笔记第 '+(n+1)+' 题',()=>openNote(n))}</div></div>
   <h3>{q.stem}</h3>{q.options?<div class="fb-options">{q.options.map((text,i)=>{const letter=letters[i]!,right=q.correct?.includes(letter),picked=(r.answer as readonly string[]).includes(letter),wrong=picked&&!right;return <div class="fb-option" role="group" aria-label={letter+' '+text+(right?' 正确答案':'')+(picked?' 你的答案':'')}><span class={['fb-abc',q.kind==='multi'&&'fb-multi',q.kind==='judge'&&'fb-tf',right&&'fb-correct',wrong&&'fb-wrong']}>{q.kind==='judge'?(i===0?'✓':'✗'):letter}</span><span>{text}</span></div>})}</div>:<div class="fb-subsection"><p class="fb-muted">原始作答（只读）</p><p>{given}</p></div>}
   <div class="fb-answer-summary"><span>正确答案：<b class={q.kind==='subjective'?'fb-muted':'fb-good'}>{correct}</b></span><span>你的答案：<b class={r.status==='wrong'?'fb-bad':'fb-muted'}>{given}</b></span><span>{r.time} · {r.label}</span></div>
   <div class="fb-subsection"><b>解析</b><p>{explanation[n]}</p><p class="fb-muted">模拟考点：资料分析 · 来源：合成示例卷</p></div><button class="fb-notebox" onClick={()=>openNote(n)}><Pencil size={15}/>{notes.value[n]||'写下你的思路或易错点…'}</button>
 </article>}
 const currentCopy=()=> <><span class="fb-label">资料分析 · 合成原卷 {questionFixtures.length} 题</span><span class="fb-muted">原卷第 {current.value+1} 题 / {questionFixtures.length} · {wrongOnly?'错题解析':'全部解析'}</span></>
 return()=>frame(props.screen,<section class="fb-ar" data-android-review-mode={mode.value} data-review-scope={wrongOnly?'wrong':'all'}>
   <div class="fb-row fb-ar-context">{currentCopy()}{ic(List,'解析答题卡',()=>dialog.value='sheet')}</div><p class="fb-muted">{wrongOnly?'只浏览已作答但未全对的原卷题；未作答和待评不进入本次错题子集。':'全部解析保留原卷顺序，包含未作答和待人工评分。'}</p>
   <div class="fb-segments" role="group" aria-label="解析浏览方式">{button('多题连续',()=>setMode('multi'),mode.value==='multi')}{button('单题',()=>setMode('single'),mode.value==='single')}{button(mode.value==='split'?'收起分屏':'材料左右分屏',()=>setMode(mode.value==='split'?'multi':'split'),mode.value==='split')}</div>
   {mode.value==='split'?<div class="fb-ar-split" ref={host} style={{'--ar-left':ratio.value+'%'}}><aside class="fb-ar-left">{material()}</aside><div class="fb-ar-divider" role="separator" aria-label="调整材料分屏宽度" aria-orientation="vertical" aria-valuemin={25} aria-valuemax={65} aria-valuenow={ratio.value} tabindex={0} onPointerdown={pointerDown} onPointermove={pointerMove} onPointerup={()=>dragging=false} onPointercancel={()=>dragging=false} onKeydown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();resize(ratio.value+(e.key==='ArrowLeft'?-5:5))}}}><span/></div><main class="fb-ar-right">{visible.value.map(card)}</main></div>:<div ref={host} class="fb-ar-list">{material()}{visible.value.map(card)}</div>}
   <footer class="fb-row fb-ar-footer"><span>{index.value+1} / {positions.length} 个解析条目 · 原卷 {questionFixtures.length} 题</span><div class="fb-actions">{ic(ChevronLeft,'上一题',()=>step(-1),false,index.value===0)}{ic(ChevronRight,'下一题',()=>step(1),false,index.value===positions.length-1)}</div></footer>
   {dialog.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label={dialog.value==='sheet'?'解析答题卡':dialog.value==='material'?'整页查看材料':'编辑合成笔记'}>
    {dialog.value==='sheet'?<><h3>解析答题卡 · 原卷题号</h3><div class="fb-numbergrid">{positions.map(n=><button class={['fb-btn',current.value===n&&'fb-primary']} type="button" aria-label={'原卷第 '+(n+1)+' 题 '+sample[n]!.label} onClick={()=>jump(n)}>{n+1}</button>)}</div></>:dialog.value==='material'?<><h3>整页查看材料</h3><p>{materialText}</p><table class="fb-table"><tbody>{materialRows.map(r=><tr>{r.map(v=><td>{v}</td>)}</tr>)}</tbody></table></>:<><h3>第 {noteId.value+1} 题 · 笔记</h3><textarea aria-label="合成解析笔记" value={noteDraft.value} onInput={e=>noteDraft.value=(e.target as HTMLTextAreaElement).value}/>{button('保存笔记',()=>{notes.value[noteId.value]=noteDraft.value;dialog.value=''},true)}</>}
    {button('关闭',()=>dialog.value='')}</section></div>}
   <p class="fb-muted">已提交原卷合成答卷：选项只读，不回写答案和分数；收藏、笔记仅浏览器内存。单题 / 多题 / 分屏为同一批冻结合成题。</p>
 </section>,<span class="fb-label">Android · 只读解析</span>)
}})
