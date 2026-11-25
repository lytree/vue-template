import {
  computed,
  defineComponent,
  onBeforeUnmount,
  ref,
  useId,
  watch,
  type CSSProperties,
  type PropType,
  type Ref,
} from 'vue'
import {
  createContext,
  cx,
  dataAttr,
  Portal,
  useControllableState,
  useDismiss,
  usePosition,
  usePresence,
  type Align,
  type PositionReturn,
  type PresenceStatus,
  type Side,
} from '../core'
import s from './PreviewCard.module.scss'
import '../styles/base.scss'

/**
 * PreviewCard —— 转译自 Base UI `PreviewCard`（链接悬浮预览卡）。
 *
 *   Root → Trigger → Portal → Positioner → Popup → Arrow
 *
 * Trigger 就是被预览的链接本身（默认渲染 <a>，href 走 attrs）。
 *
 * 宽限区（grace area）说明：Base UI 用几何 grace area 判定「指针从 Trigger
 * 滑向卡片途中不关闭」，这里用 closeDelay 等效实现——指针离开 Trigger 后
 * closeDelay 毫秒内进入卡片即取消关闭，日常使用体验一致且实现量小得多。
 *
 * 打开/关闭时机：
 *  • hover Trigger：delay 后打开；focus 也打开（键盘入口）
 *  • 离开 Trigger / 卡片：closeDelay 后关闭，进入卡片则取消
 *  • Esc / 点击外部：立即关闭，焦点还给 Trigger
 */

interface PreviewCardContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean, event?: Event, reason?: string) => void
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  triggerRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  popupRef: Ref<HTMLElement | null>
  arrowEl: Ref<HTMLElement | null>
  position: PositionReturn
  contentId: string
  requestOpen: () => void
  requestClose: () => void
  cancelPending: () => void
}

const PreviewCardCtx = createContext<PreviewCardContextValue>('PreviewCard')

const Root = defineComponent({
  name: 'UIPreviewCardRoot',
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    /** 悬停多久后打开（ms） */
    delay: { type: Number, default: 100 },
    /** 移出后多久关闭（ms）；进入卡片会取消，相当于宽限区 */
    closeDelay: { type: Number, default: 300 },
    side: { type: String as PropType<Side>, default: 'top' },
    align: { type: String as PropType<Align>, default: 'center' },
    sideOffset: { type: Number, default: 8 },
    onOpenChange: {
      type: Function as PropType<(open: boolean, event?: Event, reason?: string) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:open': (_open: boolean) => true,
  },
  setup(props, { slots, emit }) {
    const [open, setOpenState] = useControllableState<boolean>({
      prop: () => props.open,
      defaultProp: props.defaultOpen,
    })

    const triggerRef = ref<HTMLElement | null>(null)
    const positionerRef = ref<HTMLElement | null>(null)
    const popupRef = ref<HTMLElement | null>(null)

    const position = usePosition({
      open,
      side: computed(() => props.side),
      align: computed(() => props.align),
      sideOffset: computed(() => props.sideOffset),
    })

    const { mounted, status } = usePresence(open, popupRef)

    let openTimer: number | undefined
    let closeTimer: number | undefined

    function clearTimers(): void {
      if (openTimer !== undefined) window.clearTimeout(openTimer)
      if (closeTimer !== undefined) window.clearTimeout(closeTimer)
      openTimer = undefined
      closeTimer = undefined
    }

    function setOpen(next: boolean, event?: Event, reason?: string): void {
      if (next === open.value) return
      clearTimers()
      setOpenState(next)
      props.onOpenChange?.(next, event, reason)
      emit('update:open', next)
    }

    function requestOpen(): void {
      if (open.value) return
      if (closeTimer !== undefined) {
        window.clearTimeout(closeTimer)
        closeTimer = undefined
      }
      if (openTimer !== undefined) return
      if (props.delay <= 0) {
        setOpen(true)
        return
      }
      openTimer = window.setTimeout(() => {
        openTimer = undefined
        setOpen(true)
      }, props.delay)
    }

    function requestClose(): void {
      if (openTimer !== undefined) {
        window.clearTimeout(openTimer)
        openTimer = undefined
      }
      if (!open.value) return
      if (closeTimer !== undefined) return
      closeTimer = window.setTimeout(() => {
        closeTimer = undefined
        setOpen(false)
      }, props.closeDelay)
    }

    function cancelPending(): void {
      clearTimers()
    }

    onBeforeUnmount(() => {
      clearTimers()
    })

    useDismiss({
      open,
      floating: positionerRef,
      reference: triggerRef,
      onDismiss: (reason, event) => setOpen(false, event, reason),
    })

    // Esc / 点击外部关闭时把焦点还给 Trigger（blur 关闭除外——焦点已在别处）
    watch(open, (isOpen, wasOpen) => {
      if (isOpen || !wasOpen) return
      requestAnimationFrame(() => {
        const active = document.activeElement
        const inside = active instanceof Element && positionerRef.value?.contains(active)
        if (inside) triggerRef.value?.focus({ preventScroll: true })
      })
    })

    PreviewCardCtx.provide({
      open,
      setOpen,
      mounted,
      status,
      triggerRef,
      positionerRef,
      popupRef,
      arrowEl: position.arrowEl,
      position,
      contentId: useId(),
      requestOpen,
      requestClose,
      cancelPending,
    })

    return () => slots.default?.()
  },
})

const Trigger = defineComponent({
  name: 'UIPreviewCardTrigger',
  inheritAttrs: false,
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'a' },
  },
  setup(props, { slots, attrs }) {
    const ctx = PreviewCardCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          ref={(el: unknown) => {
            const node = el as HTMLElement | null
            ctx.triggerRef.value = node
            ctx.position.reference.value = node
          }}
          aria-expanded={ctx.open.value}
          aria-controls={ctx.open.value ? ctx.contentId : undefined}
          aria-describedby={ctx.open.value ? ctx.contentId : undefined}
          data-state={ctx.open.value ? 'open' : 'closed'}
          class={cx(s.trigger, attrs.class as string)}
          onPointerenter={() => ctx.requestOpen()}
          onPointerleave={() => ctx.requestClose()}
          onFocus={() => ctx.requestOpen()}
          onBlur={() => ctx.requestClose()}
          onKeydown={(event: KeyboardEvent) => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              ctx.setOpen(false, event, 'escape-key')
            }
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const PreviewCardPortal = defineComponent({
  name: 'UIPreviewCardPortal',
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
  name: 'UIPreviewCardPositioner',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = PreviewCardCtx.inject()

    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          ref={(el: unknown) => {
            ctx.positionerRef.value = el as HTMLElement | null
          }}
          class={cx('ui-positioner', s.positioner, attrs.class as string)}
          style={{
            ...ctx.position.floatingStyles.value,
            ...(attrs.style as CSSProperties | undefined),
          }}
          data-side={ctx.position.side.value}
          data-align={ctx.position.align.value}
          data-open={dataAttr(ctx.open.value)}
          data-closed={dataAttr(!ctx.open.value)}
          onPointerenter={() => ctx.cancelPending()}
          onPointerleave={() => ctx.requestClose()}
        >
          {slots.default?.()}
        </div>
      ) : null
  },
})

const Popup = defineComponent({
  name: 'UIPreviewCardPopup',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = PreviewCardCtx.inject()

    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          ref={(el: unknown) => {
            ctx.popupRef.value = el as HTMLElement | null
          }}
          id={ctx.contentId}
          role="dialog"
          tabindex={-1}
          data-open={dataAttr(ctx.open.value)}
          data-closed={dataAttr(!ctx.open.value)}
          data-starting-style={dataAttr(ctx.status.value === 'starting')}
          data-ending-style={dataAttr(ctx.status.value === 'ending')}
          class={cx(s.popup, attrs.class as string)}
        >
          {slots.default?.()}
        </div>
      ) : null
  },
})

const Arrow = defineComponent({
  name: 'UIPreviewCardArrow',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = PreviewCardCtx.inject()

    return () => (
      <div
        {...attrs}
        ref={(el: unknown) => {
          ctx.arrowEl.value = el as HTMLElement | null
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
  },
})

export const PreviewCard = {
  Root,
  Trigger,
  Portal: PreviewCardPortal,
  Positioner,
  Popup,
  Arrow,
} as const
