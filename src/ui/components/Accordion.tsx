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
import { createContext, cx, dataAttr, useControllableState } from '../core'
import type { Orientation } from '../core/types'
import s from './Accordion.module.scss'

/**
 * Accordion —— 转译自 Base UI `Accordion`。
 *
 * part：Root → Item → Header → Trigger / Panel
 *
 * 交互：
 *  • type="single" 只允许一项展开；collapsible 控制「能否把已展开项再关掉」
 *  • type="multiple" 用数组保存展开项
 *  • 方向键在 Trigger 之间循环移动（纵向 Up/Down，横向 Left/Right），Home/End 首尾
 *  • 展开动画用 grid-template-rows: 0fr → 1fr，不需要测量高度，内容变化自适应
 */

type AccordionType = 'single' | 'multiple'
export type AccordionValue = string | string[] | undefined

interface AccordionContextValue {
  type: Readonly<Ref<AccordionType>>
  value: Readonly<Ref<AccordionValue>>
  isOpen: (key: string) => boolean
  toggle: (key: string, event?: Event) => void
  disabled: Readonly<Ref<boolean>>
}

const AccordionCtx = createContext<AccordionContextValue>('Accordion')

interface AccordionItemContextValue {
  value: string
  open: Readonly<Ref<boolean>>
  disabled: Readonly<Ref<boolean>>
  triggerId: string
  panelId: string
}

const AccordionItemCtx = createContext<AccordionItemContextValue>('AccordionItem')

export const useAccordionContext = (): AccordionContextValue => AccordionCtx.inject()

const Root = defineComponent({
  name: 'UIAccordionRoot',
  inheritAttrs: false,
  props: {
    value: {
      type: [String, Array] as PropType<string | string[]>,
      default: undefined,
    },
    defaultValue: {
      type: [String, Array] as PropType<string | string[]>,
      default: undefined,
    },
    type: { type: String as PropType<AccordionType>, default: 'single' },
    collapsible: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    orientation: { type: String as PropType<Orientation>, default: 'vertical' },
    onValueChange: {
      type: Function as PropType<(value: AccordionValue, event?: Event) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:value': (_value: AccordionValue) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const [value, setValue] = useControllableState<AccordionValue>({
      prop: () => props.value,
      defaultProp:
        props.type === 'multiple'
          ? (props.defaultValue as string[] | undefined) ?? []
          : (props.defaultValue as string | undefined),
    })

    const rootRef = ref<HTMLElement | null>(null)

    const isMultiple = computed(() => props.type === 'multiple')

    function isOpen(key: string): boolean {
      return isMultiple.value
        ? Array.isArray(value.value) && value.value.includes(key)
        : value.value === key
    }

    function commit(next: AccordionValue, event?: Event): void {
      setValue(next)
      props.onValueChange?.(next, event)
      emit('update:value', next)
    }

    function toggle(key: string, event?: Event): void {
      if (props.disabled) return

      if (isMultiple.value) {
        const current = Array.isArray(value.value) ? value.value : []
        const next = current.includes(key)
          ? current.filter((entry) => entry !== key)
          : [...current, key]
        commit(next, event)
        return
      }

      if (value.value === key) {
        if (!props.collapsible) return
        commit(undefined, event)
        return
      }

      commit(key, event)
    }

    /** 方向键在 Trigger 之间移动（WAI-ARIA accordion pattern） */
    function onKeydown(event: KeyboardEvent): void {
      const vertical = props.orientation === 'vertical'
      const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft'
      const nextKey = vertical ? 'ArrowDown' : 'ArrowRight'
      if (
        event.key !== prevKey &&
        event.key !== nextKey &&
        event.key !== 'Home' &&
        event.key !== 'End'
      ) {
        return
      }

      const root = rootRef.value
      if (!root) return

      const triggers = Array.from(
        root.querySelectorAll<HTMLElement>('[data-accordion-trigger]:not([data-disabled])'),
      )
      if (!triggers.length) return

      event.preventDefault()

      const active = document.activeElement as HTMLElement | null
      const index = active ? triggers.indexOf(active) : -1

      let nextIndex: number
      if (event.key === 'Home') nextIndex = 0
      else if (event.key === 'End') nextIndex = triggers.length - 1
      else if (index < 0) nextIndex = 0
      else nextIndex = (index + (event.key === nextKey ? 1 : -1) + triggers.length) % triggers.length

      triggers[nextIndex]?.focus({ preventScroll: true })
    }

    AccordionCtx.provide({
      type: computed(() => props.type),
      value,
      isOpen,
      toggle,
      disabled: computed(() => props.disabled),
    })

    return () => (
      <div
        {...attrs}
        ref={rootRef}
        data-orientation={props.orientation}
        data-disabled={dataAttr(props.disabled)}
        class={cx(s.accordion, attrs.class as string)}
        onKeydown={onKeydown}
      >
        {slots.default?.()}
      </div>
    )
  },
})

const Item = defineComponent({
  name: 'UIAccordionItem',
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const ctx = AccordionCtx.inject()
    const triggerId = useId()
    const panelId = useId()

    const open = computed(() => ctx.isOpen(props.value))
    const disabled = computed(() => props.disabled || ctx.disabled.value)

    AccordionItemCtx.provide({
      value: props.value,
      open,
      disabled,
      triggerId,
      panelId,
    })

    return () => (
      <div
        {...attrs}
        data-open={dataAttr(open.value)}
        data-disabled={dataAttr(disabled.value)}
        class={cx(s.item, attrs.class as string)}
      >
        {slots.default?.()}
      </div>
    )
  },
})

const Header = defineComponent({
  name: 'UIAccordionHeader',
  inheritAttrs: false,
  props: {
    as: { type: String, default: 'h3' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const Comp = props.as as any
      return (
        <Comp {...attrs} class={cx(s.header, attrs.class as string)}>
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Trigger = defineComponent({
  name: 'UIAccordionTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<string | object | Function>,
      default: 'button',
    },
  },
  setup(props, { slots, attrs }) {
    const root = AccordionCtx.inject()
    const item = AccordionItemCtx.inject()

    return () => {
      const Comp = props.as as any
      const isNativeButton = props.as === 'button'

      return (
        <Comp
          {...attrs}
          id={item.triggerId}
          type={isNativeButton ? 'button' : undefined}
          role="button"
          aria-expanded={item.open.value}
          aria-controls={item.panelId}
          aria-disabled={item.disabled.value || undefined}
          tabindex={item.disabled.value ? -1 : 0}
          disabled={isNativeButton ? item.disabled.value : undefined}
          data-accordion-trigger=""
          data-open={dataAttr(item.open.value)}
          data-state={item.open.value ? 'open' : 'closed'}
          data-disabled={dataAttr(item.disabled.value)}
          class={cx(s.trigger, attrs.class as string)}
          onClick={(event: MouseEvent) => {
            if (item.disabled.value) {
              event.preventDefault()
              return
            }
            root.toggle(item.value, event)
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Panel = defineComponent({
  name: 'UIAccordionPanel',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<string | object | Function>,
      default: 'div',
    },
  },
  setup(props, { slots, attrs }) {
    const item = AccordionItemCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          id={item.panelId}
          role="region"
          aria-labelledby={item.triggerId}
          aria-hidden={!item.open.value || undefined}
          inert={!item.open.value || undefined}
          data-open={dataAttr(item.open.value)}
          data-state={item.open.value ? 'open' : 'closed'}
          class={cx(s.panel, attrs.class as string)}
        >
          <div class={s.panelInner}>
            <div class={s.panelContent}>{slots.default?.()}</div>
          </div>
        </Comp>
      )
    }
  },
})

/* ============================================================================
 * AntD 风格 Collapse
 * ========================================================================= */

export interface CollapseItem {
  key?: string | number
  label: VNodeChild
  children?: VNodeChild
  extra?: VNodeChild
  disabled?: boolean
  showArrow?: boolean
}

export type CollapseActiveKey = string | string[] | undefined

const ArrowIcon = defineComponent({
  name: 'UICollapseArrow',
  setup() {
    return () => (
      <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
        <path d="M3 1.5 7 5 3 8.5" />
      </svg>
    )
  },
})

export const Collapse = defineComponent({
  name: 'UICollapse',
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<CollapseItem[]>, default: () => [] },
    /** 手风琴模式：同时只展开一项 */
    accordion: { type: Boolean, default: false },
    bordered: { type: Boolean, default: true },
    ghost: { type: Boolean, default: false },
    activeKey: {
      type: [String, Array] as PropType<string | string[]>,
      default: undefined,
    },
    defaultActiveKey: {
      type: [String, Array] as PropType<string | string[]>,
      default: undefined,
    },
    onChange: {
      type: Function as PropType<(activeKey: string | string[]) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:activeKey': (_key: string | string[]) => true,
  },
  setup(props, { attrs, emit }) {
    const [activeKey, setActiveKey] = useControllableState<string | string[] | undefined>({
      prop: () => props.activeKey,
      defaultProp: props.accordion
        ? (props.defaultActiveKey as string | undefined)
        : (props.defaultActiveKey as string[] | undefined) ?? [],
    })

    function isOpen(key: string): boolean {
      return props.accordion
        ? activeKey.value === key
        : Array.isArray(activeKey.value) && activeKey.value.includes(key)
    }

    function handleChange(next: AccordionValue): void {
      const resolved = (next ?? (props.accordion ? '' : [])) as string | string[]
      setActiveKey(next)
      props.onChange?.(resolved)
      emit('update:activeKey', resolved)
    }

    return () => (
      <Root
        {...attrs}
        type={props.accordion ? 'single' : 'multiple'}
        collapsible
        value={activeKey.value}
        onValueChange={handleChange}
        class={cx(
          s.collapse,
          props.bordered && s.bordered,
          props.ghost && s.ghost,
          attrs.class as string,
        )}
      >
        {props.items.map((item, index) => {
          const key = String(item.key ?? index)
          const open = isOpen(key)
          const showArrow = item.showArrow !== false

          return (
            <Item
              key={key}
              value={key}
              disabled={item.disabled}
              class={cx(s.collapseItem, open && s.collapseItemOpen)}
            >
              <div class={s.collapseHeaderRow}>
                <Trigger class={s.collapseHeader}>
                  {showArrow ? (
                    <span class={s.indicator} data-open={dataAttr(open)} aria-hidden="true">
                      <ArrowIcon />
                    </span>
                  ) : null}
                  <span class={s.collapseLabel}>{item.label}</span>
                </Trigger>
                {item.extra != null ? <span class={s.collapseExtra}>{item.extra}</span> : null}
              </div>
              <Panel>{item.children}</Panel>
            </Item>
          )
        })}
      </Root>
    )
  },
})

/* ============================================================================
 * CollapseTransition —— 通用高度过渡容器
 * 业务可以拿它包任意内容，不依赖 Accordion 的上下文。
 * ========================================================================= */

export const CollapseTransition = defineComponent({
  name: 'UICollapseTransition',
  inheritAttrs: false,
  props: {
    show: { type: Boolean, default: false },
    duration: { type: Number, default: 200 },
  },
  setup(props, { slots, attrs }) {
    const el = ref<HTMLElement | null>(null)
    const height = ref<string>(props.show ? 'auto' : '0px')
    const display = ref(props.show)
    let frame = 0
    let timer: number | undefined

    function clearTimer(): void {
      if (timer !== undefined) {
        window.clearTimeout(timer)
        timer = undefined
      }
    }

    watch(
      () => props.show,
      async (show) => {
        const node = el.value
        if (!node) return
        clearTimer()
        cancelAnimationFrame(frame)

        if (show) {
          display.value = true
          height.value = '0px'
          await nextTick()
          const target = node.scrollHeight
          frame = requestAnimationFrame(() => {
            height.value = `${target}px`
            timer = window.setTimeout(() => {
              height.value = 'auto'
            }, props.duration + 50)
          })
          return
        }

        height.value = `${node.scrollHeight}px`
        // 强制一次 reflow，确保 0px 是「动画终点」而不是被合并掉
        void node.offsetHeight
        frame = requestAnimationFrame(() => {
          height.value = '0px'
          timer = window.setTimeout(() => {
            display.value = false
          }, props.duration + 50)
        })
      },
    )

    onBeforeUnmount(() => {
      clearTimer()
      cancelAnimationFrame(frame)
    })

    return () => (
      <div
        {...attrs}
        ref={el}
        class={cx(s.collapseTransition, attrs.class as string)}
        style={
          [
            {
              height: height.value,
              opacity: props.show ? 1 : 0,
              display: display.value ? undefined : 'none',
              '--collapse-duration': `${props.duration}ms`,
            },
            attrs.style as CSSProperties,
          ] as CSSProperties[]
        }
        onTransitionend={(event: TransitionEvent) => {
          if (event.target !== el.value || event.propertyName !== 'height') return
          if (props.show) height.value = 'auto'
          else display.value = false
        }}
      >
        {slots.default?.()}
      </div>
    )
  },
})

/** part 组合 + 便捷 Collapse */
export const Accordion = {
  Root,
  Item,
  Header,
  Trigger,
  Panel,
} as const
