import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  type PropType,
} from 'vue'
import { cx, useControllableState } from '../core'
import type { Orientation, Size } from '../core/types'
import {
  Toggle,
  ToggleGroupCtx,
  type ToggleItemRecord,
  type ToggleValue,
  type ToggleVariant,
} from './Toggle'
import s from './ToggleGroup.module.scss'

export type ToggleGroupType = 'single' | 'multiple'
export type ToggleGroupSelection = ToggleValue | ToggleValue[] | undefined

/**
 * ToggleGroup —— 转译自 Base UI `Toggle Group`。
 *
 * • 受控 / 非受控：`value` / `defaultValue` / `onValueChange`
 * • single → 单值（再次按下可取消，得到 undefined）；multiple → 数组
 * • roving tabindex：整组只有一个 tabindex=0（当前按下项，否则第一个可用项）
 * • 方向键移动焦点（不自动按下，与 radio 不同），Home / End 到首尾
 */
export const ToggleGroup = defineComponent({
  name: 'UIToggleGroup',
  inheritAttrs: false,
  props: {
    type: { type: String as PropType<ToggleGroupType>, default: 'single' },
    value: {
      type: [String, Number, Array] as PropType<ToggleGroupSelection>,
      default: undefined,
    },
    defaultValue: {
      type: [String, Number, Array] as PropType<ToggleGroupSelection>,
      default: undefined,
    },
    onValueChange: {
      type: Function as PropType<(value: ToggleGroupSelection, event?: Event) => void>,
      default: undefined,
    },
    disabled: { type: Boolean, default: false },
    orientation: { type: String as PropType<Orientation>, default: 'horizontal' },
    /** 方向键到达端点后是否回到另一端 */
    loop: { type: Boolean, default: true },
    variant: { type: String as PropType<ToggleVariant>, default: 'default' },
    size: { type: String as PropType<Size>, default: 'md' },
  },
  emits: {
    'update:value': (_value: ToggleGroupSelection) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const [value, setValue] = useControllableState<ToggleGroupSelection>({
      prop: () => props.value,
      defaultProp:
        props.defaultValue !== undefined
          ? props.defaultValue
          : props.type === 'multiple'
            ? []
            : undefined,
    })

    const groupRef = ref<HTMLElement | null>(null)
    const items = ref<ToggleItemRecord[]>([])

    function register(item: ToggleItemRecord): void {
      if (!items.value.includes(item)) items.value.push(item)
    }

    function unregister(item: ToggleItemRecord): void {
      const index = items.value.indexOf(item)
      if (index >= 0) items.value.splice(index, 1)
    }

    function isPressed(item: ToggleValue): boolean {
      const current = value.value
      return Array.isArray(current) ? current.includes(item) : current === item
    }

    function toggleValue(item: ToggleValue, event?: Event): void {
      if (props.disabled) return

      const current = value.value
      let next: ToggleGroupSelection

      if (props.type === 'multiple') {
        const list = Array.isArray(current) ? [...current] : []
        const index = list.indexOf(item)
        if (index >= 0) list.splice(index, 1)
        else list.push(item)
        next = list
      } else {
        next = current === item ? undefined : item
      }

      setValue(next)
      props.onValueChange?.(next, event)
      emit('update:value', next)
    }

    const enabledItems = computed(() => items.value.filter((item) => !item.disabled()))

    // 落点：第一个已按下项，否则第一个可用项
    const tabValue = computed<ToggleValue | undefined>(() => {
      const pressed = enabledItems.value.find((item) => isPressed(item.value))
      return pressed?.value ?? enabledItems.value[0]?.value
    })

    /** 方向键只移动焦点，不改变按下状态 */
    function moveFocus(delta: 1 | -1 | 'first' | 'last', event: KeyboardEvent): void {
      const root = groupRef.value
      if (!root) return

      const els = Array.from(
        root.querySelectorAll<HTMLElement>('[data-toggle-item]:not([data-disabled])'),
      )
      if (!els.length) return

      event.preventDefault()

      const active = document.activeElement as HTMLElement | null
      const current = active ? els.indexOf(active) : -1

      let nextIndex: number
      if (delta === 'first') nextIndex = 0
      else if (delta === 'last') nextIndex = els.length - 1
      else if (current < 0) nextIndex = 0
      else if (props.loop) nextIndex = (current + delta + els.length) % els.length
      else nextIndex = Math.min(els.length - 1, Math.max(0, current + delta))

      els[nextIndex]?.focus({ preventScroll: true })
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

    ToggleGroupCtx.provide({
      value,
      isPressed,
      toggleValue,
      disabled: computed(() => props.disabled),
      tabValue,
      variant: computed(() => props.variant),
      size: computed(() => props.size),
      items,
      register,
      unregister,
    })

    return () => (
      <div
        {...attrs}
        ref={groupRef}
        role="group"
        aria-disabled={props.disabled || undefined}
        aria-orientation={props.orientation}
        data-disabled={props.disabled || undefined}
        data-orientation={props.orientation}
        class={cx(
          s.group,
          s[props.orientation],
          attrs.class as string,
        )}
        onKeydown={onKeydown}
      >
        {slots.default?.()}
      </div>
    )
  },
})

/**
 * ToggleGroupItem —— 组内的一项。
 *
 * 状态全部由 group 托管；外观复用 Toggle，只补上 value 注册与 roving tabindex。
 */
export const ToggleGroupItem = defineComponent({
  name: 'UIToggleGroupItem',
  inheritAttrs: false,
  props: {
    value: { type: [String, Number] as PropType<ToggleValue>, default: undefined },
    disabled: { type: Boolean, default: false },
    variant: { type: String as PropType<ToggleVariant>, default: undefined },
    size: { type: String as PropType<Size>, default: undefined },
    onPressedChange: {
      type: Function as PropType<(pressed: boolean, event?: Event) => void>,
      default: undefined,
    },
  },
  setup(props, { slots, attrs }) {
    const group = ToggleGroupCtx.inject()

    const isDisabled = computed(() => props.disabled || group.disabled.value)

    const record: ToggleItemRecord = {
      get value() {
        return props.value as ToggleValue
      },
      disabled: () => isDisabled.value,
    }

    onMounted(() => {
      if (props.value !== undefined) group.register(record)
    })

    onBeforeUnmount(() => {
      group.unregister(record)
    })

    return () => (
      <Toggle
        {...attrs}
        value={props.value}
        disabled={isDisabled.value}
        variant={props.variant ?? group.variant.value}
        size={props.size ?? group.size.value}
        onPressedChange={props.onPressedChange}
      >
        {slots.default?.()}
      </Toggle>
    )
  },
})
