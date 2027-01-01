import {describe,it,expect} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {screens} from './catalog'
import {StudySetupWorkflow,StudyExportWorkflow,checkPace} from './study-setup-export'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,label:string)=>{const b=w.findAll('button').find(b=>b.text()===label);expect(b,label).toBeTruthy();await b!.trigger('click')}
describe('actual study setup and export design states',()=>{
 it('default practice, count guard, exam and recite semantics',async()=>{
  const w=mount(StudySetupWorkflow,{props:{screen:screen('Web-49-3')}})
  expect((w.get('[aria-label="模板"]').element as HTMLSelectElement).value).toBe('paper_practice')
  expect(w.find('[aria-label="判题方式"]').exists()).toBe(true)
  await w.get('[aria-label="题量"]').setValue('custom')
  await w.get('[aria-label="实际开考题量"]').setValue(16)
  await click(w,'开始练习');expect(w.get('[role=alert]').text()).toContain('15')
  await w.get('[aria-label="实际开考题量"]').setValue(5)
  await w.get('[aria-label="模板"]').setValue('paper_exam')
  expect(w.find('[aria-label="判题方式"]').exists()).toBe(false)
  expect(w.text()).toContain('考试交卷前不能查看答案')
  await click(w,'模块控时设置')
  expect(w.get('[data-setup-state]').attributes('data-setup-state')).toBe('pace')
  await w.get('[aria-label="模块 1 题号范围"]').setValue('1-4')
  await click(w,'开始控时考试');expect(w.get('[role=alert]').text()).toContain('覆盖全部')
  await w.get('[aria-label="模块 1 题号范围"]').setValue('1-5')
  await click(w,'开始控时考试');expect(w.get('[data-setup-state]').attributes('data-setup-state')).toBe('summary')
  await click(w,'重新配置');await w.get('[aria-label="模板"]').setValue('recite')
  expect(w.text()).toContain('不写成绩或复习记录')
  await click(w,'开始背题');expect(w.get('[data-setup-state]').attributes('data-setup-state')).toBe('summary')
  w.unmount()
 })
 it('pace rejects overlaps, malformed ranges, and wrong budget',()=>{
  const row={id:1,name:'一',range:'1-3',seconds:60};expect(checkPace([row,{id:2,name:'二',range:'3-5',seconds:60}],5,120)).toContain('重复')
  expect(checkPace([{...row,range:'1.2'}],3,60)).toContain('格式')
  expect(checkPace([row],3,61)).toContain('预算合计')
  expect(checkPace([row,{id:2,name:'二',range:'4-5',seconds:60}],5,120)).toBe('')
 })
 it('export missing snapshot blocks generation, frozen selection and pagination; cancel and folded cross-group order',async()=>{
  const w=mount(StudyExportWorkflow,{props:{screen:screen('Web-64-18')}})
  await click(w,'预检选材');expect(w.get('[data-export-state]').attributes('data-export-state')).toBe('failed')
  expect(w.text()).toContain('整份不生成');expect(w.findAll('button').some(b=>b.text()==='生成 PDF')).toBe(false)
  await w.findAll('input[type=checkbox]')[2]!.setValue(false)
  await click(w,'预检选材');await click(w,'生成 PDF');expect(w.get('[data-export-state]').attributes('data-export-state')).toBe('queued')
  await click(w,'取消作业');expect(w.get('[data-export-state]').attributes('data-export-state')).toBe('cancelled')
  await click(w,'重新选择/生成');await click(w,'预检选材');await click(w,'生成 PDF');await click(w,'刷新状态');await click(w,'刷新状态');expect(w.get('[data-export-state]').attributes('data-export-state')).toBe('ready')
  expect(w.get('.fb-export-sample').text()).toContain('不显示答案');await click(w,'下一页');expect(w.get('.fb-export-sample').text()).toContain('言语理解')
  await click(w,'重新选择/生成');await w.get('[aria-label="模板"]').setValue('fold');await w.findAll('input[type=checkbox]')[0]!.setValue(true);await w.get('[aria-label="词组"]').setValue('system');await w.findAll('input[type=checkbox]')[1]!.setValue(true)
  await w.findAll('button').filter(b=>b.text()==='上移')[1]!.trigger('click');await click(w,'预检选材');await click(w,'生成 PDF');await click(w,'刷新状态');await click(w,'刷新状态');expect(w.get('.fb-fold-sample').text()).toContain('体系');await click(w,'下一页');expect(w.get('.fb-fold-sample').text()).toContain('精确')
  w.unmount()
 })
})
