import { defineComponent, ref, type PropType } from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import s from './Tag.module.scss'

export type TagTone = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'
export type TagVariant = 'filled' | 'outlined'
export type TagSize = 'sm' | 'md' | 'lg'

/** SCSS Modules 配置为 camelCaseOnly，`size-sm` 只能通过 `sizeSm` 取到 */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

/**
 * Tag —— AntD 5 `Tag` / `Tag.CheckableTag` 的 Vue 版。
 *
 * Base UI 没有 Tag（纯展示组件），所以状态语义按「受控 / 非受控」通用约定补齐：
 *  • `checked` / `defaultChecked` / `onCheckedChange` + `checkable` → 可选中标签
 *  • 关闭按钮的 `onClose` 返回 `false` 可阻止关闭（AntD 的 preventDefault 语义）
 */
export const Tag = defineComponent({
  name: 'UITag',
  props: {
    tone: { type: String as PropType<TagTone>, default: 'default' },
    variant: { type: String as PropType<TagVariant>, default: 'filled' },
    size: { type: String as PropType<TagSize>, default: 'md' },
    /** 可选中模式（CheckableTag） */
    checkable: { type: Boolean, default: false },
    checked: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    onCheckedChange: {
      type: Function as PropType<(checked: boolean) => void>,
      default: undefined,
    },
    closable: { type: Boolean, default: false },
    /** 返回 false 阻止关闭 */
    onClose: { type: Function as PropType<(event: MouseEvent) => boolean | void>, default: undefined },
    closeLabel: { type: String, default: '关闭' },
    disabled: { type: Boolean, default: false },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'span' },
  },
  emits: {
    close: (_event: MouseEvent) => true,
    'checked-change': (_checked: boolean) => true,
  },
  setup(props, { slots, emit, attrs }) {
    const [checked, setChecked] = useControllableState<boolean>({
      prop: () => props.checked,
      defaultProp: props.defaultChecked,
      onChange: (value) => {
        props.onCheckedChange?.(value)
        emit('checked-change', value)
      },
    })

    const closed = ref(false)

    function toggle(): void {
      if (props.disabled) return
      setChecked(!checked.value)
    }

    function handleClose(event: MouseEvent): void {
      // 关闭按钮嵌在可选中 Tag 内，别把点击冒泡成「切换选中」
      event.stopPropagation()
      const blocked = props.onClose?.(event) === false
      emit('close', event)
      if (blocked) {
        event.preventDefault()
        return
      }
      closed.value = true
    }

    return () => {
      if (closed.value) return null
      const Comp = props.as as any
      const userClick = attrs.onClick as ((event: MouseEvent) => void) | undefined
      const userKeydown = attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined

      return (
        <Comp
          {...attrs}
          class={cx(
            s.tag,
            s[`tone${camel(props.tone)}`],
            s[props.variant],
            s[`size${camel(props.size)}`],
            props.checkable && s.checkable,
            checked.value && s.checked,
            attrs.class as string,
          )}
          role={props.checkable ? 'checkbox' : undefined}
          aria-checked={props.checkable ? checked.value : undefined}
          aria-disabled={props.disabled || undefined}
          tabindex={props.checkable && !props.disabled ? 0 : undefined}
          data-tone={props.tone}
          data-variant={props.variant}
          data-checked={dataAttr(checked.value)}
          data-checkable={dataAttr(props.checkable)}
          data-disabled={dataAttr(props.disabled)}
          data-closable={dataAttr(props.closable)}
          onClick={(event: MouseEvent) => {
            userClick?.(event)
            if (props.checkable) toggle()
          }}
          onKeydown={(event: KeyboardEvent) => {
            userKeydown?.(event)
            if (!props.checkable) return
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              toggle()
            }
          }}
        >
          {slots.icon ? (
            <span class={s.icon} aria-hidden="true">
              {slots.icon()}
            </span>
          ) : null}
          <span class={s.content}>{slots.default?.()}</span>
          {props.closable ? (
            <button
              type="button"
              class={s.close}
              aria-label={props.closeLabel}
              tabindex={props.checkable ? -1 : undefined}
              onClick={handleClose}
            >
              <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
                <path
                  d="M2.5 2.5l7 7M9.5 2.5l-7 7"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.4"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          ) : null}
        </Comp>
      )
    }
  },
})

/** CheckableTag：`Tag` 的语法糖，只保留「选中」相关语义 */
export const CheckableTag = defineComponent({
  name: 'UICheckableTag',
  props: {
    checked: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    onCheckedChange: {
      type: Function as PropType<(checked: boolean) => void>,
      default: undefined,
    },
    tone: { type: String as PropType<TagTone>, default: 'default' },
    size: { type: String as PropType<TagSize>, default: 'md' },
    disabled: { type: Boolean, default: false },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'span' },
  },
  setup(props, { slots, attrs }) {
    return () => (
      <Tag
        {...attrs}
        checkable
        as={props.as}
        tone={props.tone}
        size={props.size}
        disabled={props.disabled}
        checked={props.checked}
        defaultChecked={props.defaultChecked}
        onCheckedChange={props.onCheckedChange}
        class={cx(s.checkableTag, attrs.class as string)}
      >
        {slots.default?.()}
      </Tag>
    )
  },
})

/** 关闭图标（导出给需要自定义关闭按钮的场景复用） */
export const TagCloseIcon = defineComponent({
  name: 'UITagCloseIcon',
  setup() {
    return () => (
      <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
        <path
          d="M2.5 2.5l7 7M9.5 2.5l-7 7"
          fill="none"
          stroke="currentColor"
          stroke-width="1.4"
          stroke-linecap="round"
        />
      </svg>
    )
  },
})
