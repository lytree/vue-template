import { computed, defineComponent, type PropType, type Ref } from 'vue'
import { createContext, cx, dataAttr } from '../core'
import s from './Fieldset.module.scss'

/**
 * Fieldset —— 转译自 Base UI `Fieldset`。
 *
 * 关键点：Root 渲染的是原生 `<fieldset disabled>`，所以浏览器会替我们把
 * 内部所有原生控件（input / button / select / textarea）一并禁用 ——
 * 这是「继承禁用」最可靠的做法，不需要逐层传 prop。
 * 同时通过 context 暴露 disabled，让 Field 之类的复合控件也能拿到状态。
 */

export interface FieldsetContextValue {
  disabled: Readonly<Ref<boolean>>
}

export const FieldsetCtx = createContext<FieldsetContextValue>('Fieldset')

const Root = defineComponent({
  name: 'UIFieldsetRoot',
  inheritAttrs: false,
  props: {
    disabled: { type: Boolean, default: false },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'fieldset' },
  },
  setup(props, { slots, attrs }) {
    FieldsetCtx.provide({ disabled: computed(() => props.disabled) })

    return () => {
      const Comp = props.as as any
      const isNative = props.as === 'fieldset'

      return (
        <Comp
          {...attrs}
          disabled={isNative ? props.disabled : undefined}
          aria-disabled={!isNative && props.disabled ? true : undefined}
          class={cx(s.root, attrs.class as string)}
          data-disabled={dataAttr(props.disabled)}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Legend = defineComponent({
  name: 'UIFieldsetLegend',
  inheritAttrs: false,
  props: {
    as: { type: String, default: 'legend' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const Comp = props.as as any
      return (
        <Comp {...attrs} class={cx(s.legend, attrs.class as string)}>
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

/** 声明式组合：`<Fieldset.Root><Fieldset.Legend>…` */
export const Fieldset = {
  Root,
  Legend,
} as const

export const FieldsetRoot = Root
export const FieldsetLegend = Legend

export const useFieldsetContext = (): FieldsetContextValue => FieldsetCtx.inject()
