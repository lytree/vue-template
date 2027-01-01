import { describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { reactive } from 'vue'
import { AndroidSettingsWorkflow, createAndroidSettingsDemo } from './android-settings-workflow'
import { screens } from './catalog'
import Fenbi from './index'

const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,label:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===label);expect(b,label).toBeTruthy();await b!.trigger('click')}
describe('Fenbi Android settings source-specific designs',()=>{
 it('gallery routes settings home and both subpages and preserves changes on return',async()=>{
  const w=mount(Fenbi)
  await w.findAll('.fb-index .fb-navitem').find(b=>b.text()==='设置')!.trigger('click')
  expect(w.find('[data-android-settings=home]').exists()).toBe(true)
  await w.findAll('.fb-as-row').find(b=>b.text().startsWith('外观与阅读'))!.trigger('click')
  expect(w.find('[data-android-settings=appearance]').exists()).toBe(true)
  await w.find('.fb-as-row').trigger('click');await click(w,'小');await click(w,'返回设置')
  expect(w.get('[data-android-settings=home]').text()).toContain('字号 小')
  await w.findAll('.fb-as-row').find(b=>b.text().startsWith('复习偏好'))!.trigger('click')
  expect(w.find('[data-android-settings=review]').exists()).toBe(true);w.unmount()
 })
 it('home groups actual summaries, routes to appearance and review separately',async()=>{
  const demo=reactive(createAndroidSettingsDemo());demo.font='大';demo.multi=false;demo.practice=true
  const opened:string[]=[];const w=mount(AndroidSettingsWorkflow,{props:{screen:screen('Android-38-5'),demo,navigate:x=>opened.push(x)}})
  expect(w.get('[data-android-settings=home]').text()).toContain('字号 大');expect(w.text()).toContain('单题浏览');expect(w.text()).toContain('练习模式 · 正计时')
  const nav=(label:string)=>w.findAll('.fb-as-row').find(b=>b.text().startsWith(label))!
  await nav('外观与阅读').trigger('click');await nav('复习偏好').trigger('click')
  expect(opened).toEqual(['外观设置','练习设置']);expect(demo.practicePage).toBe('review');w.unmount()
 })
 it('appearance preserves selected font and updates in-memory night and multi only',async()=>{
  const demo=reactive(createAndroidSettingsDemo());demo.night=false
  const w=mount(AndroidSettingsWorkflow,{props:{screen:screen('Android-39-6'),demo,navigate:()=>{}}})
  await w.find('.fb-as-row').trigger('click');await click(w,'大');expect(demo.font).toBe('大');expect(w.get('.fb-as-reading').attributes('data-font')).toBe('大')
  await w.get('[role=switch][aria-label="夜间模式"]').trigger('click');expect(w.get('.fb-as-reading').attributes('data-night')).toBe('true')
  await w.get('[role=switch][aria-label="多题连续浏览"]').trigger('click');expect(demo.multi).toBe(false);expect(w.text()).toContain('一题一页');expect(demo.practice).toBe(false);w.unmount()
 })
 it('default practice and separate review filters, cancellation and confirmed rebuild preserve other prefs',async()=>{
  const demo=reactive(createAndroidSettingsDemo());const w=mount(AndroidSettingsWorkflow,{props:{screen:screen('Android-40-7'),demo,navigate:()=>{}}})
  await w.get('[aria-label="默认练习模式"]').trigger('click');expect(demo.practice).toBe(true);expect(w.text()).toContain('正计时')
  await click(w,'复习设置');expect(w.get('[data-android-settings=review]').text()).toContain('共 2 题');await w.get('[aria-label="搜索收藏题"]').setValue('增长率');expect(w.findAll('.fb-as-favorite')).toHaveLength(1)
  await w.get('[aria-label="薄弱题包含部分正确"]').trigger('click');expect(demo.partial).toBe(false)
  await click(w,'清空全部收藏');await click(w,'取消');expect(demo.favorites).toHaveLength(2)
  await click(w,'立即重建');await click(w,'确认');expect(demo.rebuilds).toBe(1);expect(demo.favorites).toHaveLength(2);expect(demo.practice).toBe(true)
  await click(w,'清空全部收藏');await click(w,'确认');expect(demo.favorites).toHaveLength(0);expect(w.text()).toContain('还没有收藏题目');w.unmount()
 })
})
