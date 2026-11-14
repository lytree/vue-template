import { computed, defineComponent, type PropType } from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import type { Orientation, Size } from '../core/types'
import { CheckboxGroupCtx, type CheckboxValue } from './Checkbox'
import s from './CheckboxGroup.module.scss'
import cs from './Checkbox.module.scss'

/**
 * CheckboxGroup —— 转译自 Base UI `Checkbox Group`。
 *
 * 组只持有 value 数组，单个 Checkbox 通过 inject 拿到组状态：
 *  • 勾选状态 = value.includes(item)，不存在第二份副本
 *  • disabled 从组透传到每一项
 *  • `allValues` 用于派生「全选 / 半选」，业务侧可据此放一个
 *    `<Checkbox indeterminate={someChecked} checked={allChecked} />` 当全选框
 *
 * 同时导出 AntD 风格的 `CheckboxButton`（按钮样式的复选项）。
 */
export const CheckboxGroup = defineComponent({
  name: 'UICheckboxGroup',
  inheritAttrs: false,
  props: {
    value: { type: Array as PropType<CheckboxValue[]>, default: undefined },
    defaultValue: { type: Array as PropType<CheckboxValue[]>, default: () => [] },
    /** 组的全集，用于计算全选/半选 */
    allValues: { type: Array as PropType<CheckboxValue[]>, default: undefined },
    disabled: { type: Boolean, default: false },
    orientation: { type: String as PropType<Orientation>, default: 'horizontal' },
    onValueChange: {
      type: Function as PropType<(value: CheckboxValue[], event?: Event) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:value': (_value: CheckboxValue[]) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const [value, setValueState] = useControllableState<CheckboxValue[]>({
      prop: () => props.value,
      defaultProp: props.defaultValue,
    })

    function commit(next: CheckboxValue[], event?: Event): void {
      setValueState(next)
      props.onValueChange?.(next, event)
      emit('update:value', next)
    }

    function setValue(next: CheckboxValue[], event?: Event): void {
      commit(next, event)
    }

    function toggle(item: CheckboxValue, event?: Event): void {
      if (props.disabled) return
      const current = value.value
      const next = current.includes(item) ? current.filter((v) => v !== item) : [...current, item]
      commit(next, event)
    }

    const allValues = computed<CheckboxValue[]>(() => props.allValues ?? [])

    const allChecked = computed(
      () => allValues.value.length > 0 && allValues.value.every((v) => value.value.includes(v)),
    )

    const someChecked = computed(
      () =>
        !allChecked.value &&
        allValues.value.length > 0 &&
        allValues.value.some((v) => value.value.includes(v)),
    )

    CheckboxGroupCtx.provide({
      value,
      setValue,
      toggle,
      disabled: computed(() => props.disabled),
      allValues,
      allChecked,
      someChecked,
    })

    return () => (
      <div
        {...attrs}
        role="group"
        aria-disabled={props.disabled || undefined}
        data-disabled={dataAttr(props.disabled)}
        class={cx(
          s.group,
          s[props.orientation],
          props.disabled && s.disabled,
          attrs.class as string,
        )}
      >
        {slots.default?.()}
      </div>
    )
  },
})

/**
 * CheckboxButton —— 按钮样式的复选框（AntD `Checkbox.Button`）。
 * 放进组里时共享组的 value；单独使用时退化为受控/非受控布尔值。
 */
export const CheckboxButton = defineComponent({
  name: 'UICheckboxButton',
  inheritAttrs: false,
  props: {
    value: { type: [String, Number] as PropType<CheckboxValue>, default: undefined },
    checked: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    indeterminate: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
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
      <button
        {...attrs}
        type="button"
        role="checkbox"
        aria-checked={isMixed.value ? 'mixed' : isChecked.value}
        aria-disabled={isDisabled.value || undefined}
        disabled={isDisabled.value}
        data-checked={dataAttr(isChecked.value)}
        data-disabled={dataAttr(isDisabled.value)}
        class={cx(
          s.button,
          props.size === 'sm' && s.buttonSm,
          props.size === 'lg' && s.buttonLg,
          isChecked.value && s.buttonChecked,
          isDisabled.value && s.buttonDisabled,
          attrs.class as string,
        )}
        onClick={toggle}
      >
        {isMixed.value ? <span class={cs.dash} aria-hidden="true" /> : null}
        {slots.default ? <span class={s.buttonLabel}>{slots.default()}</span> : null}
      </button>
    )
  },
})
