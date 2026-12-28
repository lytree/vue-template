import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Integration from './index'

describe('real VXE integration components',()=>{
 it('mounts the actual third-party components and synthetic records',async()=>{
  const w=mount(Integration,{attachTo:document.body})
  expect(w.findAll('.vxe-date-picker').length).toBeGreaterThanOrEqual(2)
  expect(w.find('.vxe-date-range-picker').exists()).toBeTruthy()
  expect(w.findAll('.vxe-select').length).toBeGreaterThanOrEqual(3)
  expect(w.find('.vxe-number-input').exists()).toBeTruthy()
  expect(w.find('.vxe-tree').exists()).toBeTruthy()
  expect(w.find('.vxe-cascader').exists()).toBeTruthy()
  expect(w.find('.vxe-color-picker').exists()).toBeTruthy()
  expect(w.find('.vxe-table').exists()).toBeTruthy()
  expect(w.text()).toContain('表格')
  w.unmount()
 })
 it('filters synthetic task list and resets state',async()=>{
  const w=mount(Integration,{attachTo:document.body})
  await w.get('input[aria-label="搜索任务"]').setValue('组件')
  expect(w.find('.mt-integration-tools').text()).toContain('共 1 项')
  await w.findAll('button').find(b=>b.text()==='恢复示例')!.trigger('click')
  expect(w.find('.mt-integration-tools').text()).toContain('共 4 项')
  expect(w.text()).toContain('已恢复合成样例')
  w.unmount()
 })
})
