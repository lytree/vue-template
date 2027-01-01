import {computed,defineComponent,reactive,ref,type PropType} from 'vue'
import type {Screen} from './catalog'
import {button,frame} from './workflows'

const types=['单选','多选','不定项','判断','填空','数值','主观题','配对','排序']
const actions=['分值','题型'] as const
type Action=typeof actions[number]
interface Change { index:number, before:string, revision:number }
interface Batch { action:Action, value:string, changes:Change[], undone:boolean }
export const BatchReview=defineComponent({
 props:{screen:{type:Object as PropType<Screen>,required:true}},
 setup(p){
  const rows=reactive(['单选','填空','主观题'].map((type,i)=>({
   title:['社区服务网点增量','合计增加数量','公共服务建议'][i],
   分值:String([15,20,35][i]),题型:type,selected:true,manual:{分值:i===2,题型:false},revision:0
  })))
  const filter=ref('全部'),action=ref<Action>('分值'),score=ref('10'),kind=ref('主观题')
  const override=ref(false),preview=ref(''),notice=ref(''),history=ref<Batch[]>([])
  const visible=computed(()=>rows.filter(r=>filter.value==='全部'||filter.value===r.题型))
  const selected=computed(()=>rows.filter(r=>r.selected))
  const total=()=>rows.reduce((sum,r)=>sum+Number(r.分值),0)
  const plan=computed(()=>{
   const key=action.value,value=key==='分值'?score.value:kind.value
   const changes:Change[]=[],skipped:number[]=[]
   let sum=total(),invalid=''
   const valid=(v:string)=>v!==''&&Number(v)>=0&&Number(v)<=10000
   if(rows.some(r=>!valid(r.分值))||key==='分值'&&!valid(value))invalid='分值须在 0–10000 之间'
   rows.forEach((r,index)=>{
    if(!r.selected)return
    if(!override.value&&r.manual[key]){skipped.push(index+1);return}
    if(key==='分值')sum+=Number(value)-Number(r.分值)
    else if(value!==r.题型&&value!=='主观题'&&!(index===1&&value==='数值'))invalid='第 '+(index+1)+' 题缺少该题型的选项或答案，整批不保存'
    changes.push({index,before:r[key],revision:r.revision})
   })
   return {key,value,changes,skipped,sum,invalid,override:override.value}
  })
  const signature=computed(()=>JSON.stringify(plan.value))
  function reset(){preview.value='';notice.value=''}
  function apply(){
   if(preview.value!==signature.value)return
   const {key,value,changes,skipped}=plan.value
   changes.forEach(c=>{const r=rows[c.index];r[key]=value;r.revision++})
   history.value.unshift({action:key,value,changes,undone:false})
   reset();override.value=false
   notice.value='已批量更新 '+changes.length+' 题，跳过 '+skipped.length+' 题，合计 '+total()+' 分'
  }
  function undo(batch:Batch){
   let count=0
   for(const c of batch.changes){
    const r=rows[c.index]
    if(r.revision!==c.revision+1)continue
    r[batch.action]=c.before;r.revision++;count++
   }
   batch.undone=true;reset();override.value=false
   notice.value='已撤销 '+count+' 题，保留后来修改 '+(batch.changes.length-count)+' 题，合计 '+total()+' 分'
  }
  return ()=>frame(p.screen,<div class="fb-learning-sync" onInput={reset}>
   <section class="fb-sync-panel"><h3>题目校对 · 合计 {total()} 分</h3>
    <label>筛选题型<select value={filter.value} onChange={e=>filter.value=e.target.value}>{['全部',...types].map(t=><option>{t}</option>)}</select></label>
    <label><input type="checkbox" checked={!!visible.value.length&&visible.value.every(r=>r.selected)} onChange={e=>visible.value.forEach(r=>r.selected=e.target.checked)}/>全选当前筛选 · 已选 {selected.value.length} 题</label>
    {rows.map((r,i)=>visible.value.includes(r)&&<div class="fb-row" key={i}>
     <label><input type="checkbox" checked={r.selected} onChange={e=>r.selected=e.target.checked}/>{i+1}. {r.title} · {r.题型}</label>
     <label>{r.manual.分值?'单题设置':'分值'}<input type="number" min="0" max="10000" step="0.5" class="fb-input" aria-label={'第 '+(i+1)+' 题分值'} value={r.分值} onInput={e=>{r.分值=e.target.value;r.manual.分值=true;r.revision++}}/></label>
    </div>)}
    {!visible.value.length&&<p>当前筛选无题目，其他题目的选择已保留。</p>}
   </section>
   <section class="fb-sync-panel"><h3>批量设置题目</h3>
    <label>批量操作<select value={action.value} onChange={e=>action.value=e.target.value as Action}>{actions.map(a=><option value={a}>统一设置{a}</option>)}</select></label>
    {action.value==='分值'?<label>分值（0–10000）<input class="fb-input" type="number" min="0" max="10000" step="0.5" value={score.value} onInput={e=>score.value=e.target.value}/></label>:
     <label>题型<select value={kind.value} onChange={e=>kind.value=e.target.value}>{types.map(t=><option>{t}</option>)}</select></label>}
    <label><input type="checkbox" checked={override.value} onChange={e=>override.value=e.target.checked}/>本次主动覆盖单题设置（下一批自动恢复保护）</label>
    {plan.value.invalid?<p role="alert">{plan.value.invalid}</p>:preview.value===signature.value&&<p>预计更新 {plan.value.changes.length} 题 · 跳过 {plan.value.skipped.length} 题{plan.value.skipped.length?'（第 '+plan.value.skipped.join('、')+' 题）':''} · 预计总分 {plan.value.sum}</p>}
    <div class="fb-actions">{button('预览批量修改',()=>{notice.value='';preview.value=signature.value},false,!selected.value.length||!!plan.value.invalid)}
     {button('应用到已选 '+selected.value.length+' 题',apply,true,preview.value!==signature.value||!plan.value.changes.length||!!plan.value.invalid)}</div>
    <p role="status">{notice.value}</p>
    {history.value.map((b,i)=><div class="fb-row">第 {history.value.length-i} 批 · 统一{b.action} {b.value}{button(b.undone?'已撤销':'撤销本批（保留后来修改）',()=>undo(b),false,b.undone)}</div>)}
   </section>
  </div>)
 }
})
