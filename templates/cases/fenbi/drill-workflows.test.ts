import {describe,it,expect} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {screens} from './catalog'
import {CalculationWorkflow,demoCalcQuestion,demoCalcJudge} from './calculation-workflow'
import {ContrastWorkflow} from './contrast-workflow'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const btn=(w:VueWrapper,label:string)=>w.findAll('button').find(b=>b.text()===label)!
const click=async(w:VueWrapper,label:string)=>{const b=btn(w,label);expect(b, label).toBeTruthy();await b.trigger('click')}
describe('distinct drill reference states',()=>{
 it('speed setup and whole-group submission distinguish skipped answers',async()=>{
  const w=mount(CalculationWorkflow,{props:{screen:screen('Web-59-13')}})
  expect(w.get('[data-drill-state]').attributes('data-drill-state')).toBe('setup')
  expect(w.findAll('.fb-calc-kinds button')).toHaveLength(19)
  await w.findAll('.fb-calc-kinds button')[0]!.trigger('click')
  const count=w.findAll('button').find(b=>b.text().includes('快速 10'))!
  await count.trigger('click')
  await w.get('[role=dialog]').findAll('button')[2]!.trigger('click')
  await w.get('input[type=number]').setValue('5')
  await w.get('[role=dialog]').findAll('button').at(-1)!.trigger('click')
  await click(w,'开始练习')
  expect(w.get('[data-drill-state]').attributes('data-drill-state')).toBe('practice')
  const correct=String(demoCalcQuestion('two-digit-add-sub',0).value)
  for(const digit of correct)await click(w,digit)
  await click(w,'确定')
  expect(w.find('.fb-drill-results').exists()).toBe(false)
  for(let i=0;i<4;i++)await click(w,'跳过')
  expect(w.get('[data-drill-state]').attributes('data-drill-state')).toBe('result')
  expect(w.get('.fb-drill-results').findAll('.fb-listrow')).toHaveLength(5)
  expect(w.text()).toContain('正确 1')
  expect(w.text()).toContain('未作答 4')
  await click(w,'返回设置')
  expect(w.get('[data-drill-state]').attributes('data-drill-state')).toBe('setup')
  w.unmount()
 })
 it('arithmetic uses explicit blank and numeric tolerance semantics',()=>{
  const q=demoCalcQuestion('two-digit-add-sub',0)
  expect(demoCalcJudge('',q)).toBe(false)
  expect(demoCalcJudge(String(q.value),q)).toBe(true)
  const p=demoCalcQuestion('three-by-four-div',0)
  expect(p.percent).toBe(true)
  expect(demoCalcJudge(String(Math.round(p.value*1000)/10),p)).toBe(true)
  const est=demoCalcQuestion('multiply-estimate',0)
  expect(demoCalcJudge(String(est.value*1.02),est)).toBe(true)
 })
 it('contrast catalog distinguishes confirmed-choice and self-only group, with explicit learning records',async()=>{
  const w=mount(ContrastWorkflow,{props:{screen:screen('Web-61-15')}})
  expect(w.get('[data-contrast-state]').attributes('data-contrast-state')).toBe('catalog')
  expect(w.findAll('.fb-contrast-cards > article')).toHaveLength(2)
  await w.findAll('.fb-contrast-cards > article')[1]!.find('button').trigger('click')
  expect(w.get('[data-contrast-state]').attributes('data-contrast-state')).toBe('compare')
  expect(w.findAll('.fb-contrast-definition')).toHaveLength(2)
  expect(btn(w,'选词练习')).toBeUndefined()
  await w.findAll('button').find(b=>b.text().startsWith('返回'))!.trigger('click')
  await w.findAll('.fb-contrast-cards > article')[0]!.find('button').trigger('click')
  expect(btn(w,'选词练习')).toBeTruthy()
  await click(w,'揭示自评')
  await w.get('.fb-contrast-question').findAll('button')[0]!.trigger('click')
  await w.get('.fb-contrast-question').findAll('button')[0]!.trigger('click')
  await w.get('.fb-contrast-question').findAll('button').at(-1)!.trigger('click')
  await w.get('.fb-contrast-question').findAll('button').at(-1)!.trigger('click')
  await w.findAll('button').find(b=>b.text().includes('提交'))!.trigger('click')
  expect(w.get('[data-contrast-state]').attributes('data-contrast-state')).toBe('history')
  expect(w.text()).toContain('完成 1')
  await w.get('article.fb-card').get('button').trigger('click')
  expect(w.get('[data-contrast-state]').attributes('data-contrast-state')).toBe('detail')
  expect(w.findAll('.fb-contrast-record')).toHaveLength(1)
  w.unmount()
 })
})
