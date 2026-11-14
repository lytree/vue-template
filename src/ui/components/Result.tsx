import { defineComponent, type PropType, type VNode } from 'vue'
import { cx } from '../core'
import s from './Result.module.scss'

export type ResultStatus = 'success' | 'error' | 'info' | 'warning' | '404' | '403' | '500'
export type ResultSize = 'sm' | 'md' | 'lg'

/** SCSS Modules 配置为 camelCaseOnly：`size-sm` → `sizeSm` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

/** 内置状态图标：全部内联 SVG，颜色走 currentColor（由 data-status 决定） */
function StatusIcon(props: { status: ResultStatus }) {
  const { status } = props

  if (status === 'success') {
    return (
      <svg viewBox="0 0 64 64" width="1em" height="1em" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="currentColor" />
        <path
          d="M19.5 33.2l8.4 8.4 17-18.2"
          stroke="var(--ant-color-bg-container)"
          stroke-width="5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    )
  }

  if (status === 'error') {
    return (
      <svg viewBox="0 0 64 64" width="1em" height="1em" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="currentColor" />
        <path
          d="M22 22l20 20M42 22L22 42"
          stroke="var(--ant-color-bg-container)"
          stroke-width="5"
          stroke-linecap="round"
        />
      </svg>
    )
  }

  if (status === 'warning') {
    return (
      <svg viewBox="0 0 64 64" width="1em" height="1em" fill="none" aria-hidden="true">
        <path
          d="M28.3 7.6a4.3 4.3 0 017.4 0l24.2 43.1a4.3 4.3 0 01-3.7 6.4H7.8a4.3 4.3 0 01-3.7-6.4L28.3 7.6z"
          fill="currentColor"
        />
        <path
          d="M32 23v13"
          stroke="var(--ant-color-bg-container)"
          stroke-width="5"
          stroke-linecap="round"
        />
        <circle cx="32" cy="45.5" r="3" fill="var(--ant-color-bg-container)" />
      </svg>
    )
  }

  if (status === 'info') {
    return (
      <svg viewBox="0 0 64 64" width="1em" height="1em" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="currentColor" />
        <circle cx="32" cy="19" r="3.5" fill="var(--ant-color-bg-container)" />
        <rect
          x="28.5"
          y="27"
          width="7"
          height="20"
          rx="3.5"
          fill="var(--ant-color-bg-container)"
        />
      </svg>
    )
  }

  // 404 / 403 / 500：纸张轮廓 + 三位数字
  return (
    <svg viewBox="0 0 64 64" width="1em" height="1em" fill="none" aria-hidden="true">
      <rect x="4" y="10" width="56" height="44" rx="7" fill="currentColor" opacity="0.14" />
      <rect
        x="4"
        y="10"
        width="56"
        height="44"
        rx="7"
        stroke="currentColor"
        stroke-width="2"
      />
      <text
        x="32"
        y="41"
        text-anchor="middle"
        font-size="19"
        font-weight="600"
        fill="currentColor"
      >
        {status}
      </text>
    </svg>
  )
}

/**
 * Result —— 结果页。
 *
 * 图标全部手写 SVG，不依赖图标库；`icon` 传 false 可只保留文案，
 * 传 VNode / 字符串则替换内置图标。操作区走 `extra` 插槽。
 */
export const Result = defineComponent({
  name: 'UIResult',
  props: {
    status: { type: String as PropType<ResultStatus>, default: 'info' },
    title: { type: String, default: undefined },
    subTitle: { type: String, default: undefined },
    /** 自定义图标；false 表示隐藏图标 */
    icon: {
      type: [Object, String, Boolean, Function] as PropType<VNode | string | boolean>,
      default: undefined,
    },
    size: { type: String as PropType<ResultSize>, default: 'md' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const customIcon = slots.icon ? slots.icon() : props.icon

      const iconNode =
        customIcon === false
          ? null
          : customIcon === undefined || customIcon === true
            ? <StatusIcon status={props.status} />
            : customIcon

      const titleNode = slots.title ? slots.title() : props.title
      const subTitleNode = slots.subTitle ? slots.subTitle() : props.subTitle

      return (
        <div
          {...attrs}
          class={cx(s.result, s[`size${camel(props.size)}`], attrs.class as string)}
          data-status={props.status}
          data-size={props.size}
        >
          {iconNode ? <div class={s.icon}>{iconNode}</div> : null}

          {titleNode ? <div class={s.title}>{titleNode}</div> : null}
          {subTitleNode ? <div class={s.subTitle}>{subTitleNode}</div> : null}

          {slots.extra ? <div class={s.extra}>{slots.extra()}</div> : null}
          {slots.default ? <div class={s.content}>{slots.default()}</div> : null}
        </div>
      )
    }
  },
})
