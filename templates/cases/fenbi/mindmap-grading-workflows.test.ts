import { describe,expect,it } from 'vitest'
import { mount,type VueWrapper } from '@vue/test-utils'
import Fenbi from './index'
import { screens } from './catalog'
import { AndroidMindMap,WebGradingTaskWorkflow } from './mindmap-grading-workflows'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,t:string)=>{const b=w.findAll('button').find(x=>x.text().trim()===t);expect(b,t).toBeTruthy();await b!.trigger('click')}
describe('Android mind map and Web grading job source states',()=>{
 it('workspace graph selection retains detail, outline branch collapses only on second selection and can be reopened',async()=>{
  const w=mount(AndroidMindMap,{props:{screen:screen('Android-31-11')}});await w.get('[data-map-node="0.0.0"]').trigger('click');expect(w.text()).toContain('结合人口分布');await click(w,'1:1');expect(w.text()).toContain('150%');await click(w,'适应屏幕');expect(w.text()).toContain('100%');await click(w,'大纲');expect(w.get('[data-outline-node="0.0.0"]').attributes('aria-pressed')).toBe('true');await w.get('[data-outline-node="0.0"]').trigger('click');expect(w.find('[data-outline-node="0.0.0"]').exists()).toBe(true);await w.get('[data-outline-node="0.0"]').trigger('click');expect(w.find('[data-outline-node="0.0.0"]').exists()).toBe(false);await click(w,'导图');await w.get('[data-map-node="0.0.0"]').trigger('click');await click(w,'大纲');expect(w.get('[data-outline-node="0.0.0"]').attributes('aria-pressed')).toBe('true');w.unmount()
 })
 it('grading synthetic job cancel keeps running/success, retry only preview, changed gate clears visible records',async()=>{
  const w=mount(WebGradingTaskWorkflow,{props:{screen:screen('Web-74-5')}});expect(w.findAll('[data-job-state=queued]')).toHaveLength(1);await click(w,'取消未开始题目');await click(w,'确认合成取消');expect(w.findAll('[data-job-state=queued]')).toHaveLength(0);expect(w.findAll('[data-job-state=cancelled]')).toHaveLength(2);expect(w.findAll('[data-job-state=running]')).toHaveLength(1);expect(w.findAll('[data-job-state=success]')).toHaveLength(1);await click(w,'重试未成功（预览示意）');await click(w,'返回任务状态');expect(w.get('[role=status]').text()).toContain('不会重试或调用模型');await click(w,'批改全部主观题（状态示意）');expect(w.get('[role=dialog]').text()).toContain('不授权也不发送');await click(w,'结束预览');await w.get('[aria-label="合成评分任务状态"]').setValue('changed');expect(w.find('[data-job-state]').exists()).toBe(false);w.unmount()
 })
 it('gallery enters stable IDs on Android and Web',async()=>{
  const w=mount(Fenbi);await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='思维导图')!.trigger('click');expect(w.find('[data-candidate=android-mind-map]').exists()).toBe(true);await w.findAll('.fb-platforms button').find(b=>b.text().includes('学习 Web'))!.trigger('click');await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='评分任务')!.trigger('click');expect(w.find('[data-candidate=web-grading-tasks]').exists()).toBe(true);w.unmount()
 })
})