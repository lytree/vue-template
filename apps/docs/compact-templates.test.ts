import { describe,it,expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { pages, selection } from './catalog'
import { parseImportCsv, sampleImportCsv } from '../../templates/saas/import-model'
import { KanbanPage } from '../../templates/saas/extended-saas'
describe('additional compact templates',()=>{
 it('has a single mobile catalog with iOS aliases and fourteen compact SaaS pages',()=>{
  expect(pages).toHaveLength(42)
  expect(pages.filter(p=>p.id.startsWith('android/'))).toHaveLength(10)
  expect(pages.filter(p=>p.id.startsWith('saas/'))).toHaveLength(14)
  expect(selection('ios/calendar')).toEqual(selection('android/calendar'))
  expect(selection('ios/calendar').group).toBe('Android / iOS')
 })
 it('handles CSV quotes, headers, duplicate IDs and invalid roles',()=>{
  expect(parseImportCsv(sampleImportCsv).every(r=>r.valid)).toBe(true)
  const result=parseImportCsv('\uFEFF编号,名称,角色\r\nA,"林,夏",编辑\r\nA,陈海,不适用\r\nB,,查看者')
  expect(result[0]).toMatchObject({name:'林,夏',valid:true});expect(result[1]).toMatchObject({valid:false,issue:'编号重复'});expect(result[2]).toMatchObject({valid:false})
  expect(()=>parseImportCsv('编号,名称,角色\nA,"未闭合,编辑')).toThrow('未闭合')
  expect(()=>parseImportCsv('姓名,权限\n林夏,编辑')).toThrow('表头')
  expect(()=>parseImportCsv('编号,名称,角色\n'+'A'.repeat(200001))).toThrow('200 KB')
 })
 it('moves kanban cards with accessible buttons',async()=>{
  const w=mount(KanbanPage)
  expect(w.findAll('.sx-column')[0]!.findAll('.sx-task')).toHaveLength(2)
  await w.get('[aria-label="向后移动 梳理访问权限"]').trigger('click')
  expect(w.findAll('.sx-column')[0]!.findAll('.sx-task')).toHaveLength(1)
  expect(w.findAll('.sx-column')[1]!.text()).toContain('梳理访问权限')
  expect(w.get('[role=status]').text()).toContain('进行中')
 })
})
