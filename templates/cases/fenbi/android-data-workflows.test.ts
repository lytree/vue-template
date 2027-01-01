import {describe,expect,it} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {AndroidDataBackupWorkflow,AndroidAboutWorkflow,AndroidPrivateTransfer} from './android-data-workflows'
import Fenbi from './index'
import {screens} from './catalog'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const btn=(w:VueWrapper,t:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===t);expect(b,t).toBeTruthy();return b!}
const click=async(w:VueWrapper,t:string)=>btn(w,t).trigger('click')
describe('Android settings data/about and private transfer dedicated designs',()=>{
 it('backup gate and invalid package do not restore, successful preview requires confirmation and models safety backup',async()=>{
  const w=mount(AndroidDataBackupWorkflow,{props:{screen:screen('Android-42-9')}});expect(btn(w,'上传备份').attributes('disabled')).toBeDefined();await click(w,'打开本地备份');await click(w,'选择备份文件');await click(w,'demo-invalid.zip');expect(w.get('[role=status]').text()).toContain('校验失败');expect(w.find('[role=dialog]').exists()).toBe(false);await click(w,'选择备份文件');await click(w,'demo-previous.zip');expect(w.get('[role=dialog]').text()).toContain('安全备份');await click(w,'取消');expect(w.text()).toContain('恢复次数 0');await click(w,'选择备份文件');await click(w,'demo-previous.zip');await click(w,'创建安全备份并恢复');expect(w.text()).toContain('demo-safety-');expect(w.text()).toContain('恢复次数 1');w.unmount()
 })
 it('private migration closed default, only ready preview commits, changed account discards, already/expired blocked',async()=>{
  const w=mount(AndroidPrivateTransfer,{props:{screen:screen('Android-44-11')}});expect(btn(w,'重新核对中心').attributes('disabled')).toBeDefined();await w.get('[aria-label="合成签名能力"]').setValue('enabled');await click(w,'重新核对中心');await click(w,'选择完整混合卷 ZIP（合成）');await click(w,'相同记录已存在');expect(w.findAll('button').some(b=>b.text()==='确认导入完整记录')).toBe(false)
  await click(w,'选择完整混合卷 ZIP（合成）');await click(w,'预检通过');expect(btn(w,'确认导入完整记录').exists()).toBe(true);await w.get('[aria-label="合成签名能力"]').setValue('changed');expect(w.text()).toContain('签名操作已关闭');expect(w.findAll('button').some(b=>b.text()==='确认导入完整记录')).toBe(false)
  await w.get('[aria-label="合成签名能力"]').setValue('enabled');await click(w,'签名导出');await click(w,'重新核对中心');await click(w,'导出完整混合卷 ZIP');await click(w,'确认示例');expect(btn(w,'放弃保存').exists()).toBe(true);await click(w,'放弃保存');expect(w.text()).toContain('已放弃');w.unmount()
 })
 it('about shows source-matched static page, no fictional independent task queue; actual gallery routes all three',async()=>{
  const about=mount(AndroidAboutWorkflow,{props:{screen:screen('Android-43-10'),navigate:()=>{}}});expect(about.text()).toContain('版本号');expect(about.text()).toContain('并非独立任务中心');about.unmount()
  const w=mount(Fenbi);for(const [title,mode] of [['数据与备份','android-data-backup'],['任务与关于','android-about'],['私有记录迁移','android-private-transfer']]){await w.findAll('.fb-index .fb-navitem').find(b=>b.text()===title)!.trigger('click');expect(w.find('[data-candidate="'+mode+'"]').exists()).toBe(true)}w.unmount()
 })
})
