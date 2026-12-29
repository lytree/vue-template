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
import s from './Combobox.module.scss'
import '../styles/base.scss'

/**
 * Combobox —— 转译自 Base UI `Combobox`（可搜索下拉选择）。
 *
 *   Root → Input（含输入框与箭头的触发区）→ Portal → Positioner → Popup → Item / Empty / Arrow
 *
 * 与 Select 的差别：Trigger 里是一个可输入的 input，输入文本驱动过滤；
 * 与 Autocomplete 的差别：值是选中的候选项（value = option value），不是自由文本。
 *
 * 输入文本（inputValue）与选中值（value）分开维护：
 *  • 打开 / 输入时 inputValue 跟随用户输入
 *  • 选中候选项时 value 更新，inputValue 同步为该项 label
 *  • 关闭弹层且未选中时，inputValue 回退为当前选中项的 label
 *
 * 键盘（aria-activedescendant 模式）：
 *  • ArrowDown / ArrowUp 打开并移动高亮、Home/End 跳首尾
 *  • Enter 选中高亮项、Esc 关闭、Tab 关闭但让焦点自然离开
 */

export type ComboboxValue = string | number

export interface ComboboxOption {
  value: ComboboxValue
  label: string
  disabled?: boolean
}

interface ComboboxItemRecord {
  readonly value: ComboboxValue
  readonly id: string
  readonly el: HTMLElement | null
  disabled: boolean
  readonly label: string
}

interface ComboboxContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean, event?: Event, reason?: string) => void
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  disabled: Readonly<Ref<boolean>>
  required: Readonly<Ref<boolean>>
  value: Readonly<Ref<ComboboxValue | undefined>>
  inputValue: Readonly<Ref<string>>
  setInputValue: (next: string, event?: Event) => void
  options: Readonly<Ref<ComboboxItemRecord[]>>
  isEmpty: Readonly<Ref<boolean>>
  isSelected: (value: ComboboxValue) => boolean
  highlighted: Ref<ComboboxValue | null>
  setHighlighted: (value: ComboboxValue | null) => void
  moveHighlight: (delta: 1 | -1) => void
  highlightEdge: (edge: 'first' | 'last') => void
  select: (value: ComboboxValue, event?: Event) => void
  clear: (event?: Event) => void
  registerItem: (item: ComboboxItemRecord) => void
  unregisterItem: (item: ComboboxItemRecord) => void
  listboxId: string
  inputId: string
  inputElRef: Ref<HTMLElement | null>
  triggerRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  popupRef: Ref<HTMLElement | null>
  arrowEl: Ref<HTMLElement | null>
  position: PositionReturn
  placeholder: Readonly<Ref<string | undefined>>
}

const ComboboxCtx = createContext<ComboboxContextValue>('Combobox')

export const useComboboxContext = () => ComboboxCtx.inject()

const Root = defineComponent({
  name: 'UIComboboxRoot',
  props: {
    value: {
      type: [String, Number] as PropType<ComboboxValue>,
      default: undefined,
    },
    defaultValue: {
      type: [String, Number] as PropType<ComboboxValue>,
      default: undefined,
    },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    items: { type: Array as PropType<ComboboxOption[]>, default: () => [] },
    /** (option, inputValue) => boolean；默认按 label 包含匹配 */
    filter: {
      type: Function as PropType<(option: ComboboxOption, inputValue: string) => boolean>,
      default: undefined,
    },
    disabled: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: undefined },
    /** 值 → 文案的静态映射：弹层未挂载时也能回显选中文案 */
    labels: { type: Object as PropType<Record<string, string>>, default: undefined },
    side: { type: String as PropType<Side>, default: 'bottom' },
    align: { type: String as PropType<Align>, default: 'start' },
    sideOffset: { type: Number, default: 4 },
    onValueChange: {
      type: Function as PropType<(value: ComboboxValue | undefined, event?: Event) => void>,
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
    'update:value': (_value: ComboboxValue | undefined) => true,
    'update:open': (_open: boolean) => true,
  },
  setup(props, { slots, emit }) {
    const [value, setValueState] = useControllableState<ComboboxValue | undefined>({
      prop: () => props.value,
      defaultProp: props.defaultValue,
    })

    const [open, setOpenState] = useControllableState<boolean>({
      prop: () => props.open,
      defaultProp: props.defaultOpen,
    })

    const disabled = computed(() => props.disabled)
    const required = computed(() => props.required)
    const highlighted = ref<ComboboxValue | null>(null)
    const inputValue = ref<string>('')
    const renderedItems = ref<ComboboxItemRecord[]>([])
    const labels = ref<Record<string, string>>({ ...(props.labels ?? {}) })

    const popupRef = ref<HTMLElement | null>(null)

    const inputElRef = ref<HTMLElement | null>(null)

    const position = usePosition({
      open,
      side: computed(() => props.side),
      align: computed(() => props.align),
      sideOffset: computed(() => props.sideOffset),
      matchReferenceWidth: true,
    })

    const triggerRef = position.reference
    const { mounted, status } = usePresence(open, popupRef)

    const allOptions = computed<ComboboxItemRecord[]>(() =>
      props.items.map((option, index) => ({
        value: option.value,
        id: `ui-cb-opt-${index}`,
        el: null,
        disabled: option.disabled === true,
        label: option.label,
      })),
    )

    const options = computed<ComboboxItemRecord[]>(() => {
      const input = inputValue.value.trim().toLowerCase()
      const filter = props.filter
      return allOptions.value.filter((option) => {
        if (filter) {
          return filter(
            { value: option.value, label: option.label },
            inputValue.value,
          )
        }
        if (!input) return true
        return option.label.toLowerCase().includes(input)
      })
    })

    const isEmpty = computed(() => options.value.length === 0)

    function labelOf(item: ComboboxValue): string {
      const key = String(item)
      return labels.value[key] ?? key
    }

    function isSelected(item: ComboboxValue): boolean {
      return value.value === item
    }

    function commitValue(next: ComboboxValue | undefined, event?: Event): void {
      setValueState(next)
      props.onValueChange?.(next, event)
      emit('update:value', next)
    }

    function setOpen(next: boolean, event?: Event, reason?: string): void {
      if (next === open.value) return
      setOpenState(next)
      props.onOpenChange?.(next, event, reason)
      emit('update:open', next)
    }

    /** 输入框文本 → 值变更（不改选中值，只驱动过滤） */
    function setInputValue(next: string, event?: Event): void {
      if (next === inputValue.value) return
      inputValue.value = next
      props.onInputValueChange?.(next, event)
    }

    /** 选中值 → 输入框文本回显 */
    function syncInputFromValue(): void {
      const current = value.value
      inputValue.value = current === undefined ? '' : labelOf(current)
    }

    function select(optionValue: ComboboxValue, event?: Event): void {
      const option = options.value.find((item) => item.value === optionValue)
      if (!option || option.disabled) return
      commitValue(optionValue, event)
      inputValue.value = option.label
      setOpen(false, event, 'item-press')
      highlighted.value = null
      inputElRef.value?.focus({ preventScroll: true })
    }

    function clear(event?: Event): void {
      commitValue(undefined, event)
      setInputValue('')
      highlighted.value = null
    }

    function moveHighlight(delta: 1 | -1): void {
      const list = options.value.filter((item) => !item.disabled)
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
      const list = options.value.filter((item) => !item.disabled)
      if (!list.length) return
      highlighted.value = (edge === 'first' ? list[0]! : list[list.length - 1]!).value
    }

    function resetHighlight(): void {
      const list = options.value.filter((item) => !item.disabled)
      const current = value.value
      highlighted.value =
        current !== undefined && list.some((item) => item.value === current)
          ? current
          : (list[0]?.value ?? null)
    }

    function scrollHighlightedIntoView(): void {
      if (!open.value) return
      const item = renderedItems.value.find((entry) => entry.value === highlighted.value)
      const el = item?.el
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest' })
      }
    }

    function registerItem(item: ComboboxItemRecord): void {
      const index = renderedItems.value.findIndex((entry) => entry.value === item.value)
      if (index >= 0) renderedItems.value.splice(index, 1)
      renderedItems.value.push(item)
      labels.value = { ...labels.value, [String(item.value)]: item.label }
    }

    function unregisterItem(item: ComboboxItemRecord): void {
      const index = renderedItems.value.indexOf(item)
      if (index >= 0) renderedItems.value.splice(index, 1)
    }

    onBeforeUnmount(() => {
      renderedItems.value = []
    })

    watch(open, async (isOpen, wasOpen) => {
      if (!isOpen) {
        highlighted.value = null
        // 未选中就关闭：输入文本回退为当前选中项文案
        if (wasOpen) syncInputFromValue()
        return
      }
      resetHighlight()
      await nextTick()
      if (open.value) requestAnimationFrame(scrollHighlightedIntoView)
    })

    watch(highlighted, () => {
      if (open.value) requestAnimationFrame(scrollHighlightedIntoView)
    })

    // 外部值变化 → 回显文案（受控用法下 Select 换值时触发）
    watch(value, () => {
      syncInputFromValue()
    })

    watch(
      () => props.items,
      (items) => {
        const next = { ...labels.value }
        for (const option of items) next[String(option.value)] = option.label
        labels.value = next
      },
      { immediate: true, deep: true },
    )

    // 初始回显
    syncInputFromValue()

    useDismiss({
      open,
      floating: popupRef,
      reference: triggerRef,
      // Esc 在 Input 的 keydown 里处理：需要「关闭 + 焦点回输入框」组合动作
      escapeKey: false,
      onDismiss: (_reason, event) => setOpen(false, event, 'outside-press'),
    })

    ComboboxCtx.provide({
      open,
      setOpen,
      mounted,
      status,
      disabled,
      required,
      value,
      inputValue,
      setInputValue,
      options,
      isEmpty,
      isSelected,
      highlighted,
      setHighlighted: (next: ComboboxValue | null) => {
        highlighted.value = next
      },
      moveHighlight,
      highlightEdge,
      select,
      clear,
      registerItem,
      unregisterItem,
      listboxId: useId(),
      inputId: useId(),
      inputElRef,
      triggerRef,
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
  name: 'UIComboboxInput',
  inheritAttrs: false,
  props: {
    /** 显示清除按钮（有选中值时） */
    clearable: { type: Boolean, default: false },
  },
  setup(props, { attrs }) {
    const ctx = ComboboxCtx.inject()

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
          if (!ctx.open.value) return
          event.preventDefault()
          event.stopPropagation()
          ctx.setOpen(false, event, 'escape-key')
          return
        case 'Tab':
          ctx.setOpen(false, event, 'focus-out')
          return
        case 'Backspace':
          // 输入为空时回退删除选中值（AntD 习惯）
          if (ctx.inputValue.value === '' && ctx.value.value !== undefined) {
            event.preventDefault()
            ctx.clear(event)
          }
          return
        default:
          return
      }
    }

    return () => {
      const { class: attrsClass, style: attrsStyle, ...rest } = attrs as Record<string, unknown>
      const hasValue = ctx.value.value !== undefined
      const showClear = props.clearable && !ctx.disabled.value && hasValue

      const activeDescendant = computed(() => {
        const current = ctx.highlighted.value
        if (current === null) return undefined
        return ctx.options.value.find((item) => item.value === current)?.id
      })

      return (
        <div
          ref={(el: unknown) => {
            ctx.triggerRef.value = el as HTMLElement | null
          }}
          class={cx(s.trigger, attrsClass as string)}
          style={attrsStyle as string}
          data-state={ctx.open.value ? 'open' : 'closed'}
          data-disabled={dataAttr(ctx.disabled.value)}
          onClick={(event: MouseEvent) => {
            if (ctx.disabled.value) return
            const target = event.target as HTMLElement
            if (target.closest('button')) return
            ctx.inputElRef.value?.focus({ preventScroll: true })
            if (!ctx.open.value) ctx.setOpen(true, event, 'trigger-press')
          }}
        >
          <input
            {...rest}
            ref={(el: unknown) => {
              ctx.inputElRef.value = el as HTMLElement | null
            }}
            id={ctx.inputId}
            type="text"
            role="combobox"
            aria-expanded={ctx.open.value}
            aria-haspopup="listbox"
            aria-controls={ctx.open.value ? ctx.listboxId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={ctx.open.value ? activeDescendant.value : undefined}
            aria-required={ctx.required.value || undefined}
            aria-disabled={ctx.disabled.value || undefined}
            autocomplete="off"
            disabled={ctx.disabled.value}
            data-state={ctx.open.value ? 'open' : 'closed'}
            class={s.inputEl}
            value={ctx.inputValue.value}
            placeholder={(rest.placeholder as string | undefined) ?? ctx.placeholder.value ?? ''}
            onInput={(event: Event) => {
              const text = (event.target as HTMLInputElement).value
              ctx.setInputValue(text, event)
              if (!ctx.open.value) ctx.setOpen(true, event, 'input-change')
            }}
            onKeydown={onKeydown}
          />

          {showClear ? (
            <button
              type="button"
              class={s.clear}
              aria-label="清除"
              tabindex={-1}
              onPointerdown={(event: PointerEvent) => event.preventDefault()}
              onClick={(event: MouseEvent) => {
                event.stopPropagation()
                ctx.clear(event)
                ctx.inputElRef.value?.focus({ preventScroll: true })
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
              </svg>
            </button>
          ) : null}

          <span class={s.icon} data-open={dataAttr(ctx.open.value)} aria-hidden="true">
            <svg viewBox="0 0 10 6" fill="none" stroke="currentColor">
              <path d="M1 1l4 4 4-4" />
            </svg>
          </span>
        </div>
      )
    }
  },
})

const ComboboxPortal = defineComponent({
  name: 'UIComboboxPortal',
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
  name: 'UIComboboxPositioner',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = ComboboxCtx.inject()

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

export interface ComboboxPopupSlot {
  options: ComboboxOption[]
  inputValue: string
  value: ComboboxValue | undefined
  highlighted: ComboboxValue | null
  isEmpty: boolean
  select: (value: ComboboxValue, event?: Event) => void
}

const Popup = defineComponent({
  name: 'UIComboboxPopup',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = ComboboxCtx.inject()

    const activeDescendant = computed(() => {
      const current = ctx.highlighted.value
      if (current === null) return undefined
      return ctx.options.value.find((item) => item.value === current)?.id
    })

    return () => {
      if (!ctx.mounted.value) return null

      const scope: ComboboxPopupSlot = {
        options: ctx.options.value.map((item) => ({
          value: item.value,
          label: item.label,
          disabled: item.disabled,
        })),
        inputValue: ctx.inputValue.value,
        value: ctx.value.value,
        highlighted: ctx.highlighted.value,
        isEmpty: ctx.isEmpty.value,
        select: (value: ComboboxValue, event?: Event) => ctx.select(value, event),
      }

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
          {slots.default?.(scope) ?? []}
        </div>
      )
    }
  },
})

const Item = defineComponent({
  name: 'UIComboboxItem',
  inheritAttrs: false,
  props: {
    value: { type: [String, Number] as PropType<ComboboxValue>, required: true },
    label: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const ctx = ComboboxCtx.inject()
    const el = ref<HTMLElement | null>(null)
    const optionId = useId()

    const record: ComboboxItemRecord = {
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
        return props.label ?? el.value?.textContent?.trim() ?? String(props.value)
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
      const selected = ctx.isSelected(props.value)

      return (
        <div
          {...attrs}
          ref={el}
          id={optionId}
          role="option"
          aria-selected={selected}
          aria-disabled={props.disabled || undefined}
          data-highlighted={dataAttr(highlighted)}
          data-selected={dataAttr(selected)}
          data-disabled={dataAttr(props.disabled)}
          class={cx(s.item, attrs.class as string)}
          onPointerdown={(event: PointerEvent) => {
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
  name: 'UIComboboxEmpty',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = ComboboxCtx.inject()

    return () =>
      ctx.isEmpty.value ? (
        <div {...attrs} role="presentation" class={cx(s.empty, attrs.class as string)}>
          {slots.default?.() ?? '无匹配结果'}
        </div>
      ) : null
  },
})

const Arrow = defineComponent({
  name: 'UIComboboxArrow',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = ComboboxCtx.inject()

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

/** 声明式写法：`<Combobox.Root>` / `<Combobox.Input>` ... */
export const Combobox = {
  Root,
  Input,
  Portal: ComboboxPortal,
  Positioner,
  Popup,
  Item,
  Empty,
  Arrow,
} as const
