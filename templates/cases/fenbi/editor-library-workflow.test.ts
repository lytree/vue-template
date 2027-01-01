import {describe,expect,it} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {screens} from './catalog'
import {EditorGroupWorkflow,EditorResourceWorkflow,EditorSearchWorkflow} from './editor-library-workflow'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,label:string)=>{const b=w.findAll('button').find(b=>b.text()===label);expect(b,label).toBeTruthy();await b!.trigger('click')}
describe('Fenbi independent editor library workflow states',()=>{
 it('selection assigns and removes only intended material members, preserves sibling and edit',async()=>{
  const w=mount(EditorGroupWorkflow,{props:{screen:screen('-86-9')}})
  expect(w.get('.fb-group-pool').findAll('.fb-group-tile')).toHaveLength(2)
  await w.get('[aria-label="选择题目 1"]').setValue(true)
  await w.get('[aria-label="并入材料组"]').setValue('m1')
  expect(w.get('[data-material-id=m1]').findAll('.fb-group-tile')).toHaveLength(3)
  expect(w.get('[data-material-id=m2]').findAll('.fb-group-tile')).toHaveLength(1)
  await click(w,'移出分组');expect(w.get('.fb-group-pool').findAll('.fb-group-tile')).toHaveLength(2)
  await click(w,'清空选择');await w.get('[data-material-id=m1]').findAll('button').find(b=>b.text()==='改材料')!.trigger('click')
  await w.get('[aria-label="材料内容"]').setValue('独立合成修订');await click(w,'保存合成材料');expect(w.get('[data-material-id=m1]').text()).toContain('独立合成修订')
  await w.get('[data-material-id=m1]').findAll('button').find(b=>b.text()==='＋ 小题')!.trigger('click');expect(w.get('[data-material-id=m1]').findAll('.fb-group-tile')).toHaveLength(3)
  await w.get('[aria-label="选择题目 6"]').setValue(true);await click(w,'禁用');expect(w.get('[data-material-id=m1]').findAll('.fb-group-tile')).toHaveLength(2)
  w.unmount()
 })
 it('resource references, missing path, protected referenced item, local-only delete and synthetic insertion',async()=>{
  const w=mount(EditorResourceWorkflow,{props:{screen:screen('-87-10')}})
  expect(w.findAll('.fb-resource-row')).toHaveLength(3);expect(w.text()).toContain('demo/missing-04.png')
  await w.findAll('.fb-resource-row')[0]!.findAll('button').find(b=>b.text()==='删除')!.trigger('click')
  expect(w.get('[role=dialog]').findAll('button').find(b=>b.text()==='确认')!.attributes('disabled')).toBeDefined()
  await click(w,'取消');await w.get('[aria-label="搜索图片"]').setValue('unused');expect(w.findAll('.fb-resource-row')).toHaveLength(1)
  await click(w,'删除');await click(w,'确认');expect(w.findAll('.fb-resource-row')).toHaveLength(0)
  await w.get('[aria-label="搜索图片"]').setValue('');await click(w,'进入插图选择');await click(w,'插入');expect(w.get('[role=status]').text()).toContain('demo/chart-01.png')
  expect(w.findAll('.fb-resource-row')).toHaveLength(2);w.unmount()
 })
 it('search across fields, scope, type/missing/disabled filters and read-only location',async()=>{
  const w=mount(EditorSearchWorkflow,{props:{screen:screen('-88-11')}})
  expect(w.get('[data-search-state]').attributes('data-search-state')).toBe('empty');await w.get('[aria-label="搜索题目"]').setValue('公共服务');await click(w,'检索');expect(w.findAll('.fb-search-hit')).toHaveLength(2)
  await click(w,'全库');expect(w.findAll('.fb-search-hit')).toHaveLength(3)
  await w.get('[aria-label="完整性"]').setValue('answer');expect(w.findAll('.fb-search-hit')).toHaveLength(1);await w.get('input[type=checkbox]').setValue(true);expect(w.findAll('.fb-search-hit')).toHaveLength(2)
  await w.get('[aria-label="题型"]').setValue('truefalse');expect(w.findAll('.fb-search-hit')).toHaveLength(1);await click(w,'打开');expect(w.text()).toContain('定位 · 示例旧资料卷 第 5 题');w.unmount()
 })
})
