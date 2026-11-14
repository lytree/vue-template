import { defineComponent, type PropType, type VNode } from 'vue'
import { cx } from '../core'
import s from './Space.module.scss'

export type SpaceSize = 'sm' | 'md' | 'lg' | number
export type SpaceAlign = 'start' | 'end' | 'center' | 'baseline'

const SIZE_MAP: Record<'sm' | 'md' | 'lg', number> = {
  sm: 8,
  md: 16,
  lg: 24,
}

const ALIGN_MAP: Record<SpaceAlign, string> = {
  start: 'flex-start',
  end: 'flex-end',
  center: 'center',
  baseline: 'baseline',
}

/**
 * Space —— 间距容器。
 *
 * 通过包裹每个子节点实现间距（`gap` 不支持有的子节点需要单独对齐的场景），
 * `split` 会插在相邻两项之间。
 */
export const Space = defineComponent({
  name: 'UISpace',
  props: {
    size: { type: [String, Number] as PropType<SpaceSize>, default: 'sm' },
    direction: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    align: { type: String as PropType<SpaceAlign>, default: undefined },
    wrap: { type: Boolean, default: false },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const Comp = props.as as any
      const children = (slots.default?.() ?? []) as VNode[]
      const gap = typeof props.size === 'number' ? props.size : SIZE_MAP[props.size]

      return (
        <Comp
          {...attrs}
          class={cx(
            s.space,
            s[props.direction],
            props.wrap && s.wrap,
            attrs.class as string,
          )}
          style={[
            {
              '--space-gap': `${gap}px`,
              alignItems: props.align ? ALIGN_MAP[props.align] : undefined,
            },
            attrs.style as any,
          ]}
          data-direction={props.direction}
        >
          {children.flatMap((child, index) => {
            const nodes = []
            if (index > 0 && slots.split) {
              nodes.push(
                <span class={s.split} key={`split-${index}`} aria-hidden="true">
                  {slots.split()}
                </span>,
              )
            }
            nodes.push(
              <span class={s.item} key={`item-${index}`}>
                {child}
              </span>,
            )
            return nodes
          })}
        </Comp>
      )
    }
  },
})
