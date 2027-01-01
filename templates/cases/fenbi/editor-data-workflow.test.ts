import {describe,expect,it} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {screens} from './catalog'
import {EditorImportWorkflow,EditorStatsWorkflow,EditorDedupeWorkflow,coverage} from './editor-data-workflow'
const s=(id:string)=>screens.find(s=>s.id===id)!
const btn=(w:VueWrapper,text:string)=>w.findAll('button').find(b=>b.text()===text)!
const click=async(w:VueWrapper,text:string)=>{expect(btn(w,text),text).toBeTruthy();await btn(w,text).trigger('click')}
describe('Fenbi independent editor data workflows',()=>{
 it('import candidate selection, explicit duplicate decision, invalid draft and synthetic confirmation',async()=>{
  const w=mount(EditorImportWorkflow,{props:{screen:s('-81-4')}})
  expect(w.get('[data-editor-import]').attributes('data-editor-import')).toBe('upload')
  await click(w,'加载合成候选');expect(w.findAll('.fb-import-row')).toHaveLength(3)
  await click(w,'追加到已有试卷');await w.get('[aria-label="已有试卷"]').setValue('fixture-paper')
  expect(btn(w,'确认导入 3 题').attributes('disabled')).toBeDefined()
  expect(w.get('[role=status]').text()).toContain('待确认 1')
  await w.findAll('button').filter(b=>b.text()==='展开')[0]!.trigger('click')
  await w.get('[aria-label="第 1 题重复题处理"]').setValue('overwrite')
  expect(w.get('[role=status]').text()).toContain('覆盖 1')
  await w.get('[aria-label="第 1 题答案"]').setValue('');expect(btn(w,'确认导入 3 题').attributes('disabled')).toBeDefined()
  await w.get('[aria-label="第 1 题答案"]').setValue('A');expect(btn(w,'确认导入 3 题').attributes('disabled')).toBeUndefined()
  await w.get('[aria-label="选择第 3 题"]').setValue(false)
  await w.get('[aria-label="批量分值"]').setValue(4);await click(w,'批量设分值');expect((w.get('[aria-label="第 1 题分值"]').element as HTMLInputElement).value).toBe('4')
  expect(w.findAll('.fb-import-row')[2]!.text()).toContain('2 分')
  await click(w,'确认导入 2 题');expect(w.get('[data-editor-import]').attributes('data-editor-import')).toBe('success');expect(w.text()).toContain('未写入真实试卷');w.unmount()
 })
 it('statistics filter changes denominator and read-only completeness, zero denominator',async()=>{
  const w=mount(EditorStatsWorkflow,{props:{screen:s('-83-6')}})
  expect(w.findAll('tbody tr')).toHaveLength(4);expect(w.get('.fb-ed-metrics').text()).toContain('89.4%')
  await w.get('input[type=checkbox]').setValue(true);expect(w.findAll('tbody tr')).toHaveLength(2);expect(w.get('.fb-ed-metrics').text()).toContain('84.4%')
  await w.get('[aria-label="卷种"]').setValue('section');expect(w.findAll('tbody tr')).toHaveLength(1);expect(w.get('.fb-ed-metrics').text()).toContain('75.0%')
  await click(w,'查完整度');expect(w.get('[data-editor-stats]').attributes('data-editor-stats')).toBe('detail');expect(w.findAll('.fb-listrow')).toHaveLength(3)
  await click(w,'返回试卷统计');expect(w.findAll('tbody tr')).toHaveLength(1);expect(coverage(0,0)).toBe('—');w.unmount()
 })
 it('duplicate scope threshold filter and locate only, never delete',async()=>{
  const w=mount(EditorDedupeWorkflow,{props:{screen:s('-85-8')}});expect(w.get('[data-editor-dedupe]').attributes('data-editor-dedupe')).toBe('empty')
  await click(w,'重新查重');expect(w.findAll('article')).toHaveLength(1);await click(w,'本组');expect(w.findAll('article')).toHaveLength(2)
  await w.get('[aria-label="相似度阈值"]').setValue('0.6');expect(w.findAll('article')).toHaveLength(3)
  await w.get('[aria-label="相似度阈值"]').setValue('0.85');expect(w.findAll('article')).toHaveLength(1)
  await w.findAll('button').find(b=>b.text()==='定位')!.trigger('click');expect(w.get('[role=status]').text()).toContain('第 2 题');expect(w.findAll('button').some(b=>/删除|合并/.test(b.text()))).toBe(false);w.unmount()
 })
})
