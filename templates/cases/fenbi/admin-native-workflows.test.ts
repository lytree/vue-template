import {describe,expect,it,vi} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {reactive,nextTick} from 'vue'
import {NativeAdminImport,NativeAdminSettings,NativeAdminAbout,createAdminNativeDemo} from './admin-native-workflows'
import Fenbi from './index'
import {screens} from './catalog'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const btn=(w:VueWrapper,label:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===label);expect(b,label).toBeTruthy();return b!}
const click=async(w:VueWrapper,label:string)=>btn(w,label).trigger('click')
describe('Fenbi Windows management source-mapped flows',()=>{
 it('import queue rejects incorrect package, dedupes pending and only processes validated fixtures',async()=>{
  vi.useFakeTimers();try{
   const w=mount(NativeAdminImport,{props:{screen:screen('-108-1'),demo:reactive(createAdminNativeDemo())}})
   await click(w,'选择文件');await w.get('[aria-label="示例资料卷.xlsx"]').setValue(true);await w.get('[aria-label="示例系统备份.zip"]').setValue(true);await click(w,'添加到队列');expect(w.findAll('.fb-an-import-row')).toHaveLength(2);expect(w.text()).toContain('请到设置导入系统备份')
   await click(w,'选择文件');await w.get('[aria-label="示例资料卷.xlsx"]').setValue(true);await click(w,'添加到队列');expect(w.findAll('.fb-an-import-row')).toHaveLength(2)
   await w.get('[aria-label="新试卷名称（可选）"]').setValue('独立合成卷');await click(w,'开始导入');expect(btn(w,'清空').attributes('disabled')).toBeDefined();await vi.runAllTimersAsync();await nextTick();expect(w.text()).toContain('新卷名：独立合成卷');expect(w.text()).toContain('校验失败');expect(btn(w,'开始导入').attributes('disabled')).toBeDefined();w.unmount()
  }finally{vi.useRealTimers()}
 })
 it('configuration save/reload split, local pg validation, remote hides local backup, saved values share with about',async()=>{
  const demo=reactive(createAdminNativeDemo()),w=mount(NativeAdminSettings,{props:{screen:screen('-110-3'),demo}})
  await w.get('[aria-label="监听端口"]').setValue('65536');await click(w,'保存');expect(w.get('[role=status]').text()).toContain('端口不合法');expect(demo.saved.port).toBe('8787')
  await click(w,'重新读取');expect((w.get('[aria-label="监听端口"]').element as HTMLInputElement).value).toBe('8787')
  await w.get('[aria-label="数据库类型"]').setValue('postgres');await w.get('[aria-label="数据库端口"]').setValue('0');await click(w,'保存');expect(w.get('[role=status]').text()).toContain('数据库设置无效')
  await w.get('[aria-label="数据库端口"]').setValue('5432');await click(w,'全量备份');expect(w.get('[role=dialog]').text()).toContain('不读取 ZIP');await click(w,'关闭')
  await w.get('[aria-label="模式"]').setValue('remote');expect(w.text()).not.toContain('系统备份与导入');await w.get('[aria-label="服务端地址"]').setValue('http://demo.invalid:8787');await click(w,'保存');expect(demo.saved.remoteUrl).toBe('http://demo.invalid:8787');w.unmount()
  const about=mount(NativeAdminAbout,{props:{screen:screen('-111-4'),demo}});expect(about.text()).toContain('http://demo.invalid:8787');await click(about,'复制诊断信息');expect(about.get('[role=dialog]').text()).toContain('不包含任何口令');expect(about.get('[role=dialog]').text()).toContain('未实际检测');about.unmount()
 })
 it('actual management gallery routes all three dedicated states',async()=>{
  const w=mount(Fenbi);await w.findAll('.fb-platforms button').find(b=>b.text()==='管理端')!.trigger('click')
  for(const [title,mode] of [['数据导入','import'],['服务设置','settings'],['关于','about']]){await w.findAll('.fb-index .fb-navitem').find(b=>b.text()===title)!.trigger('click');expect(w.find('[data-native-admin="'+mode+'"]').exists()).toBe(true)}
  w.unmount()
 })
})
