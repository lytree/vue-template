import { describe,expect,it } from 'vitest'
import { mount,type VueWrapper } from '@vue/test-utils'
import Fenbi from './index'
import { screens } from './catalog'
import { NativePptTray,NativePptToolbar } from './native-ppt-workflows'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,text:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===text);expect(b,text).toBeTruthy();await b!.trigger('click')}
const icon=async(w:VueWrapper,label:string)=>w.get('button[aria-label="'+label+'"]').trigger('click')
describe('Windows native PPT assistant synthetic design states',()=>{
 it('one row progressively moves tools to More, overlay gate and independent pen style preserves strokes',async()=>{
  const w=mount(NativePptToolbar,{props:{screen:screen('-104-3')}});expect(w.get('[data-tools]').attributes('data-tools')).toContain('highlight');await icon(w,'红色画笔');await w.get('.fb-ppt-slide').trigger('click');expect(w.get('svg[aria-label="1笔合成批注"] path').attributes('stroke')).toBe('#dc2626');await icon(w,'红色画笔');await click(w,'蓝色');await click(w,'粗');await click(w,'关闭选项');await w.get('.fb-ppt-slide').trigger('click');expect(w.findAll('svg[aria-label="2笔合成批注"] path').map(x=>x.attributes('stroke'))).toEqual(['#dc2626','#2563eb']);await icon(w,'白板');expect(w.find('svg[aria-label="2笔合成批注"]').exists()).toBe(false);await icon(w,'返回幻灯片');expect(w.find('svg[aria-label="2笔合成批注"]').exists()).toBe(true);await w.get('[aria-label="合成工具宽度"]').setValue('90');expect(w.get('[data-tools]').attributes('data-tools')).toBe('more,close');await icon(w,'更多工具');await click(w,'画笔与批注 ›');expect(w.text()).toContain('荧光笔选项…');w.unmount()
 })
 it('tray pause/resume, start/reset and connected exit confirmation, unavailable fallback',async()=>{
  const w=mount(NativePptTray,{props:{screen:screen('-106-5')}});const reopen=()=>icon(w,'打开 Fenbi PPT 批注助手菜单');await click(w,'暂停自动批注');expect(w.text()).toContain('笔迹仍保留');await reopen();await click(w,'立即检测放映 / 恢复批注');expect(w.text()).toContain('合成恢复检测');await reopen();await click(w,'开始计时 · 05:00');await reopen();expect(w.text()).toContain('暂停计时 · 05:00');await click(w,'重置计时');await w.get('[aria-label="合成已连接放映"]').setValue(true);await reopen();await click(w,'退出助手');expect(w.get('[role=dialog]').text()).toContain('Office 文稿保持原样');await click(w,'取消');await w.get('[aria-label="合成托盘可用"]').setValue(false);expect(w.text()).toContain('后备控制窗');await click(w,'退出');await click(w,'确认退出（合成）');expect(w.text()).toContain('合成助手已退出');w.unmount()
 })
 it('mounted gallery enters both stable views',async()=>{
  const w=mount(Fenbi);const platform=w.findAll('.fb-platforms button').find(b=>b.text().includes('讲解'));expect(platform).toBeTruthy();await platform!.trigger('click');for(const [title,mode] of [['PPT 放映浮动工具','native-ppt-toolbar'],['PPT 托盘菜单','native-ppt-tray']]){await w.findAll('.fb-index .fb-navitem').find(b=>b.text()===title)!.trigger('click');expect(w.find('[data-candidate="'+mode+'"]').exists()).toBe(true)}w.unmount()
 })
})