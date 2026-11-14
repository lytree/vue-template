import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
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
  isBrowser,
  useControllableState,
  useDismiss,
  usePosition,
  usePresence,
  useScrollLock,
  type Align,
  type DismissReason,
  type PositionReturn,
  type PresenceStatus,
  type Side,
} from '../core'
import { Portal } from '../core/Portal'
import s from './Popover.module.scss'
// 共享基座：.ui-positioner / .ui-arrow / 动效令牌（全局样式，非 CSS Module）
import '../styles/base.scss'

/**
 * Popover —— 转译自 Base UI `Popover`。
 *
 * 与 Dialog 的差别在于「非模态」：
 *  • 不做焦点陷阱，只把焦点移入 Popup（Tab 可以自由离开）
 *  • 定位跟随 Trigger（Floating UI），而不是居中
 *  • 可选 Backdrop：即便有遮罩也不锁焦点，属于「非模态遮罩」
 *
 * 定位刻意不复用 Dialog 的写法：Dialog 是 inset:0 + flex 居中，
 * 这里是 positioner（fixed + left/top 由 usePosition 输出）+ popup 两层，
 * 层级分离后动画只作用在 popup 上，不会污染定位坐标。
 */

interface PopoverContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean, event?: Event, reason?: string) => void
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  position: PositionReturn
  triggerRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  popupRef: Ref<HTMLElement | null>
  contentId: string
  titleId: string
  descriptionId: string
  hasTitle: Ref<boolean>
  hasDescription: Ref<boolean>
}

const PopoverCtx = createContext<PopoverContextValue>('Popover')

const Root = defineComponent({
  name: 'UIPopoverRoot',
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    onOpenChange: {
      type: Function as PropType<(open: boolean, event?: Event, reason?: string) => void>,
      default: undefined,
    },
    side: { type: String as PropType<Side>, default: 'bottom' },
    align: { type: String as PropType<Align>, default: 'center' },
    sideOffset: { type: Number, default: 8 },
    alignOffset: { type: Number, default: 0 },
    collisionPadding: { type: Number, default: 8 },
    /** 非模态遮罩：只挡视觉与点击，不锁焦点 */
    modal: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const [open, setOpenState] = useControllableState<boolean>({
      prop: () => props.open,
      defaultProp: props.defaultOpen,
    })

    function setOpen(next: boolean, event?: Event, reason?: string): void {
      if (next === open.value) return
      setOpenState(next)
      props.onOpenChange?.(next, event, reason)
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

    useScrollLock(computed(() => open.value && props.modal))

    useDismiss({
      open,
      floating: positionerRef,
      reference: triggerRef,
      onDismiss: (reason: DismissReason, event: Event) => setOpen(false, event, reason),
    })

    // 打开 → 焦点移入 Popup（非模态，因此不 trap Tab）；关闭 → 焦点还给 Trigger
    watch(open, async (isOpen, wasOpen) => {
      if (!isBrowser) return
      if (isOpen) {
        await nextTick()
        requestAnimationFrame(() => {
          const root = popupRef.value
          if (!root) return
          const target = root.querySelector<HTMLElement>('[data-popover-autofocus]') ?? root
          target.focus({ preventScroll: true })
        })
        return
      }
      if (wasOpen && popupRef.value?.contains(document.activeElement)) {
        triggerRef.value?.focus({ preventScroll: true })
      }
    })

    const hasTitle = ref(false)
    const hasDescription = ref(false)

    PopoverCtx.provide({
      open,
      setOpen,
      mounted,
      status,
      position,
      triggerRef,
      positionerRef,
      popupRef,
      contentId: useId(),
      titleId: useId(),
      descriptionId: useId(),
      hasTitle,
      hasDescription,
    })

    return () => slots.default?.()
  },
})

const Trigger = defineComponent({
  name: 'UIPopoverTrigger',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
    disabled: { type: Boolean, default: false },
  },
  emits: {
    click: (_event: MouseEvent) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const ctx = PopoverCtx.inject()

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
          type={props.as === 'button' ? 'button' : undefined}
          aria-haspopup="dialog"
          aria-expanded={ctx.open.value}
          aria-controls={ctx.open.value ? ctx.contentId : undefined}
          data-state={ctx.open.value ? 'open' : 'closed'}
          data-disabled={dataAttr(props.disabled)}
          class={cx(s.trigger, attrs.class as string)}
          onClick={(event: MouseEvent) => {
            if (props.disabled) {
              event.preventDefault()
              return
            }
            ctx.setOpen(!ctx.open.value, event, 'trigger-press')
            emit('click', event)
          }}
          onKeydown={(event: KeyboardEvent) => {
            if (props.disabled) return
            // 键盘用户的常规入口：向下键展开并把焦点交给 Popup
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              if (!ctx.open.value) ctx.setOpen(true, event, 'trigger-press')
            }
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const PopoverPortal = defineComponent({
  name: 'UIPopoverPortal',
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
  name: 'UIPopoverBackdrop',
  setup(_, { attrs }) {
    const ctx = PopoverCtx.inject()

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
            ctx.setOpen(false, event, 'outside-press')
          }}
        />
      ) : null
  },
})

const Positioner = defineComponent({
  name: 'UIPopoverPositioner',
  setup(_, { slots, attrs }) {
    const ctx = PopoverCtx.inject()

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
          data-anchor-hidden={dataAttr(ctx.position.anchorHidden.value)}
        >
          {slots.default?.()}
        </div>
      ) : null
  },
})

const Popup = defineComponent({
  name: 'UIPopoverPopup',
  setup(_, { slots, attrs }) {
    const ctx = PopoverCtx.inject()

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
          aria-labelledby={ctx.hasTitle.value ? ctx.titleId : undefined}
          aria-describedby={ctx.hasDescription.value ? ctx.descriptionId : undefined}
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
  name: 'UIPopoverArrow',
  props: {
    as: { type: String, default: 'div' },
  },
  setup(props, { attrs }) {
    const ctx = PopoverCtx.inject()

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
          data-align={ctx.position.align.value}
          aria-hidden="true"
        />
      )
    }
  },
})

const Title = defineComponent({
  name: 'UIPopoverTitle',
  props: { as: { type: String, default: 'h3' } },
  setup(props, { slots, attrs }) {
    const ctx = PopoverCtx.inject()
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
  name: 'UIPopoverDescription',
  props: { as: { type: String, default: 'p' } },
  setup(props, { slots, attrs }) {
    const ctx = PopoverCtx.inject()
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
  name: 'UIPopoverClose',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
  },
  setup(props, { slots, attrs }) {
    const ctx = PopoverCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          class={cx(s.close, attrs.class as string)}
          type={props.as === 'button' ? 'button' : undefined}
          onClick={(event: MouseEvent) => {
            ctx.setOpen(false, event, 'close-press')
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

export const Popover = {
  Root,
  Trigger,
  Portal: PopoverPortal,
  Backdrop,
  Positioner,
  Popup,
  Arrow,
  Title,
  Description,
  Close,
} as const

export const usePopoverContext = () => PopoverCtx.inject()
