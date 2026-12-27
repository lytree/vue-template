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
