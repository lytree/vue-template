import {describe,expect,it} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {AndroidWorkspaceWorkflow,AndroidWordWorkflow} from './android-recite-library'
import Fenbi from './index'
import {screens} from './catalog'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,label:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===label);expect(b,label).toBeTruthy();await b!.trigger('click')}
const pick=async(w:VueWrapper,group:string,label:string)=>{const b=w.get('[role=group][aria-label="'+group+'"]').findAll('button').find(b=>b.text()===label);expect(b,label).toBeTruthy();await b!.trigger('click')}
describe('Android native recite and word library source-specific views',()=>{
 it('workspace filters use tag intersection, canceled drafts do not change list, reading updates marks and scope',async()=>{
  const w=mount(AndroidWorkspaceWorkflow,{props:{screen:screen('Android-28-8'),navigate:()=>{}}})
  await w.findAll('.fb-arl-row').find(b=>b.text().startsWith('资料分析速记'))!.trigger('click')
  await click(w,'筛选条目');await pick(w,'标签','基础');await pick(w,'标签','重点');expect(w.get('[role=dialog]').text()).toContain('匹配 1 条');await click(w,'取消');expect(w.get('[data-workspace-mode=list]').text()).toContain('3 / 3')
  await click(w,'筛选条目');await pick(w,'标签','基础');await pick(w,'标签','重点');await click(w,'完成');expect(w.get('[data-workspace-mode=list]').text()).toContain('1 / 3')
  await w.findAll('.fb-arl-row').find(b=>b.text().startsWith('增长率'))!.trigger('click');expect(w.find('[data-entry-answer]').exists()).toBe(false);await click(w,'查看答案');expect(w.get('[data-entry-answer]').text()).toContain('基期量');await pick(w,'学习标记','收藏');expect(w.findAll('button').find(b=>b.text()==='下一条')!.attributes('disabled')).toBeDefined()
  await click(w,'返回条目列表');expect(w.get('[data-workspace-mode=list]').text()).toContain('已读');await click(w,'返回总目录');expect(w.get('[data-workspace-mode=catalog]').text()).toContain('已读 2 / 3');await click(w,'归档列表');expect(w.text()).toContain('已归档合成工作集');w.unmount()
 })
 it('local words tag OR, switching category clears prior tags, guarded replacement and cloud read-only',async()=>{
  const w=mount(AndroidWordWorkflow,{props:{screen:screen('Android-30-10')}})
  await click(w,'标签');await pick(w,'当前分类标签','褒义');await pick(w,'当前分类标签','基础');await click(w,'确定');expect(w.text()).toContain('共 3 条')
  await pick(w,'分类','实词');expect(w.text()).toContain('共 2 条');expect(w.findAll('button').some(b=>b.text().includes('标签（'))).toBe(false)
  await click(w,'导入词库');await w.get('[aria-label="覆盖全部词库"]').setValue(true);await w.get('[aria-label="导入 周密"]').setValue(false);await click(w,'导入选中');expect(w.get('[role=dialog]').text()).toContain('本次勾选 1 条');await click(w,'取消');await click(w,'导入选中');await click(w,'确认覆盖');expect(w.text()).toContain('共 1 条');expect(w.text()).toContain('融会贯通')
  await pick(w,'词库来源','云端只读');expect(w.text()).toContain('共 2 条');expect(w.findAll('button').some(b=>b.text()==='导入词库'||b.text()==='多选删除')).toBe(false)
  await pick(w,'词库来源','本机词库');expect(w.text()).toContain('共 1 条');w.unmount()
 })
 it('stable catalogue IDs produce distinct dedicated gallery states',async()=>{
  const w=mount(Fenbi);await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='背诵工作集')!.trigger('click');expect(w.find('[data-android-recite=workspace]').exists()).toBe(true)
  await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='词库')!.trigger('click');expect(w.find('[data-android-recite=words]').exists()).toBe(true);expect(w.find('[data-android-recite=workspace]').exists()).toBe(false);w.unmount()
 })
})
