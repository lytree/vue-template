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
  isBrowser,
  useControllableState,
  usePosition,
  usePresence,
  type Align,
  type PositionReturn,
  type PresenceStatus,
  type Side,
} from '../core'
import { Portal } from '../core/Portal'
import s from './Tooltip.module.scss'
import '../styles/base.scss'

/**
 * Tooltip —— 转译自 Base UI `Tooltip`。
 *
 * 交互要点（这是 headless 库真正值钱的地方）：
 *  • hover 延迟打开、focus 立即打开（键盘用户不用等）
 *  • 离开时延迟关闭，且带 grace area：指针从 trigger 移到气泡上不会闪断。
 *    这里用「trigger ∪ popup 外扩 8px」的矩形并集近似 Base UI 的多边形判定，
 *    足够覆盖 6px 的 sideOffset 空隙，代价是不支持斜向绕行。
 *  • Esc 立即关闭（不等延迟）
 *  • Provider 统一提供 delay / closeDelay / duration，Root 可逐个覆盖
 */

interface TooltipProviderValue {
  delay: number
  closeDelay: number
  /** 打开后的最长停留时间，0 表示不限（仅 hover 场景） */
  duration: number
}

const TooltipProviderCtx = createContext<TooltipProviderValue>('Tooltip.Provider')

interface TooltipContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean) => void
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  position: PositionReturn
  triggerRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  popupRef: Ref<HTMLElement | null>
  contentId: string
  /** 指针进入气泡 → 取消「待关闭」 */
  onPopupEnter: () => void
  onPopupLeave: () => void
  /** 由 Trigger 调用：hover / focus 的开合调度 */
  scheduleOpen: (immediate: boolean) => void
  scheduleClose: () => void
}

const TooltipCtx = createContext<TooltipContextValue>('Tooltip')

const Provider = defineComponent({
  name: 'UITooltipProvider',
  props: {
    delay: { type: Number, default: 300 },
    closeDelay: { type: Number, default: 120 },
    duration: { type: Number, default: 0 },
  },
  setup(props, { slots }) {
    // 用 getter 提供，Provider 上的 prop 变了子级能立刻看到
    TooltipProviderCtx.provide({
      get delay() {
        return props.delay
      },
      get closeDelay() {
        return props.closeDelay
      },
      get duration() {
        return props.duration
      },
    })
    return () => slots.default?.()
  },
})

const Root = defineComponent({
  name: 'UITooltipRoot',
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    onOpenChange: {
      type: Function as PropType<(open: boolean, event?: Event) => void>,
      default: undefined,
    },
    delay: { type: Number, default: undefined },
    closeDelay: { type: Number, default: undefined },
    duration: { type: Number, default: undefined },
    side: { type: String as PropType<Side>, default: 'top' },
    align: { type: String as PropType<Align>, default: 'center' },
    sideOffset: { type: Number, default: 6 },
    alignOffset: { type: Number, default: 0 },
    collisionPadding: { type: Number, default: 8 },
  },
  setup(props, { slots }) {
    const provider = TooltipProviderCtx.tryInject()

    const delay = computed(() => props.delay ?? provider?.delay ?? 300)
    const closeDelay = computed(() => props.closeDelay ?? provider?.closeDelay ?? 120)
    const duration = computed(() => props.duration ?? provider?.duration ?? 0)

    const [open, setOpenState] = useControllableState<boolean>({
      prop: () => props.open,
      defaultProp: props.defaultOpen,
    })

    function setOpen(next: boolean, event?: Event): void {
      if (next === open.value) return
      setOpenState(next)
      props.onOpenChange?.(next, event)
    }

    const triggerRef = ref<HTMLElement | null>(null)
    const positionerRef = ref<HTMLElement | null>(null)
    const popupRef = ref<HTMLElement | null>(null)

    const position = usePosition({
      open,
      side: computed(() => props.side),
      align: computed(() => props.align),
      sideOffset: computed(() => props.sideOffset),
      alignOffset: computed(() => props.alignOffset),
      collisionPadding: computed(() => props.collisionPadding),
    })

    const { mounted, status } = usePresence(open, popupRef)

    let openTimer: number | null = null
    let closeTimer: number | null = null
    let sessionTimer: number | null = null
    /** 最后一次指针坐标：计时到期时用来判断指针是否还停在 grace 区 */
    let lastPointer: { x: number; y: number } | null = null

    function cancelOpen(): void {
      if (openTimer !== null) window.clearTimeout(openTimer)
      openTimer = null
    }
    function cancelClose(): void {
      if (closeTimer !== null) window.clearTimeout(closeTimer)
      closeTimer = null
    }
    function cancelSession(): void {
      if (sessionTimer !== null) window.clearTimeout(sessionTimer)
      sessionTimer = null
    }

    function openNow(): void {
      cancelOpen()
      cancelClose()
      if (open.value) return
      setOpen(true)
      if (duration.value > 0) {
        cancelSession()
        sessionTimer = window.setTimeout(() => setOpen(false), duration.value)
      }
    }

    function scheduleOpen(immediate: boolean): void {
      cancelClose()
      if (open.value || openTimer !== null) return
      if (immediate || delay.value <= 0) {
        openNow()
        return
      }
      openTimer = window.setTimeout(() => {
        openTimer = null
        openNow()
      }, delay.value)
    }

    /**
     * 计时到点。若指针仍停在「trigger ∪ 气泡」的 grace 区里就续命：
     * 用户可能正穿过 6px 的空隙，或者干脆停在缝隙上，都不该关。
     */
    function closeIfOutside(): void {
      closeTimer = null
      if (!open.value) return
      if (lastPointer && isInsideGrace(lastPointer.x, lastPointer.y)) {
        closeTimer = window.setTimeout(closeIfOutside, closeDelay.value)
        return
      }
      cancelSession()
      setOpen(false)
    }

    function scheduleClose(): void {
      cancelOpen()
      if (!open.value) return
      cancelClose()
      if (closeDelay.value <= 0) {
        cancelSession()
        setOpen(false)
        return
      }
      closeTimer = window.setTimeout(closeIfOutside, closeDelay.value)
    }

    /** grace area：trigger 与气泡的矩形并集，外扩 8px 兜住 sideOffset */
    function isInsideGrace(x: number, y: number): boolean {
      const pad = 8
      const rects = [triggerRef.value?.getBoundingClientRect(), popupRef.value?.getBoundingClientRect()]
      return rects.some(
        (rect) =>
          !!rect &&
          x >= rect.left - pad &&
          x <= rect.right + pad &&
          y >= rect.top - pad &&
          y <= rect.bottom + pad,
      )
    }

    function onDocumentPointerMove(event: PointerEvent): void {
      lastPointer = { x: event.clientX, y: event.clientY }
      if (closeTimer === null) return
      if (!isInsideGrace(event.clientX, event.clientY)) return
      // 在 grace 区内移动 → 重置关闭计时，等指针真正离开或落到气泡上
      cancelClose()
      closeTimer = window.setTimeout(closeIfOutside, closeDelay.value)
    }

    function onDocumentKeydown(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || !open.value) return
      cancelOpen()
      cancelClose()
      cancelSession()
      setOpen(false)
    }

    onMounted(() => {
      if (!isBrowser) return
      document.addEventListener('pointermove', onDocumentPointerMove)
      document.addEventListener('keydown', onDocumentKeydown, true)
    })

    onBeforeUnmount(() => {
      if (!isBrowser) return
      document.removeEventListener('pointermove', onDocumentPointerMove)
      document.removeEventListener('keydown', onDocumentKeydown, true)
      cancelOpen()
      cancelClose()
      cancelSession()
    })

    TooltipCtx.provide({
      open,
      setOpen: (next: boolean) => setOpen(next),
      mounted,
      status,
      position,
      triggerRef,
      positionerRef,
      popupRef,
      contentId: useId(),
      onPopupEnter: () => {
        cancelClose()
        cancelOpen()
      },
      onPopupLeave: () => scheduleClose(),
      scheduleOpen,
      scheduleClose,
    })

    return () => slots.default?.()
  },
})

const Trigger = defineComponent({
  name: 'UITooltipTrigger',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const ctx = TooltipCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          ref={(el: unknown) => {
            // A polymorphic Trigger may expose a Vue component proxy (e.g. Button).
            const candidate = el instanceof HTMLElement ? el : (el as { $el?: unknown } | null)?.$el
            const node = candidate instanceof HTMLElement ? candidate : null
            ctx.triggerRef.value = node
            ctx.position.reference.value = node
          }}
          aria-describedby={ctx.open.value ? ctx.contentId : undefined}
          data-state={ctx.open.value ? 'open' : 'closed'}
          data-disabled={dataAttr(props.disabled)}
          class={cx(s.trigger, attrs.class as string)}
          onPointerenter={() => {
            if (props.disabled) return
            ctx.scheduleOpen(false)
          }}
          onPointerleave={() => {
            if (props.disabled) return
            ctx.scheduleClose()
          }}
          // 键盘可达性：focus 不等延迟；blur 才排队关闭
          onFocusin={() => {
            if (props.disabled) return
            ctx.scheduleOpen(true)
          }}
          onFocusout={(event: FocusEvent) => {
            if (props.disabled) return
            const next = event.relatedTarget as Node | null
            if (next && ctx.popupRef.value?.contains(next)) return
            ctx.scheduleClose()
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const TooltipPortal = defineComponent({
  name: 'UITooltipPortal',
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

const Positioner = defineComponent({
  name: 'UITooltipPositioner',
  setup(_, { slots, attrs }) {
    const ctx = TooltipCtx.inject()

    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          ref={(el: unknown) => {
            const node = el as HTMLElement | null
            ctx.positionerRef.value = node
            ctx.position.floating.value = node
          }}
          class={cx('ui-positioner', attrs.class as string)}
          style={{
            ...ctx.position.floatingStyles.value,
            ...(attrs.style as CSSProperties | undefined),
          }}
          data-open={dataAttr(ctx.open.value)}
          data-side={ctx.position.side.value}
          data-align={ctx.position.align.value}
          onPointerenter={ctx.onPopupEnter}
          onPointerleave={ctx.onPopupLeave}
        >
          {slots.default?.()}
        </div>
      ) : null
  },
})

const Popup = defineComponent({
  name: 'UITooltipPopup',
  setup(_, { slots, attrs }) {
    const ctx = TooltipCtx.inject()

    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          ref={(el: unknown) => {
            ctx.popupRef.value = el as HTMLElement | null
          }}
          id={ctx.contentId}
          role="tooltip"
          class={cx(s.popup, attrs.class as string)}
          style={{ ...(attrs.style as CSSProperties | undefined) }}
          data-open={dataAttr(ctx.open.value)}
          data-closed={dataAttr(!ctx.open.value)}
          data-starting-style={dataAttr(ctx.status.value === 'starting')}
          data-ending-style={dataAttr(ctx.status.value === 'ending')}
          data-side={ctx.position.side.value}
          data-align={ctx.position.align.value}
        >
          {slots.default?.()}
        </div>
      ) : null
  },
})

const Arrow = defineComponent({
  name: 'UITooltipArrow',
  props: { as: { type: String, default: 'div' } },
  setup(props, { attrs }) {
    const ctx = TooltipCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          ref={(el: unknown) => {
            ctx.position.arrowEl.value = el as HTMLElement | null
          }}
          class={cx('ui-arrow', s.arrow, attrs.class as string)}
          style={{
            ...ctx.position.arrowStyles.value,
            ...(attrs.style as CSSProperties | undefined),
          }}
          data-side={ctx.position.side.value}
          aria-hidden="true"
        />
      )
    }
  },
})

export const Tooltip = {
  Provider,
  Root,
  Trigger,
  Portal: TooltipPortal,
  Positioner,
  Popup,
  Arrow,
} as const

export const useTooltipContext = () => TooltipCtx.inject()
