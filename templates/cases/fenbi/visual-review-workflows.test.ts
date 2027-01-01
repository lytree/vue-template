import { describe,expect,it } from 'vitest'
import { nextTick } from 'vue'
import { mount,type VueWrapper } from '@vue/test-utils'
import Fenbi from './index'
import { screens } from './catalog'
import { VisualImageWorkflow,VisualCubeWorkflow,VisualMeshWorkflow } from './visual-review-workflows'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,label:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===label);expect(b,label).toBeTruthy();await b!.trigger('click')}
describe('Web historical visual review source-matched synthetic cases',()=>{
 it('image transform, crop, overlay, undo and stale gate resets all synthetic state',async()=>{
  const w=mount(VisualImageWorkflow,{props:{screen:screen('Web-65-19')}})
  await click(w,'旋转 90°');expect(w.get('[aria-label="原图操作区域"]').attributes('data-turns')).toBe('1')
  await click(w,'框选裁剪');const svg=w.get('[aria-label="原图操作区域"]');svg.element.dispatchEvent(new MouseEvent('pointerdown',{clientX:30,clientY:40,bubbles:true}));svg.element.dispatchEvent(new MouseEvent('pointerup',{clientX:210,clientY:200,bubbles:true}));await nextTick();expect(svg.attributes('data-crop')).not.toBe('{"x":0,"y":0,"w":1,"h":1}')
  await click(w,'撤销');expect(svg.attributes('data-crop')).toBe('{"x":0,"y":0,"w":1,"h":1}')
  await w.get('[aria-label="叠加"]').setValue('1');await w.get('[aria-label="透明度"]').setValue('.6');expect(w.get('svg g').attributes('opacity')).toBe('0.6')
  await w.get('[aria-label="历史模型来源状态"]').setValue('指纹不匹配');expect(w.find('svg').exists()).toBe(false);expect(w.text()).toContain('不用当前题图替代')
  await w.get('[aria-label="历史模型来源状态"]').setValue('冻结来源有效');await click(w,'原图复盘');expect(w.get('[aria-label="原图操作区域"]').attributes('data-turns')).toBe('0');expect(w.find('svg g').exists()).toBe(false);w.unmount()
 })
 it('folding pure source geometry retains six faces and intermediate pose, reset & stale gate',async()=>{
  const w=mount(VisualCubeWorkflow,{props:{screen:screen('Web-66-20')}});const shape=()=>w.findAll('[data-cube-face] polygon').map(x=>x.attributes('points'));expect(w.findAll('[data-cube-face]')).toHaveLength(6);const expanded=shape();await w.get('[aria-label="折叠进度"]').setValue(50);expect(shape()).not.toEqual(expanded);await click(w,'折起');expect(shape()).not.toEqual(expanded);await click(w,'复位');expect(shape()).toEqual(expanded);await w.get('[aria-label="历史模型来源状态"]').setValue('能力关闭');expect(w.find('svg').exists()).toBe(false);w.unmount()
 })
 it('closed convex and concave sample proofs allow occlusion; open mesh never claims closed solid; source failure hides',async()=>{
  const w=mount(VisualMeshWorkflow,{props:{screen:screen('Web-67-21')}});expect(w.findAll('svg polygon')).toHaveLength(12);await click(w,'实体消隐');await click(w,'主视图');expect(w.findAll('svg polygon')).toHaveLength(1);await w.get('[aria-label="合成网格示例"]').setValue('凹正交柱');expect(w.findAll('svg polygon')).toHaveLength(28);expect(w.text()).toContain('闭合凹正交柱');await click(w,'实体消隐');await click(w,'主视图');expect(w.findAll('svg polygon')).toHaveLength(1);await w.get('[aria-label="合成网格示例"]').setValue('开放网格');expect(w.findAll('svg polygon')).toHaveLength(2);expect(w.findAll('button').some(b=>b.text()==='实体消隐')).toBe(false);await w.get('[aria-label="历史模型来源状态"]').setValue('缺少来源版本');expect(w.find('svg').exists()).toBe(false);w.unmount()
 })
 it('actual gallery opens each stable Web case independently',async()=>{
  const w=mount(Fenbi);await w.findAll('.fb-platforms button').find(b=>b.text().includes('学习 Web'))!.trigger('click');for(const [title,mode] of [['图推图片工具','web-visual-image'],['立体图形','web-visual-cube'],['复杂静态模型','web-visual-mesh']]){await w.findAll('.fb-index .fb-navitem').find(b=>b.text()===title)!.trigger('click');expect(w.find('[data-candidate="'+mode+'"]').exists()).toBe(true)}w.unmount()
 })
})