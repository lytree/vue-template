import { computed, defineComponent, useId, type PropType, type Ref } from 'vue'
import { createContext, cx, dataAttr, useControllableState } from '../core'
import s from './Collapsible.module.scss'

/**
 * Collapsible —— 转译自 Base UI `Collapsible`。
 *
 * 这是最简单的一对开合原语：
 *   Root（持有 open / disabled）→ Trigger（aria-expanded + aria-controls）→ Panel
 *
 * Panel 用 grid-template-rows 0fr → 1fr 做高度动画，内容始终在 DOM 中，
 * 所以展开/收起过程中不会因为卸载而丢失内部状态（例如输入框内容）。
 */

interface CollapsibleContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean, event?: Event) => void
  disabled: Readonly<Ref<boolean>>
  triggerId: string
  panelId: string
}

const CollapsibleCtx = createContext<CollapsibleContextValue>('Collapsible')

export const useCollapsibleContext = (): CollapsibleContextValue => CollapsibleCtx.inject()

const Root = defineComponent({
  name: 'UICollapsibleRoot',
  inheritAttrs: false,
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    onOpenChange: {
      type: Function as PropType<(open: boolean, event?: Event) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:open': (_open: boolean) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const [open, setOpenState] = useControllableState<boolean>({
      prop: () => props.open,
      defaultProp: props.defaultOpen,
    })

    function setOpen(next: boolean, event?: Event): void {
      if (next === open.value) return
      setOpenState(next)
      props.onOpenChange?.(next, event)
      emit('update:open', next)
    }

    const triggerId = useId()
    const panelId = useId()

    CollapsibleCtx.provide({
      open,
      setOpen,
      disabled: computed(() => props.disabled),
      triggerId,
      panelId,
    })

    return () => (
      <div
        {...attrs}
        data-open={dataAttr(open.value)}
        data-disabled={dataAttr(props.disabled)}
        class={cx(s.root, attrs.class as string)}
      >
        {slots.default?.()}
      </div>
    )
  },
})

const Trigger = defineComponent({
  name: 'UICollapsibleTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<string | object | Function>,
      default: 'button',
    },
  },
  setup(props, { slots, attrs }) {
    const ctx = CollapsibleCtx.inject()

    return () => {
      const Comp = props.as as any
      const isNativeButton = props.as === 'button'

      return (
        <Comp
          {...attrs}
          id={ctx.triggerId}
          type={isNativeButton ? 'button' : undefined}
          aria-expanded={ctx.open.value}
          aria-controls={ctx.panelId}
          aria-disabled={ctx.disabled.value || undefined}
          disabled={isNativeButton ? ctx.disabled.value : undefined}
          data-open={dataAttr(ctx.open.value)}
          data-state={ctx.open.value ? 'open' : 'closed'}
          data-disabled={dataAttr(ctx.disabled.value)}
          class={cx(s.trigger, attrs.class as string)}
          onClick={(event: MouseEvent) => {
            if (ctx.disabled.value) {
              event.preventDefault()
              return
            }
            ctx.setOpen(!ctx.open.value, event)
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Panel = defineComponent({
  name: 'UICollapsiblePanel',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<string | object | Function>,
      default: 'div',
    },
  },
  setup(props, { slots, attrs }) {
    const ctx = CollapsibleCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          id={ctx.panelId}
          aria-labelledby={ctx.triggerId}
          aria-hidden={!ctx.open.value || undefined}
          inert={!ctx.open.value || undefined}
          data-open={dataAttr(ctx.open.value)}
          data-state={ctx.open.value ? 'open' : 'closed'}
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

export const Collapsible = { Root, Trigger, Panel } as const
