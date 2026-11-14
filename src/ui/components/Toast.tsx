import {
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
  type VNodeChild,
} from 'vue'
import { cx, dataAttr, isBrowser } from '../core'
import { Portal } from '../core/Portal'
import s from './Toast.module.scss'

/**
 * Toast —— 转译自 Base UI `Toast` 的命令式用法。
 *
 * 为什么不用 Pinia / provide 注入：
 * toast() 要在组件外（请求拦截器、路由守卫、普通函数）被调用，
 * 拿不到组件实例。所以状态放在模块作用域的单例队列里，
 * ToastProvider 只负责「把队列渲染出来」并提供容器级配置（位置/上限/默认时长）。
 *
 * 排队策略：每个位置独立计数，超出 max 的记录先入队（visible=false），
 * 等某条真正移除后再提升一条，保证同一时刻最多 N 条在动。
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
  duration: 3000,
  position: 'top-right' as ToastPosition,
}

const records = ref<ToastRecord[]>([])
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
  // 等退场动画跑完再真正移除；DOM 端用 data-ending-style 驱动
  window.setTimeout(() => removeRecord(id), 200)
}

function removeRecord(id: string): void {
  const index = records.value.findIndex((r) => r.id === id)
  if (index < 0) return
  const record = records.value[index]!
  // 200ms 退场窗口里被同 key 的新 toast 复活了 → 取消这次移除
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
  if (!record || record.timer === null) return
  record.paused = true
  record.remaining = Math.max(0, record.remaining - (Date.now() - record.startedAt))
  clearTimer(record)
}

function resumeToast(id: string): void {
  const record = records.value.find((r) => r.id === id)
  if (!record || !record.paused) return
  record.paused = false
  startTimer(record, record.remaining > 0 ? record.remaining : record.duration)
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
    closable: false,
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

const ICON_TEXT: Record<ToastType, string> = {
  success: '\u2713',
  info: 'i',
  warning: '!',
  error: '\u2715',
  loading: '',
}

const ToastItem = defineComponent({
  name: 'UIToastItem',
  props: {
    record: { type: Object as PropType<ToastRecord>, required: true },
  },
  setup(props) {
    // 首帧带 starting 标记 → 次帧摘掉 → transition 才从起点跑到终点
    const starting = ref(true)
    let raf = 0

    onMounted(() => {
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
    })

    return () => {
      const record = props.record
      return (
        <div
          class={s.toast}
          role={record.type === 'error' ? 'alert' : 'status'}
          data-type={record.type}
          data-position={record.position}
          data-starting-style={dataAttr(starting.value)}
          data-ending-style={dataAttr(record.closing)}
          onMouseenter={() => pauseToast(record.id)}
          onMouseleave={() => resumeToast(record.id)}
        >
          <span class={s.icon} data-type={record.type} aria-hidden="true">
            {record.icon !== undefined ? (
              (record.icon as VNodeChild)
            ) : record.type === 'loading' ? (
              <span class={s.spinner} />
            ) : (
              ICON_TEXT[record.type]
            )}
          </span>

          <div class={s.body}>
            {record.title !== undefined ? (
              <div class={s.title}>{record.title as VNodeChild}</div>
            ) : null}
            {record.description !== undefined ? (
              <div class={s.description}>{record.description as VNodeChild}</div>
            ) : null}
            {record.action ? (
              <button
                type="button"
                class={s.action}
                onClick={() => {
                  record.action?.onClick?.()
                }}
              >
                {record.action.label as VNodeChild}
              </button>
            ) : null}
          </div>

          {record.closable ? (
            <button
              type="button"
              class={s.close}
              aria-label="关闭"
              onClick={() => closeToast(record.id)}
            >
              {'\u00d7'}
            </button>
          ) : null}
        </div>
      )
    }
  },
})

export const ToastProvider = defineComponent({
  name: 'UIToastProvider',
  props: {
    /** 默认方位（toast() 不传 position 时生效） */
    position: { type: String as PropType<ToastPosition>, default: 'top-right' },
    /** 每个方位最多同时展示几条 */
    max: { type: Number, default: 5 },
    duration: { type: Number, default: 3000 },
  },
  setup(props, { slots }) {
    runtime.max = props.max
    runtime.duration = props.duration
    runtime.position = props.position

    watch(
      () => [props.max, props.duration, props.position] as const,
      () => {
        runtime.max = props.max
        runtime.duration = props.duration
        runtime.position = props.position
      },
    )

    return () => (
      <>
        {slots.default?.()}
        <Portal>
          <div class={s.viewport} aria-live="polite" aria-atomic="false">
            {POSITIONS.map((position) => {
              const items = records.value.filter((r) => r.position === position && r.visible)
              return (
                <div
                  key={position}
                  class={cx(s.region, POSITION_CLASS[position])}
                  data-position={position}
                >
                  {items.map((record) => (
                    <ToastItem key={record.id} record={record} />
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
