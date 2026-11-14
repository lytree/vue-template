import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  type PropType,
  type Ref,
} from 'vue'
import { createContext, cx, dataAttr, useControllableState } from '../core'
import type { Orientation } from '../core/types'
import s from './RadioGroup.module.scss'

/**
 * RadioGroup —— 转译自 Base UI `Radio Group`。
 *
 * 交互要点：
 *  • 键盘方向键在组内**循环**移动，并同步选中（ARIA radiogroup 的标准行为）
 *  • Home / End 跳到首尾
 *  • roving tabindex：全组只有一个 `tabindex=0`（当前选中项；
 *    没有选中时为第一个可用项），Tab 只会在组上停一次
 *  • disabled 的项在方向键遍历时被跳过
 *
 * 同文件导出 `Radio`（圆点样式）与 `RadioButton`（按钮样式）。
 */

export type RadioValue = string | number

export interface RadioItemRecord {
  readonly value: RadioValue
  readonly el: HTMLElement | null
  disabled: () => boolean
}

interface RadioGroupContextValue {
  value: Readonly<Ref<RadioValue | undefined>>
  setValue: (next: RadioValue, event?: Event) => void
  disabled: Readonly<Ref<boolean>>
  required: Readonly<Ref<boolean>>
  tabValue: Readonly<Ref<RadioValue | undefined>>
  items: Ref<RadioItemRecord[]>
  register: (item: RadioItemRecord) => void
  unregister: (item: RadioItemRecord) => void
}

const RadioGroupCtx = createContext<RadioGroupContextValue>('RadioGroup')

export const RadioGroup = defineComponent({
  name: 'UIRadioGroup',
  inheritAttrs: false,
  props: {
    value: { type: [String, Number] as PropType<RadioValue>, default: undefined },
    defaultValue: { type: [String, Number] as PropType<RadioValue>, default: undefined },
    disabled: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    orientation: { type: String as PropType<Orientation>, default: 'horizontal' },
    onValueChange: {
      type: Function as PropType<(value: RadioValue, event?: Event) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:value': (_value: RadioValue) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const [value, setValueState] = useControllableState<RadioValue | undefined>({
      prop: () => props.value,
      defaultProp: props.defaultValue,
    })

    const groupRef = ref<HTMLElement | null>(null)
    const items = ref<RadioItemRecord[]>([])

    function register(item: RadioItemRecord): void {
      if (!items.value.includes(item)) items.value.push(item)
    }

    function unregister(item: RadioItemRecord): void {
      const index = items.value.indexOf(item)
      if (index >= 0) items.value.splice(index, 1)
    }

    const enabledItems = computed(() => items.value.filter((item) => !item.disabled()))

    // roving tabindex 的目标：优先当前选中项，否则第一个可用项
    const tabValue = computed<RadioValue | undefined>(() => {
      const current = value.value
      if (current !== undefined && enabledItems.value.some((item) => item.value === current)) {
        return current
      }
      return enabledItems.value[0]?.value
    })

    function setValue(next: RadioValue, event?: Event): void {
      if (props.disabled) return
      setValueState(next)
      props.onValueChange?.(next, event)
      emit('update:value', next)
    }

    /** 方向键移动：以真实 DOM 顺序为准，避免注册顺序与渲染顺序不一致 */
    function moveFocus(delta: 1 | -1 | 'first' | 'last', event: KeyboardEvent): void {
      const root = groupRef.value
      if (!root) return
      const els = Array.from(
        root.querySelectorAll<HTMLElement>('[role="radio"]:not([data-disabled])'),
      )
      if (!els.length) return

      event.preventDefault()

      const active = document.activeElement as HTMLElement | null
      const currentIndex = active ? els.indexOf(active) : -1

      let nextIndex: number
      if (delta === 'first') nextIndex = 0
      else if (delta === 'last') nextIndex = els.length - 1
      else if (currentIndex < 0) nextIndex = 0
      else nextIndex = (currentIndex + delta + els.length) % els.length

      const next = els[nextIndex]
      if (!next) return
      next.focus({ preventScroll: true })
      // 选择跟随焦点（原生 radio 的语义）
      next.click()
    }

    function onKeydown(event: KeyboardEvent): void {
      if (props.disabled) return
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          moveFocus(1, event)
          break
        case 'ArrowLeft':
        case 'ArrowUp':
          moveFocus(-1, event)
          break
        case 'Home':
          moveFocus('first', event)
          break
        case 'End':
          moveFocus('last', event)
          break
        default:
          break
      }
    }

    RadioGroupCtx.provide({
      value,
      setValue,
      disabled: computed(() => props.disabled),
      required: computed(() => props.required),
      tabValue,
      items,
      register,
      unregister,
    })

    return () => (
      <div
        {...attrs}
        ref={groupRef}
        role="radiogroup"
        aria-required={props.required || undefined}
        aria-disabled={props.disabled || undefined}
        aria-orientation={props.orientation}
        data-disabled={dataAttr(props.disabled)}
        class={cx(
          s.group,
          s[props.orientation],
          props.disabled && s.disabled,
          attrs.class as string,
        )}
        onKeydown={onKeydown}
      >
        {slots.default?.()}
      </div>
    )
  },
})

/** 两种外观共用同一套状态 / 注册逻辑，只是 class 不同 */
function createRadio(name: string, variant: 'default' | 'button') {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      value: { type: [String, Number] as PropType<RadioValue>, default: undefined },
      disabled: { type: Boolean, default: false },
      /** 脱离 RadioGroup 单独使用时的受控值 */
      checked: { type: Boolean, default: undefined },
      onCheckedChange: {
        type: Function as PropType<(checked: boolean, event?: Event) => void>,
        default: undefined,
      },
    },
    emits: {
      'update:checked': (_checked: boolean) => true,
    },
    setup(props, { slots, attrs, emit }) {
      const group = RadioGroupCtx.tryInject()

      const [selfChecked, setSelfChecked] = useControllableState<boolean>({
        prop: () => props.checked,
        defaultProp: false,
      })

      const isChecked = computed(() =>
        group ? group.value.value === props.value : selfChecked.value,
      )

      const isDisabled = computed(() => props.disabled || Boolean(group?.disabled.value))

      const tabIndex = computed(() => {
        if (isDisabled.value) return -1
        if (!group) return 0
        return group.tabValue.value === props.value ? 0 : -1
      })

      const el = ref<HTMLElement | null>(null)

      const record: RadioItemRecord = {
        get value() {
          return props.value as RadioValue
        },
        get el() {
          return el.value
        },
        disabled: () => isDisabled.value,
      }

      onMounted(() => {
        if (group && props.value !== undefined) group.register(record)
      })

      onBeforeUnmount(() => {
        group?.unregister(record)
      })

      function activate(event: Event): void {
        if (isDisabled.value) return

        if (group) {
          if (props.value !== undefined && group.value.value !== props.value) {
            group.setValue(props.value, event)
          }
          return
        }

        setSelfChecked(true)
        props.onCheckedChange?.(true, event)
        emit('update:checked', true)
      }

      return () => (
        <button
          {...attrs}
          ref={el}
          type="button"
          role="radio"
          aria-checked={isChecked.value}
          aria-disabled={isDisabled.value || undefined}
          tabindex={tabIndex.value}
          disabled={isDisabled.value}
          data-checked={dataAttr(isChecked.value)}
          data-disabled={dataAttr(isDisabled.value)}
          class={cx(
            variant === 'button' ? s.radioButton : s.radio,
            variant === 'button' && isChecked.value && s.radioButtonChecked,
            variant === 'default' && isChecked.value && s.radioChecked,
            attrs.class as string,
          )}
          onClick={activate}
        >
          {variant === 'default' ? <span class={s.indicator} aria-hidden="true" /> : null}
          {slots.default ? <span class={s.label}>{slots.default()}</span> : null}
        </button>
      )
    },
  })
}

export const Radio = createRadio('UIRadio', 'default')
export const RadioButton = createRadio('UIRadioButton', 'button')
