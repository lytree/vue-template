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
  type VNode,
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
  type PositionReturn,
  type PresenceStatus,
} from '../core'
import type { Align, Side } from '../core/types'
import s from './Select.module.scss'

/**
 * Select —— 转译自 Base UI `Select`（结构最复杂的一个）。
 *
 *   Root → Trigger → Value / Icon
 *                 → Portal → Positioner → Popup → Item / Group / Separator / Arrow
 *
 * 定位：Root 里调用 `usePosition`，把 reference / floating / arrowEl 三个 ref
 * 通过 context 分发给 Trigger / Positioner / Arrow。三者可以在不同的组件子树
 * （甚至 Teleport 之后）依然共享同一个定位实例。
 *
 * 键盘：上下键移动高亮、Enter/Space 选中、Home/End 首尾、Esc 关闭、
 * 可打印字符做 typeahead；多选不关闭，单选选中后关闭并把焦点还给 Trigger。
 */

export type SelectValue = string | number

export interface SelectItemOption {
  value: SelectValue
  label: string
}

export interface SelectItemRecord {
  readonly value: SelectValue
  readonly id: string
  readonly el: HTMLElement | null
  disabled: () => boolean
  getLabel: () => string
}

interface SelectContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean, event?: Event, reason?: string) => void
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  multiple: Readonly<Ref<boolean>>
  disabled: Readonly<Ref<boolean>>
  required: Readonly<Ref<boolean>>
  value: Readonly<Ref<SelectValue | SelectValue[] | undefined>>
  select: (value: SelectValue, event?: Event) => void
  isSelected: (value: SelectValue) => boolean
  highlighted: Ref<SelectValue | null>
  setHighlighted: (value: SelectValue | null) => void
  moveHighlight: (delta: 1 | -1) => void
  highlightEdge: (edge: 'first' | 'last') => void
  typeahead: (char: string) => void
  pendingTypeahead: Ref<string>
  items: Ref<SelectItemRecord[]>
  registerItem: (item: SelectItemRecord) => void
  unregisterItem: (item: SelectItemRecord) => void
  labels: Readonly<Ref<Record<string, string>>>
  labelOf: (value: SelectValue) => string
  listboxId: string
  triggerId: string
  triggerRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  popupRef: Ref<HTMLElement | null>
  arrowEl: Ref<HTMLElement | null>
  position: PositionReturn
  placeholder: Readonly<Ref<string | undefined>>
}

const SelectCtx = createContext<SelectContextValue>('Select')

const SelectGroupCtx = createContext<{ labelId: string }>('SelectGroup')

export const useSelectContext = (): SelectContextValue => SelectCtx.inject()

const Root = defineComponent({
  name: 'UISelectRoot',
  props: {
    value: {
      type: [String, Number, Array] as PropType<SelectValue | SelectValue[]>,
      default: undefined,
    },
    defaultValue: {
      type: [String, Number, Array] as PropType<SelectValue | SelectValue[]>,
      default: undefined,
    },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    multiple: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    name: { type: String, default: undefined },
    placeholder: { type: String, default: undefined },
    /** 值 → 文案的静态映射：Popup 未挂载时 Trigger / Value 也能显示正确文案 */
    items: { type: Array as PropType<SelectItemOption[]>, default: undefined },
    side: { type: String as PropType<Side>, default: 'bottom' },
    align: { type: String as PropType<Align>, default: 'start' },
    sideOffset: { type: Number, default: 4 },
    onValueChange: {
      type: Function as PropType<(value: SelectValue | SelectValue[], event?: Event) => void>,
      default: undefined,
    },
    onOpenChange: {
      type: Function as PropType<(open: boolean, event?: Event, reason?: string) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:value': (_value: SelectValue | SelectValue[]) => true,
    'update:open': (_open: boolean) => true,
  },
  setup(props, { slots, emit }) {
    const [open, setOpenState] = useControllableState<boolean>({
      prop: () => props.open,
      defaultProp: props.defaultOpen,
    })

    const [value, setValueState] = useControllableState<SelectValue | SelectValue[] | undefined>({
      prop: () => props.value,
      defaultProp: props.multiple ? [] : undefined,
    })

    const multiple = computed(() => props.multiple)
    const disabled = computed(() => props.disabled)
    const required = computed(() => props.required)

    const highlighted = ref<SelectValue | null>(null)
    const pendingTypeahead = ref('')
    const labels = ref<Record<string, string>>({})
    const items = ref<SelectItemRecord[]>([])

    const popupRef = ref<HTMLElement | null>(null)

    const position = usePosition({
      open,
      side: computed(() => props.side),
      align: computed(() => props.align),
      sideOffset: computed(() => props.sideOffset),
      matchReferenceWidth: true,
    })

    const { mounted, status } = usePresence(open, popupRef)

    // 静态 items 只是文案来源，不参与交互；真正的交互项由 <Select.Item> 注册
    watch(
      () => props.items,
      (options) => {
        if (!options?.length) return
        const next = { ...labels.value }
        for (const option of options) next[String(option.value)] = option.label
        labels.value = next
      },
      { immediate: true, deep: true },
    )

    function setOpen(next: boolean, event?: Event, reason?: string): void {
      if (next === open.value) return
      setOpenState(next)
      props.onOpenChange?.(next, event, reason)
      emit('update:open', next)
    }

    function commit(next: SelectValue | SelectValue[], event?: Event): void {
      setValueState(next)
      props.onValueChange?.(next, event)
      emit('update:value', next)
    }

    function isSelected(item: SelectValue): boolean {
      const current = value.value
      return Array.isArray(current) ? current.includes(item) : current === item
    }

    function select(item: SelectValue, event?: Event): void {
      if (disabled.value) return

      if (multiple.value) {
        const current = Array.isArray(value.value) ? value.value.slice() : []
        const index = current.indexOf(item)
        if (index >= 0) current.splice(index, 1)
        else current.push(item)
        commit(current, event)
        return
      }

      if (value.value === item) {
        setOpen(false, event, 'item-press')
        return
      }

      commit(item, event)
      setOpen(false, event, 'item-press')
      position.reference.value?.focus({ preventScroll: true })
    }

    function labelOf(item: SelectValue): string {
      return labels.value[String(item)] ?? String(item)
    }

    function enabledItems(): SelectItemRecord[] {
      return items.value.filter((item) => !item.disabled())
    }

    function firstEnabled(): SelectValue | null {
      return enabledItems()[0]?.value ?? null
    }

    function initialHighlight(): SelectValue | null {
      const current = value.value
      const selected = Array.isArray(current) ? current[0] : current
      if (
        selected !== undefined &&
        items.value.some((item) => item.value === selected && !item.disabled())
      ) {
        return selected
      }
      return firstEnabled()
    }

    function registerItem(item: SelectItemRecord): void {
      if (!items.value.includes(item)) items.value.push(item)
      const key = String(item.value)
      const label = item.getLabel()
      if (label) labels.value = { ...labels.value, [key]: label }

      if (!open.value) return

      // 选中项可能晚于第一项注册，必须让它后来居上成为初始高亮
      const current = value.value
      const selected = Array.isArray(current) ? current[0] : current
      if (selected !== undefined && item.value === selected && !item.disabled()) {
        highlighted.value = selected
        return
      }

      if (
        highlighted.value === null ||
        !items.value.some((entry) => entry.value === highlighted.value)
      ) {
        highlighted.value = initialHighlight()
      }
    }

    function unregisterItem(item: SelectItemRecord): void {
      const index = items.value.indexOf(item)
      if (index >= 0) items.value.splice(index, 1)
    }

    function moveHighlight(delta: 1 | -1): void {
      const list = enabledItems()
      if (!list.length) return
      const index = list.findIndex((item) => item.value === highlighted.value)
      const next =
        index < 0
          ? delta > 0
            ? 0
            : list.length - 1
          : (index + delta + list.length) % list.length
      highlighted.value = list[next]!.value
    }

    function highlightEdge(edge: 'first' | 'last'): void {
      const list = enabledItems()
      if (!list.length) return
      highlighted.value = (edge === 'first' ? list[0]! : list[list.length - 1]!).value
    }

    let typeaheadBuffer = ''
    let typeaheadTimer: number | undefined

    function typeahead(char: string): void {
      typeaheadBuffer += char.toLowerCase()
      if (typeaheadTimer !== undefined) window.clearTimeout(typeaheadTimer)
      typeaheadTimer = window.setTimeout(() => {
        typeaheadBuffer = ''
      }, 600)

      const list = enabledItems()
      if (!list.length) return

      // 连按同一个字母（"bb"）时应当在同一首字母的项之间循环
      const repeated = typeaheadBuffer.length > 1 && [...typeaheadBuffer].every((c) => c === typeaheadBuffer[0])
      const search = repeated ? typeaheadBuffer[0]! : typeaheadBuffer

      const index = list.findIndex((item) => item.value === highlighted.value)
      const start = index < 0 ? 0 : index + (repeated ? 1 : 0)

      for (let offset = 0; offset < list.length; offset++) {
        const item = list[(start + offset) % list.length]!
        if (item.getLabel().toLowerCase().startsWith(search)) {
          highlighted.value = item.value
          return
        }
      }
    }

    function scrollHighlightedIntoView(): void {
      if (!open.value) return
      const item = items.value.find((entry) => entry.value === highlighted.value)
      const el = item?.el
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest' })
      }
    }

    onBeforeUnmount(() => {
      if (typeaheadTimer !== undefined) window.clearTimeout(typeaheadTimer)
    })

    watch(open, async (isOpen) => {
      if (!isOpen) {
        highlighted.value = null
        return
      }

      highlighted.value = initialHighlight()
      await nextTick()
      if (!open.value) return

      // 等 Portal / Positioner 真正进入 DOM 后再聚焦 + 滚入可视区
      requestAnimationFrame(() => {
        if (!open.value) return
        popupRef.value?.focus({ preventScroll: true })
        const pending = pendingTypeahead.value
        pendingTypeahead.value = ''
        if (pending) typeahead(pending)
        scrollHighlightedIntoView()
      })
    })

    watch(position.isPositioned, (positioned) => {
      if (positioned && open.value) requestAnimationFrame(scrollHighlightedIntoView)
    })

    watch(highlighted, () => {
      if (open.value) requestAnimationFrame(scrollHighlightedIntoView)
    })

    useDismiss({
      open,
      floating: popupRef,
      reference: position.reference,
      onDismiss: (reason, event) => {
        setOpen(false, event, reason)
        if (reason === 'escape-key') {
          position.reference.value?.focus({ preventScroll: true })
        }
      },
    })

    SelectCtx.provide({
      open,
      setOpen,
      mounted,
      status,
      multiple,
      disabled,
      required,
      value,
      select,
      isSelected,
      highlighted,
      setHighlighted: (next: SelectValue | null) => {
        highlighted.value = next
      },
      moveHighlight,
      highlightEdge,
      typeahead,
      pendingTypeahead,
      items,
      registerItem,
      unregisterItem,
      labels,
      labelOf,
      listboxId: useId(),
      triggerId: useId(),
      triggerRef: position.reference,
      positionerRef: position.floating,
      popupRef,
      arrowEl: position.arrowEl,
      position,
      placeholder: computed(() => props.placeholder),
    })

    return () => {
      const current = value.value
      const submitted = Array.isArray(current)
        ? current
        : current === undefined
          ? []
          : [current]

      return (
        <>
          {slots.default?.()}
          {props.name
            ? submitted.map((entry) => (
                <input key={String(entry)} type="hidden" name={props.name} value={String(entry)} />
              ))
            : null}
        </>
      )
    }
  },
})

const Trigger = defineComponent({
  name: 'UISelectTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<string | object | Function>,
      default: 'button',
    },
    placeholder: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const ctx = SelectCtx.inject()

    const hasValue = computed(() => {
      const current = ctx.value.value
      return Array.isArray(current) ? current.length > 0 : current !== undefined && current !== null
    })

    const displayText = computed(() => {
      const current = ctx.value.value
      if (!hasValue.value) return ''
      const list = (Array.isArray(current) ? current : [current]) as SelectValue[]
      return list.map((entry) => ctx.labelOf(entry)).join(', ')
    })

    function onKeydown(event: KeyboardEvent): void {
      if (ctx.disabled.value) return

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        if (!ctx.open.value) {
          ctx.setOpen(true, event, 'trigger-press')
        } else {
          ctx.moveHighlight(event.key === 'ArrowDown' ? 1 : -1)
        }
        return
      }

      // 关闭状态下的 typeahead：先记住字符，打开后由 Popup 消费。
      // 空格必须排除：原生 button 的 click 由 keyup 触发，这里再打开会导致「开了又关」。
      if (
        !ctx.open.value &&
        event.key !== ' ' &&
        event.key.length === 1 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        ctx.pendingTypeahead.value = event.key
        ctx.setOpen(true, event, 'trigger-press')
      }
    }

    return () => {
      const Comp = props.as as any
      const isNativeButton = props.as === 'button'

      return (
        <Comp
          {...attrs}
          ref={(el: unknown) => {
            ctx.triggerRef.value = el as HTMLElement | null
          }}
          id={ctx.triggerId}
          type={isNativeButton ? 'button' : undefined}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={ctx.open.value}
          aria-controls={ctx.listboxId}
          aria-required={ctx.required.value || undefined}
          aria-disabled={ctx.disabled.value || undefined}
          disabled={isNativeButton ? ctx.disabled.value : undefined}
          data-state={ctx.open.value ? 'open' : 'closed'}
          data-placeholder={dataAttr(!hasValue.value)}
          data-disabled={dataAttr(ctx.disabled.value)}
          class={cx(s.trigger, attrs.class as string)}
          onClick={(event: MouseEvent) => {
            if (ctx.disabled.value) {
              event.preventDefault()
              return
            }
            ctx.setOpen(!ctx.open.value, event, 'trigger-press')
          }}
          onKeydown={onKeydown}
        >
          {slots.default?.() ??
            (hasValue.value ? (
              <span class={s.valueText}>{displayText.value}</span>
            ) : (
              <span class={s.placeholder}>{props.placeholder ?? ctx.placeholder.value ?? ''}</span>
            ))}
        </Comp>
      )
    }
  },
})

const Value = defineComponent({
  name: 'UISelectValue',
  inheritAttrs: false,
  props: {
    placeholder: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const ctx = SelectCtx.inject()

    return () => {
      const current = ctx.value.value
      const list = (
        Array.isArray(current) ? current : current === undefined ? [] : [current]
      ) as SelectValue[]

      if (slots.default) {
        return slots.default({
          value: current,
          values: list,
          labels: list.map((entry) => ctx.labelOf(entry)),
          multiple: ctx.multiple.value,
        })
      }

      if (!list.length) {
        return (
          <span {...attrs} class={cx(s.placeholder, attrs.class as string)}>
            {props.placeholder ?? ctx.placeholder.value ?? ''}
          </span>
        )
      }

      return (
        <span {...attrs} class={cx(s.valueText, attrs.class as string)}>
          {list.map((entry) => ctx.labelOf(entry)).join(', ')}
        </span>
      )
    }
  },
})

const Icon = defineComponent({
  name: 'UISelectIcon',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = SelectCtx.inject()

    return () => (
      <span
        {...attrs}
        aria-hidden="true"
        data-open={dataAttr(ctx.open.value)}
        class={cx(s.icon, attrs.class as string)}
      >
        <svg viewBox="0 0 10 6" fill="none" stroke="currentColor">
          <path d="M1 1l4 4 4-4" />
        </svg>
      </span>
    )
  },
})

const SelectPortal = defineComponent({
  name: 'UISelectPortal',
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
  name: 'UISelectPositioner',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = SelectCtx.inject()

    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          ref={(el: unknown) => {
            ctx.positionerRef.value = el as HTMLElement | null
          }}
          class={cx('ui-positioner', s.positioner, attrs.class as string)}
          style={[
            ctx.position.floatingStyles.value,
            // 首次计算完成前先隐藏，避免弹层闪现在 (0,0)
            { visibility: ctx.position.isPositioned.value ? 'visible' : 'hidden' },
            attrs.style as CSSProperties,
          ]}
          data-side={ctx.position.side.value}
          data-align={ctx.position.align.value}
          data-open={dataAttr(ctx.open.value)}
          data-closed={dataAttr(!ctx.open.value)}
        >
          {slots.default?.()}
        </div>
      ) : null
  },
})

const Popup = defineComponent({
  name: 'UISelectPopup',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = SelectCtx.inject()

    const activeDescendant = computed(() => {
      const current = ctx.highlighted.value
      if (current === null) return undefined
      return ctx.items.value.find((item) => item.value === current)?.id
    })

    function onKeydown(event: KeyboardEvent): void {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          ctx.moveHighlight(1)
          break
        case 'ArrowUp':
          event.preventDefault()
          ctx.moveHighlight(-1)
          break
        case 'Home':
          event.preventDefault()
          ctx.highlightEdge('first')
          break
        case 'End':
          event.preventDefault()
          ctx.highlightEdge('last')
          break
        case 'Enter':
        case ' ': {
          event.preventDefault()
          const current = ctx.highlighted.value
          if (current === null) break
          const item = ctx.items.value.find((entry) => entry.value === current)
          if (item && !item.disabled()) ctx.select(current, event)
          break
        }
        case 'Tab':
          // 关闭但不要阻止默认行为，也不要把焦点抢回 Trigger
          ctx.setOpen(false, event, 'focus-out')
          break
        case 'Escape':
          // 由 useDismiss 的 document 级监听统一处理（含焦点归还）
          break
        default: {
          if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
            ctx.typeahead(event.key)
          }
          break
        }
      }
    }

    return () =>
      ctx.mounted.value ? (
        (() => {
          const children = slots.default?.() ?? []
          // Arrow 必须留在滚动容器外，否则贴边时会被 overflow 裁掉
          const isArrow = (node: VNode): boolean => (node.type as unknown) === (Arrow as unknown)
          const arrows = children.filter(isArrow)
          const content = children.filter((node) => !isArrow(node))

          return (
            <div
              {...attrs}
              ref={(el: unknown) => {
                ctx.popupRef.value = el as HTMLElement | null
              }}
              id={ctx.listboxId}
              role="listbox"
              tabindex={-1}
              aria-labelledby={ctx.triggerId}
              aria-multiselectable={ctx.multiple.value || undefined}
              aria-activedescendant={activeDescendant.value}
              data-open={dataAttr(ctx.open.value)}
              data-closed={dataAttr(!ctx.open.value)}
              data-starting-style={dataAttr(ctx.status.value === 'starting')}
              data-ending-style={dataAttr(ctx.status.value === 'ending')}
              class={cx(s.popup, attrs.class as string)}
              onKeydown={onKeydown}
            >
              <div class={s.viewport}>{content}</div>
              {arrows}
            </div>
          )
        })()
      ) : null
  },
})

const ItemIndicator = defineComponent({
  name: 'UISelectItemIndicator',
  inheritAttrs: false,
  setup(_, { attrs }) {
    return () => (
      <span {...attrs} aria-hidden="true" class={cx(s.itemIndicator, attrs.class as string)}>
        <svg viewBox="0 0 12 10" fill="none" stroke="currentColor">
          <path d="M1 5.2 4.4 8.6 11 1.4" />
        </svg>
      </span>
    )
  },
})

const Item = defineComponent({
  name: 'UISelectItem',
  inheritAttrs: false,
  props: {
    value: { type: [String, Number] as PropType<SelectValue>, required: true },
    disabled: { type: Boolean, default: false },
    /** 显式提供文案，避免依赖 textContent（自定义渲染时更稳） */
    label: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const ctx = SelectCtx.inject()
    const el = ref<HTMLElement | null>(null)
    const optionId = useId()

    const record: SelectItemRecord = {
      get value() {
        return props.value
      },
      get id() {
        return optionId
      },
      get el() {
        return el.value
      },
      disabled: () => props.disabled,
      getLabel: () => props.label ?? el.value?.textContent?.trim() ?? String(props.value),
    }

    function containsCustomIndicator(nodes: VNode[]): boolean {
      return nodes.some((node) => (node.type as unknown) === (ItemIndicator as unknown))
    }

    onMounted(() => {
      if (el.value) ctx.registerItem(record)
    })

    onBeforeUnmount(() => {
      ctx.unregisterItem(record)
    })

    return () => {
      const selected = ctx.isSelected(props.value)
      const children = slots.default?.()
      const showDefaultIndicator = !children || !containsCustomIndicator(children)

      return (
        <div
          {...attrs}
          ref={el}
          id={optionId}
          role="option"
          aria-selected={selected}
          aria-disabled={props.disabled || undefined}
          data-selected={dataAttr(selected)}
          data-highlighted={dataAttr(ctx.highlighted.value === props.value)}
          data-disabled={dataAttr(props.disabled)}
          class={cx(s.item, attrs.class as string)}
          onPointerdown={(event: PointerEvent) => {
            // 保持 Popup 的焦点，避免点击后 activeElement 落到 body
            event.preventDefault()
          }}
          onPointermove={() => {
            if (props.disabled) return
            ctx.setHighlighted(props.value)
          }}
          onClick={(event: MouseEvent) => {
            if (props.disabled) return
            ctx.select(props.value, event)
          }}
        >
          {children}
          {showDefaultIndicator ? (
            <span class={s.itemIndicator} aria-hidden="true">
              <svg viewBox="0 0 12 10" fill="none" stroke="currentColor">
                <path d="M1 5.2 4.4 8.6 11 1.4" />
              </svg>
            </span>
          ) : null}
        </div>
      )
    }
  },
})

const ItemText = defineComponent({
  name: 'UISelectItemText',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    return () => (
      <span {...attrs} class={cx(s.itemText, attrs.class as string)}>
        {slots.default?.()}
      </span>
    )
  },
})

const Group = defineComponent({
  name: 'UISelectGroup',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const labelId = useId()
    SelectGroupCtx.provide({ labelId })

    return () => (
      <div
        {...attrs}
        role="group"
        aria-labelledby={labelId}
        class={cx(s.group, attrs.class as string)}
      >
        {slots.default?.()}
      </div>
    )
  },
})

const GroupLabel = defineComponent({
  name: 'UISelectGroupLabel',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = SelectGroupCtx.inject()

    return () => (
      <div {...attrs} id={ctx.labelId} class={cx(s.groupLabel, attrs.class as string)}>
        {slots.default?.()}
      </div>
    )
  },
})

const Separator = defineComponent({
  name: 'UISelectSeparator',
  inheritAttrs: false,
  setup(_, { attrs }) {
    return () => (
      <div
        {...attrs}
        role="separator"
        aria-orientation="horizontal"
        class={cx(s.separator, attrs.class as string)}
      />
    )
  },
})

const Arrow = defineComponent({
  name: 'UISelectArrow',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = SelectCtx.inject()

    return () => (
      <div
        {...attrs}
        ref={(el: unknown) => {
          ctx.arrowEl.value = el as HTMLElement | null
        }}
        class={cx('ui-arrow', s.arrow, attrs.class as string)}
        style={[ctx.position.arrowStyles.value, attrs.style as CSSProperties]}
      />
    )
  },
})

export const Select = {
  Root,
  Trigger,
  Value,
  Icon,
  Portal: SelectPortal,
  Positioner,
  Popup,
  Item,
  ItemText,
  ItemIndicator,
  Group,
  GroupLabel,
  Separator,
  Arrow,
} as const
