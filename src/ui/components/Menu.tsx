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
  type VNodeChild,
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
  type Align,
  type PositionReturn,
  type PresenceStatus,
  type Side,
} from '../core'
import { Portal } from '../core/Portal'
import s from './Menu.module.scss'
import '../styles/base.scss'

/**
 * Menu —— 转译自 Base UI `Menu`。
 *
 * 键盘模型（对齐 WAI-ARIA menu button）：
 *  • Trigger 上 ArrowDown / ArrowUp 打开并高亮首/末项
 *  • Popup 上 ArrowUp/ArrowDown 循环、Home/End 跳首尾、Enter/Space 触发、
 *    Esc 关闭并把焦点还给 Trigger、Tab 关闭（让焦点自然离开）
 *  • 字符 typeahead：600ms 内连续输入拼前缀，从当前项之后开始找
 *  • 指示态只用 data-highlighted，不用 CSS :focus —— 因为 hover 高亮
 *    与键盘焦点是同一套状态，样式必须能同时表达两者
 *
 * 高亮元素由 Root 持有（highlightedEl），Item 通过 ref 比对算出自己的状态；
 * 这样不需要维护一份容易与 DOM 顺序脱节的 items 数组。
 */

type MenuMode = 'anchor' | 'point'

interface MenuContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean, event?: Event, reason?: string) => void
  openWithEdge: (edge: 'first' | 'last') => void
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  mode: MenuMode
  position: PositionReturn | null
  triggerRef: Ref<HTMLElement | null>
  floatingRef: Ref<HTMLElement | null>
  popupRef: Ref<HTMLElement | null>
  point: Ref<{ x: number; y: number } | null>
  resolvedSide: Ref<Side>
  resolvedAlign: Ref<Align>
  triggerId: string
  contentId: string
  highlightedEl: Ref<HTMLElement | null>
  setHighlighted: (el: HTMLElement | null, focus?: boolean) => void
  onKeydown: (event: KeyboardEvent) => void
  closeOnClick: boolean
}

const MenuCtx = createContext<MenuContextValue>('Menu')

interface MenuRootProps {
  open?: boolean
  defaultOpen: boolean
  onOpenChange?: (open: boolean, event?: Event, reason?: string) => void
  side: Side
  align: Align
  sideOffset: number
  alignOffset: number
  collisionPadding: number
  closeOnClick: boolean
}

const menuRootProps = {
  open: { type: Boolean, default: undefined },
  defaultOpen: { type: Boolean, default: false },
  onOpenChange: {
    type: Function as PropType<(open: boolean, event?: Event, reason?: string) => void>,
    default: undefined,
  },
  side: { type: String as PropType<Side>, default: 'bottom' },
  align: { type: String as PropType<Align>, default: 'start' },
  sideOffset: { type: Number, default: 4 },
  alignOffset: { type: Number, default: 0 },
  collisionPadding: { type: Number, default: 8 },
  /** 选中菜单项后是否自动关闭 */
  closeOnClick: { type: Boolean, default: true },
}

function useMenuRoot(props: MenuRootProps, mode: MenuMode): MenuContextValue {
  const [open, setOpenState] = useControllableState<boolean>({
    prop: () => props.open,
    defaultProp: props.defaultOpen,
  })

  const triggerRef = ref<HTMLElement | null>(null)
  const floatingRef = ref<HTMLElement | null>(null)
  const popupRef = ref<HTMLElement | null>(null)
  const point = ref<{ x: number; y: number } | null>(null)
  const highlightedEl = ref<HTMLElement | null>(null)
  const resolvedSide = ref<Side>(props.side)
  const resolvedAlign = ref<Align>(props.align)

  let lastFocused: HTMLElement | null = null
  /** 打开后要把焦点落到哪：first / last / null（指针打开时只聚焦 Popup） */
  let pendingEdge: 'first' | 'last' | null = null

  function setOpen(next: boolean, event?: Event, reason?: string): void {
    if (next === open.value) return
    if (next) {
      lastFocused = isBrowser ? ((document.activeElement as HTMLElement | null) ?? null) : null
    } else {
      highlightedEl.value = null
      pendingEdge = null
    }
    setOpenState(next)
    props.onOpenChange?.(next, event, reason)
  }

  const position =
    mode === 'anchor'
      ? usePosition({
          open,
          side: computed(() => props.side),
          align: computed(() => props.align),
          sideOffset: computed(() => props.sideOffset),
          alignOffset: computed(() => props.alignOffset),
          collisionPadding: computed(() => props.collisionPadding),
        })
      : null

  const { mounted, status } = usePresence(open, popupRef)

  useDismiss({
    open,
    floating: floatingRef,
    reference: triggerRef,
    // Esc 由 Popup 的 keydown 处理：需要「关闭 + 焦点回 Trigger」这套组合动作
    escapeKey: false,
    onDismiss: (_reason, event) => setOpen(false, event, 'outside-press'),
  })

  /** 当前可交互的菜单项（DOM 顺序即视觉顺序） */
  function enabledItems(): HTMLElement[] {
    const root = popupRef.value
    if (!root) return []
    return Array.from(root.querySelectorAll<HTMLElement>('[role^="menuitem"]')).filter(
      (el) => el.getAttribute('aria-disabled') !== 'true',
    )
  }

  function highlightAt(index: number, focus = true): void {
    const items = enabledItems()
    if (!items.length) {
      highlightedEl.value = null
      return
    }
    const normalized = ((index % items.length) + items.length) % items.length
    const el = items[normalized]!
    highlightedEl.value = el
    if (focus) el.focus({ preventScroll: true })
  }

  function setHighlighted(el: HTMLElement | null, focus = true): void {
    if (highlightedEl.value === el) return
    highlightedEl.value = el
    if (el && focus) el.focus({ preventScroll: true })
  }

  function openWithEdge(edge: 'first' | 'last'): void {
    if (open.value) {
      highlightAt(edge === 'first' ? 0 : enabledItems().length - 1)
      return
    }
    pendingEdge = edge
    setOpen(true, undefined, 'trigger-press')
  }

  // ---- typeahead ----
  let searchBuffer = ''
  let searchTimer: number | null = null

  function typeahead(char: string): void {
    searchBuffer += char.toLowerCase()
    if (searchTimer !== null) window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(() => {
      searchBuffer = ''
      searchTimer = null
    }, 600)

    const items = enabledItems()
    if (!items.length) return
    const current = highlightedEl.value
    const start = current ? items.indexOf(current) + 1 : 0

    for (let i = 0; i < items.length; i += 1) {
      const index = (start + i) % items.length
      const text = (items[index]!.textContent ?? '').trim().toLowerCase()
      if (text.startsWith(searchBuffer)) {
        highlightAt(index)
        return
      }
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!open.value) return
    const items = enabledItems()
    const current = highlightedEl.value
    const currentIndex = current ? items.indexOf(current) : -1

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        highlightAt(currentIndex + 1)
        return
      case 'ArrowUp':
        event.preventDefault()
        highlightAt(currentIndex < 0 ? items.length - 1 : currentIndex - 1)
        return
      case 'Home':
        event.preventDefault()
        highlightAt(0)
        return
      case 'End':
        event.preventDefault()
        highlightAt(items.length - 1)
        return
      case 'Enter':
      case ' ': {
        // 交给 Item 自己的 click 逻辑：保持「鼠标点」与「键盘确认」同一条路径
        if (!current) return
        event.preventDefault()
        current.click()
        return
      }
      case 'Escape': {
        event.preventDefault()
        const target = lastFocused && lastFocused.isConnected ? lastFocused : triggerRef.value
        setOpen(false, event, 'escape-key')
        target?.focus({ preventScroll: true })
        return
      }
      case 'Tab':
        // 不阻止默认行为：关闭菜单，焦点按 Tab 方向正常移动
        setOpen(false, event, 'focus-out')
        return
      default:
        break
    }

    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      typeahead(event.key)
    }
  }

  watch(open, async (isOpen, wasOpen) => {
    if (!isBrowser) return
    if (isOpen) {
      await nextTick()
      requestAnimationFrame(() => {
        const popup = popupRef.value
        if (!popup) return
        const edge = pendingEdge
        pendingEdge = null
        if (edge) {
          highlightAt(edge === 'first' ? 0 : enabledItems().length - 1)
          return
        }
        popup.focus({ preventScroll: true })
      })
      return
    }
    if (wasOpen) {
      highlightedEl.value = null
      // 只在「焦点原本在菜单里」时才归还焦点，否则用户点是页面上别的
      // 可聚焦元素，把焦点抢回 Trigger 反而是错的
      const active = document.activeElement
      const focusWasInside =
        !active || active === document.body || Boolean(popupRef.value?.contains(active))
      const target = lastFocused && lastFocused.isConnected ? lastFocused : triggerRef.value
      if (focusWasInside) target?.focus({ preventScroll: true })
      lastFocused = null
    }
  })

  onBeforeUnmount(() => {
    if (searchTimer !== null) window.clearTimeout(searchTimer)
  })

  return {
    open,
    setOpen,
    openWithEdge,
    mounted,
    status,
    mode,
    position,
    triggerRef,
    floatingRef,
    popupRef,
    point,
    resolvedSide,
    resolvedAlign,
    triggerId: useId(),
    contentId: useId(),
    highlightedEl,
    setHighlighted,
    onKeydown,
    closeOnClick: props.closeOnClick,
  }
}

const Root = defineComponent({
  name: 'UIMenuRoot',
  props: menuRootProps,
  setup(props, { slots }) {
    const ctx = useMenuRoot(props, 'anchor')
    MenuCtx.provide(ctx)
    return () => slots.default?.()
  },
})

const Trigger = defineComponent({
  name: 'UIMenuTrigger',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
    disabled: { type: Boolean, default: false },
  },
  emits: {
    click: (_event: MouseEvent) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const ctx = MenuCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          ref={(el: unknown) => {
            const node = el as HTMLElement | null
            ctx.triggerRef.value = node
            if (ctx.position) ctx.position.reference.value = node
          }}
          id={ctx.triggerId}
          type={props.as === 'button' ? 'button' : undefined}
          aria-haspopup="menu"
          aria-expanded={ctx.open.value}
          aria-controls={ctx.open.value ? ctx.contentId : undefined}
          aria-disabled={props.disabled || undefined}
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
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              ctx.openWithEdge('first')
              return
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault()
              ctx.openWithEdge('last')
            }
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const MenuPortal = defineComponent({
  name: 'UIMenuPortal',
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
  name: 'UIMenuPositioner',
  setup(_, { slots, attrs }) {
    const ctx = MenuCtx.inject()

    if (!ctx.position) {
      // ---- 手动定位分支（ContextMenu）：以指针坐标为原点，超出视口就翻转 ----
      const style = ref<CSSProperties>({ position: 'fixed', top: '0px', left: '0px' })
      const elRef = ref<HTMLElement | null>(null)
      let observer: ResizeObserver | null = null

      function place(): void {
        const origin = ctx.point.value
        const node = elRef.value
        if (!origin || !node) return
        const rect = node.getBoundingClientRect()
        const vw = window.innerWidth
        const vh = window.innerHeight
        const pad = 8

        let left = origin.x
        let top = origin.y
        let side: Side = 'bottom'

        if (left + rect.width > vw - pad) left = origin.x - rect.width
        if (top + rect.height > vh - pad) {
          top = origin.y - rect.height
          side = 'top'
        }
        // 两侧都放不下时退回贴边，保证整块可见
        left = Math.min(Math.max(pad, left), Math.max(pad, vw - pad - rect.width))
        top = Math.min(Math.max(pad, top), Math.max(pad, vh - pad - rect.height))

        style.value = { position: 'fixed', left: `${left}px`, top: `${top}px` }
        ctx.resolvedSide.value = side
      }

      function handleResize(): void {
        place()
      }

      watch(
        () => ctx.point.value,
        () => requestAnimationFrame(place),
      )

      if (isBrowser) window.addEventListener('resize', handleResize)

      onBeforeUnmount(() => {
        observer?.disconnect()
        if (isBrowser) window.removeEventListener('resize', handleResize)
      })

      return () =>
        ctx.mounted.value ? (
          <div
            {...attrs}
            ref={(el: unknown) => {
              const node = el as HTMLElement | null
              elRef.value = node
              ctx.floatingRef.value = node
              observer?.disconnect()
              if (node && typeof ResizeObserver !== 'undefined') {
                observer = new ResizeObserver(() => place())
                observer.observe(node)
              }
              requestAnimationFrame(place)
            }}
            id={ctx.contentId}
            class={cx('ui-positioner', attrs.class as string)}
            style={{ ...style.value, ...(attrs.style as CSSProperties | undefined) }}
            data-open={dataAttr(ctx.open.value)}
            data-side={ctx.resolvedSide.value}
            data-align={ctx.resolvedAlign.value}
            data-context-menu=""
          >
            {slots.default?.()}
          </div>
        ) : null
    }

    const anchorPosition = ctx.position as PositionReturn

    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          ref={(el: unknown) => {
            const node = el as HTMLElement | null
            ctx.floatingRef.value = node
            anchorPosition.floating.value = node
          }}
          id={ctx.contentId}
          class={cx('ui-positioner', attrs.class as string)}
          style={{
            ...anchorPosition.floatingStyles.value,
            ...(attrs.style as CSSProperties | undefined),
          }}
          data-open={dataAttr(ctx.open.value)}
          data-side={anchorPosition.side.value}
          data-align={anchorPosition.align.value}
          data-anchor-hidden={dataAttr(anchorPosition.anchorHidden.value)}
        >
          {slots.default?.()}
        </div>
      ) : null
  },
})

const Popup = defineComponent({
  name: 'UIMenuPopup',
  setup(_, { slots, attrs }) {
    const ctx = MenuCtx.inject()

    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          ref={(el: unknown) => {
            ctx.popupRef.value = el as HTMLElement | null
          }}
          role="menu"
          tabindex={-1}
          aria-labelledby={ctx.mode === 'anchor' ? ctx.triggerId : undefined}
          aria-orientation="vertical"
          class={cx(s.popup, attrs.class as string)}
          style={{ ...(attrs.style as CSSProperties | undefined) }}
          data-open={dataAttr(ctx.open.value)}
          data-closed={dataAttr(!ctx.open.value)}
          data-starting-style={dataAttr(ctx.status.value === 'starting')}
          data-ending-style={dataAttr(ctx.status.value === 'ending')}
          data-side={ctx.position ? ctx.position.side.value : ctx.resolvedSide.value}
          data-align={ctx.position ? ctx.position.align.value : ctx.resolvedAlign.value}
          onKeydown={ctx.onKeydown}
          onContextmenu={(event: MouseEvent) => event.preventDefault()}
        >
          {slots.default?.()}
        </div>
      ) : null
  },
})

const Item = defineComponent({
  name: 'UIMenuItem',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'div' },
    disabled: { type: Boolean, default: false },
    closeOnClick: { type: Boolean, default: true },
  },
  // 选中回调统一走 emit('select')：Vue 的 emit 会直接读 vnode.props 上的 onSelect，
  // 若再声明一个同名 prop 就会触发两次
  emits: {
    select: (_event: Event) => true,
    click: (_event: MouseEvent) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const ctx = MenuCtx.inject()
    const elRef = ref<HTMLElement | null>(null)
    const highlighted = computed(() => ctx.highlightedEl.value !== null && ctx.highlightedEl.value === elRef.value)

    function activate(event: MouseEvent | KeyboardEvent): void {
      if (props.disabled) {
        event.preventDefault()
        return
      }
      emit('select', event)
      emit('click', event as MouseEvent)
      if (props.closeOnClick && ctx.closeOnClick) ctx.setOpen(false, event, 'item-press')
    }

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          ref={(el: unknown) => {
            elRef.value = el as HTMLElement | null
          }}
          role="menuitem"
          tabindex={-1}
          aria-disabled={props.disabled || undefined}
          data-disabled={dataAttr(props.disabled)}
          data-highlighted={dataAttr(highlighted.value)}
          class={cx(s.item, attrs.class as string)}
          onPointermove={() => {
            if (props.disabled) return
            ctx.setHighlighted(elRef.value, false)
          }}
          onClick={(event: MouseEvent) => activate(event)}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const CheckboxItem = defineComponent({
  name: 'UIMenuCheckboxItem',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'div' },
    checked: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    onCheckedChange: { type: Function as PropType<(checked: boolean) => void>, default: undefined },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const ctx = MenuCtx.inject()
    const elRef = ref<HTMLElement | null>(null)
    const highlighted = computed(() => ctx.highlightedEl.value !== null && ctx.highlightedEl.value === elRef.value)

    const [checked, setChecked] = useControllableState<boolean>({
      prop: () => props.checked,
      defaultProp: props.defaultChecked,
      onChange: (next) => props.onCheckedChange?.(next),
    })

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          ref={(el: unknown) => {
            elRef.value = el as HTMLElement | null
          }}
          role="menuitemcheckbox"
          tabindex={-1}
          aria-checked={checked.value}
          aria-disabled={props.disabled || undefined}
          data-disabled={dataAttr(props.disabled)}
          data-highlighted={dataAttr(highlighted.value)}
          data-checked={dataAttr(checked.value)}
          class={cx(s.item, s.checkboxItem, attrs.class as string)}
          onPointermove={() => {
            if (props.disabled) return
            ctx.setHighlighted(elRef.value, false)
          }}
          onClick={(event: MouseEvent) => {
            if (props.disabled) {
              event.preventDefault()
              return
            }
            setChecked(!checked.value)
          }}
        >
          <span class={s.indicator} data-checked={dataAttr(checked.value)} aria-hidden="true" />
          <span class={s.itemLabel}>{slots.default?.()}</span>
        </Comp>
      )
    }
  },
})

const RadioGroupCtx = createContext<{
  value: Readonly<Ref<string | null>>
  setValue: (value: string) => void
}>('Menu.RadioGroup')

const RadioGroup = defineComponent({
  name: 'UIMenuRadioGroup',
  props: {
    as: { type: String, default: 'div' },
    value: { type: String as PropType<string | undefined>, default: undefined },
    defaultValue: { type: String as PropType<string | null>, default: null },
    onValueChange: { type: Function as PropType<(value: string) => void>, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const [value, setValue] = useControllableState<string | null>({
      prop: () => props.value,
      defaultProp: props.defaultValue,
      onChange: (next) => {
        if (next !== null) props.onValueChange?.(next)
      },
    })

    RadioGroupCtx.provide({
      value,
      setValue: (next: string) => setValue(next),
    })

    return () => {
      const Comp = props.as as any
      return (
        <Comp {...attrs} role="group" class={cx(s.group, attrs.class as string)}>
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const RadioItem = defineComponent({
  name: 'UIMenuRadioItem',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'div' },
    value: { type: String, required: true },
    disabled: { type: Boolean, default: false },
    /** 选中后是否关闭菜单 */
    closeOnClick: { type: Boolean, default: true },
  },
  setup(props, { slots, attrs }) {
    const ctx = MenuCtx.inject()
    const group = RadioGroupCtx.inject()
    const elRef = ref<HTMLElement | null>(null)
    const highlighted = computed(() => ctx.highlightedEl.value !== null && ctx.highlightedEl.value === elRef.value)
    const checked = computed(() => group.value.value === props.value)

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          ref={(el: unknown) => {
            elRef.value = el as HTMLElement | null
          }}
          role="menuitemradio"
          tabindex={-1}
          aria-checked={checked.value}
          aria-disabled={props.disabled || undefined}
          data-disabled={dataAttr(props.disabled)}
          data-highlighted={dataAttr(highlighted.value)}
          data-checked={dataAttr(checked.value)}
          class={cx(s.item, s.checkboxItem, attrs.class as string)}
          onPointermove={() => {
            if (props.disabled) return
            ctx.setHighlighted(elRef.value, false)
          }}
          onClick={(event: MouseEvent) => {
            if (props.disabled) {
              event.preventDefault()
              return
            }
            group.setValue(props.value)
            if (props.closeOnClick && ctx.closeOnClick) ctx.setOpen(false, event, 'item-press')
          }}
        >
          <span class={s.indicator} data-radio="" data-checked={dataAttr(checked.value)} aria-hidden="true" />
          <span class={s.itemLabel}>{slots.default?.()}</span>
        </Comp>
      )
    }
  },
})

const Group = defineComponent({
  name: 'UIMenuGroup',
  props: { as: { type: String, default: 'div' } },
  setup(props, { slots, attrs }) {
    return () => {
      const Comp = props.as as any
      return (
        <Comp {...attrs} role="group" class={cx(s.group, attrs.class as string)}>
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const GroupLabel = defineComponent({
  name: 'UIMenuGroupLabel',
  props: { as: { type: String, default: 'div' } },
  setup(props, { slots, attrs }) {
    return () => {
      const Comp = props.as as any
      return (
        <Comp {...attrs} class={cx(s.groupLabel, attrs.class as string)}>
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Separator = defineComponent({
  name: 'UIMenuSeparator',
  props: { as: { type: String, default: 'div' } },
  setup(props, { attrs }) {
    return () => {
      const Comp = props.as as any
      return <Comp {...attrs} role="separator" class={cx(s.separator, attrs.class as string)} />
    }
  },
})

const Arrow = defineComponent({
  name: 'UIMenuArrow',
  props: { as: { type: String, default: 'div' } },
  setup(props, { attrs }) {
    const ctx = MenuCtx.inject()

    return () => {
      const Comp = props.as as any
      const anchor = ctx.position
      return (
        <Comp
          {...attrs}
          ref={(el: unknown) => {
            if (anchor) anchor.arrowEl.value = el as HTMLElement | null
          }}
          class={cx('ui-arrow', s.arrow, !anchor && s.arrowCentered, attrs.class as string)}
          style={{
            ...(anchor ? anchor.arrowStyles.value : {}),
            ...(attrs.style as CSSProperties | undefined),
          }}
          data-side={anchor ? anchor.side.value : ctx.resolvedSide.value}
          aria-hidden="true"
        />
      )
    }
  },
})

/** 声明式写法：`<Menu.Root>` / `<Menu.Item>` ... */
export const Menu = {
  Root,
  Trigger,
  Portal: MenuPortal,
  Positioner,
  Popup,
  Item,
  CheckboxItem,
  RadioGroup,
  RadioItem,
  Group,
  GroupLabel,
  Separator,
  Arrow,
} as const

/* ========================================================================== *
 *  ContextMenu —— 结构同 Menu，但以指针坐标为锚点（不走 usePosition）
 * ========================================================================== */

const ContextMenuRoot = defineComponent({
  name: 'UIContextMenuRoot',
  props: {
    ...menuRootProps,
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const ctx = useMenuRoot(props, 'point')
    MenuCtx.provide(ctx)

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          class={cx(s.contextArea, attrs.class as string)}
          onContextmenu={(event: MouseEvent) => {
            event.preventDefault()
            const next = { x: event.clientX, y: event.clientY }
            ctx.point.value = next
            // 已经展开时只挪位置，不再走一次 open 流程（否则会被提前 return 掉）
            if (!ctx.open.value) ctx.setOpen(true, event, 'trigger-press')
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

export const ContextMenu = {
  Root: ContextMenuRoot,
  Portal: MenuPortal,
  Positioner,
  Popup,
  Item,
  CheckboxItem,
  RadioGroup,
  RadioItem,
  Group,
  GroupLabel,
  Separator,
  Arrow,
} as const

/* ========================================================================== *
 *  Dropdown —— 数组驱动的便捷封装（对齐 AntD Dropdown）
 * ========================================================================== */

export interface DropdownItem {
  key: string
  label?: VNodeChild
  icon?: VNodeChild
  disabled?: boolean
  /** 在此项之前画一条分隔线 */
  divided?: boolean
  danger?: boolean
  command?: (item: DropdownItem) => void
}

export const Dropdown = defineComponent({
  name: 'UIDropdown',
  props: {
    items: { type: Array as PropType<DropdownItem[]>, default: () => [] },
    trigger: { type: null as unknown as PropType<VNodeChild>, default: undefined },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    onOpenChange: {
      type: Function as PropType<(open: boolean, event?: Event, reason?: string) => void>,
      default: undefined,
    },
    side: { type: String as PropType<Side>, default: 'bottom' },
    align: { type: String as PropType<Align>, default: 'start' },
    sideOffset: { type: Number, default: 4 },
    disabled: { type: Boolean, default: false },
    closeOnClick: { type: Boolean, default: true },
    onCommand: {
      type: Function as PropType<(key: string, item: DropdownItem) => void>,
      default: undefined,
    },
  },
  setup(props, { slots }) {
    return () => (
      <Menu.Root
        open={props.open}
        defaultOpen={props.defaultOpen}
        onOpenChange={props.onOpenChange}
        side={props.side}
        align={props.align}
        sideOffset={props.sideOffset}
        closeOnClick={props.closeOnClick}
      >
        <Menu.Trigger as="span" class={s.dropdownTrigger} disabled={props.disabled}>
          {() => props.trigger ?? slots.default?.()}
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup class={s.dropdownPopup}>
              {() =>
                props.items.map((item) => (
                  <Menu.Item
                    key={item.key}
                    disabled={item.disabled}
                    data-divided={item.divided ? '' : undefined}
                    class={cx(item.danger && s.itemDanger)}
                    onSelect={() => {
                      props.onCommand?.(item.key, item)
                      item.command?.(item)
                    }}
                  >
                    {item.icon ? <span class={s.itemIcon}>{item.icon}</span> : null}
                    <span class={s.itemLabel}>{item.label}</span>
                  </Menu.Item>
                ))
              }
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    )
  },
})

export const useMenuContext = () => MenuCtx.inject()
