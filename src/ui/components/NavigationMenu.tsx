import {
  computed,
  defineComponent,
  nextTick,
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
  isBrowser,
  Portal,
  useDismiss,
  usePosition,
  usePresence,
  type Align,
  type PositionReturn,
  type PresenceStatus,
  type Side,
} from '../core'
import s from './NavigationMenu.module.scss'
import '../styles/base.scss'

/**
 * NavigationMenu —— 转译自 Base UI `NavigationMenu`（网站级导航，hover 展开面板）。
 *
 *   Root → List → Item → Trigger → Portal → Positioner → Popup → Arrow
 *
 * 简化说明：Base UI 的「视口共享动画」没有照搬——每个 Item 各自持有定位与
 * presence 实例，打开新面板时旧面板直接退场。换来的是实现量可控、
 * 与本转译层其他弹层组件完全同一套定位/动画约定。
 *
 * 交互模型：
 *  • Trigger hover：delay 后打开（openDelay）；移出后 closeDelay 内进入面板则保持
 *  • 点击 Trigger：立即开/关（键盘用户入口）
 *  • 同一时刻只开一个面板（Root 集中管理 openId）
 *  • Esc / 点击外部关闭，焦点还给 Trigger
 */

interface NavigationMenuRootValue {
  openId: Ref<string | null>
  setOpenId: (id: string | null) => void
  openDelay: number
  closeDelay: number
  side: Side
  align: Align
  sideOffset: number
}

const NavigationMenuRootCtx = createContext<NavigationMenuRootValue>('NavigationMenu')

interface NavigationMenuItemValue {
  readonly id: string
  disabled: boolean
  open: Readonly<Ref<boolean>>
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  position: PositionReturn
  triggerRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  popupRef: Ref<HTMLElement | null>
  arrowEl: Ref<HTMLElement | null>
  contentId: string
  requestOpen: () => void
  requestClose: () => void
  cancelPending: () => void
  toggle: (event: Event) => void
}

const NavigationMenuItemCtx = createContext<NavigationMenuItemValue>('NavigationMenu.Item')

const Root = defineComponent({
  name: 'UINavigationMenuRoot',
  props: {
    /** 悬停多久后展开（ms） */
    openDelay: { type: Number, default: 100 },
    /** 移出后多久收起（ms）；进入面板会取消，相当于宽限区 */
    closeDelay: { type: Number, default: 200 },
    side: { type: String as PropType<Side>, default: 'bottom' },
    align: { type: String as PropType<Align>, default: 'start' },
    sideOffset: { type: Number, default: 6 },
  },
  setup(props, { slots }) {
    const openId = ref<string | null>(null)

    NavigationMenuRootCtx.provide({
      openId,
      setOpenId: (id: string | null) => {
        openId.value = id
      },
      openDelay: props.openDelay,
      closeDelay: props.closeDelay,
      side: props.side,
      align: props.align,
      sideOffset: props.sideOffset,
    })

    return () => slots.default?.()
  },
})

const List = defineComponent({
  name: 'UINavigationMenuList',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    return () => (
      <div {...attrs} role="presentation" class={cx(s.list, attrs.class as string)}>
        {slots.default?.()}
      </div>
    )
  },
})

const Item = defineComponent({
  name: 'UINavigationMenuItem',
  props: {
    /** 稳定的单元标识；不传则自动生成 */
    value: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const root = NavigationMenuRootCtx.inject()
    const id = props.value ?? useId()

    const open = computed(() => root.openId.value === id)
    const triggerRef = ref<HTMLElement | null>(null)
    const positionerRef = ref<HTMLElement | null>(null)
    const popupRef = ref<HTMLElement | null>(null)

    const position = usePosition({
      open,
      side: computed(() => root.side),
      align: computed(() => root.align),
      sideOffset: computed(() => root.sideOffset),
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

    function requestOpen(): void {
      if (props.disabled || open.value) return
      if (closeTimer !== undefined) window.clearTimeout(closeTimer)
      closeTimer = undefined
      if (root.openDelay <= 0) {
        root.setOpenId(id)
        return
      }
      if (openTimer !== undefined) return
      openTimer = window.setTimeout(() => {
        openTimer = undefined
        root.setOpenId(id)
      }, root.openDelay)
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
        if (root.openId.value === id) root.setOpenId(null)
      }, root.closeDelay)
    }

    function cancelPending(): void {
      clearTimers()
    }

    function toggle(event: Event): void {
      if (props.disabled) return
      clearTimers()
      root.setOpenId(open.value ? null : id)
      void event
    }

    onBeforeUnmount(() => {
      clearTimers()
      if (root.openId.value === id) root.setOpenId(null)
    })

    useDismiss({
      open,
      floating: positionerRef,
      reference: triggerRef,
      onDismiss: (_reason, event) => {
        clearTimers()
        root.setOpenId(null)
        void event
      },
    })

    // 关闭时若焦点还在面板里（Esc / 点击外部），把焦点还给 Trigger
    watch(open, (isOpen, wasOpen) => {
      if (!isBrowser) return
      if (isOpen) {
        clearTimers()
        return
      }
      if (wasOpen) {
        void nextTick()
        requestAnimationFrame(() => {
          const active = document.activeElement
          const inside = active instanceof Element && positionerRef.value?.contains(active)
          if (inside) triggerRef.value?.focus({ preventScroll: true })
        })
      }
    })

    NavigationMenuItemCtx.provide({
      id,
      disabled: props.disabled,
      open,
      mounted,
      status,
      position,
      triggerRef,
      positionerRef,
      popupRef,
      arrowEl: position.arrowEl,
      contentId: useId(),
      requestOpen,
      requestClose,
      cancelPending,
      toggle,
    })

    return () => (
      <div class={s.item}>{slots.default?.()}</div>
    )
  },
})

const Trigger = defineComponent({
  name: 'UINavigationMenuTrigger',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = NavigationMenuItemCtx.inject()

    return () => (
      <button
        {...attrs}
        ref={(el: unknown) => {
          const node = el as HTMLElement | null
          ctx.triggerRef.value = node
          ctx.position.reference.value = node
        }}
        type="button"
        aria-expanded={ctx.open.value}
        aria-controls={ctx.open.value ? ctx.contentId : undefined}
        aria-disabled={ctx.disabled || undefined}
        data-state={ctx.open.value ? 'open' : 'closed'}
        data-disabled={dataAttr(ctx.disabled)}
        class={cx(s.trigger, attrs.class as string)}
        onPointerenter={() => ctx.requestOpen()}
        onPointerleave={() => ctx.requestClose()}
        onFocus={() => ctx.requestOpen()}
        onClick={(event: MouseEvent) => {
          if (ctx.disabled) {
            event.preventDefault()
            return
          }
          ctx.toggle(event)
        }}
      >
        {slots.default?.()}
      </button>
    )
  },
})

const NavigationMenuPortal = defineComponent({
  name: 'UINavigationMenuPortal',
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
  name: 'UINavigationMenuPositioner',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = NavigationMenuItemCtx.inject()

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
  name: 'UINavigationMenuPopup',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = NavigationMenuItemCtx.inject()

    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          ref={(el: unknown) => {
            ctx.popupRef.value = el as HTMLElement | null
          }}
          id={ctx.contentId}
          role="region"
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
  name: 'UINavigationMenuArrow',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = NavigationMenuItemCtx.inject()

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

export const NavigationMenu = {
  Root,
  List,
  Item,
  Trigger,
  Portal: NavigationMenuPortal,
  Positioner,
  Popup,
  Arrow,
} as const
