import {describe,expect,it} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {EditorWorkspaceWorkflow,EditorWordsWorkflow,EditorMindMapWorkflow} from './editor-recite-workflows'
import Fenbi from './index'
import {screens} from './catalog'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const btn=(w:VueWrapper,t:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===t);expect(b,t).toBeTruthy();return b!}
const click=async(w:VueWrapper,t:string)=>btn(w,t).trigger('click')
describe('Fenbi editor recite and mind-map workflows',()=>{
 it('workspace catalogue archive, editing preview and save, unsaved switch guard',async()=>{
  const w=mount(EditorWorkspaceWorkflow,{props:{screen:screen('-90-13')}});await w.findAll('.fb-er-row')[0]!.find('button').trigger('click')
  await w.findAll('.fb-er-row').find(b=>b.text().startsWith('增长率'))!.trigger('click');await w.get('[aria-label="条目正文"]').setValue('新合成正文');expect(w.get('.fb-er-preview').text()).toContain('新合成正文')
  await click(w,'返回工作集');expect(w.get('[role=dialog]').text()).toContain('尚有未保存');await click(w,'继续编辑');await click(w,'保存合成草稿');await click(w,'返回工作集');expect(w.find('[data-editor-recite=catalog]').exists()).toBe(true)
  await click(w,'归档列表');expect(w.text()).toContain('旧目录');await click(w,'取消归档');expect(w.text()).not.toContain('旧目录');w.unmount()
 })
 it('words duplicate name blocked, contrast confirmation and preview invalidated by edits',async()=>{
  const w=mount(EditorWordsWorkflow,{props:{screen:screen('-91-14')}});await click(w,'＋ 新词');await w.get('[aria-label="词条（唯一）"]').setValue('精确');await click(w,'新增词条');expect(w.get('[role=status]').text()).toContain('重名')
  await w.get('[aria-label="词条（唯一）"]').setValue('合成新词');await click(w,'新增词条');expect(w.text()).toContain('合成新词')
  await click(w,'辨析词组配置');await click(w,'预览变更');expect(btn(w,'确认保存').attributes('disabled')).toBeDefined();await click(w,'确认唯一正确答案');await click(w,'预览变更');expect(btn(w,'确认保存').attributes('disabled')).toBeUndefined()
  await w.get('[aria-label="选词解析"]').setValue('合成改稿');expect(btn(w,'确认保存').attributes('disabled')).toBeDefined();await click(w,'确认唯一正确答案');await click(w,'预览变更');await click(w,'确认保存');expect(w.text()).toContain('合成配置修订 2');w.unmount()
 })
 it('outline single writer, tree edit reflected in preview, save and reset preserve snapshot and real gallery entries distinct',async()=>{
  const w=mount(EditorMindMapWorkflow,{props:{screen:screen('-92-15')}});await w.get('[aria-label="节点文字"]').setValue('合成更正');expect(w.get('.fb-er-graph').text()).toContain('合成更正');await click(w,'子节点');expect(w.get('.fb-er-graph').text()).toContain('合成新节点');await click(w,'反缩进');await click(w,'保存全部');await w.get('[aria-label="节点文字"]').setValue('另一未保存值');await click(w,'重置全部');await click(w,'确认重置');expect(w.get('.fb-er-graph').text()).not.toContain('另一未保存值');expect(w.get('.fb-er-graph').text()).toContain('合成新节点');w.unmount()
  const page=mount(Fenbi);await page.findAll('.fb-platforms button').find(b=>b.text()==='编辑后台')!.trigger('click');for(const [title,mode] of [['背诵工作集管理','editor-workspaces'],['词条编辑','editor-words'],['导图编辑','editor-mindmap']]){await page.findAll('.fb-index .fb-navitem').find(b=>b.text()===title)!.trigger('click');expect(page.find('[data-candidate="'+mode+'"]').exists()).toBe(true)}page.unmount()
 })
})
