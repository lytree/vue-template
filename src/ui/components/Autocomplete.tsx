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
  Portal,
  useControllableState,
  useDismiss,
  usePosition,
  usePresence,
  type PositionReturn,
  type PresenceStatus,
} from '../core'
import type { Align, Side } from '../core/types'
import s from './Autocomplete.module.scss'

/**
 * Autocomplete —— 转译自 Base UI `Autocomplete`（输入 + 过滤候选列表）。
 *
 *   Root → Input → Portal → Positioner → Popup → Item / Empty / Arrow
 *
 * 值模型：`value` 就是输入框文本（自由输入，不强制命中候选）。
 * 过滤默认按 label 包含匹配，可用 `filter` 覆盖；候选项由 Root 的 `items`
 * 传入，渲染时通过 Popup 的作用域插槽拿到过滤结果：
 *
 *   <Autocomplete.Popup>
 *     {({ options, isEmpty }) => isEmpty
 *       ? <Autocomplete.Empty>无匹配</Autocomplete.Empty>
 *       : options.map(o => <Autocomplete.Item ... />)}
 *   </Autocomplete.Popup>
 *
 * 键盘（aria-activedescendant 模式，焦点始终留在输入框）：
 *  • ArrowDown / ArrowUp 打开并移动高亮、Home/End 跳首尾
 *  • Enter 选中高亮项、Esc 关闭、Tab 关闭但让焦点自然离开
 */

export interface AutocompleteOption {
  value: string
  label: string
}

interface AutocompleteItemRecord {
  readonly value: string
  readonly id: string
  readonly el: HTMLElement | null
  disabled: boolean
  readonly label: string
}

interface AutocompleteContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean, event?: Event, reason?: string) => void
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  disabled: Readonly<Ref<boolean>>
  inputValue: Readonly<Ref<string>>
  setInputValue: (next: string, event?: Event) => void
  options: Readonly<Ref<AutocompleteItemRecord[]>>
  isEmpty: Readonly<Ref<boolean>>
  highlighted: Ref<string | null>
  setHighlighted: (value: string | null) => void
  moveHighlight: (delta: 1 | -1) => void
  highlightEdge: (edge: 'first' | 'last') => void
  select: (value: string, event?: Event) => void
  registerItem: (item: AutocompleteItemRecord) => void
  unregisterItem: (item: AutocompleteItemRecord) => void
  listboxId: string
  inputId: string
  inputRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  popupRef: Ref<HTMLElement | null>
  arrowEl: Ref<HTMLElement | null>
  position: PositionReturn
  placeholder: Readonly<Ref<string | undefined>>
}

const AutocompleteCtx = createContext<AutocompleteContextValue>('Autocomplete')

export const useAutocompleteContext = () => AutocompleteCtx.inject()

const Root = defineComponent({
  name: 'UIAutocompleteRoot',
  props: {
    value: { type: String, default: undefined },
    defaultValue: { type: String, default: '' },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    items: { type: Array as PropType<AutocompleteOption[]>, default: () => [] },
    /** (option, inputValue) => boolean；默认按 label 包含匹配 */
    filter: {
      type: Function as PropType<(option: AutocompleteOption, inputValue: string) => boolean>,
      default: undefined,
    },
    disabled: { type: Boolean, default: false },
    placeholder: { type: String, default: undefined },
    side: { type: String as PropType<Side>, default: 'bottom' },
    align: { type: String as PropType<Align>, default: 'start' },
    sideOffset: { type: Number, default: 4 },
    onValueChange: {
      type: Function as PropType<(value: string, event?: Event) => void>,
      default: undefined,
    },
    onInputValueChange: {
      type: Function as PropType<(value: string, event?: Event) => void>,
      default: undefined,
    },
    onOpenChange: {
      type: Function as PropType<(open: boolean, event?: Event, reason?: string) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:value': (_value: string) => true,
    'update:open': (_open: boolean) => true,
  },
  setup(props, { slots, emit }) {
    const [value, setValueState] = useControllableState<string>({
      prop: () => props.value,
      defaultProp: props.defaultValue,
    })

    const [open, setOpenState] = useControllableState<boolean>({
      prop: () => props.open,
      defaultProp: props.defaultOpen,
    })

    const disabled = computed(() => props.disabled)
    const highlighted = ref<string | null>(null)
    /** 已渲染候选项（仅用于 scrollIntoView 与点击命中），过滤本身走 props.items */
    const renderedItems = ref<AutocompleteItemRecord[]>([])

    const popupRef = ref<HTMLElement | null>(null)

    const position = usePosition({
      open,
      side: computed(() => props.side),
      align: computed(() => props.align),
      sideOffset: computed(() => props.sideOffset),
      matchReferenceWidth: true,
    })

    const { mounted, status } = usePresence(open, popupRef)

    function commitValue(next: string, event?: Event): void {
      setValueState(next)
      props.onValueChange?.(next, event)
      props.onInputValueChange?.(next, event)
      emit('update:value', next)
    }

    function setOpen(next: boolean, event?: Event, reason?: string): void {
      if (next === open.value) return
      setOpenState(next)
      props.onOpenChange?.(next, event, reason)
      emit('update:open', next)
    }

    /** 静态 items → 候选记录（id 稳定，供 aria-activedescendant 引用） */
    const allOptions = computed<AutocompleteItemRecord[]>(() =>
      props.items.map((option, index) => ({
        value: option.value,
        id: `ui-ac-opt-${index}`,
        el: null,
        disabled: false,
        label: option.label,
      })),
    )

    const options = computed<AutocompleteItemRecord[]>(() => {
      const input = value.value.trim().toLowerCase()
      const filter = props.filter
      return allOptions.value.filter((option) => {
        if (filter) return filter({ value: option.value, label: option.label }, value.value)
        if (!input) return true
        return option.label.toLowerCase().includes(input)
      })
    })

    const isEmpty = computed(() => options.value.length === 0)

    function enabledOptions(): AutocompleteItemRecord[] {
      return options.value
    }

    function moveHighlight(delta: 1 | -1): void {
      const list = enabledOptions()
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
      const list = enabledOptions()
      if (!list.length) return
      highlighted.value = (edge === 'first' ? list[0]! : list[list.length - 1]!).value
    }

    /** 输入变化 / 打开弹层时，把高亮落到第一个可选项上 */
    function resetHighlight(): void {
      highlighted.value = enabledOptions()[0]?.value ?? null
    }

    function select(optionValue: string, event?: Event): void {
      const option = options.value.find((item) => item.value === optionValue)
      if (!option) return
      commitValue(option.label, event)
      setOpen(false, event, 'item-press')
      highlighted.value = null
      inputRef.value?.focus({ preventScroll: true })
    }

    function scrollHighlightedIntoView(): void {
      if (!open.value) return
      const item = renderedItems.value.find((entry) => entry.value === highlighted.value)
      const el = item?.el
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest' })
      }
    }

    function registerItem(item: AutocompleteItemRecord): void {
      const index = renderedItems.value.findIndex((entry) => entry.value === item.value)
      if (index >= 0) renderedItems.value.splice(index, 1)
      renderedItems.value.push(item)
    }

    function unregisterItem(item: AutocompleteItemRecord): void {
      const index = renderedItems.value.indexOf(item)
      if (index >= 0) renderedItems.value.splice(index, 1)
    }

    onBeforeUnmount(() => {
      renderedItems.value = []
    })

    watch(open, async (isOpen) => {
      if (!isOpen) {
        highlighted.value = null
        return
      }
      resetHighlight()
      await nextTick()
      if (open.value) requestAnimationFrame(scrollHighlightedIntoView)
    })

    watch(highlighted, () => {
      if (open.value) requestAnimationFrame(scrollHighlightedIntoView)
    })

    // 输入变化时重新落到第一个匹配项
    watch(value, () => {
      if (open.value) resetHighlight()
    })

    const inputRef = position.reference

    useDismiss({
      open,
      floating: popupRef,
      reference: inputRef,
      // Esc 在 Input 的 keydown 里处理：需要「关闭 + 焦点回输入框」组合动作
      escapeKey: false,
      onDismiss: (_reason, event) => setOpen(false, event, 'outside-press'),
    })

    AutocompleteCtx.provide({
      open,
      setOpen,
      mounted,
      status,
      disabled,
      inputValue: value,
      setInputValue: commitValue,
      options,
      isEmpty,
      highlighted,
      setHighlighted: (next: string | null) => {
        highlighted.value = next
      },
      moveHighlight,
      highlightEdge,
      select,
      registerItem,
      unregisterItem,
      listboxId: useId(),
      inputId: useId(),
      inputRef,
      positionerRef: position.floating,
      popupRef,
      arrowEl: position.arrowEl,
      position,
      placeholder: computed(() => props.placeholder),
    })

    return () => slots.default?.()
  },
})

const Input = defineComponent({
  name: 'UIAutocompleteInput',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = AutocompleteCtx.inject()

    function onKeydown(event: KeyboardEvent): void {
      if (ctx.disabled.value) return

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          if (!ctx.open.value) ctx.setOpen(true, event, 'trigger-press')
          else ctx.moveHighlight(1)
          return
        case 'ArrowUp':
          event.preventDefault()
          if (!ctx.open.value) ctx.setOpen(true, event, 'trigger-press')
          else ctx.moveHighlight(-1)
          return
        case 'Home':
          if (!ctx.open.value) return
          event.preventDefault()
          ctx.highlightEdge('first')
          return
        case 'End':
          if (!ctx.open.value) return
          event.preventDefault()
          ctx.highlightEdge('last')
          return
        case 'Enter': {
          if (!ctx.open.value) return
          event.preventDefault()
          const current = ctx.highlighted.value
          if (current !== null) ctx.select(current, event)
          return
        }
        case 'Escape':
          // 已关闭时放行给外层（如 Dialog 的 Esc 关闭）
          if (!ctx.open.value) return
          event.preventDefault()
          event.stopPropagation()
          ctx.setOpen(false, event, 'escape-key')
          return
        case 'Tab':
          // 不阻止默认行为：关闭弹层，焦点按 Tab 方向正常移动
          ctx.setOpen(false, event, 'focus-out')
          return
        default:
          return
      }
    }

    return () => {
      const { class: attrsClass, style: attrsStyle, ...rest } = attrs as Record<string, unknown>

      const activeDescendant = computed(() => {
        const current = ctx.highlighted.value
        if (current === null) return undefined
        return ctx.options.value.find((item) => item.value === current)?.id
      })

      return (
        <input
          {...rest}
          ref={(el: unknown) => {
            ctx.inputRef.value = el as HTMLElement | null
          }}
          id={ctx.inputId}
          type="text"
          role="combobox"
          aria-expanded={ctx.open.value}
          aria-haspopup="listbox"
          aria-controls={ctx.open.value ? ctx.listboxId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={ctx.open.value ? activeDescendant.value : undefined}
          aria-disabled={ctx.disabled.value || undefined}
          autocomplete="off"
          disabled={ctx.disabled.value}
          data-state={ctx.open.value ? 'open' : 'closed'}
          class={cx(s.input, attrsClass as string)}
          style={attrsStyle as string}
          value={ctx.inputValue.value}
          onInput={(event: Event) => {
            const text = (event.target as HTMLInputElement).value
            ctx.setInputValue(text, event)
            if (!ctx.open.value) ctx.setOpen(true, event, 'input-change')
          }}
          onKeydown={onKeydown}
        />
      )
    }
  },
})

const AutocompletePortal = defineComponent({
  name: 'UIAutocompletePortal',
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
  name: 'UIAutocompletePositioner',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = AutocompleteCtx.inject()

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

export interface AutocompletePopupSlot {
  options: AutocompleteOption[]
  inputValue: string
  highlighted: string | null
  isEmpty: boolean
  select: (value: string, event?: Event) => void
}

const Popup = defineComponent({
  name: 'UIAutocompletePopup',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = AutocompleteCtx.inject()

    const activeDescendant = computed(() => {
      const current = ctx.highlighted.value
      if (current === null) return undefined
      return ctx.options.value.find((item) => item.value === current)?.id
    })

    return () => {
      if (!ctx.mounted.value) return null

      const scope: AutocompletePopupSlot = {
        options: ctx.options.value.map((item) => ({ value: item.value, label: item.label })),
        inputValue: ctx.inputValue.value,
        highlighted: ctx.highlighted.value,
        isEmpty: ctx.isEmpty.value,
        select: (value: string, event?: Event) => ctx.select(value, event),
      }

      const children = slots.default?.(scope) ?? []

      return (
        <div
          {...attrs}
          ref={(el: unknown) => {
            ctx.popupRef.value = el as HTMLElement | null
          }}
          id={ctx.listboxId}
          role="listbox"
          aria-labelledby={ctx.inputId}
          aria-activedescendant={activeDescendant.value}
          data-open={dataAttr(ctx.open.value)}
          data-closed={dataAttr(!ctx.open.value)}
          data-starting-style={dataAttr(ctx.status.value === 'starting')}
          data-ending-style={dataAttr(ctx.status.value === 'ending')}
          class={cx(s.popup, attrs.class as string)}
        >
          {children}
        </div>
      )
    }
  },
})

const Item = defineComponent({
  name: 'UIAutocompleteItem',
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    label: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const ctx = AutocompleteCtx.inject()
    const el = ref<HTMLElement | null>(null)
    const optionId = useId()

    const record: AutocompleteItemRecord = {
      get value() {
        return props.value
      },
      get id() {
        return optionId
      },
      get el() {
        return el.value
      },
      get disabled() {
        return props.disabled
      },
      get label() {
        return props.label ?? el.value?.textContent?.trim() ?? props.value
      },
    }

    onMounted(() => {
      if (el.value) ctx.registerItem(record)
    })

    onBeforeUnmount(() => {
      ctx.unregisterItem(record)
    })

    return () => {
      const highlighted = ctx.highlighted.value === props.value
      // 输入框文本与候选 label 完全一致时视为「已选中」
      const selected = ctx.inputValue.value === (props.label ?? record.label)

      return (
        <div
          {...attrs}
          ref={el}
          id={optionId}
          role="option"
          aria-selected={selected}
          aria-disabled={props.disabled || undefined}
          aria-label={props.label}
          data-highlighted={dataAttr(highlighted)}
          data-selected={dataAttr(selected)}
          data-disabled={dataAttr(props.disabled)}
          class={cx(s.item, attrs.class as string)}
          onPointerdown={(event: PointerEvent) => {
            // 防止 mousedown 把焦点从输入框抢走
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
          {slots.default?.()}
        </div>
      )
    }
  },
})

const Empty = defineComponent({
  name: 'UIAutocompleteEmpty',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = AutocompleteCtx.inject()

    return () =>
      ctx.isEmpty.value ? (
        <div {...attrs} role="presentation" class={cx(s.empty, attrs.class as string)}>
          {slots.default?.() ?? '无匹配结果'}
        </div>
      ) : null
  },
})

const Arrow = defineComponent({
  name: 'UIAutocompleteArrow',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = AutocompleteCtx.inject()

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

/** 声明式写法：`<Autocomplete.Root>` / `<Autocomplete.Item>` ... */
export const Autocomplete = {
  Root,
  Input,
  Portal: AutocompletePortal,
  Positioner,
  Popup,
  Item,
  Empty,
  Arrow,
} as const
