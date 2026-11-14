import {
  computed,
  defineComponent,
  ref,
  useId,
  type PropType,
  type Ref,
  type VNodeChild,
} from 'vue'
import { createContext, cx, dataAttr, useControllableState } from '../core'
import type { Orientation } from '../core/types'
import s from './Tabs.module.scss'

/**
 * Tabs —— 转译自 Base UI `Tabs`，并附一个 AntD 风格的便捷组件。
 *
 * part 拆分：Root → List → Tab / Panel
 *
 * 键盘模型（WAI-ARIA tabs）：
 *  • 横向：ArrowLeft / ArrowRight；纵向：ArrowUp / ArrowDown —— 均**循环**
 *  • Home / End 跳到首 / 末
 *  • activationMode="automatic"（默认）时焦点移动即选中；
 *    "manual" 时只移动焦点，Enter / Space 才选中
 *  • roving tabindex：只有选中项 tabindex=0，其余 -1，Tab 键只在组上停一次
 *  • disabled 的 Tab 在方向键遍历时被跳过
 */

export type TabsValue = string | number
export type TabsActivationMode = 'automatic' | 'manual'

interface TabsContextValue {
  value: Readonly<Ref<TabsValue | undefined>>
  setValue: (next: TabsValue, event?: Event) => void
  orientation: Readonly<Ref<Orientation>>
  activationMode: Readonly<Ref<TabsActivationMode>>
  keepMounted: Readonly<Ref<boolean>>
  tabId: (value: TabsValue) => string
  panelId: (value: TabsValue) => string
}

const TabsCtx = createContext<TabsContextValue>('Tabs')

export const useTabsContext = (): TabsContextValue => TabsCtx.inject()

const Root = defineComponent({
  name: 'UITabsRoot',
  inheritAttrs: false,
  props: {
    value: { type: [String, Number] as PropType<TabsValue>, default: undefined },
    defaultValue: { type: [String, Number] as PropType<TabsValue>, default: undefined },
    orientation: { type: String as PropType<Orientation>, default: 'horizontal' },
    activationMode: { type: String as PropType<TabsActivationMode>, default: 'automatic' },
    /** 未选中的 Panel 是否保留在 DOM 中（仅 hidden），默认不渲染 */
    keepMounted: { type: Boolean, default: false },
    onValueChange: {
      type: Function as PropType<(value: TabsValue, event?: Event) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:value': (_value: TabsValue) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const [value, setValueState] = useControllableState<TabsValue | undefined>({
      prop: () => props.value,
      defaultProp: props.defaultValue,
    })

    const baseId = useId()

    function setValue(next: TabsValue, event?: Event): void {
      if (next === value.value) return
      setValueState(next)
      props.onValueChange?.(next, event)
      emit('update:value', next)
    }

    TabsCtx.provide({
      value,
      setValue,
      orientation: computed(() => props.orientation),
      activationMode: computed(() => props.activationMode),
      keepMounted: computed(() => props.keepMounted),
      tabId: (entry) => `${baseId}-tab-${String(entry)}`,
      panelId: (entry) => `${baseId}-panel-${String(entry)}`,
    })

    return () => (
      <div
        {...attrs}
        data-orientation={props.orientation}
        class={cx(s.tabs, attrs.class as string)}
      >
        {slots.default?.()}
      </div>
    )
  },
})

const List = defineComponent({
  name: 'UITabsList',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const ctx = TabsCtx.inject()
    const listRef = ref<HTMLElement | null>(null)

    /** 方向键遍历以真实 DOM 顺序为准，避免注册顺序与渲染顺序不一致 */
    function moveTo(target: HTMLElement | undefined, event: KeyboardEvent, activate: boolean): void {
      if (!target) return
      event.preventDefault()
      target.focus({ preventScroll: true })
      if (activate) target.click()
    }

    function onKeydown(event: KeyboardEvent): void {
      const root = listRef.value
      if (!root) return

      const vertical = ctx.orientation.value === 'vertical'
      const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft'
      const nextKey = vertical ? 'ArrowDown' : 'ArrowRight'

      const isNav =
        event.key === prevKey ||
        event.key === nextKey ||
        event.key === 'Home' ||
        event.key === 'End'
      if (!isNav) return

      const tabs = Array.from(
        root.querySelectorAll<HTMLElement>('[role="tab"]:not([data-disabled])'),
      )
      if (!tabs.length) return

      const active = document.activeElement as HTMLElement | null
      const index = active ? tabs.indexOf(active) : -1

      let nextIndex: number
      if (event.key === 'Home') nextIndex = 0
      else if (event.key === 'End') nextIndex = tabs.length - 1
      else if (index < 0) nextIndex = 0
      else nextIndex = (index + (event.key === nextKey ? 1 : -1) + tabs.length) % tabs.length

      moveTo(tabs[nextIndex], event, ctx.activationMode.value === 'automatic')
    }

    return () => (
      <div
        {...attrs}
        ref={(el: unknown) => {
          listRef.value = el as HTMLElement | null
        }}
        role="tablist"
        aria-orientation={ctx.orientation.value}
        class={cx(s.list, attrs.class as string)}
        onKeydown={onKeydown}
      >
        {slots.default?.()}
      </div>
    )
  },
})

const Tab = defineComponent({
  name: 'UITabsTab',
  inheritAttrs: false,
  props: {
    value: { type: [String, Number] as PropType<TabsValue>, required: true },
    disabled: { type: Boolean, default: false },
    as: {
      type: [String, Object, Function] as PropType<string | object | Function>,
      default: 'button',
    },
  },
  setup(props, { slots, attrs }) {
    const ctx = TabsCtx.inject()

    const selected = computed(() => ctx.value.value === props.value)

    return () => {
      const Comp = props.as as any
      const isNativeButton = props.as === 'button'

      return (
        <Comp
          {...attrs}
          id={ctx.tabId(props.value)}
          type={isNativeButton ? 'button' : undefined}
          role="tab"
          aria-selected={selected.value}
          aria-controls={ctx.panelId(props.value)}
          aria-disabled={props.disabled || undefined}
          tabindex={selected.value && !props.disabled ? 0 : -1}
          disabled={isNativeButton ? props.disabled : undefined}
          data-selected={dataAttr(selected.value)}
          data-highlighted={dataAttr(selected.value)}
          data-disabled={dataAttr(props.disabled)}
          data-state={selected.value ? 'active' : 'inactive'}
          class={cx(s.tab, attrs.class as string)}
          onClick={(event: MouseEvent) => {
            if (props.disabled) {
              event.preventDefault()
              return
            }
            ctx.setValue(props.value, event)
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Panel = defineComponent({
  name: 'UITabsPanel',
  inheritAttrs: false,
  props: {
    value: { type: [String, Number] as PropType<TabsValue>, required: true },
    /** 覆盖 Root 的 keepMounted */
    keepMounted: { type: Boolean, default: undefined },
    as: {
      type: [String, Object, Function] as PropType<string | object | Function>,
      default: 'div',
    },
  },
  setup(props, { slots, attrs }) {
    const ctx = TabsCtx.inject()

    const selected = computed(() => ctx.value.value === props.value)
    const mounted = computed(
      () => selected.value || (props.keepMounted ?? ctx.keepMounted.value),
    )

    return () => {
      if (!mounted.value) return null
      const Comp = props.as as any

      return (
        <Comp
          {...attrs}
          id={ctx.panelId(props.value)}
          role="tabpanel"
          aria-labelledby={ctx.tabId(props.value)}
          tabindex={0}
          hidden={!selected.value || undefined}
          data-state={selected.value ? 'active' : 'inactive'}
          class={cx(s.panel, attrs.class as string)}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

/* ============================================================================
 * AntD 风格便捷组件：items 数组 + tabPosition + card / borderless
 * 静态挂上 part，`<Tabs.Root>` 与 `<Tabs items={...} />` 可同时使用
 * ========================================================================= */

export type TabsTabPosition = 'top' | 'right' | 'bottom' | 'left'

export interface TabsItem {
  key: string | number
  label: VNodeChild
  children?: VNodeChild
  icon?: VNodeChild
  disabled?: boolean
}

const AntTabs = defineComponent({
  name: 'UITabs',
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<TabsItem[]>, default: () => [] },
    activeKey: { type: [String, Number] as PropType<TabsValue>, default: undefined },
    defaultActiveKey: { type: [String, Number] as PropType<TabsValue>, default: undefined },
    tabPosition: { type: String as PropType<TabsTabPosition>, default: 'top' },
    type: { type: String as PropType<'line' | 'card'>, default: 'line' },
    /** 卡片风格（等价 type="card"） */
    card: { type: Boolean, default: false },
    /** 无边框卡片 */
    borderless: { type: Boolean, default: false },
    onChange: {
      type: Function as PropType<(key: TabsValue) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:activeKey': (_key: TabsValue) => true,
  },
  setup(props, { attrs, emit }) {
    const [activeKey, setActiveKey] = useControllableState<TabsValue | undefined>({
      prop: () => props.activeKey,
      defaultProp: props.defaultActiveKey,
    })

    const isCard = computed(() => props.type === 'card' || props.card)

    function handleChange(next: TabsValue): void {
      setActiveKey(next)
      props.onChange?.(next)
      emit('update:activeKey', next)
    }

    return () => (
      <Root
        {...attrs}
        value={activeKey.value}
        orientation={props.tabPosition === 'left' || props.tabPosition === 'right' ? 'vertical' : 'horizontal'}
        onValueChange={handleChange}
        data-position={props.tabPosition}
        class={cx(s.tabs, attrs.class as string)}
      >
        <List class={cx(isCard.value ? s.card : s.line, isCard.value && props.borderless && s.cardBorderless)}>
          {props.items.map((item) => (
            <Tab key={item.key} value={item.key} disabled={item.disabled}>
              {item.icon ? (
                <span class={s.icon} aria-hidden="true">
                  {item.icon}
                </span>
              ) : null}
              <span class={s.label}>{item.label}</span>
            </Tab>
          ))}
        </List>
        {props.items.map((item) => (
          <Panel key={item.key} value={item.key}>
            {item.children}
          </Panel>
        ))}
      </Root>
    )
  },
})

/** 同时提供 part 与 AntD 便捷写法 */
export const Tabs = Object.assign(AntTabs, { Root, List, Tab, Panel })
