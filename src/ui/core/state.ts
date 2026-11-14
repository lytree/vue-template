import { computed, nextTick, ref, watch, type Ref } from 'vue'

/**
 * 受控 / 非受控双模式状态。
 *
 * 对应 Base UI 每个组件统一的 `value` / `defaultValue` / `onValueChange` 三件套：
 *  • 传入 `prop`（非 undefined）→ 受控：内部不存状态，只回调
 *  • 不传 `prop`                → 非受控：内部存状态
 */
export function useControllableState<T>(options: {
  /** 外部受控值；返回 undefined 表示非受控 */
  prop?: () => T | undefined
  /** 非受控初始值 */
  defaultProp: T
  /** 状态变更回调（受控/非受控都会触发） */
  onChange?: (value: T) => void
}): readonly [Readonly<Ref<T>>, (next: T | ((prev: T) => T)) => void] {
  const inner = ref(options.defaultProp) as Ref<T>

  const isControlled = computed(() => options.prop?.() !== undefined)
  const state = computed<T>(() => (isControlled.value ? (options.prop!() as T) : inner.value))

  function setState(next: T | ((prev: T) => T)): void {
    const prev = state.value
    const resolved =
      typeof next === 'function' ? (next as (p: T) => T)(prev) : next

    if (Object.is(prev, resolved)) return
    if (!isControlled.value) inner.value = resolved
    options.onChange?.(resolved)
  }

  return [state as Readonly<Ref<T>>, setState] as const
}

/** 下一帧（两次 rAF，确保浏览器已经应用初始样式，动画才能触发） */
export function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}

export type PresenceStatus = 'starting' | 'ending' | 'idle'

/**
 * 存在状态机 —— 支撑 Base UI 的 `data-starting-style` / `data-ending-style`。
 *
 * 打开：立刻挂载 → 打上 starting 标记 → 下一帧摘掉（CSS transition 从此生效）
 * 关闭：打上 ending 标记 → 等动画跑完再真正卸载
 *
 * `duration` 是兜底超时：用户可能禁用了动画、或没写 transition，
 * 这时不能无限等，按 duration 收尾。
 */
export function usePresence(
  open: Readonly<Ref<boolean>>,
  elementRef: Ref<HTMLElement | null>,
  options: { duration?: number; keepMounted?: boolean } = {},
): {
  mounted: Ref<boolean>
  status: Ref<PresenceStatus>
  /** 已挂载即视为「处于 DOM 中」，与 open 的区别在于退出动画期间仍为 true */
  present: Readonly<Ref<boolean>>
} {
  const duration = options.duration ?? 200
  const mounted = ref(Boolean(open.value) || Boolean(options.keepMounted))
  const status = ref<PresenceStatus>('idle')
  let token = 0

  function waitForExit(el: HTMLElement | null): Promise<void> {
    if (!el) return Promise.resolve()
    return new Promise((resolve) => {
      let done = false
      const finish = () => {
        if (done) return
        done = true
        el.removeEventListener('transitionend', onEnd)
        el.removeEventListener('animationend', onEnd)
        clearTimeout(timer)
        resolve()
      }
      const onEnd = (event: Event) => {
        // 只认发生在自身上的动画，忽略子元素冒泡
        if (event.target === el) finish()
      }
      el.addEventListener('transitionend', onEnd)
      el.addEventListener('animationend', onEnd)
      const timer = setTimeout(finish, duration + 50)
    })
  }

  watch(open, async (isOpen) => {
    const current = ++token

    if (isOpen) {
      mounted.value = true
      // 等 DOM 真正插入后再打 starting 标记
      await nextTick()
      if (current !== token) return
      status.value = 'starting'
      await nextFrame()
      if (current !== token) return
      status.value = 'idle'
      return
    }

    if (!mounted.value) return
    status.value = 'ending'
    if (options.keepMounted) {
      await nextFrame()
      if (current === token) status.value = 'idle'
      return
    }
    await waitForExit(elementRef.value)
    if (current !== token) return
    status.value = 'idle'
    mounted.value = false
  })

  const present = computed(() => mounted.value)

  return { mounted, status, present }
}

/** 定时器集合，卸载时统一清理 */
export function useTimeoutRegistry(): {
  set: (fn: () => void, delay: number) => number
  clear: (id: number) => void
  clearAll: () => void
} {
  const ids = new Set<number>()
  return {
    set(fn, delay) {
      const id = window.setTimeout(() => {
        ids.delete(id)
        fn()
      }, delay)
      ids.add(id)
      return id
    },
    clear(id) {
      window.clearTimeout(id)
      ids.delete(id)
    },
    clearAll() {
      ids.forEach((id) => window.clearTimeout(id))
      ids.clear()
    },
  }
}
