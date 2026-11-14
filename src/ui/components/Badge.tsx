import { computed, defineComponent, type PropType } from 'vue'
import { cx, dataAttr } from '../core'
import s from './Badge.module.scss'

export type BadgeStatus = 'success' | 'processing' | 'default' | 'error' | 'warning'

/** SCSS Modules 配置为 camelCaseOnly：`status-error` → `statusError` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

/**
 * Badge —— 数字 / 小圆点徽标。
 *
 * 定位：绝对定位在子元素右上角（`translate(50%, -50%)`），
 * 无子元素时退化为行内独立徽标。`offset` 是 AntD 的 `[x, y]` 像素偏移。
 */
export const Badge = defineComponent({
  name: 'UIBadge',
  props: {
    count: { type: Number, default: undefined },
    /** 超出后显示 `${maxCount}+` */
    maxCount: { type: Number, default: 99 },
    isDot: { type: Boolean, default: false },
    showZero: { type: Boolean, default: false },
    status: { type: String as PropType<BadgeStatus>, default: undefined },
    text: { type: String, default: undefined },
    /** [x, y]，单位 px */
    offset: { type: Array as PropType<number[]>, default: undefined },
    /** 数字的标题（原生 title 提示） */
    title: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const visible = computed(() => {
      if (props.isDot) return true
      if (props.count === undefined) return false
      if (props.count === 0 && !props.showZero) return false
      return true
    })

    const display = computed(() => {
      if (props.count === undefined || props.isDot) return ''
      if (props.count > props.maxCount) return `${props.maxCount}+`
      return String(props.count)
    })

    const badgeStyle = computed(() => {
      const [x = 0, y = 0] = props.offset ?? []
      if (!x && !y) return undefined
      return {
        transform: `translate(calc(50% + ${x}px), calc(-50% + ${y}px))`,
      }
    })

    return () => {
      const children = slots.default?.()
      const hasChildren = Boolean(children && children.length)
      const statusMode = props.status !== undefined

      return (
        <span
          {...attrs}
          class={cx(
            s.badge,
            !hasChildren && s.standalone,
            statusMode && s.statusMode,
            attrs.class as string,
          )}
          data-status={props.status}
          data-dot={dataAttr(props.isDot)}
        >
          {hasChildren ? <span class={s.children}>{children}</span> : null}

          {statusMode ? (
            <span class={cx(s.status, s[`status${camel(props.status)}`])}>
              <span class={s.statusDot} aria-hidden="true" />
              {props.text ? <span class={s.statusText}>{props.text}</span> : null}
            </span>
          ) : null}

          {!statusMode && visible.value ? (
            <sup
              class={cx(s.count, props.isDot && s.dot)}
              style={badgeStyle.value}
              title={props.title}
              aria-label={props.isDot ? undefined : display.value}
            >
              {props.isDot ? '' : display.value}
            </sup>
          ) : null}
        </span>
      )
    }
  },
})

/** 独立状态点（AntD `Badge status` 的无子元素用法） */
export const BadgeStatus = defineComponent({
  name: 'UIBadgeStatus',
  props: {
    status: { type: String as PropType<BadgeStatus>, default: 'default' },
    text: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    return () => (
      <span
        {...attrs}
        class={cx(s.status, s.standalone, s[`status${camel(props.status)}`], attrs.class as string)}
        data-status={props.status}
      >
        <span class={s.statusDot} aria-hidden="true" />
        {props.text ? <span class={s.statusText}>{props.text}</span> : null}
        {slots.default?.()}
      </span>
    )
  },
})
