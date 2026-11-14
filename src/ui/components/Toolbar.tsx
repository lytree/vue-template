import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  type PropType,
  type Ref,
} from 'vue'
import { createContext, cx, dataAttr } from '../core'
import type { Orientation } from '../core/types'
import s from './Toolbar.module.scss'

export interface ToolbarItemRecord {
  readonly el: HTMLElement | null
  disabled: () => boolean
}

interface ToolbarContextValue {
  orientation: Readonly<Ref<Orientation>>
  disabled: Readonly<Ref<boolean>>
  items: Ref<ToolbarItemRecord[]>
  activeIndex: Ref<number>
  register: (item: ToolbarItemRecord) => void
  unregister: (item: ToolbarItemRecord) => void
  tabIndexFor: (item: ToolbarItemRecord) => number
}

const ToolbarCtx = createContext<ToolbarContextValue>('Toolbar')

/**
 * Toolbar —— 转译自 Base UI `Toolbar`。
 *
 * 交互语义（重点）：
 *  • `role="toolbar"` + `aria-orientation`
 *  • 整条工具条只占一个 Tab 停留点（roving tabindex），进入后用方向键在项间移动
 *  • Home / End 跳到首尾；disabled 项被跳过
 *  • 分隔符 `role="separator"`，方向与工具条垂直
 */
export const Toolbar = defineComponent({
  name: 'UIToolbar',
  inheritAttrs: false,
  props: {
    orientation: { type: String as PropType<Orientation>, default: 'horizontal' },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const rootRef = ref<HTMLElement | null>(null)
    const items = ref<ToolbarItemRecord[]>([])
    const activeIndex = ref(0)

    function register(item: ToolbarItemRecord): void {
      if (!items.value.includes(item)) items.value.push(item)
    }

    function unregister(item: ToolbarItemRecord): void {
      const index = items.value.indexOf(item)
      if (index >= 0) items.value.splice(index, 1)
    }

    function enabledIndexes(): number[] {
      const out: number[] = []
      items.value.forEach((item, index) => {
        if (!item.disabled()) out.push(index)
      })
      return out
    }

    /** 当前 tab 停留点：activeIndex 可用则用它，否则退到第一个可用项 */
    function tabStop(): number {
      const enabled = enabledIndexes()
      if (!enabled.length) return -1
      return enabled.includes(activeIndex.value) ? activeIndex.value : enabled[0]!
    }

    function tabIndexFor(item: ToolbarItemRecord): number {
      const index = items.value.indexOf(item)
      // 首轮渲染 items 尚未注册，先让所有项可聚焦，注册完成后立即收敛
      if (index < 0) return items.value.length === 0 ? 0 : -1
      return index === tabStop() ? 0 : -1
    }

    function focusItem(index: number, event?: KeyboardEvent): void {
      const item = items.value[index]
      if (!item) return
      event?.preventDefault()
      item.el?.focus({ preventScroll: true })
      activeIndex.value = index
    }

    function onKeydown(event: KeyboardEvent): void {
      if (props.disabled) return
      if (event.defaultPrevented) return

      const enabled = enabledIndexes()
      if (!enabled.length) return

      const active = document.activeElement as HTMLElement | null
      const currentItem = items.value.find(
        (item) => item.el && active && item.el.contains(active),
      )
      const current = currentItem ? enabled.indexOf(items.value.indexOf(currentItem)) : -1

      const isNext =
        event.key === 'ArrowRight' ||
        (props.orientation === 'vertical' && event.key === 'ArrowDown')
      const isPrev =
        event.key === 'ArrowLeft' ||
        (props.orientation === 'vertical' && event.key === 'ArrowUp')

      if (isNext) {
        focusItem(enabled[Math.min(enabled.length - 1, current + 1)] ?? enabled[0]!, event)
        return
      }
      if (isPrev) {
        focusItem(
          enabled[Math.max(0, current - 1)] ?? enabled[enabled.length - 1]!,
          event,
        )
        return
      }
      if (event.key === 'Home') {
        focusItem(enabled[0]!, event)
        return
      }
      if (event.key === 'End') {
        focusItem(enabled[enabled.length - 1]!, event)
      }
    }

    function onFocusin(event: FocusEvent): void {
      const target = event.target as Node | null
      if (!target) return
      const index = items.value.findIndex((item) => item.el?.contains(target))
      if (index >= 0) activeIndex.value = index
    }

    ToolbarCtx.provide({
      orientation: computed(() => props.orientation),
      disabled: computed(() => props.disabled),
      items,
      activeIndex,
      register,
      unregister,
      tabIndexFor,
    })

    return () => {
      const userKeydown = attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined
      const userFocusin = attrs.onFocusin as ((event: FocusEvent) => void) | undefined

      return (
        <div
          {...attrs}
          ref={rootRef}
          role="toolbar"
          aria-orientation={props.orientation}
          aria-disabled={props.disabled || undefined}
          data-orientation={props.orientation}
          class={cx(
            s.toolbar,
            props.orientation === 'vertical' && s.vertical,
            attrs.class as string,
          )}
          onKeydown={(event: KeyboardEvent) => {
            userKeydown?.(event)
            onKeydown(event)
          }}
          onFocusin={(event: FocusEvent) => {
            userFocusin?.(event)
            onFocusin(event)
          }}
        >
          {slots.default?.()}
        </div>
      )
    }
  },
})

/** 工具条项共用的注册 + roving tabindex */
function useToolbarItem(getDisabled: () => boolean) {
  const ctx = ToolbarCtx.inject()
  const el = ref<HTMLElement | null>(null)

  const record: ToolbarItemRecord = {
    get el() {
      return el.value
    },
    disabled: getDisabled,
  }

  onMounted(() => ctx.register(record))
  onBeforeUnmount(() => ctx.unregister(record))

  const tabIndex = computed(() => ctx.tabIndexFor(record))

  return { ctx, el, tabIndex }
}

export const ToolbarButton = defineComponent({
  name: 'UIToolbarButton',
  inheritAttrs: false,
  props: {
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const { ctx, el, tabIndex } = useToolbarItem(() => props.disabled || ctx.disabled.value)

    return () => (
      <button
        {...attrs}
        ref={el}
        type="button"
        role="button"
        disabled={props.disabled || ctx.disabled.value}
        tabindex={tabIndex.value}
        data-toolbar-item=""
        data-disabled={dataAttr(props.disabled || ctx.disabled.value)}
        class={cx(s.button, attrs.class as string)}
      >
        {slots.default?.()}
      </button>
    )
  },
})

export const ToolbarLink = defineComponent({
  name: 'UIToolbarLink',
  inheritAttrs: false,
  props: {
    href: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const { ctx, el, tabIndex } = useToolbarItem(() => props.disabled || ctx.disabled.value)
    const isDisabled = computed(() => props.disabled || ctx.disabled.value)

    return () => {
      const userClick = attrs.onClick as ((event: MouseEvent) => void) | undefined

      return (
        <a
          {...attrs}
          ref={el}
          href={isDisabled.value ? undefined : props.href}
          role="link"
          aria-disabled={isDisabled.value || undefined}
          tabindex={isDisabled.value ? -1 : tabIndex.value}
          data-toolbar-item=""
          data-disabled={dataAttr(isDisabled.value)}
          class={cx(s.link, attrs.class as string)}
          onClick={(event: MouseEvent) => {
            if (isDisabled.value) {
              event.preventDefault()
              return
            }
            userClick?.(event)
          }}
        >
          {slots.default?.()}
        </a>
      )
    }
  },
})

export const ToolbarSeparator = defineComponent({
  name: 'UIToolbarSeparator',
  inheritAttrs: false,
  props: {
    /** 不传则与工具条方向相反（横向工具条里是竖线） */
    orientation: { type: String as PropType<Orientation>, default: undefined },
  },
  setup(props, { attrs }) {
    const ctx = ToolbarCtx.inject()

    return () => {
      const orientation: Orientation =
        props.orientation ??
        (ctx.orientation.value === 'horizontal' ? 'vertical' : 'horizontal')

      return (
        <div
          {...attrs}
          role="separator"
          aria-orientation={orientation}
          data-orientation={orientation}
          class={cx(
            orientation === 'vertical' ? s.separator : s.separatorVertical,
            attrs.class as string,
          )}
        />
      )
    }
  },
})

export const ToolbarGroup = defineComponent({
  name: 'UIToolbarGroup',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    return () => (
      <div
        {...attrs}
        role="group"
        class={cx(s.group, attrs.class as string)}
      >
        {slots.default?.()}
      </div>
    )
  },
})
