import {describe,expect,it} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {AndroidSearchWorkflow,AndroidTrainingDirectory} from './android-study-directory'
import Fenbi from './index'
import {screens} from './catalog'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,label:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===label);expect(b,label).toBeTruthy();await b!.trigger('click')}
const select=async(w:VueWrapper,group:string,label:string)=>{const b=w.get('[role=group][aria-label="'+group+'"]').findAll('button').find(b=>b.text()===label);expect(b,label).toBeTruthy();await b!.trigger('click')}
describe('Fenbi Android question search and training directory',()=>{
 it('search defaults to all selected, filters reset selection, empty cannot start, configuration remains synthetic',async()=>{
  const w=mount(AndroidSearchWorkflow,{props:{screen:screen('Android-24-4')}})
  expect(w.findAll('.fb-asd-hit')).toHaveLength(4);await click(w,'取消全选');expect(w.findAll('button').find(b=>b.text()==='开始考试（0 题）')!.attributes('disabled')).toBeDefined()
  await w.get('[aria-label="题目检索关键词"]').setValue('公共服务');expect(w.findAll('.fb-asd-hit')).toHaveLength(3)
  await select(w,'完整性','缺答案');expect(w.findAll('.fb-asd-hit')).toHaveLength(1)
  await select(w,'难度','易');expect(w.findAll('.fb-asd-hit')).toHaveLength(1)
  await click(w,'开始考试（1 题）');await select(w,'作答方式','练习模式');await click(w,'确认示例');expect(w.get('[role=status]').text()).toContain('仅合成开考设置：1 题，练习模式')
  await select(w,'难度','中');expect(w.text()).toContain('没有符合条件的题目');w.unmount()
 })
 it('training handles account/permission/cache states, never leaks previous workspace and independent contrast switch',async()=>{
  const nav:string[]=[];const w=mount(AndroidTrainingDirectory,{props:{screen:screen('Android-29-9'),navigate:t=>nav.push(t)}})
  await w.findAll('.fb-asd-nav').find(b=>b.text().startsWith('资料分析速记'))!.trigger('click');expect(w.find('[data-workspace-preview]').exists()).toBe(true)
  await w.get('[aria-label="合成服务状态"]').setValue('denied');expect(w.text()).toContain('无访问权限');expect(w.find('[data-workspace-preview]').exists()).toBe(false);expect(w.text()).not.toContain('资料分析速记')
  await w.get('[aria-label="合成服务状态"]').setValue('cache');expect(w.text()).toContain('正在使用本机目录');expect(w.text()).toContain('资料分析速记')
  await w.get('[aria-label="辨析能力可用"]').setValue(false);expect(w.text()).not.toContain('实词对比辨析')
  await w.findAll('.fb-asd-nav').find(b=>b.text().startsWith('速算训练'))!.trigger('click');expect(nav).toEqual(['速算训练']);w.unmount()
 })
 it('the actual gallery stable source IDs route to two different dedicated states',async()=>{
  const w=mount(Fenbi);await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='题目搜索')!.trigger('click');expect(w.find('[data-android-study=search]').exists()).toBe(true)
  await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='训练列表')!.trigger('click');expect(w.find('[data-android-study=training]').exists()).toBe(true);expect(w.find('[data-android-study=search]').exists()).toBe(false);w.unmount()
 })
})
