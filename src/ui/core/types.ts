/** ============================================================================
 *  Base UI → Vue 3 转译层：公共类型
 *  ============================================================================
 *  语义对齐 base-ui.com（v1.9.0）：
 *   • Side / Align 对应 Floating UI 的 placement 拆解
 *   • Size / Variant / Tone 是本项目为 Ant Design 5 视觉层补充的维度
 *   注意：Base UI 本身是 headless 的，这些视觉维度属于「样式层约定」，
 *   不改变任何交互语义。
 *  ========================================================================= */

/** 弹层相对参考元素的方向 */
export type Side = 'top' | 'right' | 'bottom' | 'left'

/** 弹层在侧轴上的对齐方式 */
export type Align = 'start' | 'center' | 'end'

/** 主轴方向 */
export type Orientation = 'horizontal' | 'vertical'

/** 控件尺寸（对齐 AntD：small / middle / large） */
export type Size = 'sm' | 'md' | 'lg'

/** 按钮类控件的视觉变体 */
export type Variant = 'solid' | 'outline' | 'dashed' | 'text' | 'link'

/** 语义色 */
export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

/** Base UI 统一的「打开/关闭」回调签名 */
export type OpenChangeHandler = (open: boolean, event?: Event, reason?: string) => void

/** 关闭原因，便于业务侧区分（对齐 Base UI 的 reason 参数） */
export type DismissReason =
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'trigger-press'
  | 'close-press'
  | 'item-press'
  | 'imperative-action'
