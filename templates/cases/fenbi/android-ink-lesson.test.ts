import { describe,expect,it } from 'vitest'
import { mount,type VueWrapper } from '@vue/test-utils'
import Fenbi from './index'
import { screens } from './catalog'
import { AndroidQuestionInk,AndroidLessonReplay } from './android-ink-lesson'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,text:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===text);expect(b,text).toBeTruthy();await b!.trigger('click')}
const icon=async(w:VueWrapper,label:string)=>w.get('button[aria-label="'+label+'"]').trigger('click')
const draw=async(w:VueWrapper)=>{const x=w.get('svg[aria-label="合成写画区域"]');await x.trigger('pointerdown',{clientX:10,clientY:10});await x.trigger('pointermove',{clientX:50,clientY:30});await x.trigger('pointerup',{clientX:80,clientY:20})}
describe('Android dedicated ink and lesson replay',()=>{
 it('question ink toolbar records strokes, cycles shade, preserves hidden annotations and undo',async()=>{
  const w=mount(AndroidQuestionInk,{props:{screen:screen('Android-13-13')}});expect(w.get('button[aria-label="撤销"]').attributes('disabled')).toBeDefined();await draw(w);expect(w.get('[role=status]').text()).toContain('1 笔');await icon(w,'题目遮盖：关');expect(w.get('[role=status]').text()).toContain('遮盖：浅');await icon(w,'橡皮');await icon(w,'退出标注');expect(w.find('[data-stroke]').exists()).toBe(false);await icon(w,'打开标注');expect(w.find('[data-stroke]').exists()).toBe(true);await icon(w,'撤销');expect(w.get('[role=status]').text()).toContain('0 笔');await icon(w,'重做');expect(w.get('[role=status]').text()).toContain('1 笔');w.unmount()
 })
 it('lesson playback gates answers, saves a bookmark, filters catalog, wide layout returns to focus and isolates each page ink',async()=>{
  const w=mount(AndroidLessonReplay,{props:{screen:screen('Android-45-12')}});await click(w,'☆');await w.get('[aria-label="书签名称"]').setValue('基期');await click(w,'保存书签');await click(w,'目录');await click(w,'只看重点');expect(w.get('[role=dialog]').text()).toContain('步骤目录（2）');await click(w,'我的书签');expect(w.get('[role=dialog]').text()).toContain('步骤目录（1）');await click(w,'关闭');await click(w,'批注');await draw(w);expect(w.find('[data-stroke]').exists()).toBe(true);expect(w.findAll('button').some(b=>b.text()==='下一步')).toBe(false);await icon(w,'退出批注');await click(w,'下一步');expect(w.find('[data-stroke]').exists()).toBe(false);await click(w,'上一步');expect(w.find('[data-stroke]').exists()).toBe(true);const checks=w.findAll('input[type=checkbox]');await checks[1].setValue(true);await click(w,'专注');expect(w.find('[data-lesson-pane=original]').exists()).toBe(true);await checks[1].setValue(false);expect(w.find('[data-lesson-pane=original]').exists()).toBe(false);await checks[0].setValue(false);expect(w.text()).not.toContain('建立基期量公式');expect(w.text()).toContain('交卷后');expect(w.find('[aria-label="合成写画区域"]').exists()).toBe(false);w.unmount()
 })
 it('gallery reaches stable IDs without replacing frozen lecture routes',async()=>{
  const w=mount(Fenbi);for(const [title,mode] of [['标注','android-question-ink'],['讲解回放','android-lesson-replay']]){await w.findAll('.fb-index .fb-navitem').find(b=>b.text()===title)!.trigger('click');expect(w.find('[data-candidate="'+mode+'"]').exists()).toBe(true)}w.unmount()
 })
})