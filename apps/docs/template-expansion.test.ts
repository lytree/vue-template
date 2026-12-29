import { describe,it,expect,vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { pages, links } from './catalog'
import { WorkbenchView } from '../../templates/saas/workbench'
import { CollectionPage, MembersPage, NotificationPage, OfflinePage, JobsPage } from '../../templates/extra-pages'
import { mobileFunctions, mobileHref, nativeGuidance } from '../../templates/native-components/mobile-catalog'
const modules=import.meta.glob('../../templates/*/*.tsx')
describe('expanded template catalog',()=>{
 it('registers every template, removes product state navigation, and has only unique valid entries',()=>{
  expect(pages).toHaveLength(28);expect(new Set(pages.map(x=>x.id)).size).toBe(pages.length)
  expect(pages.every(x=>modules['../../templates/'+x.id+'.tsx'])).toBe(true)
  expect('patterns' in links).toBe(false)
 })
 it('documents mobile functions as unique pages with platform guidance',()=>{
  expect(mobileFunctions.length).toBeGreaterThan(65);expect(new Set(mobileFunctions.map(mobileHref)).size).toBe(mobileFunctions.length)
  expect(mobileFunctions.every(x=>x.description&&nativeGuidance[x.kind])).toBe(true)
 })
 it('shows workbench period changes and restores activity after clear',async()=>{
  const navigate=vi.fn(),w=mount(WorkbenchView,{props:{name:'测试',navigate,hrefFor:x=>'/'+x}})
  expect(w.text()).toContain('12,846');await w.findAll('.wb-segments button')[1]!.trigger('click');expect(w.text()).toContain('85,623')
  await w.get('input[type=search]').setValue('没有此记录');expect(w.get('.wb-empty').text()).toContain('没有匹配')
  await w.get('.wb-empty button').trigger('click');expect(w.findAll('.wb-events li')).toHaveLength(5)
  await w.get('.wb-shortcuts a').trigger('click');expect(navigate).toHaveBeenCalledWith('table')
 })
 it('marks all notifications as read without removing them',async()=>{
  const w=mount(NotificationPage);await w.find('.ext-secondary').trigger('click');expect(w.text()).not.toContain('，未读');expect(w.findAll('.ext-row')).toHaveLength(3)
 })
 it('preserves offline record on retry and updates only after simulated connection',async()=>{
  const w=mount(OfflinePage);await w.findAll('.ext-icon')[0]!.trigger('click');expect(w.text()).toContain('保留原文件')
  await w.get('.ext-summary button').trigger('click');await w.findAll('.ext-icon')[0]!.trigger('click');expect(w.text()).toContain('模拟同步完成')
 })
 it('undoes local collection removal',async()=>{
  const w=mount(CollectionPage);await w.get('.ext-icon').trigger('click');expect(w.findAll('.ext-tile')).toHaveLength(2);await w.get('.ext-status button').trigger('click');expect(w.findAll('.ext-tile')).toHaveLength(3)
 })
 it('confirms a member status and pauses a task through explicit actions',async()=>{
  const w=mount(MembersPage);await w.findAll('.ext-row button')[0]!.trigger('click');expect(w.find('.ext-confirm').exists()).toBe(true);await w.get('.ext-primary').trigger('click');expect(w.get('.ext-status').text()).toContain('已停用')
  const j=mount(JobsPage);await j.findAll('.ext-card button')[1]!.trigger('click');expect(j.text()).toContain('已暂停')
 })
})
