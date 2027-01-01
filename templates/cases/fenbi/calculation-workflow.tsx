import {computed,defineComponent,onUnmounted,ref,type PropType} from 'vue'
import {Clock,Download,Pencil} from '@lucide/vue'
import type {Screen} from './catalog'
import {button,frame,ic,empty} from './workflows'
import './drill-workflows.css'

const groups=[
 ['加减法',[['two-digit-add-sub','两位数加减'],['round-hundred-sub','凑整百练习'],['three-digit-add','三位数加法'],['three-digit-sub','三位数减法'],['three-digit-add-sub','三位数加减'],['multi-add','多数相加'],['mixed-add-sub','混合加减']]],
 ['乘法',[['two-by-one','两位数乘一位数'],['three-by-one','三位数乘一位数'],['two-by-eleven','两位数乘11'],['two-by-fifteen','两位数乘15'],['two-by-two','两位数乘两位数'],['multiply-estimate','乘法估算']]],
 ['除法',[['three-by-one-div','三位数除一位数'],['three-by-two-div','三位数除两位数'],['five-by-three-div','五位数除三位数'],['three-by-four-div','三位数除四位数']]],
 ['自定义',[['custom-standard','自定义'],['custom-power','自定义幂运算']]],
] as const
const allKinds:Array<readonly [string,string]>=groups.flatMap(g=>Array.from(g[1]) as Array<readonly [string,string]>)
const op=['+','-','×','÷'] as const
type Op=typeof op[number]
type Config={first:number;second:number;secondMode:'digits'|'fixed'|'range';fixed:number;min:number;max:number;operators:Op[];base:number;powerMode:'digits'|'range';baseMin:number;baseMax:number;powers:('square'|'cube')[]}
type Question={prompt:string;value:number;digits:number;tolerance:number;percent:boolean}
type Result={question:Question;answer:string;correct:boolean}
const initial=():Config=>({first:2,second:2,secondMode:'digits',fixed:11,min:5,max:25,operators:['+'],base:2,powerMode:'digits',baseMin:2,baseMax:9,powers:['square']})
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,Math.trunc(n)))
function sampleDigit(digits:number,i:number){const lo=10**(digits-1),hi=10**digits-1;return lo+(i*17+13)%(hi-lo+1)}
function binary(a:number,b:number,o:Op,tolerance=0,digits=2,percent=false):Question{
 const value=o==='+'?a+b:o==='-'?a-b:o==='×'?a*b:a/b
 return {prompt:`${a} ${o} ${b} =`,value,digits,tolerance,percent}
}
export function demoCalcQuestion(kind:string,i:number,c:Config=initial()):Question{
 const a=21+i%73,b=11+(i*7)%79,x=130+(i*37)%730,y=112+(i*43)%700,d=2+i%8
 switch(kind){
  case 'two-digit-add-sub':return binary(Math.max(a,b),Math.min(a,b),i%2?'-':'+')
  case 'round-hundred-sub':return binary(900-i%4*100,27+(i*13)%63,'-')
  case 'three-digit-add':return binary(x,y,'+')
  case 'three-digit-sub':return binary(Math.max(x,y),Math.min(x,y),'-')
  case 'three-digit-add-sub':return binary(Math.max(x,y),Math.min(x,y),i%2?'-':'+')
  case 'multi-add':return {prompt:`${a} + ${b} + ${a+3} + ${b+2} =`,value:a+b+a+3+b+2,digits:2,tolerance:0,percent:false}
  case 'mixed-add-sub':return binary(x,b,i%2?'-':'+')
  case 'two-by-one':return binary(a,d,'×')
  case 'three-by-one':return binary(x,d,'×')
  case 'two-by-eleven':return binary(a,11,'×')
  case 'two-by-fifteen':return binary(a,15,'×')
  case 'two-by-two':return binary(a,b,'×')
  case 'multiply-estimate':return binary(a,b,'×',0.05)
  case 'three-by-one-div':return binary(x,d,'÷',0.01)
  case 'three-by-two-div':return binary(x,b,'÷',0.03)
  case 'five-by-three-div':return binary(10001+(i*131)%79998,y,'÷',0.03)
  case 'three-by-four-div':return binary(x,2000+i*29,'÷',0.03,3,true)
  case 'custom-power':{const base=c.powerMode==='range'?c.baseMin+i%(c.baseMax-c.baseMin+1):sampleDigit(c.base,i);const power=c.powers[i%c.powers.length]==='cube'?3:2;return {prompt:`${base}${power===3?'³':'²'} =`,value:base**power,digits:2,tolerance:0,percent:false}}
  case 'custom-standard':{const lhs=sampleDigit(c.first,i),rhs=c.secondMode==='fixed'?c.fixed:c.secondMode==='range'?c.min+i%(c.max-c.min+1):sampleDigit(c.second,i+1),o=c.operators[i%c.operators.length]!;return binary(o==='-'?Math.max(lhs,rhs):lhs,o==='-'?Math.min(lhs,rhs):rhs,o,o==='×'?0.05:o==='÷'?0.03:0)}
  default:return binary(a,b,'+')
 }
}
const round=(value:number,digits:number)=>Math.round(value*10**digits)/10**digits
export function demoCalcJudge(raw:string,q:Question):boolean{const value=raw.trim().replace(/[,，%％\s]/g,'');if(!value||!Number.isFinite(Number(value)))return false;const a=round(Number(value)/(q.percent?100:1),q.digits),correct=round(q.value,q.digits);return q.tolerance?a>=correct*(1-q.tolerance)-1e-9&&a<=correct*(1+q.tolerance)+1e-9:Math.abs(a-correct)<0.5/10**q.digits}
const shownAnswer=(q:Question)=>String(round(round(q.value,q.digits)*(q.percent?100:1),q.percent?Math.max(0,q.digits-2):q.digits))
const labels=['正序','倒序','乱序']
const counts=['快速 10','正常 15','自定义']
const time=(ms:number)=>{const sec=Math.floor(ms/1000);return `${Math.floor(sec/3600)}:${Math.floor(sec/60)%60}:${sec%60}`}
export const CalculationWorkflow=defineComponent({name:'FenbiCalculationWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const phase=ref<'setup'|'practice'|'result'|'history'>('setup'),kind=ref(''),keyboard=ref(0),size=ref(0),customCount=ref(30),countDraft=ref(30),countMode=ref(0),config=ref(initial()),configDraft=ref(initial()),configKind=ref(''),modal=ref<'count'|'custom'|'export'|'exit'|''>(''),notice=ref('')
 const questions=ref<Question[]>([]),results=ref<Result[]>([]),index=ref(0),input=ref(''),annotation=ref(false),ink=ref<string[][]>([]),elapsed=ref(0),started=ref(0),history=ref<{name:string;rows:Result[];elapsed:number}[]>([])
 let ticker:ReturnType<typeof setInterval>|undefined
 const count=computed(()=>size.value===0?10:size.value===1?15:customCount.value),title=computed(()=>allKinds.find(k=>k[0]===kind.value)?.[1]??''),question=computed(()=>questions.value[index.value]),digits=computed(()=>keyboard.value===0?[1,2,3,4,5,6,7,8,9]:keyboard.value===1?[9,8,7,6,5,4,3,2,1]:Array.from({length:9},(_,i)=>((i*2+index.value)%9)+1))
 let drawing=false
 const strokePoint=(e:PointerEvent)=>{const r=(e.currentTarget as SVGSVGElement).getBoundingClientRect();return `${((e.clientX-r.left)/Math.max(1,r.width)*1000).toFixed(1)},${((e.clientY-r.top)/Math.max(1,r.height)*200).toFixed(1)}`}
 const beginStroke=(e:PointerEvent)=>{if(!annotation.value)return;drawing=true;ink.value=[...ink.value,[strokePoint(e)]];(e.currentTarget as SVGSVGElement).setPointerCapture?.(e.pointerId)}
 const moveStroke=(e:PointerEvent)=>{if(!drawing||!ink.value.length)return;ink.value=[...ink.value.slice(0,-1),[...ink.value[ink.value.length-1]!,strokePoint(e)]]}
 const clearInk=()=>{ink.value=[];drawing=false}
 const stop=()=>{if(ticker!==undefined){clearInterval(ticker);ticker=undefined}}
 onUnmounted(stop)
 const start=()=>{if(!kind.value){notice.value='请先选择题型';return}questions.value=Array.from({length:count.value},(_,i)=>demoCalcQuestion(kind.value,i,config.value));results.value=[];index.value=0;input.value='';clearInk();annotation.value=false;elapsed.value=0;started.value=Date.now();phase.value='practice';notice.value='';stop();ticker=setInterval(()=>{elapsed.value=Date.now()-started.value},1000)}
 const submit=()=>{if(phase.value!=='practice'||!question.value)return;const q=question.value;results.value=[...results.value,{question:q,answer:input.value,correct:demoCalcJudge(input.value,q)}];input.value='';clearInk();annotation.value=false;if(index.value+1===questions.value.length){stop();elapsed.value=Date.now()-started.value;history.value=[{name:title.value,rows:results.value.slice(),elapsed:elapsed.value},...history.value];phase.value='result'}else index.value++}
 const choose=(id:string)=>{notice.value='';if(id.startsWith('custom-')){configKind.value=id;configDraft.value=JSON.parse(JSON.stringify(config.value));modal.value='custom'}else kind.value=id}
 const toggleOp=(o:Op)=>{const c=configDraft.value;if(c.operators.includes(o)){if(c.operators.length>1)c.operators=c.operators.filter(x=>x!==o)}else c.operators=[...c.operators,o]}
 const togglePower=(p:'square'|'cube')=>{const c=configDraft.value;if(c.powers.includes(p)){if(c.powers.length>1)c.powers=c.powers.filter(x=>x!==p)}else c.powers=[...c.powers,p]}
 const confirmCustom=()=>{const c=configDraft.value;if(c.secondMode==='range'&&(c.min<1||c.max<c.min||c.max>9999)||c.secondMode==='fixed'&&(c.fixed<1||c.fixed>999)||c.powerMode==='range'&&(c.baseMin<1||c.baseMax<c.baseMin||c.baseMax>9999)){notice.value='请输入合法的数字范围';return}config.value=JSON.parse(JSON.stringify(c));kind.value=configKind.value;modal.value='';notice.value=''}
 const num=(label:string,value:number,change:(n:number)=>void,min=1,max=9999)=><label class="fb-drill-field"><span>{label}</span><input type="number" aria-label={label} min={min} max={max} value={value} onInput={(e:any)=>change(Number(e.target.value))}/></label>
 const setup=()=> <div class="fb-drill-setup"><section class="fb-card"><div class="fb-row"><h3>训练偏好</h3><small class="fb-muted">键盘顺序只影响数字键排列</small></div><div class="fb-row"><span>键盘顺序</span>{button(labels[keyboard.value]!,()=>keyboard.value=(keyboard.value+1)%3,true)}</div></section><section class="fb-card"><div class="fb-row"><h3>题型</h3><span class="fb-muted">17 个预设 + 自定义标准 / 幂运算</span></div>{groups.map(([group,items])=><div class="fb-calc-kind-group" key={group}><h4>{group}</h4><div class="fb-calc-kinds">{items.map(([id,name])=><button key={id} type="button" class={['fb-btn',kind.value===id&&'fb-primary']} aria-pressed={kind.value===id} onClick={()=>choose(id)}>{name}</button>)}</div></div>)}{kind.value.startsWith('custom-')&&<p class="fb-muted">{demoCalcQuestion(kind.value,0,config.value).prompt} · 合成示例</p>}</section><section class="fb-card"><div class="fb-row"><b>题量</b>{button(`${counts[size.value]}${size.value===2?' '+customCount.value+' 题':''} ›`,()=>{countMode.value=size.value;countDraft.value=customCount.value;modal.value='count'})}</div><div class="fb-actions">{button('开始练习',start,true)}{ic(Download,'导出题目',()=>modal.value='export')}{ic(Clock,'历史记录',()=>phase.value='history')}</div></section><p class="fb-muted">逐题输入，整组结束后统一判题；本次合成不访问正式服务或同步。</p></div>
 const practice=()=>question.value&&<section class="fb-card fb-calc-practice"><div class="fb-row"><b>第 {index.value+1} / {questions.value.length} 题</b><div class="fb-actions">{ic(Pencil,annotation.value?'结束标注':'标注',()=>annotation.value=!annotation.value,annotation.value)}{annotation.value&&button('清空标注',clearInk)}<span class="fb-timer">{time(elapsed.value)}</span></div></div><div class="fb-calc-prompt"><h2>{question.value.prompt}</h2><p aria-label="当前输入">{input.value||' '}</p>{question.value.percent&&<small>按百分数输入，如 25 表示 0.25</small>}{annotation.value&&<svg class="fb-calc-ink" role="img" aria-label="演算草稿" viewBox="0 0 1000 200" preserveAspectRatio="none" onPointerdown={beginStroke} onPointermove={moveStroke} onPointerup={()=>drawing=false} onPointercancel={()=>drawing=false}>{ink.value.map((line,i)=><polyline key={i} points={line.join(' ')} fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>)}</svg>}</div><div class="fb-calc-keypad">{['±','清空','退格',...digits.value.map(String),'·','0',index.value+1===questions.value.length?'提交本组':'确定'].map(key=><button type="button" key={key} class={['fb-btn',(key==='确定'||key==='提交本组')&&'fb-primary']} onClick={()=>{if(key==='确定'||key==='提交本组')submit();else if(key==='清空')input.value='';else if(key==='退格')input.value=input.value.slice(0,-1);else if(key==='±')input.value=input.value.startsWith('-')?input.value.slice(1):'-'+input.value;else if(key==='·'){if(!input.value.includes('.'))input.value+='.'}else input.value+=key}}>{key}</button>)}</div><div class="fb-actions">{button('跳过',()=>{input.value='';submit()})}{button('退出练习',()=>modal.value='exit')}</div><p class="fb-muted">整组完成前不显示正确答案；演算草稿随换题清空。</p></section>
 const resultRows=(rows:Result[])=><div class="fb-drill-results">{rows.map((r,i)=><div class="fb-listrow" key={i}><span>{r.question.prompt}</span><b>{r.answer||'未作答'}</b><span class={r.answer?(r.correct?'fb-good':'fb-danger'):'fb-muted'}>{r.answer?(r.correct?'正确':'错误'):'跳过'} · 答案 {shownAnswer(r.question)}</span></div>)}</div>
 const result=()=> <section class="fb-card"><h3>本组练习已完成</h3><p>正确 {results.value.filter(r=>r.correct).length} · 错误 {results.value.filter(r=>r.answer&&!r.correct).length} · 未作答 {results.value.filter(r=>!r.answer).length} · 用时 {time(elapsed.value)}</p>{resultRows(results.value)}<div class="fb-actions">{button('再练一组',start,true)}{button('返回设置',()=>phase.value='setup')}</div></section>
 const histories=()=> <section class="fb-card"><div class="fb-row"><h3>本次合成学习历史</h3>{button('返回设置',()=>phase.value='setup')}</div>{history.value.length?history.value.map((h,i)=><details key={i}><summary>{h.name} · {h.rows.length} 题 · 用时 {time(h.elapsed)}</summary>{resultRows(h.rows)}</details>):empty('暂无合成速算记录')}</section>
 const dialog=()=>modal.value&&<div class="fb-modalback"><section class="fb-modal fb-drill-dialog" role="dialog" aria-label={modal.value==='count'?'题量':modal.value==='custom'?'自定义题型':modal.value==='export'?'导出题目':'退出练习'}>{modal.value==='count'?<><h3>题量</h3><div class="fb-actions">{counts.map((n,i)=>button(n,()=>countMode.value=i,countMode.value===i))}</div>{countMode.value===2&&num('题目数量（5–100）',countDraft.value,n=>countDraft.value=n,5,100)}<div class="fb-actions">{button('取消',()=>modal.value='')}{button('确定',()=>{size.value=countMode.value;customCount.value=clamp(countDraft.value||5,5,100);modal.value=''},true)}</div></>:modal.value==='custom'?<><h3>自定义题型</h3><div class="fb-actions">{button('标准运算',()=>configKind.value='custom-standard',configKind.value==='custom-standard')}{button('幂运算',()=>configKind.value='custom-power',configKind.value==='custom-power')}</div>{configKind.value==='custom-standard'?<>{num('首个操作数位数',configDraft.value.first,n=>configDraft.value.first=clamp(n||1,1,4),1,4)}<div class="fb-actions">{op.map(o=>button(o,()=>toggleOp(o),configDraft.value.operators.includes(o)))}</div><div class="fb-actions">{(['digits','fixed','range'] as const).map((m,i)=>button(['位数','固定值','范围'][i]!,()=>configDraft.value.secondMode=m,configDraft.value.secondMode===m))}</div>{configDraft.value.secondMode==='digits'?num('第二操作数位数',configDraft.value.second,n=>configDraft.value.second=clamp(n||1,1,4),1,4):configDraft.value.secondMode==='fixed'?num('固定值',configDraft.value.fixed,n=>configDraft.value.fixed=n,1,999):<>{num('范围最小值',configDraft.value.min,n=>configDraft.value.min=n)}{num('范围最大值',configDraft.value.max,n=>configDraft.value.max=n)}</>}</>:<><div class="fb-actions">{button('底数位数',()=>configDraft.value.powerMode='digits',configDraft.value.powerMode==='digits')}{button('底数范围',()=>configDraft.value.powerMode='range',configDraft.value.powerMode==='range')}</div>{configDraft.value.powerMode==='digits'?num('底数位数',configDraft.value.base,n=>configDraft.value.base=clamp(n||1,1,4),1,4):<>{num('底数最小值',configDraft.value.baseMin,n=>configDraft.value.baseMin=n)}{num('底数最大值',configDraft.value.baseMax,n=>configDraft.value.baseMax=n)}</>}<div class="fb-actions">{button('平方',()=>togglePower('square'),configDraft.value.powers.includes('square'))}{button('立方',()=>togglePower('cube'),configDraft.value.powers.includes('cube'))}</div></>}<div class="fb-actions">{button('取消',()=>{modal.value='';notice.value=''})}{button('确定',confirmCustom,true)}</div></>:modal.value==='export'?<><h3>导出题目</h3><p>{!kind.value?'请先选择题型':kind.value.startsWith('custom-')?'自定义题型不支持导出':'原产品练习图片含参考答案，最多 75 题。此合成原型不生成文件。'}</p>{button('关闭',()=>modal.value='')}</>:<><h3>退出本组练习？</h3><p>中途退出不保存本次练习。</p><div class="fb-actions">{button('继续练习',()=>modal.value='')}{button('退出',()=>{stop();phase.value='setup';modal.value='';results.value=[]})}</div></>}</section></div>
 return()=>frame(props.screen,<>{notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}{phase.value==='setup'?setup():phase.value==='practice'?practice():phase.value==='result'?result():histories()}{dialog()}</>,<span class="fb-label" data-drill-state={phase.value}>合成速算 · 不写真实记录</span>)
}})