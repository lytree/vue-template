import { defineComponent, ref, type PropType } from 'vue'
import { cx, dataAttr } from '../core'
import s from './Alert.module.scss'

export type AlertTone = 'success' | 'info' | 'warning' | 'error'

/** SCSS Modules 配置为 camelCaseOnly：`size-sm` → `sizeSm` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

/** 内联图标，全部 currentColor —— 不依赖任何图标库 */
function AlertIcon(props: { tone: AlertTone }) {
  const common = {
    viewBox: '0 0 16 16',
    width: '16',
    height: '16',
    'aria-hidden': 'true',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.6',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  } as const

  if (props.tone === 'success') {
    return (
      <svg {...(common as any)}>
        <circle cx="8" cy="8" r="6.2" />
        <path d="M5.2 8.2l2 2 3.6-4" />
      </svg>
    )
  }
  if (props.tone === 'warning' || props.tone === 'error') {
    return (
      <svg {...(common as any)}>
        <path d="M8 2.2l5.6 10.4H2.4L8 2.2z" />
        <path d="M8 6.3v3" />
        <path d="M8 11.2v.01" stroke-width="2" />
      </svg>
    )
  }
  return (
    <svg {...(common as any)}>
      <circle cx="8" cy="8" r="6.2" />
      <path d="M8 7.2v4" />
      <path d="M8 4.9v.01" stroke-width="2" />
    </svg>
  )
}

/**
 * Alert —— 提示条。
 *
 * 语义对齐 Base UI 的 `role="alert"`；banner 模式去掉圆角与外边距，
 * 作为页面顶部的通栏提示。
 */
export const Alert = defineComponent({
  name: 'UIAlert',
  props: {
    tone: { type: String as PropType<AlertTone>, default: 'info' },
    title: { type: String, default: undefined },
    description: { type: String, default: undefined },
    showIcon: { type: Boolean, default: true },
    closable: { type: Boolean, default: false },
    banner: { type: Boolean, default: false },
    /** 返回 false 阻止关闭 */
    onClose: { type: Function as PropType<(event: MouseEvent) => boolean | void>, default: undefined },
    closeLabel: { type: String, default: '关闭' },
  },
  emits: {
    close: (_event: MouseEvent) => true,
  },
  setup(props, { slots, emit, attrs }) {
    const closed = ref(false)

    function handleClose(event: MouseEvent): void {
      const blocked = props.onClose?.(event) === false
      emit('close', event)
      if (blocked) return
      closed.value = true
    }

    return () => {
      if (closed.value) return null

      const hasTitle = Boolean(props.title || slots.title)
      const hasDescription = Boolean(props.description || slots.description || slots.default)
      const hasAction = Boolean(slots.action)

      return (
        <div
          {...attrs}
          role="alert"
          class={cx(
            s.alert,
            s[`tone${camel(props.tone)}`],
            props.banner && s.banner,
            attrs.class as string,
          )}
          data-tone={props.tone}
          data-banner={dataAttr(props.banner)}
        >
          {props.showIcon ? (
            <span class={s.icon}>
              {slots.icon ? slots.icon() : <AlertIcon tone={props.tone} />}
            </span>
          ) : null}

          <div class={s.content}>
            {hasTitle ? (
              <div class={s.title}>{slots.title ? slots.title() : props.title}</div>
            ) : null}
            {hasDescription ? (
              <div class={s.description}>
                {slots.description ? slots.description() : (props.description ?? slots.default?.())}
              </div>
            ) : null}
          </div>

          {hasAction ? <div class={s.action}>{slots.action?.()}</div> : null}

          {props.closable ? (
            <button type="button" class={s.close} aria-label={props.closeLabel} onClick={handleClose}>
              <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
                <path
                  d="M2.5 2.5l7 7M9.5 2.5l-7 7"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.4"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          ) : null}
        </div>
      )
    }
  },
})
