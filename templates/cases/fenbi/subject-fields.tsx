import {defineComponent,ref,type PropType} from 'vue'
import {button} from './workflows'
import GridPaper,{normalizeGridCols} from './grid-paper'
import {acceptsLongTextEdit,longTextHint,longTextProgress,longTextStatus,longTextWarning,wordTemplateFor,type LongTextRules,type PaperTextConfig} from './writing-rules'

const kinds:Record<string,string>={general:'通用',summary:'归纳概括',analysis:'综合分析',countermeasure:'提出对策',application:'应用文',essay:'作文',translation:'翻译',appreciation:'赏析',calculation:'计算',proof:'证明'}
const tasks=[['summary','analysis','countermeasure','essay','application'],['appreciation','analysis','appreciation','general','essay'],['calculation','proof'],['general','general','general','translation','essay']]
export const englishAttrs={lang:'en',autocapitalize:'off',autocorrect:'off',spellcheck:false} as const
export const paperDefaults=(id:number)=>({countUnit:id===3?'words':'chars',charCount:'including_punctuation',hardMax:false,calculator:id===2,scratch:true,layout:'自动'})
export function promptDefaults(id:number,index:number){
 const taskKind=tasks[id][index]||'general'
 const spec={taskKind,minChars:0,maxChars:0,recommendedChars:0,gridPaper:taskKind==='essay'&&id!==3,gridCols:20,
  countUnit:'',charCount:'',hardMax:'',caseSensitive:false,ignorePunctuation:true,unit:'cm',required:false,
  rubric:[] as {text:string,score:number}[]}
 applyTemplate(spec,id)
 return spec
}
type Spec=ReturnType<typeof promptDefaults>
function applyTemplate(spec:Spec,id:number){
 const t=wordTemplateFor(spec.taskKind,id===3?'英语':'')
 spec.minChars=t.minChars||0;spec.maxChars=t.maxChars||0;spec.recommendedChars=t.recommendedChars||0
 if(t.countUnit)spec.countUnit=t.countUnit
}
export function resolveRules(spec:Spec,paper:PaperTextConfig,id:number):LongTextRules{
 const countUnit=spec.countUnit||paper.countUnit
 return {...spec,countUnit,gridCols:normalizeGridCols(spec.gridCols),gridPaper:spec.gridPaper&&countUnit==='chars',charCount:spec.charCount||paper.charCount,
  hardMax:spec.hardMax?spec.hardMax==='true':paper.hardMax,mathTask:id===2,languageTask:id!==2}
}
const dimensions:Record<string,string[]>={
 summary:['要点 1','要点 2','要点 3','要点 4','要点 5'],analysis:['核心观点','材料依据','逻辑分析','结论表达'],
 countermeasure:['问题定位','对应措施','可行性','表达与条理'],application:['文种与格式','内容要点','针对性与可行性','语言表达'],
 essay:['立意与观点','论证与材料','结构与逻辑','语言与规范'],translation:['原意完整','关键语义','语言准确'],
 appreciation:['理解与观点','文本证据','表达分析'],calculation:['思路与公式','计算过程','结果及单位'],proof:['条件与依据','推导完整','结论']
}
const units={chars:'按字',words:'按英文词'},punctuation={including_punctuation:'含标点',excluding_punctuation:'不含标点'}
const choice=(title:string,value:string,options:Record<string,string>,change:(v:string)=>void,inherit=false)=>
 <label>{title}<select aria-label={title} value={value} onChange={e=>change(e.target.value)}>{inherit&&<option value="">继承试卷</option>}
 {Object.entries(options).map(([key,label])=><option value={key}>{label}</option>)}</select></label>
const check=(label:string,on:boolean,toggle:()=>void)=><label class="ss-check"><input type="checkbox" checked={on} onChange={toggle}/>{label}</label>
const number=(label:string,value:number,change:(v:number)=>void,min=0,max?:number)=><label>{label}<input type="number" min={min} max={max} aria-label={label} value={value||''} onInput={e=>change(Number(e.target.value))}/></label>
export function paperFields(paper:ReturnType<typeof paperDefaults>){
 return <div class="ss-fields">
  {choice('卷级计数单位',paper.countUnit,units,v=>paper.countUnit=v)}
  {choice('卷级字数口径',paper.charCount,punctuation,v=>paper.charCount=v)}
  {choice('材料布局',paper.layout,{'自动':'自动','分屏':'答题页就地分屏','内联':'随题内联','弹出':'弹出材料'},v=>paper.layout=v)}
  {check('字数上限硬限制',paper.hardMax,()=>paper.hardMax=!paper.hardMax)}
  {check('允许计算器',paper.calculator,()=>paper.calculator=!paper.calculator)}
  {check('允许草稿纸',paper.scratch,()=>paper.scratch=!paper.scratch)}
 </div>
}
export function invalidSpec(s:Spec){
 const limits=[s.minChars,s.maxChars,s.recommendedChars]
 return (s.required&&!s.unit)||limits.some(v=>v<0||!Number.isInteger(v))||!!s.maxChars&&s.minChars>s.maxChars||
  s.gridPaper&&(!Number.isInteger(s.gridCols)||s.gridCols<10||s.gridCols>40)||s.rubric.some(r=>!r.text.trim()||r.score<=0)
}
export function PromptFields({spec:s,id,blank,numeric}:{spec:Spec,id:number,blank?:boolean,numeric?:boolean}){
 if(numeric)return <div class="ss-fields"><label>标准单位<input value={s.unit} onInput={e=>s.unit=e.target.value.trim()}/></label>
  {check('必须带单位',s.required,()=>s.required=!s.required)}{s.required&&!s.unit&&<p role="alert">请填写标准单位。</p>}</div>
 if(blank)return <div class="ss-fields">{check('区分大小写',s.caseSensitive,()=>s.caseSensitive=!s.caseSensitive)}
  {check('忽略标点',s.ignorePunctuation,()=>s.ignorePunctuation=!s.ignorePunctuation)}</div>
 return <div class="ss-prompt">
  <div class="ss-fields">
   {choice('任务类型',s.taskKind,kinds,v=>s.taskKind=v)}
   {number('最少字数',s.minChars,v=>s.minChars=v)}{number('最多字数',s.maxChars,v=>s.maxChars=v)}{number('建议字数',s.recommendedChars,v=>s.recommendedChars=v)}
   {choice('计数单位',s.countUnit,units,v=>s.countUnit=v,true)}
   {choice('字数口径',s.charCount,punctuation,v=>s.charCount=v,true)}
   {choice('字数上限',s.hardMax,{false:'仅提醒',true:'阻止超限输入'},v=>s.hardMax=v,true)}
   {check('使用作文格纸',s.gridPaper,()=>s.gridPaper=!s.gridPaper)}
   {s.gridPaper&&number('每行格数',s.gridCols,v=>s.gridCols=v,10,40)}
   {button('套用示例字数',()=>applyTemplate(s,id))}
  </div>
  <div class="ss-row"><b>人工评分</b>{button('生成评分维度',()=>{
   const labels=dimensions[s.taskKind]||['关键要点','推理或步骤','表达与结论']
   const share=Math.floor(2000/labels.length)
   s.rubric=labels.map((text,i)=>({text,score:(i===labels.length-1?2000-i*share:share)/100}))
  },false,!!s.rubric.length)}{button('添加维度',()=>s.rubric.push({text:'',score:1}))}</div>
  {s.rubric.map((r,i)=><div class="ss-row"><label>维度 {i+1}<input value={r.text} onInput={e=>r.text=e.target.value}/></label>
   {number('分值',r.score,v=>r.score=v)}{button('移除维度',()=>s.rubric.splice(i,1))}</div>)}
  {invalidSpec(s)&&<p role="alert">检查字数范围、每行格数（10–40）和评分维度。</p>}
 </div>
}
export const WritingArea=defineComponent({
 props:{rules:{type:Object as PropType<LongTextRules>,required:true},entries:{type:Array as PropType<string[]>,required:true},english:Boolean,writing:Boolean},
 emits:['change'],
 setup(p,{emit}){
  const rejected=ref(false)
  return ()=>{
   const r=p.rules,status=longTextStatus(r,p.entries.join('\n')),warning=longTextWarning(r,status)
   const notice=rejected.value&&r.hardMax?'已达上限，本次输入未写入，请先精简。':warning||''
   const update=(i:number,value:string,el:HTMLTextAreaElement)=>{
    const next=p.entries.slice();next[i]=value
    rejected.value=!acceptsLongTextEdit(p.entries.join('\n'),next.join('\n'),r)
    if(rejected.value){el.value=p.entries[i];return}
    emit('change',next)
   }
   return <div class="ss-writing"><p>{longTextHint(r)}</p>
    {p.entries.map((value,i)=>{
     const label=r.mathTask?'步骤 '+(i+1)+' · 文字或公式':'正式作答'
     const attrs=p.english?englishAttrs:{},rows=p.writing?12:4
     const input=(e:Event)=>{const el=e.target as HTMLTextAreaElement;update(i,el.value,el)}
     return <div key={i}>{r.gridPaper?<GridPaper modelValue={value} cols={r.gridCols} inputAttrs={attrs} onInput={(v,el)=>update(i,v,el)}/>:
      <label>{label}<textarea rows={rows} value={value} {...attrs} placeholder={p.english?'请填写英文答案，交卷后待人工评分。':r.mathTask?'在此输入解答或证明步骤':'在此输入作答内容'}
       onInput={e=>{if(!(e as InputEvent).isComposing)input(e)}} onCompositionend={input}/></label>}
      {r.mathTask&&<output>公式预览 · {value.replace(/\^(\d+)/g,(_,digits:string)=>Array.from(digits,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')).replaceAll('*','×')}</output>}</div>
    })}
    <div class="ss-progress" role="status"><b>{longTextProgress(r,status)}</b>
     {r.maxChars>0&&<progress value={status.count} max={r.maxChars} aria-label="作答长度"/>}
     <span>{notice}</span></div>
   </div>
  }
 }
})
