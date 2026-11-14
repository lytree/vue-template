import { computed, defineComponent, type PropType, type Ref } from 'vue'
import { createContext, cx, dataAttr, useControllableState } from '../core'
import type { Size } from '../core/types'
import s from './Toggle.module.scss'

export type ToggleValue = string | number
export type ToggleVariant = 'default' | 'outline'

export interface ToggleItemRecord {
  readonly value: ToggleValue
  disabled: () => boolean
}

interface ToggleGroupContextValue {
  value: Readonly<Ref<ToggleValue | ToggleValue[] | undefined>>
  isPressed: (value: ToggleValue) => boolean
  toggleValue: (value: ToggleValue, event?: Event) => void
  disabled: Readonly<Ref<boolean>>
  /** roving tabindex 的落点 */
  tabValue: Readonly<Ref<ToggleValue | undefined>>
  variant: Readonly<Ref<ToggleVariant>>
  size: Readonly<Ref<Size>>
  items: Ref<ToggleItemRecord[]>
  register: (item: ToggleItemRecord) => void
  unregister: (item: ToggleItemRecord) => void
}

/**
 * Toggle 与 ToggleGroup 共享的上下文。
 * Toggle 用 `tryInject` 读取：独立使用时不存在上下文，退化为普通两态按钮。
 */
export const ToggleGroupCtx = createContext<ToggleGroupContextValue>('ToggleGroup')

/**
 * Toggle —— 转译自 Base UI `Toggle`。
 *
 * • 语义：原生 button + `aria-pressed`，空格 / 回车由浏览器原生 click 提供
 * • 受控 / 非受控：`pressed` / `defaultPressed` / `onPressedChange`
 * • 放在 ToggleGroup 内且带 `value` 时，状态改由 group 托管
 */
export const Toggle = defineComponent({
  name: 'UIToggle',
  inheritAttrs: false,
  props: {
    pressed: { type: Boolean, default: undefined },
    defaultPressed: { type: Boolean, default: false },
    /** 仅用于 ToggleGroup 内部的身份标识 */
    value: { type: [String, Number] as PropType<ToggleValue>, default: undefined },
    disabled: { type: Boolean, default: false },
    variant: { type: String as PropType<ToggleVariant>, default: 'default' },
    size: { type: String as PropType<Size>, default: 'md' },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
    onPressedChange: {
      type: Function as PropType<(pressed: boolean, event?: Event) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:pressed': (_pressed: boolean) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const group = ToggleGroupCtx.tryInject()

    // 只有「在 group 内 + 有 value」才交给 group 托管
    const isGroupItem = computed(() => Boolean(group) && props.value !== undefined)

    const [selfPressed, setSelfPressed] = useControllableState<boolean>({
      prop: () => (isGroupItem.value ? undefined : props.pressed),
      defaultProp: props.defaultPressed,
    })

    const pressed = computed(() =>
      isGroupItem.value ? group!.isPressed(props.value as ToggleValue) : selfPressed.value,
    )

    const isDisabled = computed(
      () => props.disabled || Boolean(group?.disabled.value),
    )

    const tabIndex = computed(() => {
      if (!isGroupItem.value) return undefined
      if (isDisabled.value) return -1
      return group!.tabValue.value === props.value ? 0 : -1
    })

    function toggle(event: Event): void {
      if (isDisabled.value) return
      const next = !pressed.value

      if (isGroupItem.value) {
        group!.toggleValue(props.value as ToggleValue, event)
        props.onPressedChange?.(next, event)
        emit('update:pressed', next)
        return
      }

      setSelfPressed(next)
      props.onPressedChange?.(next, event)
      emit('update:pressed', next)
    }

    return () => {
      const Comp = props.as as any
      const isButton = props.as === 'button'
      const userKeydown = attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined

      return (
        <Comp
          {...attrs}
          type={isButton ? 'button' : undefined}
          role={isButton ? undefined : 'button'}
          aria-pressed={pressed.value}
          aria-disabled={isDisabled.value || undefined}
          disabled={isButton ? isDisabled.value : undefined}
          {...(isGroupItem.value ? { tabindex: tabIndex.value } : {})}
          data-pressed={dataAttr(pressed.value)}
          data-disabled={dataAttr(isDisabled.value)}
          data-toggle-item={dataAttr(isGroupItem.value)}
          data-variant={props.variant}
          class={cx(
            s.toggle,
            props.variant === 'outline' ? s.variantOutline : s.variantDefault,
            props.size === 'sm' && s.sizeSm,
            props.size === 'lg' && s.sizeLg,
            attrs.class as string,
          )}
          onClick={(event: MouseEvent) => {
            const userClick = attrs.onClick as ((event: MouseEvent) => void) | undefined
            userClick?.(event)
            toggle(event)
          }}
          onKeydown={(event: KeyboardEvent) => {
            userKeydown?.(event)
            if (isButton) return
            if (event.key !== ' ' && event.key !== 'Enter') return
            event.preventDefault()
            toggle(event)
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})
