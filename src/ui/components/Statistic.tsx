import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type CSSProperties,
  type PropType,
  type VNode,
} from 'vue'
import { cx } from '../core'
import { Skeleton } from './Skeleton'
import s from './Statistic.module.scss'

export type StatisticValue = number | string
export type StatisticPrefix = string | VNode

/** 千分位：true → `,`；字符串 → 自定义分隔符（空串等于关闭） */
function resolveSeparator(value: boolean | string | undefined): string {
  if (value === true) return ','
  return typeof value === 'string' ? value : ''
}

function groupDigits(integer: string, separator: string): string {
  if (!separator) return integer
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
}

/** 数值格式化：precision 走 toFixed，groupSeparator 只作用于整数部分 */
export function formatStatisticValue(
  value: StatisticValue,
  precision?: number,
  separator = '',
): string {
  if (typeof value === 'string') return value
  if (!Number.isFinite(value)) return String(value)

  const fixed = precision !== undefined ? value.toFixed(precision) : String(value)
  const [rawInteger = '0', decimal] = fixed.split('.')
  const negative = rawInteger.startsWith('-')
  const integer = negative ? rawInteger.slice(1) : rawInteger

  return `${negative ? '-' : ''}${groupDigits(integer, separator)}${
    decimal !== undefined ? `.${decimal}` : ''
  }`
}

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value)
}

interface CountdownCell {
  key: string
  value: string
  unit: string
}

/**
 * Countdown —— 倒计时。
 *
 * `value` 是**剩余毫秒数**；内部用绝对截止时间（Date.now() + value）计算，
 * 这样即使定时器被节流也不会累积漂移。卸载 / value 变化时都会清理定时器。
 */
export const Countdown = defineComponent({
  name: 'UICountdown',
  props: {
    /** 剩余毫秒数 */
    value: { type: Number, default: 0 },
    /** 天数为 0 时是否仍显示"天"位 */
    showDays: { type: Boolean, default: false },
    onFinish: {
      type: Function as PropType<() => void>,
      default: undefined,
    },
  },
  setup(props, { attrs }) {
    const remaining = ref(Math.max(0, props.value))
    let timer: number | undefined
    let deadline = 0

    function stop(): void {
      if (timer !== undefined) {
        window.clearInterval(timer)
        timer = undefined
      }
    }

    function start(): void {
      stop()
      const total = Math.max(0, props.value)
      remaining.value = total
      if (total === 0) return

      deadline = Date.now() + total
      timer = window.setInterval(() => {
        const left = Math.max(0, deadline - Date.now())
        remaining.value = left
        if (left === 0) {
          stop()
          props.onFinish?.()
        }
      }, 1000)
    }

    onMounted(start)
    watch(() => props.value, start)
    onBeforeUnmount(stop)

    const cells = computed<CountdownCell[]>(() => {
      const totalSeconds = Math.floor(remaining.value / 1000)
      const days = Math.floor(totalSeconds / 86400)
      const hours = Math.floor((totalSeconds % 86400) / 3600)
      const minutes = Math.floor((totalSeconds % 3600) / 60)
      const seconds = totalSeconds % 60

      const list: CountdownCell[] = [
        { key: 'h', value: pad(hours), unit: '时' },
        { key: 'm', value: pad(minutes), unit: '分' },
        { key: 's', value: pad(seconds), unit: '秒' },
      ]
      if (props.showDays || days > 0) {
        list.unshift({ key: 'd', value: String(days), unit: '天' })
      }
      return list
    })

    return () => (
      <div
        {...attrs}
        class={cx(s.countdown, attrs.class as string)}
        role="timer"
        aria-live="off"
        aria-atomic="true"
      >
        {cells.value.map((cell) => (
          <span class={s.cell} key={cell.key}>
            <span class={s.cellValue}>{cell.value}</span>
            <span class={s.cellUnit}>{cell.unit}</span>
          </span>
        ))}
      </div>
    )
  },
})

/**
 * Statistic —— 数值统计。
 *
 * `countdown` 有值时忽略 `value` / `precision`，改渲染倒计时；
 * `loading` 用骨架屏占位，保持容器高度不塌陷。
 */
export const Statistic = defineComponent({
  name: 'UIStatistic',
  props: {
    title: { type: String, default: undefined },
    value: { type: [Number, String] as PropType<StatisticValue>, default: 0 },
    precision: { type: Number, default: undefined },
    prefix: { type: [String, Object] as PropType<StatisticPrefix>, default: undefined },
    suffix: { type: [String, Object] as PropType<StatisticPrefix>, default: undefined },
    valueStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    /** true → 逗号；字符串 → 自定义分隔符；false → 关闭千分位 */
    groupSeparator: { type: [Boolean, String] as PropType<boolean | string>, default: ',' },
    loading: { type: Boolean, default: false },
    /** 剩余毫秒数；有值时进入倒计时模式 */
    countdown: { type: Number, default: undefined },
    showDays: { type: Boolean, default: false },
    onCountdownFinish: {
      type: Function as PropType<() => void>,
      default: undefined,
    },
  },
  setup(props, { slots, attrs }) {
    const separator = computed(() => resolveSeparator(props.groupSeparator))

    const displayValue = computed(() =>
      formatStatisticValue(props.value, props.precision, separator.value),
    )

    const hasPrefix = computed(() => Boolean(props.prefix) || Boolean(slots.prefix))
    const hasSuffix = computed(() => Boolean(props.suffix) || Boolean(slots.suffix))
    const isCountdown = computed(() => props.countdown !== undefined)

    return () => {
      const title = slots.title ? slots.title() : props.title
      const body = props.loading ? (
        <Skeleton animated width="100%" />
      ) : isCountdown.value ? (
        <Countdown
          value={props.countdown as number}
          showDays={props.showDays}
          onFinish={props.onCountdownFinish}
        />
      ) : (
        displayValue.value
      )

      return (
        <div
          {...attrs}
          class={cx(s.statistic, attrs.class as string)}
          data-loading={props.loading || undefined}
          data-countdown={isCountdown.value || undefined}
        >
          {title ? <div class={s.title}>{title}</div> : null}

          <div class={s.content}>
            {hasPrefix.value ? (
              <span class={s.prefix}>{slots.prefix ? slots.prefix() : props.prefix}</span>
            ) : null}

            <span
              class={cx(s.value, props.loading && s.valueLoading)}
              style={props.valueStyle}
            >
              {body}
            </span>

            {hasSuffix.value ? (
              <span class={s.suffix}>{slots.suffix ? slots.suffix() : props.suffix}</span>
            ) : null}
          </div>
        </div>
      )
    }
  },
})
