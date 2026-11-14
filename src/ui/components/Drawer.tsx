import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  type CSSProperties,
  type PropType,
  type Ref,
} from 'vue'
import {
  createContext,
  cx,
  dataAttr,
  useControllableState,
  useDismiss,
  useFocusTrap,
  usePresence,
  useScrollLock,
  type PresenceStatus,
} from '../core'
import { Portal } from '../core/Portal'
import s from './Drawer.module.scss'

/**
 * Drawer —— 转译自 Base UI `Drawer`（模态，四边滑入）。
 *
 * 焦点与滚动直接复用 Dialog 的那套 core 逻辑（useFocusTrap / useScrollLock），
 * 不另写一份：抽屉和居中弹窗在这两点上没有语义差异。
 *
 * 动画用 transition 而不是 animation，因为 swipeToDismiss 需要在拖拽期间
 * 把 transform 绑定到指针位移上；animation 会覆盖内联 transform。
 * presence 的 starting 标记在首帧前就打上，所以首帧就在屏幕外，不会闪。
 */

export type DrawerSide = 'top' | 'right' | 'bottom' | 'left'

interface DrawerContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean, event?: Event, reason?: string) => void
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  side: Readonly<Ref<DrawerSide>>
  size: Readonly<Ref<string | number | undefined>>
  modal: Readonly<Ref<boolean>>
  swipeToDismiss: Readonly<Ref<boolean>>
  dismissible: Readonly<Ref<boolean>>
  popupRef: Ref<HTMLElement | null>
  titleId: string
  descriptionId: string
  hasTitle: Ref<boolean>
  hasDescription: Ref<boolean>
}

const DrawerCtx = createContext<DrawerContextValue>('Drawer')

const Root = defineComponent({
  name: 'UIDrawerRoot',
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    onOpenChange: {
      type: Function as PropType<(open: boolean, event?: Event, reason?: string) => void>,
      default: undefined,
    },
    side: { type: String as PropType<DrawerSide>, default: 'right' },
    /** 宽度（左右）/ 高度（上下），数字按 px 处理 */
    size: { type: [String, Number] as PropType<string | number>, default: undefined },
    modal: { type: Boolean, default: true },
    /** 遮罩点击 / Esc 是否可关闭 */
    dismissible: { type: Boolean, default: true },
    swipeToDismiss: { type: Boolean, default: true },
  },
  setup(props, { slots }) {
    const [open, setOpenState] = useControllableState<boolean>({
      prop: () => props.open,
      defaultProp: props.defaultOpen,
    })

    function setOpen(next: boolean, event?: Event, reason?: string): void {
      if (next === open.value) return
      if (
        !next &&
        !props.dismissible &&
        reason !== 'close-press' &&
        reason !== 'imperative-action'
      ) {
        return
      }
      setOpenState(next)
      props.onOpenChange?.(next, event, reason)
    }

    const popupRef = ref<HTMLElement | null>(null)
    const hasTitle = ref(false)
    const hasDescription = ref(false)

    const { mounted, status } = usePresence(open, popupRef)

    useScrollLock(computed(() => open.value && props.modal))
    useFocusTrap({ open, container: popupRef, returnFocus: true })

    useDismiss({
      open,
      floating: popupRef,
      // 遮罩点击由 Backdrop 自己处理，这里只接 Esc
      outsidePress: false,
      onDismiss: (_reason, event) => setOpen(false, event, 'escape-key'),
    })

    DrawerCtx.provide({
      open,
      setOpen,
      mounted,
      status,
      side: computed(() => props.side),
      size: computed(() => props.size),
      modal: computed(() => props.modal),
      swipeToDismiss: computed(() => props.swipeToDismiss),
      dismissible: computed(() => props.dismissible),
      popupRef,
      titleId: useId(),
      descriptionId: useId(),
      hasTitle,
      hasDescription,
    })

    return () => slots.default?.()
  },
})

const Trigger = defineComponent({
  name: 'UIDrawerTrigger',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
    disabled: { type: Boolean, default: false },
  },
  emits: {
    click: (_event: MouseEvent) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const ctx = DrawerCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          type={props.as === 'button' ? 'button' : undefined}
          aria-haspopup="dialog"
          aria-expanded={ctx.open.value}
          data-state={ctx.open.value ? 'open' : 'closed'}
          data-disabled={dataAttr(props.disabled)}
          class={cx(s.trigger, attrs.class as string)}
          onClick={(event: MouseEvent) => {
            if (props.disabled) {
              event.preventDefault()
              return
            }
            ctx.setOpen(true, event, 'trigger-press')
            emit('click', event)
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const DrawerPortal = defineComponent({
  name: 'UIDrawerPortal',
  props: {
    to: { type: [String, Object] as PropType<string | HTMLElement>, default: 'body' },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () => (
      <Portal to={props.to} disabled={props.disabled}>
        {slots.default?.()}
      </Portal>
    )
  },
})

const Backdrop = defineComponent({
  name: 'UIDrawerBackdrop',
  setup(_, { attrs }) {
    const ctx = DrawerCtx.inject()

    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          class={cx(s.backdrop, attrs.class as string)}
          data-open={dataAttr(ctx.open.value)}
          data-closed={dataAttr(!ctx.open.value)}
          data-starting-style={dataAttr(ctx.status.value === 'starting')}
          data-ending-style={dataAttr(ctx.status.value === 'ending')}
          onClick={(event: MouseEvent) => {
            if (event.target !== event.currentTarget) return
            if (!ctx.dismissible.value) return
            ctx.setOpen(false, event, 'outside-press')
          }}
        />
      ) : null
  },
})

const Popup = defineComponent({
  name: 'UIDrawerPopup',
  setup(_, { slots, attrs }) {
    const ctx = DrawerCtx.inject()

    return () => {
      const side = ctx.side.value
      const fallback = side === 'top' || side === 'bottom' ? '320px' : '378px'
      const raw = ctx.size.value
      const dimension = raw == null ? fallback : typeof raw === 'number' ? `${raw}px` : raw
      const style: CSSProperties =
        side === 'left' || side === 'right'
          ? { width: dimension, height: '100%' }
          : { width: '100%', height: dimension }

      return ctx.mounted.value ? (
        <div
          {...attrs}
          ref={(el: unknown) => {
            ctx.popupRef.value = el as HTMLElement | null
          }}
          role="dialog"
          aria-modal={ctx.modal.value || undefined}
          aria-labelledby={ctx.hasTitle.value ? ctx.titleId : undefined}
          aria-describedby={ctx.hasDescription.value ? ctx.descriptionId : undefined}
          tabindex={-1}
          class={cx(s.popup, attrs.class as string)}
          style={{ ...style, ...(attrs.style as CSSProperties | undefined) }}
          data-open={dataAttr(ctx.open.value)}
          data-closed={dataAttr(!ctx.open.value)}
          data-starting-style={dataAttr(ctx.status.value === 'starting')}
          data-ending-style={dataAttr(ctx.status.value === 'ending')}
          data-side={side}
        >
          {slots.default?.()}
        </div>
      ) : null
    }
  },
})

/**
 * Handle —— 底部拖拽条：指针按在它身上才能拖，避免和面板内部滚动抢手势。
 * 位移跟手用内联 transform，松手时先清 transform 再触发关闭，
 * 这样退场 transition 的起点正好是松手位置（不会先弹回再滑出）。
 */
const Handle = defineComponent({
  name: 'UIDrawerHandle',
  props: { as: { type: String, default: 'div' } },
  setup(props, { attrs }) {
    const ctx = DrawerCtx.inject()

    let dragging = false
    let pointerId: number | null = null
    let startCoord = 0
    let offset = 0

    const isVertical = (): boolean => ctx.side.value === 'top' || ctx.side.value === 'bottom'
    const outwardSign = (): number => (ctx.side.value === 'bottom' || ctx.side.value === 'right' ? 1 : -1)

    function applyOffset(value: number): void {
      const popup = ctx.popupRef.value
      if (!popup) return
      popup.style.transform = isVertical()
        ? `translate3d(0, ${value}px, 0)`
        : `translate3d(${value}px, 0, 0)`
    }

    function onPointerdown(event: PointerEvent): void {
      const popup = ctx.popupRef.value
      if (!ctx.swipeToDismiss.value || !popup) return
      dragging = true
      pointerId = event.pointerId
      startCoord = isVertical() ? event.clientY : event.clientX
      offset = 0
      popup.style.transition = 'none'
      popup.setAttribute('data-dragging', '')
      ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
    }

    function onPointermove(event: PointerEvent): void {
      if (!dragging) return
      const delta = (isVertical() ? event.clientY : event.clientX) - startCoord
      // 只跟「朝屏幕外」的方向，反方向拖不动（阻尼到 0）
      offset = Math.max(0, delta * outwardSign())
      applyOffset(offset)
    }

    function finish(event: PointerEvent): void {
      if (!dragging) return
      dragging = false
      const popup = ctx.popupRef.value
      const traveled = offset
      offset = 0
      if (pointerId !== null) {
        ;(event.currentTarget as HTMLElement).releasePointerCapture?.(pointerId)
        pointerId = null
      }
      if (!popup) return
      popup.removeAttribute('data-dragging')
      popup.style.transition = ''
      popup.style.transform = ''

      const rect = popup.getBoundingClientRect()
      const dimension = isVertical() ? rect.height : rect.width
      const threshold = Math.min(120, Math.max(40, dimension * 0.25))
      if (traveled > threshold) ctx.setOpen(false, event, 'outside-press')
    }

    onBeforeUnmount(() => {
      dragging = false
    })

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          class={cx(s.handle, attrs.class as string)}
          data-side={ctx.side.value}
          aria-hidden="true"
          onPointerdown={onPointerdown}
          onPointermove={onPointermove}
          onPointerup={finish}
          onPointercancel={finish}
        />
      )
    }
  },
})

const Title = defineComponent({
  name: 'UIDrawerTitle',
  props: { as: { type: String, default: 'h2' } },
  setup(props, { slots, attrs }) {
    const ctx = DrawerCtx.inject()
    onMounted(() => {
      ctx.hasTitle.value = true
    })
    onBeforeUnmount(() => {
      ctx.hasTitle.value = false
    })

    return () => {
      const Comp = props.as as any
      return (
        <Comp {...attrs} id={ctx.titleId} class={cx(s.title, attrs.class as string)}>
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Description = defineComponent({
  name: 'UIDrawerDescription',
  props: { as: { type: String, default: 'p' } },
  setup(props, { slots, attrs }) {
    const ctx = DrawerCtx.inject()
    onMounted(() => {
      ctx.hasDescription.value = true
    })
    onBeforeUnmount(() => {
      ctx.hasDescription.value = false
    })

    return () => {
      const Comp = props.as as any
      return (
        <Comp {...attrs} id={ctx.descriptionId} class={cx(s.description, attrs.class as string)}>
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Close = defineComponent({
  name: 'UIDrawerClose',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
  },
  setup(props, { slots, attrs }) {
    const ctx = DrawerCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          type={props.as === 'button' ? 'button' : undefined}
          aria-label={(attrs['aria-label'] as string | undefined) ?? '关闭'}
          class={cx(s.close, attrs.class as string)}
          onClick={(event: MouseEvent) => {
            ctx.setOpen(false, event, 'close-press')
          }}
        >
          {slots.default?.() ?? '\u00d7'}
        </Comp>
      )
    }
  },
})

export const Drawer = {
  Root,
  Trigger,
  Portal: DrawerPortal,
  Backdrop,
  Popup,
  Handle,
  Title,
  Description,
  Close,
} as const

export const useDrawerContext = () => DrawerCtx.inject()
