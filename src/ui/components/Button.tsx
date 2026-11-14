import { computed, defineComponent, type PropType } from 'vue'
import { cx, dataAttr } from '../core/utils'
import type { Size, Tone, Variant } from '../core/types'
import s from './Button.module.scss'

/**
 * Button —— 转译自 Base UI `Button`。
 *
 * 保真的部分：
 *  • `disabled` 时默认仍是原生 `disabled`（不可聚焦）
 *  • `focusableWhenDisabled` → 用 `aria-disabled` 代替 `disabled`，
 *    元素仍可聚焦（键盘用户能知道它存在但不可用，这是 a11y 的推荐做法）
 *  • `data-disabled` 状态属性，样式层可统一处理
 *
 * 增补的部分（Base UI 没有视觉层，这些是本项目按 AntD 5 补的）：
 *  variant / tone / size / loading / block / shape
 */
export const Button = defineComponent({
  name: 'UIButton',
  props: {
    variant: { type: String as PropType<Variant>, default: 'outline' },
    tone: { type: String as PropType<Tone>, default: 'neutral' },
    size: { type: String as PropType<Size>, default: 'md' },
    /** 圆角形状 */
    shape: { type: String as PropType<'default' | 'round' | 'circle'>, default: 'default' },
    disabled: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    /** 禁用但仍可聚焦（展示 Tooltip 等场景必需） */
    focusableWhenDisabled: { type: Boolean, default: false },
    block: { type: Boolean, default: false },
    /** 渲染成别的标签或组件，替代 Base UI 的 `render` prop */
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
  },
  emits: {
    click: (_event: MouseEvent) => true,
  },
  setup(props, { slots, emit, attrs }) {
    const isNative = computed(() => props.as === 'button')
    const isDisabled = computed(() => props.disabled || props.loading)

    return () => {
      // 动态标签：string（原生标签）或组件对象。Vue 的 JSX 类型系统
      // 无法同时接受两者，这里收敛成 any 是唯一干净写法。
      const Comp = props.as as any
      const disabledAttr = isNative.value && !props.focusableWhenDisabled ? isDisabled.value : undefined

      return (
        <Comp
          {...attrs}
          type={isNative.value ? props.type : undefined}
          class={cx(
            s.button,
            s[props.variant],
            s[`tone-${props.tone}`],
            s[`size-${props.size}`],
            props.shape !== 'default' && s[`shape-${props.shape}`],
            props.block && s.block,
            props.loading && s.loading,
            attrs.class as string,
          )}
          disabled={disabledAttr}
          aria-disabled={isDisabled.value || undefined}
          aria-busy={props.loading || undefined}
          data-disabled={dataAttr(isDisabled.value)}
          data-loading={dataAttr(props.loading)}
          onClick={(event: MouseEvent) => {
            if (isDisabled.value) {
              event.preventDefault()
              event.stopPropagation()
              return
            }
            emit('click', event)
          }}
        >
          {props.loading ? <span class={s.spinner} aria-hidden="true" /> : null}
          {slots.icon ? <span class={s.icon}>{slots.icon()}</span> : null}
          {slots.default ? <span class={s.label}>{slots.default()}</span> : null}
        </Comp>
      )
    }
  },
})

/** 按钮组：把相邻按钮的圆角拼起来，对应 AntD 的 Space.Compact */
export const ButtonGroup = defineComponent({
  name: 'UIButtonGroup',
  props: {
    orientation: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
  },
  setup(props, { slots }) {
    return () => (
      <div
        class={cx(s.group, props.orientation === 'vertical' && s.groupVertical)}
        role="group"
      >
        {slots.default?.()}
      </div>
    )
  },
})
