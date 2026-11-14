import { defineComponent, Teleport, type PropType, type TeleportProps } from 'vue'

/**
 * 传送门 —— 对应 Base UI 的 `*.Portal` part。
 *
 * 默认挂到 `body`：弹层若留在组件树内，会被祖先的 `overflow: hidden`、
 * `transform`、`z-index` 裁掉或压住，这是弹层类 bug 最常见的来源。
 */
export const Portal = defineComponent({
  name: 'UIPortal',
  props: {
    to: { type: [String, Object] as PropType<string | HTMLElement>, default: 'body' },
    disabled: { type: Boolean, default: false },
    /** 透传给 Teleport，用于控制插入位置 */
    defer: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () => {
      const children = slots.default?.()
      if (props.disabled) return children
      return (
        <Teleport to={props.to as TeleportProps['to']} defer={props.defer}>
          {children}
        </Teleport>
      )
    }
  },
})
