import type { MaterialRun } from './material-runs'
import type { WholeQuestion } from './whole-paper-model'
import { wholeMaterialById } from './whole-paper-model'
import { WholeMaterialBlock } from './whole-paper-content'
import './auto-material.css'

/** One only material copy, adjacent contiguous question cards, CSS container chooses layout. */
export function renderMaterialRun(run:MaterialRun<WholeQuestion>,question:(q:WholeQuestion)=>any){
 const material=wholeMaterialById(run.materialId)
 if(!material)return run.questions.map(question)
 const from=run.questions[0]!.number,to=run.questions.at(-1)!.number
 return <section class={['fb-auto-material-run',run.questions.length>1&&'is-shared']} key={run.key} data-material-id={material.id} data-question-from={from} data-question-to={to} aria-label={material.title+' 对应第 '+from+' 至 '+to+' 题'}>
  <aside class="fb-auto-material-panel" aria-label={material.title}>
   <header class="fb-auto-material-caption"><span class="fb-label">共用材料</span><span>{'第 '+from+(from!==to?'–'+to:'')+' 题'}</span></header>
   <div class="fb-auto-material-body" tabindex={0} aria-label={material.title+' 阅读区'}><WholeMaterialBlock material={material}/></div>
  </aside>
  <div class="fb-auto-material-questions">{run.questions.map(question)}</div>
 </section>
}
