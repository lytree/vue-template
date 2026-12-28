import { h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { Dialog, AlertDialog } from '@/ui'

describe('对话框的键盘交互', () => {
  for (const [name, parts] of [['Dialog', Dialog], ['AlertDialog', AlertDialog]] as const) {
    it(name + ' 根据弹窗类型处理 Escape 并恢复焦点', async () => {
      const wrapper = mount(parts.Root, {
        attachTo: document.body,
        slots: { default: () => [
          h(parts.Trigger, null, () => '打开'),
          h(parts.Popup, null, () => h(parts.Close, null, () => '关闭')),
        ] },
      })
      try {
        const trigger = wrapper.get('button')
        trigger.element.focus()
        await trigger.trigger('click')
        await nextTick()
        const close = wrapper.get<HTMLButtonElement>('[role=dialog] button')
        close.element.focus()
        await close.trigger('keydown', { key: 'Escape' })
        if (name === 'AlertDialog') {
          expect(trigger.attributes('aria-expanded')).toBe('true')
          await close.trigger('click')
        }
        expect(trigger.attributes('aria-expanded')).toBe('false')
        expect(document.activeElement).toBe(trigger.element)
      } finally {
        wrapper.unmount()
      }
    })
  }
})

it('自定义弹窗样式只落在内容节点，不限制固定遮罩包装层尺寸', async () => {
  const wrapper = mount(Dialog.Root, {
    attachTo: document.body,
    props: { defaultOpen: true },
    slots: { default: () => h(Dialog.Popup, { class: 'test-dialog-surface', size: 'lg' }, () => '内容') },
  })
  try {
    await nextTick()
    const popup = wrapper.get('[role=dialog]')
    expect(popup.classes()).toContain('test-dialog-surface')
    expect(popup.element.parentElement?.classList.contains('test-dialog-surface')).toBe(false)
    expect(popup.element.parentElement?.className).not.toMatch(/size-lg/)
  } finally { wrapper.unmount() }
})