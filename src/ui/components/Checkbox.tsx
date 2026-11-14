import { computed, defineComponent, type PropType, type Ref } from 'vue'
import { createContext, cx, dataAttr, useControllableState } from '../core'
import type { Size } from '../core/types'
import s from './Checkbox.module.scss'

/**
 * Checkbox —— 转译自 Base UI `Checkbox`。
 *
 * 用真实 `<button role="checkbox">` 承载交互：
 *  • `aria-checked` 支持三态（true / false / "mixed"）
 *  • 半选时点击直接变成全选（与浏览器原生行为一致）
 *  • 外层 `<label>` 让点击文字也能切换，且不需要额外 JS
 *  • `indeterminate` 只是视觉 + aria 状态，不参与值计算
 *
 * 放进 `CheckboxGroup` 后，勾选状态由组的 value 数组派生，
 * 此时组件自身的 checked 不再生效（保持单一数据源）。
 */

export type CheckboxValue = string | number

export interface CheckboxGroupContextValue {
  value: Readonly<Ref<CheckboxValue[]>>
  setValue: (next: CheckboxValue[], event?: Event) => void
  toggle: (item: CheckboxValue, event?: Event) => void
  disabled: Readonly<Ref<boolean>>
  allValues: Readonly<Ref<CheckboxValue[]>>
  /** 全选：allValues 全部命中 */
  allChecked: Readonly<Ref<boolean>>
  /** 半选：命中一部分 */
  someChecked: Readonly<Ref<boolean>>
}

export const CheckboxGroupCtx = createContext<CheckboxGroupContextValue>('CheckboxGroup')

/** 读取组的派生状态（全选 / 半选 / 当前值），用于自定义「全选」控件 */
export const useCheckboxGroupContext = (): CheckboxGroupContextValue => CheckboxGroupCtx.inject()

export const Checkbox = defineComponent({
  name: 'UICheckbox',
  inheritAttrs: false,
  props: {
    /** 受控值；不传则为非受控 */
    checked: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    /** 半选态：aria-checked="mixed" */
    indeterminate: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    /** 在 CheckboxGroup 中的取值 */
    value: { type: [String, Number] as PropType<CheckboxValue>, default: undefined },
    /** 提交到表单的字段名（渲染一个视觉隐藏的原生 input） */
    name: { type: String, default: undefined },
    size: { type: String as PropType<Size>, default: 'md' },
    onCheckedChange: {
      type: Function as PropType<(checked: boolean, event?: Event) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:checked': (_checked: boolean) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const group = CheckboxGroupCtx.tryInject()

    const [selfChecked, setSelfChecked] = useControllableState<boolean>({
      prop: () => props.checked,
      defaultProp: props.defaultChecked,
    })

    const isInGroup = computed(() => group !== null && props.value !== undefined)

    const isChecked = computed(() => {
      if (isInGroup.value) return group!.value.value.includes(props.value!)
      return selfChecked.value
    })

    const isDisabled = computed(() => props.disabled || Boolean(group?.disabled.value))

    // 全选时不再显示半选；否则按 indeterminate 展示
    const isMixed = computed(() => props.indeterminate && !isChecked.value)

    function toggle(event: Event): void {
      if (isDisabled.value) return

      if (isInGroup.value) {
        group!.toggle(props.value!, event)
        return
      }

      const next = !isChecked.value
      setSelfChecked(next)
      props.onCheckedChange?.(next, event)
      emit('update:checked', next)
    }

    return () => (
      <label
        {...attrs}
        class={cx(
          s.root,
          props.size === 'sm' && s.sizeSm,
          props.size === 'lg' && s.sizeLg,
          isDisabled.value && s.disabled,
          attrs.class as string,
        )}
        data-checked={dataAttr(isChecked.value)}
        data-indeterminate={dataAttr(isMixed.value)}
        data-disabled={dataAttr(isDisabled.value)}
      >
        <button
          type="button"
          role="checkbox"
          class={s.box}
          aria-checked={isMixed.value ? 'mixed' : isChecked.value}
          aria-required={props.required || undefined}
          aria-disabled={isDisabled.value || undefined}
          disabled={isDisabled.value}
          onClick={toggle}
        >
          {isMixed.value ? (
            <span class={s.dash} aria-hidden="true" />
          ) : isChecked.value ? (
            <svg class={s.check} viewBox="0 0 12 10" aria-hidden="true">
              <path d="M1 5.2 4.4 8.6 11 1.4" fill="none" stroke="currentColor" />
            </svg>
          ) : null}
        </button>
        {props.name ? (
          <input
            type="checkbox"
            class={s.native}
            name={props.name}
            value={props.value}
            checked={isChecked.value}
            tabindex={-1}
            aria-hidden="true"
            onChange={() => undefined}
          />
        ) : null}
        {slots.default ? <span class={s.label}>{slots.default()}</span> : null}
      </label>
    )
  },
})
