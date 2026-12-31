import { mount, flushPromises } from '@vue/test-utils'
import { describe,it,expect,vi } from 'vitest'
import { screens } from './catalog'
import { TaskCenterCase, gradedResults, RemoteAdminCase, GeometryCase, ExportPreviewCase } from './sync-workflows'
import Fenbi from './index'
import sourceSync from './SOURCE-SYNC.md?raw'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const button=(w:any,text:string)=>w.findAll('button').find((x:any)=>x.text()===text)!
describe('post v1.12.4 design synchronization',()=>{
 it('keeps all source evidence IDs mapped to the stable catalog without duplicates',()=>{
  const ids=sourceSync.split('\n').map(line=>line.match(/^\| ((?:Android|Web)?-\d+-\d+|subject-(?:android|web|editor)-[0-3]) \|/)?.[1]).filter(Boolean)
  expect(ids).toHaveLength(121)
  expect(new Set(ids).size).toBe(121)
  expect([...ids].sort()).toEqual(screens.map(s=>s.id).sort())
 })
 it('counts only graded answered records; partials do not become wrong and ambiguous summaries are unknown',()=>{
  const r={total:5,answered:4,correct:1,partial:1,pendingReview:1}
  expect(gradedResults(r,[{userAnswer:'A',correct:true},{userAnswer:'B'},{userAnswer:'partial',partial:true},{userAnswer:'pending',pendingReview:true},{userAnswer:''}])).toEqual({wrong:'1',accuracy:'33%'})
  expect(gradedResults(r)).toEqual({wrong:'—',accuracy:'—'})
  expect(gradedResults({...r,pendingReview:0})).toEqual({wrong:'2',accuracy:'25%'})
 })
 it('task center has one table header, source and status filters, inspector, and independent local states',async()=>{
  const w=mount(TaskCenterCase,{props:{screen:screen('-100-23'),navigate:()=>{}}})
  expect(w.findAll('h3').filter(x=>x.text()==='任务中心')).toHaveLength(1)
  expect(w.findAll('.fb-sync-table-row')).toHaveLength(4)
  await w.get('[aria-label="任务来源"]').setValue('服务端')
  expect(w.findAll('.fb-sync-table-row')).toHaveLength(2)
  await button(w,'执行中 1').trigger('click')
  expect(w.findAll('.fb-sync-table-row')).toHaveLength(1)
  await button(w,'详情').trigger('click')
  expect(w.get('[aria-label="任务详情"]').text()).toContain('AI 建议不等于人工最终成绩')
  await w.get('[aria-label="关闭任务详情"]').trigger('click')
  expect(w.find('[aria-label="任务详情"]').exists()).toBe(false)
  await w.get('[aria-label="作答记录"]').trigger('click')
  expect(w.text()).toContain('历史答卷')
  await button(w,'返回任务中心').trigger('click')
  expect(w.findAll('.fb-sync-table-row')).toHaveLength(1)
  w.unmount()
 })
 it('remote services cannot control local process and report connection state rather than running',async()=>{
  vi.useFakeTimers()
  const w=mount(RemoteAdminCase,{props:{screen:screen('-107-0')}})
  await button(w,'远程').trigger('click');await vi.runAllTimersAsync();await flushPromises()
  expect(w.text()).toContain('已连接')
  expect(button(w,'启动').attributes()).toHaveProperty('disabled')
  expect(button(w,'停止').attributes()).toHaveProperty('disabled')
  await button(w,'模拟连接失败').trigger('click');await vi.runAllTimersAsync();await flushPromises()
  expect(w.text()).toContain('未连接')
  w.unmount();vi.useRealTimers()
 })
 it('does not offer historical geometry controls when the frozen revision cannot be proven',async()=>{
  const w=mount(GeometryCase,{props:{screen:screen('Web-67-21')}})
  expect(button(w,'线框')).toBeTruthy()
  await w.get('[aria-label="历史模型来源状态"]').setValue('缺少来源版本')
  expect(button(w,'线框')).toBeUndefined()
  expect(w.text()).toContain('仅显示当前题干可信图像')
  w.unmount()
 })
 it('native print preview pages change without touching original data',async()=>{
  const w=mount(ExportPreviewCase,{props:{screen:screen('Android-19-19')}})
  expect(w.get('.fb-sync-a4').attributes('aria-label')).toBe('第 1 页')
  await w.get('[aria-label="下一页"]').trigger('click')
  expect(w.get('.fb-sync-a4').attributes('aria-label')).toBe('第 2 页')
  await w.get('[aria-label="下一页"]').trigger('click')
  expect(w.get('.fb-sync-a4').attributes('aria-label')).toBe('第 3 页')
  await w.get('[aria-label="下一页"]').trigger('click')
  expect(w.get('[aria-label="下一页"]').attributes()).toHaveProperty('disabled')
  w.unmount()
 })
 it('strict timer appears only for synthetic published eligible papers, not in default or unknown gate states',async()=>{
  const w=mount(Fenbi)
  await w.findAll('.fb-platforms button').find(x=>x.text()==='学习 Web / 桌面')!.trigger('click')
  expect(w.findAll('button[aria-label^="严格计时 "]')).toHaveLength(0)
  await w.get('[aria-label="模拟主观题服务能力"]').setValue('available')
  expect(w.findAll('button[aria-label^="严格计时 "]')).toHaveLength(2)
  await w.get('[aria-label="模拟主观题服务能力"]').setValue('unknown')
  expect(w.findAll('button[aria-label^="严格计时 "]')).toHaveLength(0)
  w.unmount()
 })
})
