import { computed, defineComponent, onBeforeUnmount, ref, type CSSProperties, type PropType } from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import s from './Slider.module.scss'

/**
 * Slider —— 转译自 Base UI `Slider`。
 *
 *  • 单值 / 双值（range）由传入的是 number 还是 number[] 决定
 *  • 键盘：方向键 ±step、PageUp/PageDown ±10step、Home/End 到边界
 *  • 双拇指互相夹紧，绝不会交叉
 *  • 拖动（或聚焦 / 悬停）时显示当前值气泡
 *  • marks 支持数字键 + 文案（或 { label, style }）
 *
 * 定位全部按百分比算，pointer 事件只在 dragging 期间挂到 window 上，
 * 卸载时统一清理，避免拖到一半组件被销毁造成监听泄漏。
 */

export type SliderValue = number | number[]

export interface SliderMarkConfig {
  label?: string
  style?: CSSProperties
}

export const Slider = defineComponent({
  name: 'UISlider',
  inheritAttrs: false,
  props: {
    value: { type: [Number, Array] as PropType<SliderValue>, default: undefined },
    defaultValue: { type: [Number, Array] as PropType<SliderValue>, default: 0 },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    step: { type: Number, default: 1 },
    orientation: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    disabled: { type: Boolean, default: false },
    showTooltip: { type: Boolean, default: true },
    marks: {
      type: Object as PropType<Record<number, string | SliderMarkConfig>>,
      default: undefined,
    },
    formatValue: { type: Function as PropType<(value: number) => string>, default: undefined },
    /** 无可见 <label> 时给读屏用的名称 */
    ariaLabel: { type: String, default: undefined },
    onValueChange: {
      type: Function as PropType<(value: SliderValue, event?: Event) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:value': (_value: SliderValue) => true,
  },
  setup(props, { attrs, emit }) {
    const [state, setState] = useControllableState<SliderValue>({
      prop: () => props.value,
      defaultProp: props.defaultValue,
    })

    const isRange = computed(() =>
      Array.isArray(props.value !== undefined ? props.value : props.defaultValue),
    )

    /** 精度：由 step 的小数位决定，避免 0.1 + 0.2 之类的脏值 */
    const precision = computed(() => {
      const text = String(props.step)
      const dot = text.indexOf('.')
      return dot >= 0 ? text.length - dot - 1 : 0
    })

    function clamp(value: number): number {
      return Math.min(props.max, Math.max(props.min, value))
    }

    function snap(value: number): number {
      if (props.step <= 0) return clamp(value)
      const steps = Math.round((value - props.min) / props.step)
      return clamp(Number((props.min + steps * props.step).toFixed(precision.value)))
    }

    /** 内部统一成升序数组，range 固定两个拇指 */
    const values = computed<number[]>(() => {
      const raw = state.value
      const list = (Array.isArray(raw) ? raw : [raw]).map((v) => snap(Number.isFinite(v) ? v : props.min))
      if (!isRange.value) return [list[0] ?? props.min]

      const pair = list.slice(0, 2)
      if (pair.length === 0) return [props.min, props.max]
      if (pair.length === 1) pair.push(props.max)
      return pair.sort((a, b) => a - b)
    })

    const rootRef = ref<HTMLElement | null>(null)
    const trackRef = ref<HTMLElement | null>(null)

    const dragIndex = ref<number | null>(null)
    const focusedIndex = ref<number | null>(null)
    const hoveredIndex = ref<number | null>(null)

    function commit(next: number[], event?: Event): void {
      const sorted = [...next].sort((a, b) => a - b)
      const payload: SliderValue = isRange.value ? sorted : (sorted[0] ?? props.min)
      setState(payload)
      props.onValueChange?.(payload, event)
      emit('update:value', payload)
    }

    function percentOf(value: number): number {
      const span = props.max - props.min
      if (span <= 0) return 0
      return Math.min(100, Math.max(0, ((value - props.min) / span) * 100))
    }

    /** 指数组在 [min, max] 内的百分比位置 */
    function posStyle(value: number): CSSProperties {
      const percent = `${percentOf(value)}%`
      return props.orientation === 'vertical' ? { bottom: percent } : { left: percent }
    }

    function clampThumb(index: number, value: number): number {
      const next = snap(value)
      const list = values.value
      if (!isRange.value) return next
      if (index === 0) return Math.min(next, list[1] ?? props.max)
      return Math.max(next, list[0] ?? props.min)
    }

    function setThumb(index: number, value: number, event?: Event): void {
      const next = values.value.slice()
      next[index] = clampThumb(index, value)
      commit(next, event)
    }

    function valueFromPointer(event: PointerEvent): number {
      const track = trackRef.value
      if (!track) return props.min
      const rect = track.getBoundingClientRect()
      const ratio =
        props.orientation === 'vertical'
          ? (rect.bottom - event.clientY) / (rect.height || 1)
          : (event.clientX - rect.left) / (rect.width || 1)
      const safe = Math.min(1, Math.max(0, ratio))
      return snap(props.min + safe * (props.max - props.min))
    }

    function nearestIndex(value: number): number {
      if (!isRange.value) return 0
      const [low, high] = values.value
      if (value <= (low ?? props.min)) return 0
      if (value >= (high ?? props.max)) return 1
      return value - (low ?? props.min) <= (high ?? props.max) - value ? 0 : 1
    }

    let dragging = false

    function onWindowPointermove(event: PointerEvent): void {
      if (dragIndex.value === null) return
      setThumb(dragIndex.value, valueFromPointer(event), event)
    }

    function onWindowPointerup(): void {
      detachDrag()
    }

    function attachDrag(): void {
      if (dragging) return
      dragging = true
      window.addEventListener('pointermove', onWindowPointermove)
      window.addEventListener('pointerup', onWindowPointerup)
      window.addEventListener('pointercancel', onWindowPointerup)
    }

    function detachDrag(): void {
      if (!dragging) return
      dragging = false
      dragIndex.value = null
      window.removeEventListener('pointermove', onWindowPointermove)
      window.removeEventListener('pointerup', onWindowPointerup)
      window.removeEventListener('pointercancel', onWindowPointerup)
    }

    onBeforeUnmount(detachDrag)

    function onTrackPointerdown(event: PointerEvent): void {
      if (props.disabled) return
      const value = valueFromPointer(event)
      const index = nearestIndex(value)
      dragIndex.value = index
      setThumb(index, value, event)
      attachDrag()
    }

    function onThumbPointerdown(index: number, event: PointerEvent): void {
      if (props.disabled) return
      event.stopPropagation()
      dragIndex.value = index
      ;(event.currentTarget as HTMLElement).focus({ preventScroll: true })
      attachDrag()
    }

    function onThumbKeydown(index: number, event: KeyboardEvent): void {
      if (props.disabled) return
      const current = values.value[index] ?? props.min

      let next: number
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          next = current + props.step
          break
        case 'ArrowLeft':
        case 'ArrowDown':
          next = current - props.step
          break
        case 'PageUp':
          next = current + props.step * 10
          break
        case 'PageDown':
          next = current - props.step * 10
          break
        case 'Home':
          next = props.min
          break
        case 'End':
          next = props.max
          break
        default:
          return
      }

      event.preventDefault()
      setThumb(index, next, event)
    }

    function format(value: number): string {
      return props.formatValue ? props.formatValue(value) : String(value)
    }

    const markEntries = computed(() => {
      const entries = Object.entries(props.marks ?? {})
        .map(([key, config]) => {
          const value = Number(key)
          const label = typeof config === 'string' ? config : config.label
          const style = typeof config === 'object' ? config.style : undefined
          return { value, label, style }
        })
        .filter((mark) => Number.isFinite(mark.value))
        .sort((a, b) => a.value - b.value)
      return entries
    })

    const rangeStyle = computed<CSSProperties>(() => {
      const list = values.value
      const start = isRange.value ? percentOf(list[0] ?? props.min) : 0
      const end = percentOf(list[list.length - 1] ?? props.min)
      const from = Math.min(start, end)
      const size = Math.abs(end - start)
      return props.orientation === 'vertical'
        ? { bottom: `${from}%`, height: `${size}%` }
        : { left: `${from}%`, width: `${size}%` }
    })

    function tooltipVisible(index: number): boolean {
      return dragIndex.value === index || focusedIndex.value === index || hoveredIndex.value === index
    }

    return () => (
      <div
        {...attrs}
        ref={rootRef}
        class={cx(
          s.root,
          s[props.orientation],
          props.disabled && s.disabled,
          attrs.class as string,
        )}
        data-disabled={dataAttr(props.disabled)}
        data-orientation={props.orientation}
      >
        <div ref={trackRef} class={s.track} onPointerdown={onTrackPointerdown}>
          <span class={s.rail} />
          <span class={s.range} style={rangeStyle.value} />
          {markEntries.value.map((mark) => (
            <span key={mark.value} class={s.mark} style={[posStyle(mark.value), mark.style]}>
              <span class={s.markDot} />
              {mark.label ? <span class={s.markLabel}>{mark.label}</span> : null}
            </span>
          ))}
        </div>

        {values.value.map((value, index) => (
          <span
            key={index}
            role="slider"
            aria-label={props.ariaLabel}
            aria-orientation={props.orientation}
            aria-valuemin={props.min}
            aria-valuemax={props.max}
            aria-valuenow={value}
            aria-valuetext={format(value)}
            aria-disabled={props.disabled || undefined}
            tabindex={props.disabled ? -1 : 0}
            data-index={index}
            data-dragging={dataAttr(dragIndex.value === index)}
            class={s.thumb}
            style={posStyle(value)}
            onPointerdown={(event: PointerEvent) => onThumbPointerdown(index, event)}
            onKeydown={(event: KeyboardEvent) => onThumbKeydown(index, event)}
            onFocus={() => {
              focusedIndex.value = index
            }}
            onBlur={() => {
              focusedIndex.value = null
            }}
            onPointerenter={() => {
              hoveredIndex.value = index
            }}
            onPointerleave={() => {
              hoveredIndex.value = null
            }}
          />
        ))}

        {props.showTooltip
          ? values.value.map((value, index) => (
              <span
                key={`tooltip-${index}`}
                class={s.tooltip}
                style={posStyle(value)}
                data-visible={dataAttr(tooltipVisible(index))}
                aria-hidden="true"
              >
                {format(value)}
              </span>
            ))
          : null}
      </div>
    )
  },
})
