import { defineComponent, ref, watch, type PropType } from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import type { Size } from '../core/types'
import s from './OTPField.module.scss'

/**
 * OTPField —— 转译自 Base UI `OTP Field`。
 *
 * 一格格输入看起来简单，真正麻烦的是「跨格」：
 *  • 输入一个字符后自动前进；最后一个字符输完触发 onComplete
 *  • 退格：当前格有值 → 清空；当前格为空 → 退到上一格并清空
 *  • 左右方向键 / Home / End 在格子之间移动
 *  • 粘贴整段（6 位验证码）时按当前格起点自动分配，长度不够就截断
 *
 * 值始终是一个字符串，`value` / `defaultValue` / `onValueChange` 与 Base UI 一致。
 */

const OTP_LENGTH = 6

const SIZE_CLASS = { sm: s.sizeSm, md: '', lg: s.sizeLg } as const

function padChars(source: string, length: number): string[] {
  const chars = Array.from(source).slice(0, length)
  while (chars.length < length) chars.push('')
  return chars
}

export const OTPField = defineComponent({
  name: 'UIOTPField',
  inheritAttrs: false,
  props: {
    /** 格子数量 */
    length: { type: Number, default: OTP_LENGTH },
    value: { type: String, default: undefined },
    defaultValue: { type: String, default: '' },
    onValueChange: { type: Function as PropType<(value: string) => void>, default: undefined },
    /** 全部填满时回调 */
    onComplete: { type: Function as PropType<(value: string) => void>, default: undefined },
    /** numeric 只收数字，alphanumeric 允许字母（仍会去掉空格） */
    type: { type: String as PropType<'numeric' | 'alphanumeric'>, default: 'numeric' },
    size: { type: String as PropType<Size>, default: 'md' },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
  },
  emits: {
    'update:value': (_value: string) => true,
  },
  setup(props, { attrs, emit }) {
    const [value, setValueState] = useControllableState<string>({
      prop: () => props.value,
      defaultProp: props.defaultValue ?? '',
    })

    const cells = ref<string[]>(padChars(value.value, props.length))
    // 记录最后一次由内部提交的值：受控父级回传同一个字符串时不要把格子重排，
    // 否则中间格清空后（字符串里出现空位）位置会被压缩。
    let lastEmitted = value.value

    // 非响应式数组：只存 DOM 引用，不参与渲染
    const inputs: Array<HTMLInputElement | null> = []

    watch(
      () => props.length,
      (length) => {
        cells.value = padChars(value.value, length)
      },
    )

    watch(value, (next) => {
      if (next === lastEmitted) return
      lastEmitted = next
      cells.value = padChars(next, props.length)
    })

    function sanitize(raw: string): string {
      const text = raw.replace(/\s/g, '')
      return props.type === 'numeric' ? text.replace(/\D/g, '') : text
    }

    function focusCell(index: number): void {
      const target = inputs[Math.max(0, Math.min(index, props.length - 1))]
      target?.focus()
      target?.select()
    }

    function commit(next: string[]): void {
      cells.value = next
      const joined = next.join('')
      if (joined !== value.value) {
        lastEmitted = joined
        setValueState(joined)
        props.onValueChange?.(joined)
        emit('update:value', joined)
      }
      if (next.length === props.length && next.every((char) => char !== '')) {
        props.onComplete?.(joined)
      }
    }

    function handleInput(index: number, event: Event): void {
      const el = event.target as HTMLInputElement
      const raw = sanitize(el.value)
      el.value = ''

      if (raw === '') {
        const next = [...cells.value]
        next[index] = ''
        commit(next)
        return
      }

      const next = [...cells.value]
      let cursor = index
      for (const char of Array.from(raw)) {
        if (cursor >= props.length) break
        next[cursor] = char
        cursor += 1
      }
      commit(next)
      focusCell(cursor)
    }

    function handleKeydown(index: number, event: KeyboardEvent): void {
      switch (event.key) {
        case 'Backspace': {
          event.preventDefault()
          const next = [...cells.value]
          if (next[index]) {
            next[index] = ''
            commit(next)
            return
          }
          if (index > 0) {
            next[index - 1] = ''
            commit(next)
            focusCell(index - 1)
          }
          return
        }
        case 'Delete': {
          event.preventDefault()
          const next = [...cells.value]
          next[index] = ''
          commit(next)
          return
        }
        case 'ArrowLeft':
          event.preventDefault()
          focusCell(index - 1)
          return
        case 'ArrowRight':
          event.preventDefault()
          focusCell(index + 1)
          return
        case 'Home':
          event.preventDefault()
          focusCell(0)
          return
        case 'End':
          event.preventDefault()
          focusCell(props.length - 1)
          return
        default:
          return
      }
    }

    function handlePaste(index: number, event: ClipboardEvent): void {
      const pasted = sanitize(event.clipboardData?.getData('text') ?? '')
      if (!pasted) return
      event.preventDefault()

      const next = [...cells.value]
      let cursor = index
      for (const char of Array.from(pasted)) {
        if (cursor >= props.length) break
        next[cursor] = char
        cursor += 1
      }
      commit(next)
      focusCell(cursor)
    }

    return () => (
      <div
        {...attrs}
        role="group"
        class={cx(s.root, SIZE_CLASS[props.size], attrs.class as string)}
        data-disabled={dataAttr(props.disabled)}
        data-readonly={dataAttr(props.readonly)}
      >
        {Array.from({ length: props.length }, (_, index) => (
          <input
            key={index}
            ref={(el: unknown) => {
              inputs[index] = el as HTMLInputElement | null
            }}
            class={s.cell}
            type="text"
            inputmode={props.type === 'numeric' ? 'numeric' : 'text'}
            autocomplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`验证码第 ${index + 1} 位`}
            value={cells.value[index] ?? ''}
            disabled={props.disabled}
            readonly={props.readonly}
            data-filled={dataAttr(Boolean(cells.value[index]))}
            onInput={(event: Event) => handleInput(index, event)}
            onKeydown={(event: KeyboardEvent) => handleKeydown(index, event)}
            onPaste={(event: ClipboardEvent) => handlePaste(index, event)}
            onFocus={(event: FocusEvent) => (event.target as HTMLInputElement).select()}
          />
        ))}
      </div>
    )
  },
})
