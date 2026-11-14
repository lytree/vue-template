import {
  Fragment,
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  type CSSProperties,
  type PropType,
  type VNodeChild,
} from 'vue'
import { cx, isBrowser } from '../core'
import s from './Descriptions.module.scss'

/**
 * Descriptions —— 描述列表。
 *
 * bordered 时使用真实 table 结构：每项的 label 占 1 列、content 占 span*2-1 列，
 * 这样跨列（span）与最后一行不足列数时的留白都能由浏览器原生对齐，
 * 不需要用 flex / grid 模拟表格边框。
 */

export type DescriptionsLayout = 'horizontal' | 'vertical'
export type DescriptionsSize = 'sm' | 'md' | 'lg'

const BREAKPOINTS = [
  ['xxl', 1600],
  ['xl', 1200],
  ['lg', 992],
  ['md', 768],
  ['sm', 576],
  ['xs', 0],
] as const

export type DescriptionsBreakpoint = (typeof BREAKPOINTS)[number][0]

export interface DescriptionItem {
  key?: string | number
  label: VNodeChild
  children: VNodeChild
  /** 占几列（1 列 = label + content 一对），默认 1 */
  span?: number
}

export type DescriptionsColumn = number | Partial<Record<DescriptionsBreakpoint, number>>

export const Descriptions = defineComponent({
  name: 'UIDescriptions',
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<DescriptionItem[]>, default: () => [] },
    /** 列数；传对象时按 AntD 断点响应式取值 */
    column: {
      type: [Number, Object] as PropType<DescriptionsColumn>,
      default: 3,
    },
    bordered: { type: Boolean, default: false },
    layout: { type: String as PropType<DescriptionsLayout>, default: 'horizontal' },
    size: { type: String as PropType<DescriptionsSize>, default: 'md' },
    labelStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    contentStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    colon: { type: Boolean, default: true },
    title: {
      type: [String, Number, Object, Array] as PropType<VNodeChild>,
      default: undefined,
    },
    extra: {
      type: [String, Number, Object, Array] as PropType<VNodeChild>,
      default: undefined,
    },
  },
  setup(props, { slots, attrs }) {
    const viewport = ref(isBrowser ? window.innerWidth : 1600)

    function onResize(): void {
      viewport.value = window.innerWidth
    }

    onMounted(() => {
      if (!isBrowser) return
      window.addEventListener('resize', onResize, { passive: true })
    })

    onBeforeUnmount(() => {
      if (!isBrowser) return
      window.removeEventListener('resize', onResize)
    })

    const columns = computed(() => {
      const column = props.column
      if (typeof column === 'number') return Math.max(1, Math.floor(column))

      let resolved = 0
      for (const [key, min] of BREAKPOINTS) {
        if (viewport.value < min) continue
        const value = column[key]
        if (value != null && value > 0) resolved = Math.floor(value)
      }
      return resolved > 0 ? resolved : 3
    })

    /** 按 span 把 items 装进「行」，每行最多 columns 列 */
    const rows = computed(() => {
      const total = columns.value
      const result: Array<Array<{ item: DescriptionItem; span: number }>> = []
      let row: Array<{ item: DescriptionItem; span: number }> = []
      let used = 0

      for (const item of props.items) {
        const span = Math.min(Math.max(1, item.span ?? 1), total)
        if (used + span > total && row.length) {
          result.push(row)
          row = []
          used = 0
        }
        row.push({ item, span })
        used += span
      }

      if (row.length) result.push(row)
      return result
    })

    function labelText(item: DescriptionItem): any {
      return props.colon ? (
        <>
          {item.label}
          {typeof item.label === 'string' ? ':' : null}
        </>
      ) : (
        item.label
      )
    }

    function renderLabel(item: DescriptionItem, colSpan?: number): any {
      return (
        <th class={s.label} colspan={colSpan} style={props.labelStyle} scope="row">
          <span>{labelText(item)}</span>
        </th>
      )
    }

    function renderContent(item: DescriptionItem, colSpan?: number): any {
      return (
        <td class={s.content} colspan={colSpan} style={props.contentStyle}>
          {item.children}
        </td>
      )
    }

    return () => {
      const vertical = props.layout === 'vertical'
      const total = columns.value
      const remainingOf = (used: number) => total - used

      return (
        <div
          {...attrs}
          class={cx(
            s.descriptions,
            props.bordered ? s.bordered : s.plain,
            vertical && s.vertical,
            props.size === 'sm' && s.sizeSm,
            props.size === 'lg' && s.sizeLg,
            attrs.class as string,
          )}
        >
          {props.title != null || slots.title || props.extra != null || slots.extra ? (
            <div class={s.header}>
              <div class={s.title}>{slots.title ? slots.title() : props.title}</div>
              {slots.extra || props.extra != null ? (
                <div class={s.extra}>{slots.extra ? slots.extra() : props.extra}</div>
              ) : null}
            </div>
          ) : null}

          <table class={s.table}>
            <tbody>
              {rows.value.map((row, rowIndex) => {
                const used = row.reduce((sum, cell) => sum + cell.span, 0)
                const remaining = remainingOf(used)

                if (vertical) {
                  return (
                    <Fragment key={rowIndex}>
                      <tr>
                        {row.map((cell) => renderLabel(cell.item, cell.span * 2))}
                        {remaining > 0 ? <th colspan={remaining * 2} class={s.label} /> : null}
                      </tr>
                      <tr>
                        {row.map((cell) => renderContent(cell.item, cell.span * 2))}
                        {remaining > 0 ? <td colspan={remaining * 2} class={s.content} /> : null}
                      </tr>
                    </Fragment>
                  )
                }

                return (
                  <tr key={rowIndex}>
                    {row.map((cell, cellIndex) => (
                      <Fragment key={cell.item.key ?? cellIndex}>
                        {renderLabel(cell.item)}
                        {renderContent(cell.item, cell.span * 2 - 1)}
                      </Fragment>
                    ))}
                    {remaining > 0 ? (
                      <Fragment>
                        <th class={s.label} />
                        <td class={s.content} colspan={remaining * 2 - 1} />
                      </Fragment>
                    ) : null}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )
    }
  },
})
