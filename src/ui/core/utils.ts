/** 通用工具：class 合并 / data-* 状态属性 / 平台判定 */

/**
 * 合并 class，过滤掉 false / null / undefined。
 * 比 `classnames` 轻，且完全类型安全。
 */
export function cx(...args: Array<string | false | null | undefined | Record<string, boolean>>): string {
  const out: string[] = []
  for (const arg of args) {
    if (!arg) continue
    if (typeof arg === 'string') {
      out.push(arg)
      continue
    }
    for (const [key, on] of Object.entries(arg)) {
      if (on) out.push(key)
    }
  }
  return out.join(' ')
}

/**
 * Base UI 的 CSS 状态约定：`[data-open]` 存在即命中，值是空串或 "true" 都行。
 * 返回 `''` 而非 `true`，避免 Vue 渲染出 `data-open="true"` 这种噪声值。
 */
export function dataAttr(value: unknown): '' | undefined {
  return value ? '' : undefined
}

/** 是否处于浏览器环境（测试 / SSR 保护） */
export const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined'

/** 是否是 Apple 设备（用于 PointerEvent 兼容分支） */
export function isIOS(): boolean {
  if (!isBrowser) return false
  return /iP(hone|ad|od)/.test(navigator.userAgent)
}

/** 是否用户偏好减少动效 */
export function prefersReducedMotion(): boolean {
  if (!isBrowser) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * 把 placement 字符串（如 `bottom-start`）拆成 side + align。
 * Floating UI 返回的 `bottom` 视为 `align: 'center'`。
 */
export function parsePlacement(placement: string): { side: string; align: string } {
  const [side, align = 'center'] = placement.split('-')
  return { side, align }
}

/** 取元素内可聚焦的子元素（按 DOM 顺序） */
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'object',
  'embed',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export function getTabbable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0,
  )
}

/** 阻止页面滚动（Dialog / Menu 打开时） */
export function lockBodyScroll(locked: boolean): void {
  if (!isBrowser) return
  const { body } = document
  if (locked) {
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`
  } else {
    body.style.overflow = ''
    body.style.paddingRight = ''
  }
}
