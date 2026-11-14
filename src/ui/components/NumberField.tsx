import {
  computed,
  defineComponent,
  onBeforeUnmount,
  ref,
  useId,
  watch,
  type PropType,
  type Ref,
} from 'vue'
import { createContext, cx, dataAttr, useControllableState } from '../core'
import s from './NumberField.module.scss'

/**
 * NumberField —— 转译自 Base UI `Number Field`。
 *
 * part 拆分与 Base UI 一致：Root → Decrement / Input / Increment。
 *
 * 交互语义（转译重点）：
 *  • 键盘：ArrowUp/Down ±1 step，PageUp/Down ±10 step，Home/End 跳到 min/max
 *  • 按住连发：pointerdown 后先等 400ms，再以递减间隔连续步进（越按越快）
 *  • 横向拖拽（scrub）：在输入区按下并左右拖动即可改值，1 步 ≈ 8px
 *  • 数值格式化：失焦后显示千分位；聚焦时显示可编辑的原始数字
 *  • precision：四舍五入到位数，避免 0.1 + 0.2 的浮点脏值
 */

interface NumberFieldContextValue {
  value: Readonly<Ref<number | null>>
  text: Readonly<Ref<string>>
  min: Readonly<Ref<number | undefined>>
  max: Readonly<Ref<number | undefined>>
  step: Readonly<Ref<number>>
  disabled: Readonly<Ref<boolean>>
  readonly: Readonly<Ref<boolean>>
  inputId: string
  inputRef: Ref<HTMLInputElement | null>
  stepBy: (delta: number) => void
  handleInput: (event: Event) => void
  handleFocus: () => void
  handleBlur: () => void
  handleKeydown: (event: KeyboardEvent) => void
  startScrub: (event: PointerEvent) => void
}

const NumberFieldCtx = createContext<NumberFieldContextValue>('NumberField')

const Root = defineComponent({
  name: 'UINumberFieldRoot',
  inheritAttrs: false,
  props: {
    /** 受控值；null 表示空 */
    value: { type: Number as PropType<number | null>, default: undefined },
    defaultValue: { type: Number as PropType<number | null>, default: null },
    onValueChange: {
      type: Function as PropType<(value: number | null) => void>,
      default: undefined,
    },
    min: { type: Number, default: undefined },
    max: { type: Number, default: undefined },
    step: { type: Number, default: 1 },
    precision: { type: Number, default: undefined },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
  },
  emits: {
    'update:value': (_value: number | null) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const [value, setValueState] = useControllableState<number | null>({
      prop: () => props.value,
      defaultProp: props.defaultValue ?? null,
    })

    const text = ref('')
    const editing = ref(false)
    const inputRef = ref<HTMLInputElement | null>(null)
    const rootRef = ref<HTMLElement | null>(null)
    const inputId = useId()

    const min = computed(() => props.min)
    const max = computed(() => props.max)
    const step = computed(() => props.step || 1)
    const precision = computed(() => props.precision)
    const disabled = computed(() => props.disabled)
    const readonly = computed(() => props.readonly)

    function round(n: number): number {
      const p = precision.value
      if (p === undefined) return Number(n.toPrecision(12))
      const factor = 10 ** p
      return Math.round(n * factor) / factor
    }

    function clamp(n: number): number {
      let next = n
      if (min.value !== undefined && next < min.value) next = min.value
      if (max.value !== undefined && next > max.value) next = max.value
      return round(next)
    }

    function format(n: number | null): string {
      if (n === null) return ''
      const p = precision.value
      const fixed = p !== undefined ? n.toFixed(p) : String(n)
      const negative = fixed.startsWith('-')
      const body = negative ? fixed.slice(1) : fixed
      const [intPart, decPart] = body.split('.')
      const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      return `${negative ? '-' : ''}${grouped}${decPart !== undefined ? `.${decPart}` : ''}`
    }

    function parse(raw: string): number | null {
      const cleaned = raw.replace(/,/g, '').trim()
      if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') return null
      const parsed = Number(cleaned)
      return Number.isFinite(parsed) ? parsed : null
    }

    /** syncText=false 时保留用户正在输入的原始串（不重新格式化，避免光标跳） */
    function applyValue(next: number | null, syncText = true): void {
      const normalized = next === null ? null : round(next)
      if (!Object.is(normalized, value.value)) {
        setValueState(normalized)
        props.onValueChange?.(normalized)
        emit('update:value', normalized)
      }
      if (syncText) {
        editing.value = false
        text.value = format(normalized)
      }
    }

    watch(
      value,
      (next) => {
        if (!editing.value) text.value = format(next)
      },
      { immediate: true },
    )

    function stepBy(delta: number): void {
      if (disabled.value || readonly.value) return
      const current = value.value ?? min.value ?? 0
      applyValue(clamp(current + delta))
    }

    function handleInput(event: Event): void {
      const el = event.target as HTMLInputElement
      const cleaned = el.value.replace(/[^\d.,-]/g, '')
      if (cleaned !== el.value) el.value = cleaned
      editing.value = true
      text.value = cleaned
      const next = parse(cleaned)
      if (next !== null) applyValue(next, false)
      else if (cleaned === '') applyValue(null, false)
    }

    function handleFocus(): void {
      editing.value = true
      // 编辑时去掉千分位，免得退格要先删逗号
      if (value.value !== null) text.value = String(value.value)
    }

    function handleBlur(): void {
      editing.value = false
      const parsed = parse(text.value)
      const next = parsed === null ? null : clamp(parsed)
      applyValue(next, false)
      text.value = format(value.value)
    }

    function handleKeydown(event: KeyboardEvent): void {
      if (disabled.value || readonly.value) return
      const base = value.value ?? 0
      const bigStep = step.value * 10

      switch (event.key) {
        case 'ArrowUp':
          event.preventDefault()
          applyValue(clamp(base + step.value))
          break
        case 'ArrowDown':
          event.preventDefault()
          applyValue(clamp(base - step.value))
          break
        case 'PageUp':
          event.preventDefault()
          applyValue(clamp(base + bigStep))
          break
        case 'PageDown':
          event.preventDefault()
          applyValue(clamp(base - bigStep))
          break
        case 'Home':
          if (min.value === undefined) return
          event.preventDefault()
          applyValue(clamp(min.value))
          break
        case 'End':
          if (max.value === undefined) return
          event.preventDefault()
          applyValue(clamp(max.value))
          break
        case 'Enter':
          event.preventDefault()
          inputRef.value?.blur()
          break
        default:
          break
      }
    }

    /** 横向拖拽改值：按下后左右移动，超过 4px 才进入 scrub 态 */
    function startScrub(event: PointerEvent): void {
      if (disabled.value || readonly.value) return
      const target = event.target as HTMLElement | null
      if (target?.closest('button')) return
      const root = rootRef.value
      if (!root) return

      const startX = event.clientX
      const startValue = value.value ?? min.value ?? 0
      const unit = step.value * (event.shiftKey ? 10 : 1)
      let active = false

      const move = (moveEvent: PointerEvent): void => {
        const dx = moveEvent.clientX - startX
        if (!active) {
          if (Math.abs(dx) < 4) return
          active = true
          root.setAttribute('data-scrubbing', '')
          window.getSelection()?.removeAllRanges()
        }
        moveEvent.preventDefault()
        applyValue(clamp(startValue + Math.round(dx / 8) * unit))
      }

      const finish = (): void => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', finish)
        window.removeEventListener('pointercancel', finish)
        if (!active) return
        root.removeAttribute('data-scrubbing')
        text.value = format(value.value)
      }

      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', finish)
      window.addEventListener('pointercancel', finish)
    }

    NumberFieldCtx.provide({
      value,
      text,
      min,
      max,
      step,
      disabled,
      readonly,
      inputId,
      inputRef,
      stepBy,
      handleInput,
      handleFocus,
      handleBlur,
      handleKeydown,
      startScrub,
    })

    return () => {
      const userPointerDown = attrs.onPointerdown as unknown
      return (
        <div
          {...attrs}
          ref={rootRef}
          role="group"
          class={cx(s.root, disabled.value && s.disabled, readonly.value && s.readonly, attrs.class as string)}
          data-disabled={dataAttr(disabled.value)}
          data-readonly={dataAttr(readonly.value)}
          onPointerdown={(event: PointerEvent) => {
            startScrub(event)
            // attrs 里的用户监听被显式 handler 覆盖了，这里手动补回去
            if (Array.isArray(userPointerDown)) {
              for (const handler of userPointerDown) {
                if (typeof handler === 'function') handler(event)
              }
            } else if (typeof userPointerDown === 'function') {
              userPointerDown(event)
            }
          }}
        >
          {slots.default?.()}
        </div>
      )
    }
  },
})

/** 按住连发：400ms 延迟后开始，间隔从 140ms 递减到 32ms */
function bindPressRepeat(ctx: NumberFieldContextValue, direction: 1 | -1): {
  start: (event: PointerEvent) => void
  cleanup: () => void
} {
  let delayTimer: number | undefined
  let repeatTimer: number | undefined
  let speed = 0

  function clearTimers(): void {
    if (delayTimer !== undefined) window.clearTimeout(delayTimer)
    if (repeatTimer !== undefined) window.clearTimeout(repeatTimer)
    delayTimer = undefined
    repeatTimer = undefined
    speed = 0
  }

  function repeat(): void {
    ctx.stepBy(direction * ctx.step.value)
    speed += 1
    repeatTimer = window.setTimeout(repeat, Math.max(32, 140 - speed * 14))
  }

  function stopRepeat(): void {
    clearTimers()
    window.removeEventListener('pointerup', stopRepeat)
    window.removeEventListener('pointercancel', stopRepeat)
  }

  function start(event: PointerEvent): void {
    if (ctx.disabled.value || ctx.readonly.value) return
    // 阻止按钮抢焦点 / 触发文本选择；键盘激活走 onClick（detail === 0）
    event.preventDefault()
    ctx.stepBy(direction * ctx.step.value)
    delayTimer = window.setTimeout(repeat, 400)
    window.addEventListener('pointerup', stopRepeat)
    window.addEventListener('pointercancel', stopRepeat)
  }

  return {
    start,
    cleanup: () => {
      clearTimers()
      window.removeEventListener('pointerup', stopRepeat)
      window.removeEventListener('pointercancel', stopRepeat)
    },
  }
}

const Decrement = defineComponent({
  name: 'UINumberFieldDecrement',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = NumberFieldCtx.inject()
    const repeat = bindPressRepeat(ctx, -1)
    onBeforeUnmount(repeat.cleanup)

    return () => (
      <button
        {...attrs}
        type="button"
        class={cx(s.stepper, attrs.class as string)}
        aria-label="减少"
        aria-controls={ctx.inputId}
        disabled={ctx.disabled.value || ctx.readonly.value}
        onPointerdown={repeat.start}
        onClick={(event: MouseEvent) => {
          if (event.detail === 0) ctx.stepBy(-ctx.step.value)
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M5 12h14" stroke-linecap="round" />
        </svg>
      </button>
    )
  },
})

const Increment = defineComponent({
  name: 'UINumberFieldIncrement',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = NumberFieldCtx.inject()
    const repeat = bindPressRepeat(ctx, 1)
    onBeforeUnmount(repeat.cleanup)

    return () => (
      <button
        {...attrs}
        type="button"
        class={cx(s.stepper, attrs.class as string)}
        aria-label="增加"
        aria-controls={ctx.inputId}
        disabled={ctx.disabled.value || ctx.readonly.value}
        onPointerdown={repeat.start}
        onClick={(event: MouseEvent) => {
          if (event.detail === 0) ctx.stepBy(ctx.step.value)
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke-linecap="round" />
        </svg>
      </button>
    )
  },
})

const FieldInput = defineComponent({
  name: 'UINumberFieldInput',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const ctx = NumberFieldCtx.inject()

    return () => (
      <input
        {...attrs}
        ref={(el: unknown) => {
          ctx.inputRef.value = el as HTMLInputElement | null
        }}
        id={(attrs.id as string) ?? ctx.inputId}
        role="spinbutton"
        inputmode="decimal"
        autocomplete="off"
        class={cx(s.input, attrs.class as string)}
        value={ctx.text.value}
        disabled={ctx.disabled.value}
        readonly={ctx.readonly.value}
        aria-valuenow={ctx.value.value ?? undefined}
        aria-valuemin={ctx.min.value}
        aria-valuemax={ctx.max.value}
        aria-valuetext={ctx.value.value === null ? undefined : String(ctx.value.value)}
        data-disabled={dataAttr(ctx.disabled.value)}
        onInput={ctx.handleInput}
        onFocus={ctx.handleFocus}
        onBlur={ctx.handleBlur}
        onKeydown={ctx.handleKeydown}
      />
    )
  },
})

export const NumberField = {
  Root,
  Decrement,
  Input: FieldInput,
  Increment,
} as const

export const NumberFieldRoot = Root
export const NumberFieldDecrement = Decrement
export const NumberFieldInput = FieldInput
export const NumberFieldIncrement = Increment

export const useNumberFieldContext = (): NumberFieldContextValue => NumberFieldCtx.inject()
