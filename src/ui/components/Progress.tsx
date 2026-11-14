import { computed, defineComponent, type PropType } from 'vue'
import { cx, dataAttr } from '../core'
import s from './Progress.module.scss'

export type ProgressType = 'line' | 'circle' | 'dashboard'
export type ProgressStatus = 'normal' | 'success' | 'exception'

/** SCSS Modules 配置为 camelCaseOnly：`size-sm` → `sizeSm` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

function StatusGlyph(props: { status: ProgressStatus }) {
  if (props.status === 'success') {
    return (
      <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path
          d="M4.6 8.3l2.2 2.2 4.5-5"
          stroke="var(--ant-color-bg-container)"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    )
  }
  if (props.status === 'exception') {
    return (
      <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path
          d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8"
          stroke="var(--ant-color-bg-container)"
          stroke-width="1.6"
          stroke-linecap="round"
        />
      </svg>
    )
  }
  return null
}

/**
 * Progress —— 进度条（line / circle / dashboard）。
 *
 * circle 的几何计算：
 *   r = (size - strokeWidth) / 2
 *   circumference = 2πr
 *   dashoffset = circumference * (1 - percent / 100)
 * dashboard 只画 75% 的弧，所以 dasharray 用 `0.75c 0.25c`，
 * 再整体旋转 135° 让缺口落在正下方。
 */
export const Progress = defineComponent({
  name: 'UIProgress',
  props: {
    type: { type: String as PropType<ProgressType>, default: 'line' },
    percent: { type: Number, default: 0 },
    status: { type: String as PropType<ProgressStatus>, default: 'normal' },
    strokeWidth: { type: Number, default: undefined },
    showInfo: { type: Boolean, default: true },
    format: {
      type: Function as PropType<(percent: number) => string>,
      default: undefined,
    },
    /** 不确定进度：循环动画，忽略 percent */
    indeterminate: { type: Boolean, default: false },
    striped: { type: Boolean, default: false },
    /** 圆形直径（circle / dashboard） */
    size: { type: Number, default: 120 },
  },
  setup(props, { attrs }) {
    const pct = computed(() => Math.min(100, Math.max(0, props.percent)))
    const label = computed(() => (props.format ? props.format(pct.value) : `${Math.floor(pct.value)}%`))

    const stroke = computed(() =>
      props.strokeWidth ?? (props.type === 'line' ? 8 : 6),
    )

    const geometry = computed(() => {
      const size = props.size
      const sw = stroke.value
      const r = Math.max((size - sw) / 2, 1)
      const c = 2 * Math.PI * r
      const isDashboard = props.type === 'dashboard'
      const arc = isDashboard ? c * 0.75 : c
      const offset = arc * (1 - pct.value / 100)
      return { size, sw, r, c, arc, offset, isDashboard }
    })

    return () => {
      const g = geometry.value
      const isLine = props.type === 'line'

      const info = props.showInfo ? (
        <span class={cx(s.info, props.status !== 'normal' && s[`status${camel(props.status)}`])}>
          {props.status === 'normal' ? label.value : <StatusGlyph status={props.status} />}
        </span>
      ) : null

      if (isLine) {
        return (
          <div
            {...attrs}
            class={cx(
              s.progress,
              s.line,
              props.indeterminate && s.indeterminate,
              props.striped && s.striped,
              attrs.class as string,
            )}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={props.indeterminate ? undefined : pct.value}
            aria-valuetext={props.indeterminate ? undefined : label.value}
            data-status={props.status}
            data-indeterminate={dataAttr(props.indeterminate)}
          >
            <div class={s.lineOuter} style={{ height: `${stroke.value}px` }}>
              <div
                class={s.bar}
                style={{ width: props.indeterminate ? '40%' : `${pct.value}%` }}
              />
            </div>
            {info}
          </div>
        )
      }

      return (
        <div
          {...attrs}
          class={cx(s.progress, s.circle, attrs.class as string)}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct.value}
          aria-valuetext={label.value}
          data-status={props.status}
          data-type={props.type}
          style={{ width: `${g.size}px`, height: `${g.size}px`, ...(attrs.style as any) }}
        >
          <svg
            class={s.svg}
            width={g.size}
            height={g.size}
            viewBox={`0 0 ${g.size} ${g.size}`}
            aria-hidden="true"
          >
            <circle
              class={s.circleTrack}
              cx={g.size / 2}
              cy={g.size / 2}
              r={g.r}
              fill="none"
              stroke-width={g.sw}
              stroke-dasharray={g.isDashboard ? `${g.arc} ${g.c - g.arc}` : undefined}
              transform={g.isDashboard ? `rotate(135 ${g.size / 2} ${g.size / 2})` : undefined}
            />
            <circle
              class={s.circleBar}
              cx={g.size / 2}
              cy={g.size / 2}
              r={g.r}
              fill="none"
              stroke-width={g.sw}
              stroke-linecap="round"
              stroke-dasharray={g.isDashboard ? `${g.arc} ${g.c - g.arc}` : `${g.c}`}
              stroke-dashoffset={g.offset}
              transform={`rotate(${g.isDashboard ? 135 : -90} ${g.size / 2} ${g.size / 2})`}
            />
          </svg>
          {info}
        </div>
      )
    }
  },
})
