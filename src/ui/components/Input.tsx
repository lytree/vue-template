import { computed, defineComponent, ref, type PropType } from 'vue'
import { cx, dataAttr, mergeProps, useControllableState } from '../core'
import type { Size } from '../core/types'
import s from './Input.module.scss'

/**
 * Input —— 转译自 Base UI `Input`。
 *
 * 受控语义：
 *  • `modelValue` + `update:modelValue`（Vue 惯例，等价于 Base UI 的 value/onValueChange）
 *  • 不传 modelValue 时走 defaultValue，内部自己存
 *  • 原生 `onInput` / `onBlur` / `onKeydown` 不声明成 emits，直接经 attrs 落到真实 <input>
 *    （React 的 onChange 在这些场景对应 Vue 的 onInput）
 *
 * 视觉层（AntD 5 补充）：size / tone / clearable / showCount / prefix / suffix / 密码可见性
 */

// CSS Modules 用 camelCaseOnly，多词类名在 JS 侧只能按 camelCase 取
const SIZE_CLASS = { sm: s.sizeSm, md: '', lg: s.sizeLg } as const
const TONE_CLASS = { default: '', error: s.toneError, warning: s.toneWarning } as const

const ClearIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
  </svg>
)

const EyeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" stroke-linecap="round" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

const EyeOffIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" stroke-linecap="round" />
    <circle cx="12" cy="12" r="3" />
    <path d="m4 4 16 16" stroke-linecap="round" />
  </svg>
)

export const Input = defineComponent({
  name: 'UIInput',
  inheritAttrs: false,
  props: {
    modelValue: { type: [String, Number] as PropType<string | number>, default: undefined },
    defaultValue: { type: [String, Number] as PropType<string | number>, default: '' },
    size: { type: String as PropType<Size>, default: 'md' },
    tone: { type: String as PropType<'default' | 'error' | 'warning'>, default: 'default' },
    type: { type: String, default: 'text' },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    clearable: { type: Boolean, default: false },
    /** 字数统计；配合 maxlength 时显示 "n / max" */
    showCount: { type: Boolean, default: false },
    maxlength: { type: Number, default: undefined },
    /** type=password 时是否显示「小眼睛」 */
    visibilityToggle: { type: Boolean, default: true },
  },
  emits: {
    'update:modelValue': (_value: string) => true,
    change: (_value: string) => true,
    clear: () => true,
  },
  setup(props, { slots, emit, attrs }) {
    const [value, setValue] = useControllableState<string>({
      prop: () => (props.modelValue === undefined ? undefined : String(props.modelValue)),
      defaultProp: String(props.defaultValue ?? ''),
    })

    const inputRef = ref<HTMLInputElement | null>(null)
    const revealed = ref(false)

    const isPassword = computed(() => props.type === 'password')
    const inputType = computed(() => (isPassword.value && revealed.value ? 'text' : props.type))
    const interactive = computed(() => !props.disabled && !props.readonly)
    const showClear = computed(() => props.clearable && interactive.value && value.value.length > 0)

    function commit(next: string): void {
      if (next === value.value) return
      setValue(next)
      emit('update:modelValue', next)
    }

    function focusInput(): void {
      inputRef.value?.focus()
    }

    return () => {
      // class / style 给外壳，其余（id / name / placeholder / aria-* / 原生事件）都给 input
      const { class: attrsClass, style: attrsStyle, ...rest } = attrs as Record<string, unknown>
      // mergeProps 会把外部 onInput / onChange 与内部处理合并成数组，不会互相顶掉
      const inputAttrs = mergeProps<Record<string, unknown>>(rest, {
        class: s.input,
        type: inputType.value,
        value: value.value,
        readOnly: props.readonly,
        disabled: props.disabled,
        // error 语义要让读屏也知道；Field 注入的 aria-invalid 优先（mergeProps 不覆盖真值）
        ...(props.tone === 'error' ? { 'aria-invalid': true } : {}),
        ...(props.maxlength !== undefined ? { maxLength: props.maxlength } : {}),
        onInput: (event: Event) => {
          commit((event.target as HTMLInputElement).value)
        },
        onChange: (event: Event) => {
          emit('change', (event.target as HTMLInputElement).value)
        },
      })

      return (
        <span
          class={cx(
            s.root,
            SIZE_CLASS[props.size],
            TONE_CLASS[props.tone],
            props.disabled && s.disabled,
            props.readonly && s.readonly,
            attrsClass as string,
          )}
          style={attrsStyle as string}
          data-disabled={dataAttr(props.disabled)}
          data-readonly={dataAttr(props.readonly)}
          data-tone={props.tone}
        >
          {slots.prefix ? <span class={cx(s.affix, s.prefix)}>{slots.prefix()}</span> : null}

          <input
            {...inputAttrs}
            ref={inputRef}
          />

          {showClear.value ? (
            <button
              type="button"
              class={cx(s.affix, s.iconButton)}
              aria-label="清除"
              tabindex={-1}
              onMousedown={(event: MouseEvent) => event.preventDefault()}
              onClick={() => {
                commit('')
                emit('clear')
                focusInput()
              }}
            >
              <ClearIcon />
            </button>
          ) : null}

          {isPassword.value && props.visibilityToggle && !props.disabled ? (
            <button
              type="button"
              class={cx(s.affix, s.iconButton)}
              aria-label={revealed.value ? '隐藏密码' : '显示密码'}
              aria-pressed={revealed.value}
              tabindex={-1}
              onMousedown={(event: MouseEvent) => event.preventDefault()}
              onClick={() => {
                revealed.value = !revealed.value
                focusInput()
              }}
            >
              {revealed.value ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          ) : null}

          {slots.suffix ? <span class={cx(s.affix, s.suffix)}>{slots.suffix()}</span> : null}

          {props.showCount ? (
            <span class={s.count} aria-hidden="true">
              {value.value.length}
              {props.maxlength !== undefined ? ` / ${props.maxlength}` : ''}
            </span>
          ) : null}
        </span>
      )
    }
  },
})
