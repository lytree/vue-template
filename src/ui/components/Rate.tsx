import { computed, defineComponent, ref, type PropType, type VNodeChild } from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import s from './Rate.module.scss'

/**
 * Rate —— 评分。
 *
 *  • 星级用「底色 + 覆盖层裁剪」实现半星，不依赖图标字体
 *  • hover 预览与真实值分离：移出后回到 value，不会污染受控状态
 *  • 键盘左右/上下按 step（allowHalf 时 0.5）调整，Home/End 跳两端
 *  • role="slider" + aria-valuenow，读屏可感知当前分值
 */

export const Rate = defineComponent({
  name: 'UIRate',
  inheritAttrs: false,
  props: {
    value: { type: Number, default: undefined },
    defaultValue: { type: Number, default: 0 },
    count: { type: Number, default: 5 },
    allowHalf: { type: Boolean, default: false },
    allowClear: { type: Boolean, default: true },
    character: { type: null as unknown as PropType<VNodeChild>, default: undefined },
    tooltips: { type: Array as PropType<string[]>, default: undefined },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    onChange: { type: Function as PropType<(value: number) => void>, default: undefined },
  },
  emits: {
    'update:value': (_value: number) => true,
  },
  setup(props, { attrs, emit }) {
    const [value, setValue] = useControllableState<number>({
      prop: () => props.value,
      defaultProp: props.defaultValue,
      onChange: (next) => props.onChange?.(next),
    })

    const hover = ref<number | null>(null)
    const step = computed(() => (props.allowHalf ? 0.5 : 1))
    const display = computed(() => hover.value ?? value.value)

    function commit(next: number): void {
      const clamped = Math.max(0, Math.min(props.count, next))
      setValue(clamped)
      emit('update:value', clamped)
    }

    function interactive(): boolean {
      return !props.disabled && !props.readonly
    }

    /** 指针落在第 index 颗星上时代表的分值 */
    function valueFromPointer(event: MouseEvent, index: number): number {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
      const ratio = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 1
      return props.allowHalf && ratio <= 0.5 ? index - 0.5 : index
    }

    function onKeydown(event: KeyboardEvent): void {
      if (!interactive()) return
      const current = value.value
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          event.preventDefault()
          commit(current + step.value)
          return
        case 'ArrowLeft':
        case 'ArrowDown':
          event.preventDefault()
          commit(current - step.value)
          return
        case 'Home':
          event.preventDefault()
          commit(step.value)
          return
        case 'End':
          event.preventDefault()
          commit(props.count)
          return
        default:
          return
      }
    }

    function renderCharacter(): VNodeChild {
      return (
        props.character ?? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.6l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.62l-5.88 3.09 1.12-6.55L2.48 9.52l6.58-.96z" />
          </svg>
        )
      ) as VNodeChild
    }

    return () => {
      const current = display.value

      return (
        <div
          {...attrs}
          class={cx(
            s.rate,
            s[`size${props.size.charAt(0).toUpperCase()}${props.size.slice(1)}`],
            attrs.class as string,
          )}
          role="slider"
          tabindex={props.disabled ? -1 : 0}
          aria-valuemin={0}
          aria-valuemax={props.count}
          aria-valuenow={value.value}
          aria-valuetext={`${value.value} 分`}
          aria-disabled={props.disabled || undefined}
          aria-readonly={props.readonly || undefined}
          data-disabled={dataAttr(props.disabled)}
          data-readonly={dataAttr(props.readonly)}
          data-preview={dataAttr(hover.value !== null)}
          onMouseleave={() => {
            hover.value = null
          }}
          onKeydown={onKeydown}
        >
          <div class={s.stars}>
            {Array.from({ length: Math.max(0, props.count) }, (_, offset) => {
              const index = offset + 1
              const ratio =
                current >= index ? 1 : props.allowHalf && current >= index - 0.5 ? 0.5 : 0

              return (
                <span
                  key={index}
                  class={s.star}
                  data-filled={dataAttr(ratio > 0)}
                  title={props.tooltips?.[offset]}
                  onMousemove={(event: MouseEvent) => {
                    if (!interactive()) return
                    hover.value = valueFromPointer(event, index)
                  }}
                  onClick={(event: MouseEvent) => {
                    if (!interactive()) return
                    const next = valueFromPointer(event, index)
                    commit(props.allowClear && next === value.value ? 0 : next)
                  }}
                >
                  <span class={s.char} aria-hidden="true">
                    {renderCharacter()}
                  </span>
                  <span class={s.charFill} style={{ width: `${ratio * 100}%` }} aria-hidden="true">
                    {renderCharacter()}
                  </span>
                </span>
              )
            })}
          </div>
        </div>
      )
    }
  },
})
