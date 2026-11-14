import {
  computed,
  defineComponent,
  onBeforeUnmount,
  ref,
  type PropType,
  type VNode,
} from 'vue'
import { cx, dataAttr } from '../core'
import s from './Text.module.scss'

export type TextType =
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'disabled'
  | 'mark'
  | 'code'
  | 'underline'
  | 'delete'
  | 'strong'
  | 'italic'

export type TextSize = 'sm' | 'md' | 'lg'

/** SCSS Modules 配置为 camelCaseOnly：`size-sm` → `sizeSm` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

/** 递归提取插槽里的纯文本（用于省略号 tooltip / 复制） */
function flattenText(nodes: VNode[]): string {
  let out = ''
  for (const node of nodes) {
    const children = (node as { children?: unknown }).children
    if (typeof children === 'string' || typeof children === 'number') {
      out += String(children)
    } else if (Array.isArray(children)) {
      out += flattenText(children as VNode[])
    }
  }
  return out
}

function fallbackCopy(text: string): void {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
}

/**
 * Text —— 排版组件（AntD Typography.Text）。
 *
 *  • `ellipsis` 单行省略；`ellipsis.tooltip` 时用原生 title 兜底提示
 *  • `copyable` 复制按钮，复制成功 2s 内切换成对勾
 */
export const Text = defineComponent({
  name: 'UIText',
  props: {
    type: { type: String as PropType<TextType>, default: undefined },
    size: { type: String as PropType<TextSize>, default: undefined },
    ellipsis: {
      type: [Boolean, Object] as PropType<boolean | { tooltip?: boolean }>,
      default: false,
    },
    copyable: { type: Boolean, default: false },
    /** 覆盖复制内容（默认取插槽文本） */
    copyText: { type: String, default: undefined },
    onCopy: { type: Function as PropType<(text: string) => void>, default: undefined },
    copyLabel: { type: String, default: '复制' },
    copiedLabel: { type: String, default: '已复制' },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'span' },
  },
  emits: {
    copy: (_text: string) => true,
  },
  setup(props, { slots, emit, attrs }) {
    const copied = ref(false)
    let timer: number | undefined

    const ellipsisEnabled = computed(() => Boolean(props.ellipsis))
    const tooltipEnabled = computed(
      () => props.ellipsis === true || (typeof props.ellipsis === 'object' && props.ellipsis.tooltip === true),
    )

    onBeforeUnmount(() => {
      if (timer !== undefined) window.clearTimeout(timer)
    })

    function textOf(): string {
      if (props.copyText !== undefined) return props.copyText
      return flattenText((slots.default?.() ?? []) as VNode[])
    }

    async function handleCopy(): Promise<void> {
      const text = textOf()
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text)
        } else {
          fallbackCopy(text)
        }
        copied.value = true
        props.onCopy?.(text)
        emit('copy', text)
        if (timer !== undefined) window.clearTimeout(timer)
        timer = window.setTimeout(() => {
          copied.value = false
        }, 2000)
      } catch {
        // 剪贴板不可用（非安全上下文 / 用户拒绝授权）：静默失败，不打断展示
      }
    }

    return () => {
      const Comp = props.as as any
      const content = slots.default?.() ?? []
      const title = tooltipEnabled.value
        ? ((attrs.title as string | undefined) ?? flattenText(content as VNode[]) ?? undefined)
        : (attrs.title as string | undefined)

      return (
        <Comp
          {...attrs}
          class={cx(
            s.text,
            props.type && s[`type${camel(props.type)}`],
            props.size && s[`size${camel(props.size)}`],
            ellipsisEnabled.value && s.ellipsis,
            props.copyable && s.copyable,
            copied.value && s.copied,
            attrs.class as string,
          )}
          title={title || undefined}
          data-type={props.type}
          data-ellipsis={dataAttr(ellipsisEnabled.value)}
          data-copied={dataAttr(copied.value)}
        >
          <span class={s.content}>{content}</span>
          {props.copyable ? (
            <button
              type="button"
              class={s.copyButton}
              aria-label={copied.value ? props.copiedLabel : props.copyLabel}
              title={copied.value ? props.copiedLabel : props.copyLabel}
              onClick={handleCopy}
            >
              {copied.value ? (
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
                  <path
                    d="M3.5 8.5l3 3 6-6.5"
                    stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
                  <rect
                    x="5.5"
                    y="5.5"
                    width="8"
                    height="8"
                    rx="1.5"
                    stroke="currentColor"
                    stroke-width="1.4"
                  />
                  <path
                    d="M10.5 3.5v-.5a1 1 0 00-1-1H3.5a1 1 0 00-1 1v6a1 1 0 001 1H4"
                    stroke="currentColor"
                    stroke-width="1.4"
                    stroke-linecap="round"
                  />
                </svg>
              )}
            </button>
          ) : null}
        </Comp>
      )
    }
  },
})

/** Title —— 标题（h1 ~ h5） */
export const Title = defineComponent({
  name: 'UITitle',
  props: {
    level: { type: Number as PropType<1 | 2 | 3 | 4 | 5>, default: 1 },
    type: { type: String as PropType<TextType>, default: undefined },
    ellipsis: {
      type: [Boolean, Object] as PropType<boolean | { tooltip?: boolean }>,
      default: false,
    },
    copyable: { type: Boolean, default: false },
    as: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const tag = props.as ?? `h${props.level}`
      return (
        <Text
          {...attrs}
          as={tag}
          type={props.type}
          ellipsis={props.ellipsis}
          copyable={props.copyable}
          class={cx(s.title, s[`title${props.level}`], attrs.class as string)}
        >
          {slots.default?.()}
        </Text>
      )
    }
  },
})

/** Paragraph —— 段落（p） */
export const Paragraph = defineComponent({
  name: 'UIParagraph',
  props: {
    type: { type: String as PropType<TextType>, default: undefined },
    ellipsis: {
      type: [Boolean, Object] as PropType<boolean | { tooltip?: boolean }>,
      default: false,
    },
    copyable: { type: Boolean, default: false },
    as: { type: String, default: 'p' },
  },
  setup(props, { slots, attrs }) {
    return () => (
      <Text
        {...attrs}
        as={props.as}
        type={props.type}
        ellipsis={props.ellipsis}
        copyable={props.copyable}
        class={cx(s.paragraph, attrs.class as string)}
      >
        {slots.default?.()}
      </Text>
    )
  },
})
