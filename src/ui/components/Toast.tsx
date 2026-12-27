import {
  defineComponent,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
  type CSSProperties,
  type PropType,
  type VNodeChild,
} from 'vue'
import { CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert, X } from '@lucide/vue'
import { cx, dataAttr, isBrowser } from '../core'
import { Portal } from '../core/Portal'
import s from './Toast.module.scss'

/**
 * Toast —— sonner 风格的命令式轻提示。
 *
 * 为什么不用 Pinia / provide 注入：
 * toast() 要在组件外（请求拦截器、路由守卫、普通函数）被调用，
 * 拿不到组件实例。所以状态放在模块作用域的单例队列里，
 * ToastProvider 只负责「把队列渲染出来」并提供容器级配置（位置/上限/默认时长）。
 *
 * sonner 交互特征：
 *  • 默认折叠堆叠：最新一条在最前（index 0），旧消息依次往后偏移 14px、缩小 5%；
 *  • 悬停或键盘聚焦到通知栈时展开：各条按真实高度 + gap 完全摊开，同时暂停全部计时；
 *  • 支持沿「远离屏幕中心」的方向拖拽滑动关闭（未到阈值松手回弹）；
 *  • 超出 max 的记录先入队（visible=false），有 toast 移除后再补位。
 */

export type ToastPosition = 'top-left' | 'top' | 'top-right' | 'bottom-left' | 'bottom' | 'bottom-right'
export type ToastType = 'success' | 'info' | 'warning' | 'error' | 'loading'

export interface ToastAction {
  label: VNodeChild
  onClick?: () => void
}

export interface ToastOptions {
  /** 相同 key 会复用同一条 toast（内容原地替换，计时重置） */
  key?: string
  type?: ToastType
  title?: VNodeChild
  description?: VNodeChild
  /** 毫秒；<= 0 表示不自动关闭（loading 默认就不关） */
  duration?: number
  action?: ToastAction
  closable?: boolean
  position?: ToastPosition
  /** 覆盖内置图标 */
  icon?: VNodeChild
  onClose?: () => void
}

export interface ToastHandle {
  id: string
  close: () => void
  update: (options: Partial<ToastOptions>) => void
}

/**
 * 队列记录。内容字段刻意用 `unknown` 而不是 VNodeChild：
 * 记录会被放进 ref，Vue 的 UnwrapRef 会深度展开 VNodeChild 这种高度递归的类型，
 * 导致 TS 报 "Type instantiation is excessively deep"。渲染侧再断言回 VNodeChild。
 */
interface ToastRecord {
  id: string
  key?: string
  type: ToastType
  title?: unknown
  description?: unknown
  icon?: unknown
  action?: { label?: unknown; onClick?: () => void }
  duration: number
  closable: boolean
  position: ToastPosition
  visible: boolean
  closing: boolean
  paused: boolean
  remaining: number
  startedAt: number
  timer: number | null
  /** 实测高度，用于展开态按高度偏移 */
  height: number
  onClose?: () => void
}

export interface ToastPromiseMessages<T> {
  loading: VNodeChild
  success: VNodeChild | ((value: T) => VNodeChild)
  error: VNodeChild | ((error: unknown) => VNodeChild)
}

/* ---------------------------------------------------------------- 单例状态 */

const runtime = {
  max: 5,
  visibleToasts: 3,
  gap: 14,
  duration: 4000,
  position: 'bottom-right' as ToastPosition,
}

const records = ref<ToastRecord[]>([])
const expandedPositions = reactive(new Set<ToastPosition>())
let seed = 0

const POSITIONS: ToastPosition[] = ['top-left', 'top', 'top-right', 'bottom-left', 'bottom', 'bottom-right']

const POSITION_CLASS: Record<ToastPosition, string> = {
  'top-left': s.posTopLeft,
  top: s.posTop,
  'top-right': s.posTopRight,
  'bottom-left': s.posBottomLeft,
  bottom: s.posBottom,
  'bottom-right': s.posBottomRight,
}

/** 折叠态相邻卡片的露出间距与缩放步长（对齐 sonner） */
const STACK_OFFSET = 14
const SCALE_STEP = 0.05
/** 未测到高度时的兜底卡片高度 */
const FALLBACK_HEIGHT = 60
/** 退场动画时长，需与 SCSS 退场 transition 一致 */
const EXIT_DURATION = 240
/** 滑动关闭位移阈值（px） */
const SWIPE_THRESHOLD = 60

function visibleCount(position: ToastPosition): number {
  return records.value.filter((r) => r.position === position && r.visible && !r.closing).length
}

function clearTimer(record: ToastRecord): void {
  if (record.timer !== null) window.clearTimeout(record.timer)
  record.timer = null
}

function startTimer(record: ToastRecord, ms = record.duration): void {
  clearTimer(record)
  if (!isBrowser) return
  if (record.closing || record.paused) return
  if (record.type === 'loading' || record.duration <= 0 || ms <= 0) return
  record.remaining = ms
  record.startedAt = Date.now()
  record.timer = window.setTimeout(() => {
    record.timer = null
    closeToast(record.id)
  }, ms)
}

function applyPatch(record: ToastRecord, patch: Partial<ToastOptions>): void {
  if (patch.key !== undefined) record.key = patch.key
  if (patch.type !== undefined) record.type = patch.type
  if (patch.title !== undefined) record.title = patch.title
  if (patch.description !== undefined) record.description = patch.description
  if (patch.duration !== undefined) record.duration = patch.duration
  if (patch.action !== undefined) record.action = patch.action
  if (patch.closable !== undefined) record.closable = patch.closable
  if (patch.position !== undefined) record.position = patch.position
  if (patch.icon !== undefined) record.icon = patch.icon
  if (patch.onClose !== undefined) record.onClose = patch.onClose
}

function closeToast(id: string): void {
  const record = records.value.find((r) => r.id === id)
  if (!record || record.closing) return
  record.closing = true
  clearTimer(record)
  record.onClose?.()
  // 等退场动画跑完再真正移除
  window.setTimeout(() => removeRecord(id), EXIT_DURATION)
}

function removeRecord(id: string): void {
  const index = records.value.findIndex((r) => r.id === id)
  if (index < 0) return
  const record = records.value[index]!
  // 退场窗口里被同 key 的新 toast 复活了 → 取消这次移除
  if (!record.closing) return
  const [removed] = records.value.splice(index, 1)
  if (removed) promote(removed.position)
}

/** 队首补位：某个位置空出名额时，把最早排队的那条放出来 */
function promote(position: ToastPosition): void {
  if (visibleCount(position) >= runtime.max) return
  const next = records.value.find((r) => r.position === position && !r.visible && !r.closing)
  if (!next) return
  next.visible = true
  startTimer(next)
}

function push(options: ToastOptions | string): ToastHandle {
  const opts: ToastOptions = typeof options === 'string' ? { title: options } : options

  if (opts.key) {
    const existing = records.value.find((r) => r.key === opts.key)
    if (existing) {
      existing.closing = false
      applyPatch(existing, opts)
      startTimer(existing, existing.duration)
      return handleFor(existing.id)
    }
  }

  const position = opts.position ?? runtime.position
  const type = opts.type ?? 'info'
  const record: ToastRecord = {
    ...opts,
    id: `ui-toast-${++seed}`,
    type,
    duration: opts.duration ?? (type === 'loading' ? 0 : runtime.duration),
    closable: opts.closable ?? true,
    position,
    visible: visibleCount(position) < runtime.max,
    closing: false,
    paused: false,
    remaining: 0,
    startedAt: 0,
    timer: null,
    height: 0,
  }

  records.value.push(record)
  if (record.visible) startTimer(record)
  return handleFor(record.id)
}

function updateToast(id: string, patch: Partial<ToastOptions>): void {
  const record = records.value.find((r) => r.id === id)
  if (!record) return
  applyPatch(record, patch)
  startTimer(record, record.duration)
}

function handleFor(id: string): ToastHandle {
  return {
    id,
    close: () => closeToast(id),
    update: (patch) => updateToast(id, patch),
  }
}

function pauseToast(id: string): void {
  const record = records.value.find((r) => r.id === id)
  if (!record || record.closing) return
  if (record.timer !== null) {
    record.remaining = Math.max(0, record.remaining - (Date.now() - record.startedAt))
    clearTimer(record)
  }
  record.paused = true
}

function resumeToast(id: string): void {
  const record = records.value.find((r) => r.id === id)
  if (!record || !record.paused) return
  record.paused = false
  if (isBrowser && document.hidden) return
  startTimer(record, record.remaining > 0 ? record.remaining : record.duration)
}

/* ---------------------------------------------------------------- 栈展开 / 折叠 */

function expandPosition(position: ToastPosition): void {
  if (expandedPositions.has(position)) return
  expandedPositions.add(position)
  records.value.forEach((r) => {
    if (r.position === position && r.visible && !r.closing) pauseToast(r.id)
  })
}

function collapsePosition(position: ToastPosition): void {
  if (!expandedPositions.has(position)) return
  expandedPositions.delete(position)
  records.value.forEach((r) => {
    if (r.position === position && r.paused) resumeToast(r.id)
  })
}

function pauseAll(): void {
  records.value.forEach((r) => pauseToast(r.id))
}

function resumeUnexpanded(): void {
  records.value.forEach((r) => {
    if (!expandedPositions.has(r.position)) resumeToast(r.id)
  })
}

/* ---------------------------------------------------------------- 命令式 API */

export interface ToastApi {
  (options: ToastOptions | string): ToastHandle
  success: (title: VNodeChild, options?: Partial<ToastOptions>) => ToastHandle
  info: (title: VNodeChild, options?: Partial<ToastOptions>) => ToastHandle
  warning: (title: VNodeChild, options?: Partial<ToastOptions>) => ToastHandle
  error: (title: VNodeChild, options?: Partial<ToastOptions>) => ToastHandle
  loading: (title: VNodeChild, options?: Partial<ToastOptions>) => ToastHandle
  promise: <T>(
    promise: Promise<T>,
    messages: ToastPromiseMessages<T>,
    options?: Partial<ToastOptions>,
  ) => Promise<T>
  close: (id: string) => void
  destroy: () => void
}

export const toast = ((options: ToastOptions | string) => push(options)) as ToastApi

toast.success = (title, options) => push({ ...options, type: 'success', title })
toast.info = (title, options) => push({ ...options, type: 'info', title })
toast.warning = (title, options) => push({ ...options, type: 'warning', title })
toast.error = (title, options) => push({ ...options, type: 'error', title })
toast.loading = (title, options) => push({ ...options, type: 'loading', title })

toast.promise = <T,>(
  promise: Promise<T>,
  messages: ToastPromiseMessages<T>,
  options?: Partial<ToastOptions>,
): Promise<T> => {
  const handle = push({
    ...options,
    type: 'loading',
    title: messages.loading,
    duration: 0,
    closable: options?.closable ?? false,
  })

  promise.then(
    (value) => {
      const title =
        typeof messages.success === 'function'
          ? (messages.success as (v: T) => VNodeChild)(value)
          : messages.success
      handle.update({
        type: 'success',
        title,
        duration: options?.duration ?? runtime.duration,
        closable: options?.closable ?? true,
      })
    },
    (error: unknown) => {
      const title =
        typeof messages.error === 'function'
          ? (messages.error as (e: unknown) => VNodeChild)(error)
          : messages.error
      handle.update({
        type: 'error',
        title,
        duration: options?.duration ?? runtime.duration,
        closable: options?.closable ?? true,
      })
    },
  )

  return promise
}

toast.close = (id) => closeToast(id)
toast.destroy = () => {
  records.value.slice().forEach((record) => closeToast(record.id))
}

/* ---------------------------------------------------------------- 门面 */

type ToastShorthand = (content: VNodeChild, options?: Partial<ToastOptions>) => ToastHandle

/** message —— 顶部轻提示（对齐 AntD message） */
export const message = {
  open: (content: VNodeChild, options?: Partial<ToastOptions>): ToastHandle =>
    push({ position: 'top', closable: false, ...options, type: options?.type ?? 'info', title: content }),
  success: ((content, options) => message.open(content, { ...options, type: 'success' })) as ToastShorthand,
  info: ((content, options) => message.open(content, { ...options, type: 'info' })) as ToastShorthand,
  warning: ((content, options) => message.open(content, { ...options, type: 'warning' })) as ToastShorthand,
  error: ((content, options) => message.open(content, { ...options, type: 'error' })) as ToastShorthand,
  loading: ((content, options) => message.open(content, { ...options, type: 'loading' })) as ToastShorthand,
  destroy: (): void => toast.destroy(),
}

/** notification —— 带标题的通知卡片（对齐 AntD notification） */
export const notification = {
  open: (options: ToastOptions): ToastHandle =>
    push({ position: 'top-right', closable: true, ...options }),
  success: (title: VNodeChild, description?: VNodeChild, options?: Partial<ToastOptions>): ToastHandle =>
    notification.open({ ...options, type: 'success', title, description }),
  info: (title: VNodeChild, description?: VNodeChild, options?: Partial<ToastOptions>): ToastHandle =>
    notification.open({ ...options, type: 'info', title, description }),
  warning: (title: VNodeChild, description?: VNodeChild, options?: Partial<ToastOptions>): ToastHandle =>
    notification.open({ ...options, type: 'warning', title, description }),
  error: (title: VNodeChild, description?: VNodeChild, options?: Partial<ToastOptions>): ToastHandle =>
    notification.open({ ...options, type: 'error', title, description }),
  destroy: (): void => toast.destroy(),
}

/* ---------------------------------------------------------------- 渲染层 */

function renderDefaultIcon(type: ToastType) {
  switch (type) {
    case 'success':
      return <CircleCheck size={18} strokeWidth={2} />
    case 'info':
      return <Info size={18} strokeWidth={2} />
    case 'warning':
      return <TriangleAlert size={18} strokeWidth={2} />
    case 'error':
      return <CircleX size={18} strokeWidth={2} />
    case 'loading':
      return <LoaderCircle size={18} strokeWidth={2} class={s.spinnerIcon} />
  }
}

/** 滑动主方向与「远离屏幕中心」的正方向 */
function swipeConfigFor(position: ToastPosition): { axis: 'x' | 'y'; sign: 1 | -1 } {
  if (position === 'top') return { axis: 'y', sign: -1 }
  if (position === 'bottom') return { axis: 'y', sign: 1 }
  const rightSide = position.endsWith('right')
  return { axis: 'x', sign: rightSide ? 1 : -1 }
}

const ToastItem = defineComponent({
  name: 'UIToastItem',
  props: {
    record: { type: Object as PropType<ToastRecord>, required: true },
    /** 距离栈顶（最新一条）的序号，0 为最前 */
    index: { type: Number, required: true },
    /** 展开态的累计 Y 偏移（已带正负号） */
    expandedOffset: { type: Number, required: true },
    expanded: { type: Boolean, required: true },
    visibleToasts: { type: Number, required: true },
    gap: { type: Number, required: true },
  },
  setup(props) {
    const rootEl = ref<HTMLElement | null>(null)
    const starting = ref(true)
    let raf = 0
    let resizeObserver: ResizeObserver | null = null

    // 拖拽状态用普通变量记录瞬时轨迹，render 只依赖 ref
    let tracking = false
    let startX = 0
    let startY = 0
    const dragging = ref(false)
    const swipedOut = ref(false)
    const swipeOffset = ref({ x: 0, y: 0 })

    onMounted(() => {
      const measure = (): void => {
        if (rootEl.value) props.record.height = rootEl.value.offsetHeight
      }
      measure()
      if (isBrowser && typeof ResizeObserver !== 'undefined' && rootEl.value) {
        resizeObserver = new ResizeObserver(measure)
        resizeObserver.observe(rootEl.value)
      }

      if (!isBrowser) {
        starting.value = false
        return
      }
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => {
          starting.value = false
        })
      })
    })

    onBeforeUnmount(() => {
      if (raf) cancelAnimationFrame(raf)
      resizeObserver?.disconnect()
      resizeObserver = null
      tracking = false
    })

    function onPointerDown(e: PointerEvent): void {
      if (swipedOut.value || props.record.closing) return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      const target = e.target as HTMLElement | null
      if (target?.closest('button, a, input, textarea, [data-no-swipe]')) return

      tracking = true
      dragging.value = false
      startX = e.clientX
      startY = e.clientY
      pauseToast(props.record.id)
      try {
        rootEl.value?.setPointerCapture?.(e.pointerId)
      } catch {
        // happy-dom 等环境不支持 pointer capture 时静默降级
      }
    }

    function onPointerMove(e: PointerEvent): void {
      if (!tracking) return
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      const { axis, sign } = swipeConfigFor(props.record.position)
      const rawPrimary = axis === 'x' ? dx : dy

      if (!dragging.value) {
        if (Math.abs(rawPrimary) < 6) return
        dragging.value = true
      }

      // 往回（朝屏幕内侧）拖时给 0.2 阻尼，往外拖正常跟手
      const primary = rawPrimary * sign < 0 ? rawPrimary * 0.2 : rawPrimary
      const secondary = (axis === 'x' ? dy : dx) * 0.15
      swipeOffset.value =
        axis === 'x' ? { x: primary, y: secondary } : { x: secondary, y: primary }
    }

    function finishPointer(e: PointerEvent, cancelled = false): void {
      if (!tracking) return
      tracking = false
      try {
        rootEl.value?.releasePointerCapture?.(e.pointerId)
      } catch {
        // 忽略
      }

      const { axis, sign } = swipeConfigFor(props.record.position)
      const primary = axis === 'x' ? swipeOffset.value.x : swipeOffset.value.y

      if (!cancelled && dragging.value && primary * sign >= SWIPE_THRESHOLD) {
        // 超过阈值：沿滑动方向滑出并关闭
        swipedOut.value = true
        swipeOffset.value = axis === 'x' ? { x: sign * 640, y: swipeOffset.value.y } : { x: swipeOffset.value.x, y: sign * 640 }
        closeToast(props.record.id)
        return
      }

      // 未达阈值：回弹
      dragging.value = false
      swipeOffset.value = { x: 0, y: 0 }
      if (!props.expanded && !(isBrowser && document.hidden)) {
        resumeToast(props.record.id)
      }
    }

    return () => {
      const record = props.record
      const isBottom = record.position.startsWith('bottom')
      const dirSign = isBottom ? -1 : 1
      const hidden = !props.expanded && props.index >= props.visibleToasts
      const offsetY = props.expanded
        ? props.expandedOffset
        : props.index * STACK_OFFSET * dirSign
      const scale = props.expanded ? 1 : Math.max(0, 1 - props.index * SCALE_STEP)
      const opacity = hidden ? 0 : 1

      const itemStyle = {
        '--offset-y': `${offsetY}px`,
        '--scale': String(scale),
        '--stack-opacity': String(opacity),
        '--stack-z': String(100 - props.index),
      } as CSSProperties

      const primaryDelta = record.position === 'top' || record.position === 'bottom' ? swipeOffset.value.y : swipeOffset.value.x
      const swipeOpacity = swipedOut.value ? 0 : dragging.value ? Math.max(0.35, 1 - Math.abs(primaryDelta) / 280) : undefined

      const cardStyle: CSSProperties = {
        transform:
          swipeOffset.value.x !== 0 || swipeOffset.value.y !== 0
            ? `translate3d(${swipeOffset.value.x}px, ${swipeOffset.value.y}px, 0)`
            : undefined,
        opacity: swipeOpacity,
      }

      return (
        <div
          ref={rootEl}
          class={s.item}
          style={itemStyle}
          data-position={record.position}
          data-index={props.index}
          data-front={dataAttr(props.index === 0)}
          data-expanded={dataAttr(props.expanded)}
          data-hidden={dataAttr(hidden)}
          data-starting-style={dataAttr(starting.value)}
          data-ending-style={dataAttr(record.closing)}
          data-swiped-out={dataAttr(swipedOut.value)}
        >
          <div
            class={s.toast}
            style={cardStyle}
            role={record.type === 'error' ? 'alert' : 'status'}
            data-type={record.type}
            data-axis={swipeConfigFor(record.position).axis}
            data-swiping={dataAttr(dragging.value)}
            data-swiped-out={dataAttr(swipedOut.value)}
            onPointerdown={onPointerDown}
            onPointermove={onPointerMove}
            onPointerup={(e) => finishPointer(e)}
            onPointercancel={(e) => finishPointer(e, true)}
          >
            <span class={s.icon} data-type={record.type} aria-hidden="true">
              {record.icon !== undefined ? (record.icon as VNodeChild) : renderDefaultIcon(record.type)}
            </span>

            <div class={s.body}>
              {record.title !== undefined ? (
                <div class={s.title}>{record.title as VNodeChild}</div>
              ) : null}
              {record.description !== undefined ? (
                <div class={s.description}>{record.description as VNodeChild}</div>
              ) : null}
            </div>

            {record.action ? (
              <button
                type="button"
                class={s.action}
                onClick={() => {
                  record.action?.onClick?.()
                  closeToast(record.id)
                }}
              >
                {record.action.label as VNodeChild}
              </button>
            ) : null}

            {record.closable ? (
              <button
                type="button"
                class={s.close}
                aria-label="关闭"
                onClick={() => closeToast(record.id)}
              >
                <X size={14} strokeWidth={2} />
              </button>
            ) : null}
          </div>
        </div>
      )
    }
  },
})

export const ToastProvider = defineComponent({
  name: 'UIToastProvider',
  props: {
    /** 默认方位（toast() 不传 position 时生效），sonner 默认为右下角 */
    position: { type: String as PropType<ToastPosition>, default: 'bottom-right' },
    /** 每个方位最多同时挂载几条（超出的排队补位） */
    max: { type: Number, default: 5 },
    /** 折叠态最多叠放几条可见（更旧的藏在后面，展开后全部露出） */
    visibleToasts: { type: Number, default: 3 },
    /** 展开态卡片之间的间距（px） */
    gap: { type: Number, default: 14 },
    duration: { type: Number, default: 4000 },
  },
  setup(props, { slots }) {
    runtime.max = props.max
    runtime.duration = props.duration
    runtime.position = props.position
    runtime.visibleToasts = props.visibleToasts
    runtime.gap = props.gap

    watch(
      () => [props.max, props.duration, props.position, props.visibleToasts, props.gap] as const,
      () => {
        runtime.max = props.max
        runtime.duration = props.duration
        runtime.position = props.position
        runtime.visibleToasts = props.visibleToasts
        runtime.gap = props.gap
      },
    )

    function onVisibilityChange(): void {
      if (document.hidden) pauseAll()
      else resumeUnexpanded()
    }

    onMounted(() => {
      if (isBrowser) document.addEventListener('visibilitychange', onVisibilityChange)
    })

    onBeforeUnmount(() => {
      if (isBrowser) document.removeEventListener('visibilitychange', onVisibilityChange)
      expandedPositions.clear()
    })

    /** 展开态下第 index 条（从前数）需要往上/下让出的高度 */
    function expandedOffsetFor(items: ToastRecord[], idx: number, position: ToastPosition): number {
      const sign = position.startsWith('bottom') ? -1 : 1
      let sum = 0
      // idx 在插入序里，比它晚插入的（idx+1 往后）是排在它前面的新 toast
      for (let i = idx + 1; i < items.length; i++) {
        sum += items[i]!.height || FALLBACK_HEIGHT
      }
      return (sum + (items.length - 1 - idx) * props.gap) * sign
    }

    return () => (
      <>
        {slots.default?.()}
        <Portal>
          <div class={s.viewport} aria-live="polite" aria-atomic="false">
            {POSITIONS.map((position) => {
              const items = records.value.filter((r) => r.position === position && r.visible)
              const expanded = expandedPositions.has(position)
              return (
                <div
                  key={position}
                  class={cx(s.region, POSITION_CLASS[position])}
                  data-position={position}
                  data-expanded={dataAttr(expanded)}
                  onMouseenter={() => expandPosition(position)}
                  onMouseleave={() => collapsePosition(position)}
                  onFocusin={() => expandPosition(position)}
                  onFocusout={(e) => {
                    const next = e.relatedTarget as Node | null
                    if (!next || !(e.currentTarget as HTMLElement).contains(next)) {
                      collapsePosition(position)
                    }
                  }}
                >
                  {items.map((record, idx) => (
                    <ToastItem
                      key={record.id}
                      record={record}
                      index={items.length - 1 - idx}
                      expandedOffset={expandedOffsetFor(items, idx, position)}
                      expanded={expanded}
                      visibleToasts={props.visibleToasts}
                      gap={props.gap}
                    />
                  ))}
                </div>
              )
            })}
          </div>
        </Portal>
      </>
    )
  },
})

/** 调试 / 测试用：读取当前队列快照 */
export const getToasts = (): readonly ToastRecord[] => records.value
