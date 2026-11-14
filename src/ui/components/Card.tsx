import { defineComponent, type PropType } from 'vue'
import { cx, dataAttr } from '../core'
import s from './Card.module.scss'

export type CardSize = 'sm' | 'md'

/** SCSS Modules 配置为 camelCaseOnly：`size-sm` → `sizeSm` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

/**
 * Card —— 卡片容器（AntD 5 Card 的精简版）。
 *
 * 插槽：cover / title / extra / default(body) / footer
 * `title` / `subtitle` 也可直接用 props 传字符串。
 */
export const Card = defineComponent({
  name: 'UICard',
  props: {
    title: { type: String, default: undefined },
    subtitle: { type: String, default: undefined },
    hoverable: { type: Boolean, default: false },
    bordered: { type: Boolean, default: true },
    loading: { type: Boolean, default: false },
    size: { type: String as PropType<CardSize>, default: 'md' },
    /** 骨架态的占位行数 */
    skeletonRows: { type: Number, default: 3 },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const Comp = props.as as any
      const hasHeader = Boolean(props.title || props.subtitle || slots.title || slots.extra)

      return (
        <Comp
          {...attrs}
          class={cx(
            s.card,
            s[`size${camel(props.size)}`],
            props.hoverable && s.hoverable,
            !props.bordered && s.borderless,
            props.loading && s.loading,
            attrs.class as string,
          )}
          data-hoverable={dataAttr(props.hoverable)}
          data-bordered={dataAttr(props.bordered)}
          data-loading={dataAttr(props.loading)}
        >
          {slots.cover ? <div class={s.cover}>{slots.cover()}</div> : null}

          {hasHeader ? (
            <div class={s.header}>
              <div class={s.headerMain}>
                {slots.title || props.title ? (
                  <div class={s.title}>{slots.title ? slots.title() : props.title}</div>
                ) : null}
                {slots.subtitle || props.subtitle ? (
                  <div class={s.subtitle}>{slots.subtitle ? slots.subtitle() : props.subtitle}</div>
                ) : null}
              </div>
              {slots.extra ? <div class={s.extra}>{slots.extra()}</div> : null}
            </div>
          ) : null}

          <div class={s.body}>
            {props.loading ? (
              <div class={s.skeleton} aria-busy="true" aria-live="polite">
                {Array.from({ length: Math.max(props.skeletonRows, 1) }, (_, index) => (
                  <span
                    key={index}
                    class={s.skeletonLine}
                    style={{ width: index === props.skeletonRows - 1 ? '60%' : '100%' }}
                  />
                ))}
              </div>
            ) : (
              slots.default?.()
            )}
          </div>

          {slots.footer ? <div class={s.footer}>{slots.footer()}</div> : null}
        </Comp>
      )
    }
  },
})
