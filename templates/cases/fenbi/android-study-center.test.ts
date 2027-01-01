import {describe,it,expect} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {AndroidStudyCenter,AndroidStudyExport} from './android-study-center'
import Fenbi from './index'
import {screens} from './catalog'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const btn=(w:VueWrapper,t:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===t);expect(b,t).toBeTruthy();return b!}
const click=async(w:VueWrapper,t:string)=>btn(w,t).trigger('click')
describe('Fenbi Android study center and export',()=>{
 it('today scores exclude prior record; pending spans days, weak count honors partial, export entry capability-gated',async()=>{
  const nav:string[]=[];const w=mount(AndroidStudyCenter,{props:{screen:screen('Android-20-0'),partial:false,navigate:v=>nav.push(v),reviewSettings:()=>{}}})
  expect(w.get('[data-study-center-view=overview]').text()).toContain('80%')
  await click(w,'成绩');expect(w.get('[data-study-center-view=records]').text()).not.toContain('昨日合成')
  await click(w,'待评 2');expect(w.get('[data-study-center-view=pending]').text()).toContain('昨日合成主观卷')
  await click(w,'复习');await click(w,'薄弱 1');expect(w.text()).toContain('开始薄弱重练（1）');expect(w.text()).not.toContain('言语理解 · 词义辨析')
  await w.setProps({partial:true});expect(w.text()).toContain('薄弱 2');await click(w,'错题导出');expect(nav).toEqual(['学习导出']);await w.get('[aria-label="合成导出能力"]').setValue(false);expect(w.findAll('button').some(b=>b.text()==='错题导出')).toBe(false);w.unmount()
 })
 it('export requires preflight and explicit fallback, invalid refs block, cancellation and PDF mock stay isolated',async()=>{
  const w=mount(AndroidStudyExport,{props:{screen:screen('Android-32-12')}})
  expect(btn(w,'生成 PDF').attributes('disabled')).toBeDefined()
  await w.get('[aria-label="选择 判断推理原卷第 12 题"]').setValue(true);await click(w,'预检选材');expect(w.text()).toContain('缺少历史题目快照')
  await click(w,'确认当前版本作为缺失快照备选');await click(w,'确认');await click(w,'预检选材');expect(w.text()).toContain('预检通过，共 1 项')
  await w.get('[aria-label="选择 已不可用的合成题次"]').setValue(true);await click(w,'预检选材');expect(btn(w,'生成 PDF').attributes('disabled')).toBeDefined();await w.get('[aria-label="选择 已不可用的合成题次"]').setValue(false)
  await click(w,'预检选材');await click(w,'生成 PDF');await click(w,'取消作业');await click(w,'保留');expect(w.text()).toContain('等待排版');await click(w,'刷新作业');await click(w,'刷新作业');await click(w,'预览 PDF');expect(w.get('[data-android-export=preview]').text()).toContain('答题留空区（无答案）');await click(w,'返回作业');await click(w,'重新选材')
  await w.get('[aria-label="合成导出服务能力"]').setValue('limited');expect(btn(w,'A4 对折默写纸（不可用）').attributes('disabled')).toBeDefined();w.unmount()
 })
 it('gallery routes two dedicated Android views',async()=>{
  const w=mount(Fenbi);await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='学习中心')!.trigger('click');expect(w.find('[data-candidate=android-study-center]').exists()).toBe(true);await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='学习导出')!.trigger('click');expect(w.find('[data-candidate=android-study-export]').exists()).toBe(true);w.unmount()
 })
})
