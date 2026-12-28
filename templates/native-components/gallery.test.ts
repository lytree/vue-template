import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import Gallery from './index'
const btn=(w:ReturnType<typeof mount>,s:string)=>w.findAll('button').find(x=>x.text().trim()===s)!
describe('cross-platform component gallery',()=>{
  it('switches platforms, preserves real component state and exposes native-sized variants',async()=>{
    const w=mount(Gallery)
    expect(w.get('.nc-device').attributes('data-platform-preview')).toBe('Web')
    await w.get('input[aria-label=组件搜索]').setValue('阅读')
    expect(w.findAll('.nc-list .nc-row')).toHaveLength(1)
    await w.get('[role=checkbox]').trigger('click')
    await btn(w,'Android').trigger('click')
    expect(w.get('.nc-device').classes()).toContain('platform-apple-android')
    expect(w.get('.nc-device').attributes('data-platform-preview')).toBe('Android')
    expect(w.get('[role=checkbox]').attributes('aria-checked')).toBe('true')
    expect(w.find('.nc-tabbar').exists()).toBe(true)
    await btn(w,'iOS').trigger('click')
    expect(w.get('.nc-device').classes()).toContain('platform-apple-c')
    expect(w.get('[role=checkbox]').attributes('aria-checked')).toBe('true')
    await w.get('[role=checkbox]').trigger('click')
    expect(w.get('[role=checkbox]').attributes('aria-checked')).toBe('false')
    w.unmount()
  })
  it('demonstrates functional switch, state recovery, and real dialog',async()=>{
    const w=mount(Gallery,{attachTo:document.body})
    const toggle=w.get('[role=switch]')
    expect(toggle.attributes('aria-checked')).toBe('true')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-checked')).toBe('false')
    await btn(w,'错误').trigger('click')
    expect(w.text()).toContain('读取失败')
    await btn(w,'重试').trigger('click')
    expect(w.text()).toContain('数据已就绪')
    await btn(w,'打开详情').trigger('click')
    await flushPromises()
    expect(document.querySelector('.nc-detail[role=dialog]')).toBeTruthy()
    const cancel=[...document.querySelectorAll('.nc-detail button')].find(e=>e.textContent?.trim()==='取消') as HTMLButtonElement
    cancel.click();await flushPromises()
    expect(document.querySelector('.nc-detail[role=dialog]')?.hasAttribute('data-closed')??true).toBe(true)
    w.unmount()
  })
})
