import { describe,expect,it } from 'vitest'
import { mount,type VueWrapper } from '@vue/test-utils'
import Fenbi from './index'
import { screens } from './catalog'
import { EditorGeometryDesign,EditorVectorDesign } from './editor-visual-designs'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const btn=(w:VueWrapper,t:string)=>{const b=w.findAll('button').find(x=>x.text().trim()===t);expect(b,t).toBeTruthy();return b!}
const click=async(w:VueWrapper,t:string)=>btn(w,t).trigger('click')
describe('editor geometry and vector/mock model preview',()=>{
 it('pure generated solids/voxel views, invalid section and candidate remains unpublished after manual correction',async()=>{
  const w=mount(EditorGeometryDesign,{props:{screen:screen('-93-16')}});expect(w.find('[aria-label="立体局部预览"]').exists()).toBe(true);await w.get('[aria-label="截面偏移"]').setValue('16');expect(w.get('[role=status]').text()).toContain('无有效内部截面');await click(w,'积木与三视图');expect(w.find('[aria-label="主视图"]').exists()).toBe(true);await w.get('[aria-label="手工积木坐标"]').setValue('[[0,0,0],[0,0,0]]');expect(w.get('[role=status]').text()).toContain('无效或重复');await click(w,'截面与拼合');expect(w.text()).toContain('占用完全匹配');await click(w,'静态网格导入');await click(w,'载入合成网格占位');expect(w.find('[aria-label="本地候选线框"]').exists()).toBe(true);await click(w,'生成本地未发布候选');await click(w,'校验并确认人工校正');await click(w,'确认合成校正');expect(w.text()).toContain('publishAllowed=false');expect(w.text()).toContain('合成人工复核状态已确认');await w.get('[aria-label="合成题目未保存"]').setValue(true);expect(w.find('[aria-label="本地候选线框"]').exists()).toBe(false);expect(btn(w,'模型工具（QA）').attributes('disabled')).toBeDefined();w.unmount()
 })
 it('manual vector pure replay and dirty/mismatched source stop, simulated model preview never executes a request',async()=>{
  const w=mount(EditorVectorDesign,{props:{screen:screen('-94-17')}});await click(w,'＋多边形');await click(w,'＋旋转步骤');expect(w.find('[aria-label="逐步矢量对照图"]').exists()).toBe(true);const before=w.get('[aria-label="逐步矢量对照图"]').html();await click(w,'下一帧');expect(w.get('[aria-label="逐步矢量对照图"]').html()).not.toBe(before);await click(w,'本地合成只读预检');expect(w.text()).toContain('未保存、未发布');const raw=w.get('[aria-label="合成矢量配置"]');const val=JSON.parse((raw.element as HTMLTextAreaElement).value);await raw.setValue(JSON.stringify({...val,questionRev:2}));expect(w.find('[aria-label="逐步矢量对照图"]').exists()).toBe(false);expect(btn(w,'本地合成只读预检').attributes('disabled')).toBeDefined();expect(btn(w,'查看合成候选预检状态').attributes('disabled')).toBeDefined();await w.get('[aria-label="合成模型能力"]').setValue(true);await click(w,'查看合成候选预检状态');expect(w.get('[role=dialog]').text()).toContain('不实际生成或派发');await click(w,'查看候选回执示意');expect(w.text()).toContain('未返回真实网格');await w.get('[aria-label="合成题目未保存"]').setValue(true);expect(w.find('[aria-label="合成矢量配置"]').exists()).toBe(false);w.unmount()
 })
 it('gallery routes both distinct source-mapped editor states',async()=>{
  const w=mount(Fenbi);await w.findAll('.fb-platforms button').find(b=>b.text()==='编辑后台')!.trigger('click');for(const [t,v] of [['立体模型编辑','editor-visual-geometry'],['向量图与模型请求','editor-visual-vector']]){await w.findAll('.fb-index .fb-navitem').find(b=>b.text()===t)!.trigger('click');expect(w.find('[data-candidate="'+v+'"]').exists()).toBe(true)}w.unmount()
 })
})