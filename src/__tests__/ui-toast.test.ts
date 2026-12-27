/**
 * Toast（sonner 风格）冒烟单测
 *
 * 覆盖点（happy-dom 环境）：
 *  • 默认右下角位置 + 最新一条在最前的折叠堆叠（index / scale / offset）
 *  • 悬停区域展开栈并暂停计时，移开后收起并恢复剩余计时
 *  • action 按钮触发回调后自动关闭；toast.promise 从 loading 更新为 success
 *
 * 注：不用 JSX 语法，统一用 h()，与 ui-combobox.test.ts 保持一致。
 *     布尔 data-* 遵循 Base UI 约定：为 true 时属性存在（空串），false 时属性不存在。
 */
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider, toast } from '@/ui'

const flush = async (): Promise<void> => {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
}

let wrapper: VueWrapper | null = null

function mountProvider(props: Record<string, unknown> = {}): VueWrapper {
  const Host = defineComponent({
    name: 'ToastTestHost',
    setup() {
      return () => h(ToastProvider, props, { default: () => h('div') })
    },
  })
  wrapper = mount(Host, { attachTo: document.body })
  return wrapper
}

function getRegion(position = 'bottom-right'): HTMLElement {
  return document.body.querySelector(`[data-position="${position}"]:not([data-index])`)!
}

function getItems(position = 'bottom-right'): HTMLElement[] {
  return Array.from(document.body.querySelectorAll(`[data-position="${position}"][data-index]`))
}

afterEach(() => {
  if (!vi.isFakeTimers()) vi.useFakeTimers()
  toast.destroy()
  vi.runAllTimers()
  if (wrapper) {
    wrapper.unmount()
    wrapper = null
  }
  vi.useRealTimers()
  document.body.querySelectorAll('[aria-live]').forEach((el) => el.remove())
})

describe('Toast · sonner 堆叠', () => {
  it('默认右下角位置，最新一条为 front，旧消息依次缩放与偏移', async () => {
    mountProvider()
    toast('第一条')
    toast.success('第二条')
    toast.error('第三条')
    await flush()

    expect(getRegion()).not.toBeNull()
    const items = getItems()
    expect(items).toHaveLength(3)

    // DOM 顺序为插入序（旧 → 新），front 在最后一条
    expect(items[2]!.hasAttribute('data-front')).toBe(true)
    expect(items[2]!.getAttribute('data-index')).toBe('0')
    expect(items[2]!.style.getPropertyValue('--scale')).toBe('1')
    expect(items[2]!.style.getPropertyValue('--offset-y')).toBe('0px')
    expect(items[2]!.querySelector('[role="alert"]')).not.toBeNull()

    expect(items[1]!.getAttribute('data-index')).toBe('1')
    expect(items[1]!.style.getPropertyValue('--scale')).toBe('0.95')
    expect(items[1]!.style.getPropertyValue('--offset-y')).toBe('-14px')

    expect(items[0]!.getAttribute('data-index')).toBe('2')
    expect(items[0]!.style.getPropertyValue('--scale')).toBe('0.9')
    expect(items[0]!.style.getPropertyValue('--offset-y')).toBe('-28px')
  })

  it('超过 visibleToasts 的旧卡片在折叠态隐藏、展开态可见', async () => {
    mountProvider({ visibleToasts: 2 })
    toast('1')
    toast('2')
    toast('3')
    toast('4')
    await flush()

    const region = getRegion()
    const items = getItems()
    expect(items[0]!.hasAttribute('data-hidden')).toBe(true)
    expect(items[1]!.hasAttribute('data-hidden')).toBe(true)
    expect(items[3]!.hasAttribute('data-hidden')).toBe(false)

    region.dispatchEvent(new MouseEvent('mouseenter'))
    await flush()

    expect(region.hasAttribute('data-expanded')).toBe(true)
    getItems().forEach((el) => {
      expect(el.hasAttribute('data-expanded')).toBe(true)
      expect(el.hasAttribute('data-hidden')).toBe(false)
    })

    region.dispatchEvent(new MouseEvent('mouseleave'))
    await flush()
    expect(region.hasAttribute('data-expanded')).toBe(false)
  })

  it('悬停展开期间暂停自动关闭计时，移开后按剩余时间恢复', async () => {
    vi.useFakeTimers()
    mountProvider()
    toast.success('自动消失', { duration: 1000 })
    await nextTick()

    const region = getRegion()

    vi.advanceTimersByTime(400)
    region.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()

    // 展开后再推进 2000ms 也不应关闭
    vi.advanceTimersByTime(2000)
    expect(document.body.querySelector('[data-type="success"]')).not.toBeNull()

    region.dispatchEvent(new MouseEvent('mouseleave'))
    await nextTick()

    // 剩余约 600ms，未到前仍在
    vi.advanceTimersByTime(500)
    expect(document.body.querySelector('[data-type="success"]')).not.toBeNull()

    // 再推进 200ms 跨过剩余 100ms 触发关闭（进入 ending），再推进退场时长后移除
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(getItems()[0]!.hasAttribute('data-ending-style')).toBe(true)

    vi.advanceTimersByTime(300)
    await nextTick()
    expect(document.body.querySelector('[data-type="success"]')).toBeNull()
  })

  it('点击 action 执行回调并关闭，toast.promise 从 loading 切到 success', async () => {
    mountProvider()
    const onAction = vi.fn()
    toast.error('操作失败', { action: { label: '重试', onClick: onAction } })
    toast.promise(Promise.resolve('ok'), {
      loading: '保存中',
      success: (v) => `保存成功：${v}`,
      error: '失败',
    })
    await flush()

    const buttons = Array.from(document.body.querySelectorAll('button'))
    const retryBtn = buttons.find((b) => b.textContent === '重试')
    expect(retryBtn).toBeDefined()
    retryBtn!.click()
    expect(onAction).toHaveBeenCalledTimes(1)
    await flush()

    await vi.waitFor(() => {
      const titles = Array.from(document.body.querySelectorAll('[role="status"]')).map(
        (el) => el.textContent ?? '',
      )
      expect(titles.some((t) => t.includes('保存成功：ok'))).toBe(true)
    })
  })
})
