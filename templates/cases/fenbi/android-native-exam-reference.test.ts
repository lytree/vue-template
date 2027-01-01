import { describe,expect,it } from 'vitest'
import { mount,type VueWrapper } from '@vue/test-utils'
import Fenbi from './index'
import { screens } from './catalog'
import { AndroidPrivatePractice } from './android-private-practice'
const click=async(w:VueWrapper,t:string)=>{const b=w.findAll('button').find(x=>x.text().trim()===t);expect(b,t).toBeTruthy();await b!.trigger('click')}
const nav=async(w:VueWrapper,t:string)=>w.findAll('.fb-index .fb-navitem').find(b=>b.text()===t)!.trigger('click')
describe('Android actual ordinary, single, shared-material and private paper design contexts',()=>{
 it('ordinary and single share the same exam component but have explicit material-free fixtures and circle selection',async()=>{
  const w=mount(Fenbi);await nav(w,'普通答题');expect(w.find('[data-candidate=android-native-ordinary]').exists()).toBe(true);expect(w.find('.fb-material').exists()).toBe(false);expect(w.get('.fb-foot').text()).toContain('1 / 5');await w.findAll('.fb-option')[1].trigger('click');expect(w.findAll('.fb-option')[1].get('.fb-abc').classes()).toContain('fb-picked');await w.get('[aria-label="下一题"]').trigger('click');expect(w.get('.fb-abc').classes()).toContain('fb-multi')
  await nav(w,'单选题');expect(w.find('[data-candidate=android-native-single]').exists()).toBe(true);expect(w.get('.fb-foot').text()).toContain('1 / 1');expect(w.find('.fb-material').exists()).toBe(false);expect(w.findAll('.fb-option')).toHaveLength(4);w.unmount()
 })
 it('split material stays mounted when moving question, popup returns unchanged and choice circle only',async()=>{
  const w=mount(Fenbi);await nav(w,'材料左右分屏');expect(w.find('[data-candidate=android-native-split]').exists()).toBe(true);const mat=w.get('.fb-material').element;await w.findAll('.fb-option')[3].trigger('click');expect(w.findAll('.fb-option')[3].get('.fb-abc').classes()).toContain('fb-picked');await w.get('[aria-label="下一题"]').trigger('click');expect(w.get('.fb-question-motion').attributes('data-motion-direction')).toBe('next');await click(w,'弹出材料');expect(w.get('[role=dialog]').text()).toContain('社区服务点');await click(w,'返回卷面');expect(w.get('.fb-material').element).toBe(mat);await w.get('[aria-label="上一题"]').trigger('click');expect(w.findAll('.fb-option')[3].attributes('aria-pressed')).toBe('true');w.unmount()
 })
 it('paper detail selected ordinary flow does not replace prior selected-paper behavior',async()=>{
  const w=mount(Fenbi);await w.get('[aria-label="题型筛选"]').setValue('主观题');await w.get('[aria-label="查看 综合分析 · 专项模拟"]').trigger('click');await click(w,'开始练习');expect(w.get('.fb-head h2').text()).toBe('普通答题');expect(w.find('[data-candidate=android-native-ordinary]').exists()).toBe(false);expect(w.find('[aria-label="主观题答案"]').exists()).toBe(true);w.unmount()
 })
 it('private mixed paper is independent, blocks missing or pending on all subjective questions, no actual access',async()=>{
  const w=mount(AndroidPrivatePractice,{props:{screen:screens.find(s=>s.id==='Android-10-10')!}});expect(w.find('.fb-option').exists()).toBe(false);await w.get('[aria-label="合成纸质答卷中心状态"]').setValue('verified');await click(w,'重新核对中心');await w.findAll('.fb-option')[1].trigger('click');await click(w,'下一题');await click(w,'重新核对中心');await click(w,'交卷');await click(w,'核对并交卷（合成）');expect(w.get('[role=status]').text()).toContain('缺页')
  for(const i of [1,2]){await click(w,'选择合成原稿占位');expect(w.get('[role=dialog]').text()).toContain('没有系统选择器');await click(w,'完成合成选择');await click(w,'确认发送待发页（合成）');await click(w,'确认合成发送');expect(w.text()).toContain('中心已接收 1/1');if(i===1){await click(w,'下一题');await click(w,'重新核对中心')}}
  await click(w,'交卷');await click(w,'核对并交卷（合成）');expect(w.get('[role=status]').text()).toContain('仅冻结合成');await w.get('[aria-label="合成纸质答卷中心状态"]').setValue('changed');expect(w.find('[data-received]').exists()).toBe(false);w.unmount()
  const gallery=mount(Fenbi);await nav(gallery,'混合卷练习');expect(gallery.find('[data-candidate=android-private-paper]').exists()).toBe(true);gallery.unmount()
 })
})