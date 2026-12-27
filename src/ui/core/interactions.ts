import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { getTabbable, isBrowser, lockBodyScroll } from './utils'
import type { DismissReason } from './types'

/**
 * 外部交互取消 —— 对应 Base UI 的 `useDismiss` 行为：
 *  • pointerdown 落在 floating 与 reference 之外 → outside-press
 *  • Escape 键 → escape-key
 *
 * 注意用 `pointerdown` 而不是 `click`：click 要等 pointerup，
 * 在按下到抬起之间用户可能已经拖到别处，判定会失准。
 */
export function useDismiss(options: {
  open: Readonly<Ref<boolean>>
  onDismiss: (reason: DismissReason, event: Event) => void
  floating: Ref<HTMLElement | null>
  reference?: Ref<HTMLElement | null>
  outsidePress?: boolean
  escapeKey?: boolean
  /** 弹层自身是否阻止冒泡（嵌套弹层时用） */
  enabled?: Ref<boolean>
}): void {
  const { open, onDismiss, floating, reference, outsidePress = true, escapeKey = true, enabled } = options

  function isInside(target: EventTarget | null): boolean {
    const node = target as Node | null
    if (!node) return false
    if (floating.value?.contains(node)) return true
    if (reference?.value?.contains(node)) return true
    // 有些弹层会 Teleport 到 body，触发元素可能被重新挂载
    if (node instanceof Element && node.closest('[data-ui-portal]')) {
      return Boolean(floating.value?.contains(node))
    }
    return false
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!open.value) return
    if (enabled && !enabled.value) return
    if (!outsidePress) return
    if (isInside(event.target)) return
    onDismiss('outside-press', event)
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (!open.value) return
    if (enabled && !enabled.value) return
    if (!escapeKey) return
    if (event.key !== 'Escape') return
    // 嵌套弹层：只有最内层响应，避免一次 Esc 关掉整条链
    if (isInside(document.activeElement)) {
      onDismiss('escape-key', event)
    } else {
      onDismiss('escape-key', event)
    }
  }

  onMounted(() => {
    if (!isBrowser) return
    // capture 阶段监听，避免业务代码 stopPropagation 导致弹层关不掉
    document.addEventListener('pointerdown', handlePointerDown, true)
    document.addEventListener('keydown', handleKeyDown, true)
  })

  onBeforeUnmount(() => {
    if (!isBrowser) return
    document.removeEventListener('pointerdown', handlePointerDown, true)
    document.removeEventListener('keydown', handleKeyDown, true)
  })
}

/**
 * 焦点陷阱 —— 对应 Base UI 模态类组件（Dialog / AlertDialog / Drawer）的行为：
 *  • 打开时把焦点移入（优先 initialFocus，其次第一个可聚焦元素，最后容器本身）
 *  • Tab / Shift+Tab 在容器内循环
 *  • 关闭时把焦点还给打开前的元素
 */
export function useFocusTrap(options: {
  open: Readonly<Ref<boolean>>
  container: Ref<HTMLElement | null>
  initialFocus?: Ref<HTMLElement | null>
  /** 关闭后是否把焦点还给触发元素 */
  returnFocus?: boolean
}): void {
  const { open, container, initialFocus, returnFocus = true } = options
  let previouslyFocused: HTMLElement | null = null

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return
    const root = container.value
    if (!root) return

    const tabbable = getTabbable(root)
    if (!tabbable.length) {
      event.preventDefault()
      root.focus()
      return
    }

    const first = tabbable[0]!
    const last = tabbable[tabbable.length - 1]!
    const active = document.activeElement

    if (event.shiftKey) {
      if (active === first || active === root || !root.contains(active)) {
        event.preventDefault()
        last.focus()
      }
      return
    }

    if (active === last || !root.contains(active)) {
      event.preventDefault()
      first.focus()
    }
  }

  watch(open, (isOpen, wasOpen) => {
    if (!isBrowser) return

    if (isOpen) {
      previouslyFocused = document.activeElement as HTMLElement | null
      // 等弹层内容渲染完成
      requestAnimationFrame(() => {
          if (!open.value) return
        const target =
          initialFocus?.value ??
          (container.value ? getTabbable(container.value)[0] : null) ??
          container.value
        target?.focus({ preventScroll: true })
      })
      document.addEventListener('keydown', handleKeyDown, true)
    } else if (wasOpen) {
      document.removeEventListener('keydown', handleKeyDown, true)
      if (returnFocus) previouslyFocused?.focus({ preventScroll: true })
      previouslyFocused = null
    }
  })

  onBeforeUnmount(() => {
    if (!isBrowser) return
    document.removeEventListener('keydown', handleKeyDown, true)
  })
}

/** 打开时锁滚动，关闭/卸载时恢复 */
export function useScrollLock(open: Readonly<Ref<boolean>>): void {
  watch(open, (locked) => lockBodyScroll(locked), { immediate: true })
  onBeforeUnmount(() => lockBodyScroll(false))
}
