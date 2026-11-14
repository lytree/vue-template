import { computed, defineComponent, type PropType } from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import type { Size } from '../core/types'
import s from './Switch.module.scss'

/**
 * Switch —— 转译自 Base UI `Switch`。
 *
 * 用原生 `<button role="switch" aria-checked>`：
 *  • 空格 / 回车切换由浏览器原生 click 语义提供，无需手写 keydown
 *  • loading 时禁止交互（aria-busy 给读屏提示）
 *  • 视觉为 AntD 开关：轨道 + 滑块，尺寸 sm / md / lg
 */
export const Switch = defineComponent({
  name: 'UISwitch',
  inheritAttrs: false,
  props: {
    checked: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    size: { type: String as PropType<Size>, default: 'md' },
    name: { type: String, default: undefined },
    value: { type: [String, Number] as PropType<string | number>, default: undefined },
    /** 无可见文案时给读屏用的名称 */
    ariaLabel: { type: String, default: undefined },
    onCheckedChange: {
      type: Function as PropType<(checked: boolean, event?: Event) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:checked': (_checked: boolean) => true,
  },
  setup(props, { attrs, emit }) {
    const [checked, setChecked] = useControllableState<boolean>({
      prop: () => props.checked,
      defaultProp: props.defaultChecked,
    })

    const isDisabled = computed(() => props.disabled || props.loading)

    function toggle(event: Event): void {
      if (isDisabled.value) return
      const next = !checked.value
      setChecked(next)
      props.onCheckedChange?.(next, event)
      emit('update:checked', next)
    }

    return () => (
      <>
        <button
          {...attrs}
          type="button"
          role="switch"
          aria-checked={checked.value}
          aria-label={props.ariaLabel}
          aria-busy={props.loading || undefined}
          aria-disabled={isDisabled.value || undefined}
          disabled={isDisabled.value}
          data-checked={dataAttr(checked.value)}
          data-disabled={dataAttr(props.disabled)}
          data-loading={dataAttr(props.loading)}
          class={cx(
            s.root,
            props.size === 'sm' && s.sizeSm,
            props.size === 'lg' && s.sizeLg,
            checked.value && s.checked,
            isDisabled.value && s.disabled,
            props.loading && s.loading,
            attrs.class as string,
          )}
          onClick={toggle}
        >
          <span class={s.track} aria-hidden="true">
            <span class={s.thumb}>{props.loading ? <span class={s.spinner} /> : null}</span>
          </span>
        </button>
        {props.name ? (
          <input
            type="checkbox"
            class={s.native}
            name={props.name}
            value={props.value}
            checked={checked.value}
            tabindex={-1}
            aria-hidden="true"
            onChange={() => undefined}
          />
        ) : null}
      </>
    )
  },
})
