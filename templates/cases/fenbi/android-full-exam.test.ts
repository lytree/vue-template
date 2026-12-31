import {describe,it,expect,vi} from 'vitest'
import {mount} from '@vue/test-utils'
import {AndroidFullExamHeader} from './android-full-exam-chrome'
import {FullExamWorkflow} from './full-exam-workflow'

describe('Android independent full exam design',()=>{
 it('renders native toolbar with timer, progress and all actions rather than the Web toolbar',async()=>{
  const onBack=vi.fn(),onPause=vi.fn(),onSubmit=vi.fn(),onSettings=vi.fn(),onDownload=vi.fn()
  const w=mount(AndroidFullExamHeader,{props:{elapsed:83,answered:32,total:130,paused:false,submitted:false,onBack,onPause,onSubmit,onSettings,onDownload}})
  expect(w.find('[data-android-exam-toolbar]').exists()).toBe(true)
  expect(w.get('[aria-label="演示已用时间"]').text()).toBe('01:23')
  expect(w.get('progress').attributes('value')).toBe('32')
  expect(w.get('progress').attributes('max')).toBe('130')
  for(const [selector,fn] of [['返回试卷详情',onBack],['暂停计时',onPause],['设置',onSettings],['下载',onDownload],['交卷',onSubmit]] as const){await w.get('[aria-label="'+selector+'"]').trigger('click');expect(fn).toHaveBeenCalledTimes(1)}
  await w.setProps({paused:true});expect(w.get('[aria-label="继续计时"]').attributes('aria-pressed')).toBe('true')
  await w.setProps({submitted:true});expect(w.text()).toContain('已交卷');expect(w.find('[aria-label="交卷"]').exists()).toBe(false);expect(w.find('[aria-label="继续计时"]').exists()).toBe(false)
  w.unmount()
 })
 it('has separate app chrome, 130 shared original questions and persistent Android navigation',async()=>{
  const w=mount(FullExamWorkflow,{props:{active:true,android:true,onBack:vi.fn(),onSample:vi.fn()}})
  expect(w.attributes('data-exam-platform')).toBe('android')
  expect(w.find('[data-android-exam-toolbar]').exists()).toBe(true)
  expect(w.findAll('[data-exam-question]')).toHaveLength(130)
  expect(w.find('.fb-android-gesture').exists()).toBe(true)
  const first=w.get('[data-exam-question="1"] .fb-option')
  await first.trigger('click')
  expect(w.get('progress').attributes('value')).toBe('1')
  expect(w.get('.fb-full-sheet-trigger').text()).toContain('1/130')
  await w.get('.fb-full-sheet-trigger').trigger('click')
  expect(w.find('.fb-sheet-backdrop.is-android').exists()).toBe(true)
  expect(w.findAll('.fb-sheet-cell')).toHaveLength(130)
  await w.get('[aria-label="关闭答题卡"]').trigger('click')
  await w.get('[aria-label="交卷"]').trigger('click')
  expect(w.find('[aria-label="确认交卷"]').exists()).toBe(true)
  await w.get('[data-submit-confirm]').trigger('click')
  expect(w.findAll('button.fb-option')).toHaveLength(0)
  expect(w.get('.fb-android-exam-done').text()).toBe('已交卷')
  w.unmount()
 })
})
