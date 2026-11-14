import { defineComponent, type PropType } from 'vue'
import { cx, dataAttr } from '../core'
import s from './Separator.module.scss'

export type SeparatorOrientation = 'horizontal' | 'vertical'

/**
 * Separator —— 转译自 Base UI `Separator`。
 *
 * `decorative`（默认 true）时只是视觉分隔：`aria-hidden` + 不占语义；
 * 传 false 才暴露 `role="separator"` 与 `aria-orientation`。
 */
export const Separator = defineComponent({
  name: 'UISeparator',
  props: {
    orientation: { type: String as PropType<SeparatorOrientation>, default: 'horizontal' },
    decorative: { type: Boolean, default: true },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'div' },
  },
  setup(props, { attrs }) {
    return () => {
      const Comp = props.as as any
      const semantic = !props.decorative

      return (
        <Comp
          {...attrs}
          class={cx(s.separator, s[props.orientation], attrs.class as string)}
          role={semantic ? 'separator' : undefined}
          aria-orientation={semantic ? props.orientation : undefined}
          aria-hidden={!semantic ? true : undefined}
          data-orientation={props.orientation}
          data-decorative={dataAttr(props.decorative)}
        />
      )
    }
  },
})

export type DividerTextPosition = 'left' | 'center' | 'right'

/** SCSS Modules 配置为 camelCaseOnly：`size-sm` → `sizeSm` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

/**
 * Divider —— 带文字的水平分割线（AntD `Divider`）。
 * 文字位置支持 left / center / right，`dashed` 切换虚线。
 */
export const Divider = defineComponent({
  name: 'UIDivider',
  props: {
    position: { type: String as PropType<DividerTextPosition>, default: 'center' },
    dashed: { type: Boolean, default: false },
    plain: { type: Boolean, default: false },
    orientation: { type: String as PropType<SeparatorOrientation>, default: 'horizontal' },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const hasText = Boolean(slots.default)
      const vertical = props.orientation === 'vertical'

      if (vertical) {
        return (
          <div
            {...attrs}
            class={cx(s.divider, s.vertical, props.dashed && s.dashed, attrs.class as string)}
            role="separator"
            aria-orientation="vertical"
          />
        )
      }

      return (
        <div
          {...attrs}
          class={cx(
            s.divider,
            hasText && s.withText,
            props.position !== 'center' && s[`pos${camel(props.position)}`],
            props.dashed && s.dashed,
            props.plain && s.plain,
            attrs.class as string,
          )}
          role="separator"
          aria-orientation="horizontal"
        >
          {hasText ? (
            <>
              <span class={s.line} aria-hidden="true" />
              <span class={s.text}>{slots.default?.()}</span>
              <span class={s.line} aria-hidden="true" />
            </>
          ) : null}
        </div>
      )
    }
  },
})
