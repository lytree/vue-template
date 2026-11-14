import { computed, defineComponent, type PropType } from 'vue'
import { cx } from '../core'
import s from './Meter.module.scss'

export type MeterStatus = 'optimum' | 'suboptimum' | 'bad'

/**
 * Meter —— 转译自 Base UI `Meter`。
 *
 * 除了 role="meter" 的 ARIA 语义，重点是 WHATWG 的「最优区间」判定：
 *  • optimum 落在 [low, high] 内：区间内为好（绿），两侧越界为坏（红）
 *  • optimum > high：高于 high 为好，低于 low 为坏，中间为次优（黄）
 *  • optimum < low ：低于 low 为好，高于 high 为坏，中间为次优
 */
export const Meter = defineComponent({
  name: 'UIMeter',
  props: {
    value: { type: Number, default: 0 },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    low: { type: Number, default: undefined },
    high: { type: Number, default: undefined },
    optimum: { type: Number, default: undefined },
    showValue: { type: Boolean, default: true },
    format: {
      type: Function as PropType<(value: number) => string>,
      default: undefined,
    },
    /** 左侧说明文字 */
    label: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const low = computed(() => props.low ?? props.min)
    const high = computed(() => props.high ?? props.max)
    const optimum = computed(() => props.optimum ?? (low.value + high.value) / 2)

    const range = computed(() => Math.max(props.max - props.min, 1))

    const ratio = computed(() =>
      Math.min(1, Math.max(0, (props.value - props.min) / range.value)),
    )

    const status = computed<MeterStatus>(() => {
      const v = props.value
      const lo = low.value
      const hi = high.value
      const opt = optimum.value

      if (opt >= lo && opt <= hi) {
        return v >= lo && v <= hi ? 'optimum' : 'bad'
      }
      if (opt > hi) {
        if (v > hi) return 'optimum'
        return v < lo ? 'bad' : 'suboptimum'
      }
      if (v < lo) return 'optimum'
      return v > hi ? 'bad' : 'suboptimum'
    })

    const valueText = computed(() =>
      props.format ? props.format(props.value) : `${Math.round(props.value)}`,
    )

    return () => (
      <div
        {...attrs}
        class={cx(s.meter, attrs.class as string)}
        role="meter"
        aria-valuenow={props.value}
        aria-valuemin={props.min}
        aria-valuemax={props.max}
        aria-valuetext={valueText.value}
        data-status={status.value}
      >
        {props.label || slots.label || props.showValue ? (
          <div class={s.header}>
            <span class={s.label}>{slots.label ? slots.label() : props.label}</span>
            {props.showValue ? <span class={s.value}>{valueText.value}</span> : null}
          </div>
        ) : null}

        <div class={s.track}>
          <div class={s.fill} style={{ width: `${ratio.value * 100}%` }} />
        </div>
      </div>
    )
  },
})
