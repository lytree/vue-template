import {mount} from '@vue/test-utils'
import {describe,it,expect,vi} from 'vitest'
import {materialRuns} from './material-runs'
import {canAutoSplit} from './material-split-eligibility'
import {fullExamSections} from './full-exam-model'
import {FullExamWorkflow} from './full-exam-workflow'
import {WholePaperWorkflow} from './whole-paper-workflow'
import {MixedWorkflow} from './workflows'
import {screens} from './catalog'

describe('automatic Web shared-material layout',()=>{
 it('groups one explicitly shared contiguous material without duplicate or re-ordered cards',()=>{
  const runs=fullExamSections.flatMap(s=>materialRuns(s.questions))
  expect(runs.flatMap(r=>r.questions.map(q=>q.number))).toEqual(Array.from({length:130},(_,i)=>i+1))
  expect(runs.filter(r=>r.materialId).map(r=>[r.materialId,r.questions.map(q=>q.number)])).toEqual([
   ['data',[111,112,113,114,115]],['essay',[116,117,118]]
  ])
  expect(materialRuns([{id:'1',materialId:'a'},{id:'2'},{id:'3',materialId:'a'}]).map(r=>r.questions.length)).toEqual([1,1,1])
 })
 it('uses mobile structure for insufficient effective height, narrow content and extreme ratios',()=>{
  expect(canAutoSplit(1200,780)).toBe(true)
  expect(canAutoSplit(760,420)).toBe(true)
  expect(canAutoSplit(759,900)).toBe(false)
  expect(canAutoSplit(320,568)).toBe(false)
  expect(canAutoSplit(1600,360)).toBe(false)
  expect(canAutoSplit(2200,650)).toBe(false)
  expect(canAutoSplit(1000,419)).toBe(false)
  expect(canAutoSplit(0,0)).toBe(false)
 })
 it('Web whole exam shows complete grouped material cards and preserves answers on cross-group answer-sheet jumps',async()=>{
  const w=mount(FullExamWorkflow,{props:{active:true,android:false,onBack:vi.fn(),onSample:vi.fn()}})
  expect(w.findAll('[data-exam-question]')).toHaveLength(130)
  expect(w.findAll('[data-material-id="data"]')).toHaveLength(1)
  expect(w.get('[data-material-id="data"]').findAll('[data-exam-question]')).toHaveLength(5)
  expect(w.get('[data-material-id="essay"]').findAll('[data-exam-question]')).toHaveLength(3)
  expect(w.get('[data-exam-question="119"]').element.closest('[data-material-id]')).toBeNull()
  await w.get('[data-exam-question="111"] button.fb-option').trigger('click')
  await w.get('.fb-full-sheet-trigger').trigger('click')
  await w.get('[aria-label^="第 116 题，"]').trigger('click')
  await w.get('.fb-full-sheet-trigger').trigger('click')
  await w.get('[aria-label^="第 111 题，"]').trigger('click')
  expect(w.get('[data-exam-question="111"] button.fb-option').attributes('aria-pressed')).toBe('true')
  w.unmount()
 })
 it('legacy Android remains unchanged; Web sample and learning SplitPane view do not expose a manual material switch',async()=>{
  const android=mount(FullExamWorkflow,{props:{active:true,android:true,onBack:vi.fn(),onSample:vi.fn()}})
  expect(android.find('[data-android-exam-toolbar]').exists()).toBe(true)
  expect(android.find('.fb-auto-material-run').exists()).toBe(false)
  android.unmount()
  const web=screens.find(s=>s.platform==='学习 Web / 桌面'&&s.title==='试卷详情')!
  const sample=mount(WholePaperWorkflow,{props:{screen:web}})
  expect(sample.get('[data-material-id="data"]').findAll('[data-whole-question]')).toHaveLength(5)
  expect(sample.find('[aria-label="材料排版"]').exists()).toBe(false)
  sample.unmount()
  const detail=screens.find(s=>s.platform==='学习 Web / 桌面'&&s.source.includes('SplitPane'))!
  const mixed=mount(MixedWorkflow,{props:{screen:detail}})
  expect(mixed.get('[data-material-id="study-shared"]').findAll('[data-study-question]')).toHaveLength(5)
  expect(mixed.find('[aria-label="收起材料"]').exists()).toBe(false)
  await mixed.get('[data-study-question="0"] .fb-option').trigger('click')
  await mixed.get('[aria-label="下一题"]').trigger('click')
  await mixed.get('[aria-label="上一题"]').trigger('click')
  expect(mixed.get('[data-study-question="0"] .fb-option').attributes('aria-pressed')).toBe('true')
  mixed.unmount()
 })
})
