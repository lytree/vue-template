import { defineComponent, type PropType, type VNodeChild } from 'vue'
import { cx, dataAttr } from '../core'
import s from './Steps.module.scss'

/**
 * Steps —— 步骤条。
 *
 * 状态推导优先级：item.status > current / status。
 * 即：显式声明永远胜出，否则 index < current → finish，index === current → status，
 * 其余 → wait。这样调用方可以只给一条步骤单独标 error，而不用手写全部状态。
 */

export type StepStatus = 'wait' | 'process' | 'finish' | 'error'
export type StepsDirection = 'horizontal' | 'vertical'
export type StepsSize = 'sm' | 'md'

export interface StepItem {
  title: VNodeChild
  description?: VNodeChild
  icon?: VNodeChild
  status?: StepStatus
}

export interface StepInfo {
  index: number
  status: StepStatus
  title: VNodeChild
  description?: VNodeChild
}

export type StepsProgressDot = (icon: VNodeChild, info: StepInfo) => VNodeChild

const CheckIcon = defineComponent({
  name: 'UIStepCheck',
  setup() {
    return () => (
      <span class={s.icon} aria-hidden="true">
        <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M2.5 7.4 5.6 10.5 11.5 3.8" />
        </svg>
      </span>
    )
  },
})

const CrossIcon = defineComponent({
  name: 'UIStepCross',
  setup() {
    return () => (
      <span class={s.icon} aria-hidden="true">
        <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 3l8 8M11 3l-8 8" />
        </svg>
      </span>
    )
  },
})

export const Steps = defineComponent({
  name: 'UISteps',
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<StepItem[]>, default: () => [] },
    current: { type: Number, default: 0 },
    status: { type: String as PropType<StepStatus>, default: 'process' },
    direction: { type: String as PropType<StepsDirection>, default: 'horizontal' },
    size: { type: String as PropType<StepsSize>, default: 'md' },
    /** 小圆点模式（不显示序号 / 图标） */
    dot: { type: Boolean, default: false },
    /** 自定义圆点；传函数时完全接管圆点渲染 */
    progressDot: {
      type: [Boolean, Function] as PropType<boolean | StepsProgressDot>,
      default: false,
    },
    onChange: {
      type: Function as PropType<(current: number) => void>,
      default: undefined,
    },
  },
  setup(props, { attrs }) {
    const dotMode = () => props.dot || Boolean(props.progressDot)

    function statusOf(index: number): StepStatus {
      const item = props.items[index]
      if (item?.status) return item.status
      if (index < props.current) return 'finish'
      if (index === props.current) return props.status
      return 'wait'
    }

    function defaultIcon(index: number, status: StepStatus): any {
      if (dotMode()) return <span class={s.dot} />
      if (status === 'finish') return <CheckIcon />
      if (status === 'error') return <CrossIcon />
      return index + 1
    }

    function renderIcon(item: StepItem, index: number, status: StepStatus): any {
      if (item.icon) {
        return <span class={s.icon}>{item.icon}</span>
      }

      const icon = defaultIcon(index, status)

      if (typeof props.progressDot === 'function') {
        return (
          <span class={cx(s.customDot, s.icon)}>
            {props.progressDot(icon, {
              index,
              status,
              title: item.title,
              description: item.description,
            })}
          </span>
        )
      }

      return icon
    }

    function activate(index: number): void {
      if (!props.onChange || index === props.current) return
      props.onChange(index)
    }

    return () => (
      <div
        {...attrs}
        class={cx(
          s.steps,
          props.direction === 'vertical' ? s.vertical : s.horizontal,
          props.size === 'sm' && s.sizeSm,
          attrs.class as string,
        )}
        data-dot={dataAttr(dotMode())}
        role="list"
      >
        {props.items.map((item, index) => {
          const status = statusOf(index)
          const clickable = Boolean(props.onChange)

          return (
            <div
              key={index}
              class={cx(s.item, s[status], clickable && s.clickable)}
              role="listitem"
              data-status={status}
              data-current={dataAttr(index === props.current)}
              tabindex={clickable ? 0 : undefined}
              aria-current={index === props.current ? 'step' : undefined}
              onClick={() => activate(index)}
              onKeydown={(event: KeyboardEvent) => {
                if (!clickable) return
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                activate(index)
              }}
            >
              <span class={s.tail} aria-hidden="true" />
              <span class={s.head}>{renderIcon(item, index, status)}</span>
              <div class={s.body}>
                <div class={s.title}>{item.title}</div>
                {item.description != null ? (
                  <div class={s.description}>{item.description}</div>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    )
  },
})
