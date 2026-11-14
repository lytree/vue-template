import { computed, defineComponent, nextTick, onMounted, ref, watch, type PropType } from 'vue'
import { cx, dataAttr, mergeProps, useControllableState } from '../core'
import s from './Textarea.module.scss'

/**
 * Textarea —— 转译自 Base UI 的 Textarea（Base UI 里它是 Input 的多行形态）。
 *
 * 额外能力：
 *  • `autoSize`：按内容测量 scrollHeight 自动撑高，minRows / maxRows 夹住区间
 *  • `showCount`：右下角字数，超出 maxlength 不会红（浏览器已经拦住输入了）
 */

export type TextareaAutoSize = boolean | { minRows?: number; maxRows?: number }

export const Textarea = defineComponent({
  name: 'UITextarea',
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: '' },
    rows: { type: Number, default: 3 },
    /** true 或 { minRows, maxRows } */
    autoSize: { type: [Boolean, Object] as PropType<TextareaAutoSize>, default: false },
    showCount: { type: Boolean, default: false },
    maxlength: { type: Number, default: undefined },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    /** autoSize 开启时强制 none（否则手动拖拽和自动高度会打架） */
    resize: { type: String as PropType<'none' | 'vertical' | 'horizontal' | 'both'>, default: 'vertical' },
  },
  emits: {
    'update:modelValue': (_value: string) => true,
    change: (_value: string) => true,
  },
  setup(props, { emit, attrs }) {
    const [value, setValue] = useControllableState<string>({
      prop: () => props.modelValue,
      defaultProp: props.defaultValue ?? '',
    })

    const elRef = ref<HTMLTextAreaElement | null>(null)

    const autoSizeConfig = computed(() => {
      if (props.autoSize === false) return null
      if (props.autoSize === true) return {} as { minRows?: number; maxRows?: number }
      return props.autoSize
    })

    function commit(next: string): void {
      if (next === value.value) return
      setValue(next)
      emit('update:modelValue', next)
    }

    /** 先归零再量 scrollHeight，否则缩小内容时高度降不下来 */
    function resizeToContent(): void {
      const el = elRef.value
      const config = autoSizeConfig.value
      if (!el || !config) return

      const style = window.getComputedStyle(el)
      const lineHeight = Number.parseFloat(style.lineHeight) || 20
      const padding = (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0)
      const border = (Number.parseFloat(style.borderTopWidth) || 0) + (Number.parseFloat(style.borderBottomWidth) || 0)

      el.style.height = 'auto'
      let height = el.scrollHeight

      if (config.minRows) height = Math.max(height, config.minRows * lineHeight + padding + border)
      if (config.maxRows) {
        const max = config.maxRows * lineHeight + padding + border
        height = Math.min(height, max)
        el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden'
      } else {
        el.style.overflowY = 'hidden'
      }

      el.style.height = `${height}px`
    }

    onMounted(() => {
      if (autoSizeConfig.value) void nextTick(resizeToContent)
    })

    watch(value, () => {
      if (autoSizeConfig.value) void nextTick(resizeToContent)
    })

    watch(
      () => autoSizeConfig.value,
      () => {
        if (autoSizeConfig.value) void nextTick(resizeToContent)
        else if (elRef.value) elRef.value.style.height = ''
      },
    )

    return () => {
      const { class: attrsClass, style: attrsStyle, ...rest } = attrs as Record<string, unknown>
      const textareaAttrs = mergeProps<Record<string, unknown>>(rest, {
        class: s.textarea,
        rows: props.rows,
        readOnly: props.readonly,
        disabled: props.disabled,
        style: {
          resize: autoSizeConfig.value ? 'none' : props.resize,
        },
        ...(props.maxlength !== undefined ? { maxLength: props.maxlength } : {}),
        onInput: (event: Event) => {
          commit((event.target as HTMLTextAreaElement).value)
        },
        onChange: (event: Event) => {
          emit('change', (event.target as HTMLTextAreaElement).value)
        },
      })

      return (
        <span
          class={cx(
            s.root,
            props.showCount && s.hasCount,
            props.disabled && s.disabled,
            props.readonly && s.readonly,
            attrsClass as string,
          )}
          style={attrsStyle as string}
          data-disabled={dataAttr(props.disabled)}
          data-readonly={dataAttr(props.readonly)}
        >
          <textarea {...textareaAttrs} ref={elRef} />
          {props.showCount ? (
            <span class={s.count} aria-hidden="true">
              {value.value.length}
              {props.maxlength !== undefined ? ` / ${props.maxlength}` : ''}
            </span>
          ) : null}
        </span>
      )
    }
  },
})
