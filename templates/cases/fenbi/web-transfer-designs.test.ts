import { describe,expect,it } from 'vitest'
import { mount,type VueWrapper } from '@vue/test-utils'
import Fenbi from './index'
import { screens } from './catalog'
import { WebDesktopTransfer,WebPrivateAnswerExchange } from './web-transfer-designs'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const btn=(w:VueWrapper,t:string)=>{const b=w.findAll('button').find(x=>x.text().trim()===t);expect(b,t).toBeTruthy();return b!}
const click=async(w:VueWrapper,t:string)=>btn(w,t).trigger('click')
describe('Web desktop transfer and per-answer private exchange synthetic cases',()=>{
 it('ordinary learning package rejects unsupported target, complete record remains distinct, account change discards preview',async()=>{
  const w=mount(WebDesktopTransfer,{props:{screen:screen('Web-76-7')}});expect(w.findAll('button').some(b=>b.text()==='选择学习 JSON 占位')).toBe(false);await w.get('[aria-label="合成迁移能力"]').setValue('sample');await w.get('input[type=checkbox]').setValue(false);await click(w,'选择学习 JSON 占位');await click(w,'预检通过');expect(w.text()).toContain('保留原文件');expect(btn(w,'确认导入（状态示意）').attributes('disabled')).toBeDefined();await click(w,'完整纸质答卷');expect(w.text()).toContain('整份不限时');await click(w,'选择完整签名 ZIP 占位');await click(w,'预检通过');expect(btn(w,'确认导入（状态示意）').attributes('disabled')).toBeUndefined();await w.get('[aria-label="合成迁移能力"]').setValue('changed');expect(w.text()).toContain('预检已失效');expect(w.findAll('button').some(b=>b.text()==='确认导入（状态示意）')).toBe(false);w.unmount()
 })
 it('one-answer package and signed exchange show scopes and missing-only, reject already/expired and no actual files',async()=>{
  const w=mount(WebPrivateAnswerExchange,{props:{screen:screen('-99-22')}});await w.get('[aria-label="合成迁移能力"]').setValue('sample');await click(w,'选择专用原稿 ZIP 占位');await click(w,'全部页已存在');expect(w.text()).toContain('无可恢复页');await click(w,'选择专用原稿 ZIP 占位');await click(w,'缺失页可恢复');await click(w,'恢复缺失页（状态示意）');await click(w,'确认示例');expect(w.get('[role=status]').text()).toContain('不覆盖既有原稿');await click(w,'签名原稿包 · 跨中心交换 v2');await click(w,'选择签名原稿 ZIP 占位');await click(w,'预检过期');expect(w.findAll('button').some(b=>b.text()==='导入签名原稿（状态示意）')).toBe(false);await click(w,'选择签名原稿 ZIP 占位');await click(w,'既有可信历史的预检占位');expect(w.text()).toContain('没有真实签名');expect(w.find('input[type=file]').exists()).toBe(false);await w.get('[aria-label="合成迁移能力"]').setValue('changed');expect(w.text()).toContain('预检作废');expect(w.findAll('button').some(b=>b.text()==='导入签名原稿（状态示意）')).toBe(false);w.unmount()
 })
 it('gallery reaches whole and one-answer stable IDs on distinct platforms',async()=>{
  const w=mount(Fenbi);for(const [p,t,v] of [['学习 Web','桌面迁移与恢复','web-desktop-transfer'],['编辑后台','私有答卷交换','editor-private-answer-exchange']]){await w.findAll('.fb-platforms button').find(b=>b.text().includes(p))!.trigger('click');await w.findAll('.fb-index .fb-navitem').find(b=>b.text()===t)!.trigger('click');expect(w.find('[data-candidate="'+v+'"]').exists()).toBe(true)}w.unmount()
 })
})