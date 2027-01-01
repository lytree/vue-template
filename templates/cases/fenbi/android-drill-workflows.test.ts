import {describe,expect,it} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {CalculationWorkflow} from './calculation-workflow'
import {AndroidContrastWorkflow} from './android-contrast-workflow'
import Fenbi from './index'
import {screens} from './catalog'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const btn=(w:VueWrapper,label:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===label);expect(b,label).toBeTruthy();return b!}
const click=async(w:VueWrapper,label:string)=>btn(w,label).trigger('click')
describe('Android dedicated drill and contrast designs',()=>{
 it('Android calculation has default type, three-column variant, numeric confirmation guard and length limit, skip independent',async()=>{
  const w=mount(CalculationWorkflow,{props:{screen:screen('Android-25-5')}})
  expect(w.find('[data-calc-platform=android]').exists()).toBe(true);expect(btn(w,'两位数加减').attributes('aria-pressed')).toBe('true')
  await w.get('[aria-label="触控笔模式"]').setValue(true);await click(w,'开始练习');expect(btn(w,'确定').attributes('disabled')).toBeDefined()
  await click(w,'±');expect(btn(w,'确定').attributes('disabled')).toBeDefined();await click(w,'清空');for(let i=0;i<13;i++)await click(w,'1');expect(w.get('[aria-label="当前输入"]').text()).toHaveLength(12)
  expect(btn(w,'确定').attributes('disabled')).toBeUndefined();await click(w,'确定');expect(w.text()).toContain('第 2 / 10 题');expect(btn(w,'确定').attributes('disabled')).toBeDefined()
  await click(w,'跳过');expect(w.text()).toContain('第 3 / 10 题');w.unmount()
 })
 it('Android contrast separates self and confirmed choice, browse/skip do not count, save freezes and gate hides directory',async()=>{
  const w=mount(AndroidContrastWorkflow,{props:{screen:screen('Android-27-7')}})
  await w.findAll('.fb-ac-row')[0]!.trigger('click');expect(w.find('[data-android-contrast=overview]').exists()).toBe(true);expect(w.text()).not.toContain('混合练习')
  await click(w,'遮挡自评');await click(w,'换下一词（不计次）');expect(w.text()).toContain('遮挡学习 2/2');expect(w.get('.fb-ac-footer').text()).toContain('本次 0 次')
  await click(w,'揭示释义');await click(w,'已掌握');expect(w.get('.fb-ac-footer').text()).toContain('本次 1 次');await click(w,'返回对照')
  await click(w,'确认选词 · 2 题');await click(w,'跳过（不计完成）');expect(w.get('.fb-ac-footer').text()).toContain('本次 1 次');await click(w,'下一题');await click(w,'精确');expect(w.text()).toContain('回答错误')
  await click(w,'完成练习');await click(w,'学习记录 / 易混历史');expect(w.text()).toContain('完成 2 次');await click(w,'查看历史快照');expect(w.text()).toContain('未作答');expect(w.text()).toContain('你的答案')
  await click(w,'返回历史');await click(w,'返回目录');await w.get('[aria-label="合成辨析能力"]').setValue('disabled');expect(w.find('.fb-ac-row').exists()).toBe(false);await click(w,'学习记录 / 易混历史');expect(w.text()).toContain('完成 2 次');w.unmount()
 })
 it('actual gallery routes Android counterpart while existing Web calculation keeps its own initial state',async()=>{
  const w=mount(Fenbi);await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='速算训练')!.trigger('click');expect(w.find('[data-calc-platform=android]').exists()).toBe(true)
  await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='词语辨析')!.trigger('click');expect(w.find('[data-candidate=android-contrast]').exists()).toBe(true);w.unmount()
  const web=mount(CalculationWorkflow,{props:{screen:screen('Web-59-13')}});expect(web.find('[data-calc-platform=web]').exists()).toBe(true);expect(btn(web,'两位数加减').attributes('aria-pressed')).toBe('false');web.unmount()
 })
})
