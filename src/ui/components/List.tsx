import {
  computed,
  defineComponent,
  watch,
  type CSSProperties,
  type PropType,
  type VNodeChild,
} from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import { Empty } from './Empty'
import s from './List.module.scss'

/**
 * List —— 数据驱动列表。
 *
 *  • renderItem 走函数 prop（也可以用 renderItem 插槽）
 *  • header / footer / empty 都支持 prop 与插槽两种写法，插槽优先
 *  • grid 传入数字或 { column, gutter }，内部转成 CSS Grid
 *  • pagination 只在需要时切片数据，page 支持受控（pagination.current）
 */

export interface ListGridConfig {
  column?: number
  gutter?: number
}

export interface ListPaginationConfig {
  pageSize?: number
  current?: number
  onChange?: (page: number, pageSize: number) => void
}

export const List = defineComponent({
  name: 'UIList',
  inheritAttrs: false,
  props: {
    dataSource: { type: Array as PropType<any[]>, default: () => [] },
    renderItem: {
      type: Function as PropType<(item: any, index: number) => VNodeChild>,
      default: undefined,
    },
    header: { type: null as unknown as PropType<VNodeChild>, default: undefined },
    footer: { type: null as unknown as PropType<VNodeChild>, default: undefined },
    bordered: { type: Boolean, default: false },
    /** 是否显示条目分隔线（grid 模式下自动失效） */
    split: { type: Boolean, default: true },
    loading: { type: Boolean, default: false },
    grid: {
      type: [Number, Object] as PropType<number | ListGridConfig>,
      default: undefined,
    },
    empty: { type: null as unknown as PropType<VNodeChild | false>, default: undefined },
    emptyText: { type: String, default: '暂无数据' },
    itemLayout: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    pagination: {
      type: [Boolean, Object] as PropType<boolean | ListPaginationConfig>,
      default: false,
    },
  },
  emits: {
    change: (_page: number, _pageSize: number) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const pageSize = computed(() =>
      typeof props.pagination === 'object' ? (props.pagination.pageSize ?? 10) : 10,
    )

    const [page, setPage] = useControllableState<number>({
      prop: () => (typeof props.pagination === 'object' ? props.pagination.current : undefined),
      defaultProp: 1,
    })

    const total = computed(() => props.dataSource.length)
    const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
    const currentPage = computed(() => Math.min(Math.max(1, page.value), totalPages.value))

    watch(totalPages, (next) => {
      if (page.value > next) setPage(next)
    })

    const pagedItems = computed(() => {
      if (!props.pagination) return props.dataSource
      const start = (currentPage.value - 1) * pageSize.value
      return props.dataSource.slice(start, start + pageSize.value)
    })

    function go(next: number): void {
      const target = Math.max(1, Math.min(totalPages.value, next))
      if (target === currentPage.value) return
      setPage(target)
      if (typeof props.pagination === 'object') props.pagination.onChange?.(target, pageSize.value)
      emit('change', target, pageSize.value)
    }

    const pageNumbers = computed(() => {
      const totalCount = totalPages.value
      const current = currentPage.value
      if (totalCount <= 7) {
        return Array.from({ length: totalCount }, (_, index) => index + 1)
      }
      const pages = new Set<number>([1, totalCount, current, current - 1, current + 1])
      if (current <= 3) [2, 3, 4].forEach((value) => pages.add(value))
      if (current >= totalCount - 2) {
        ;[totalCount - 1, totalCount - 2, totalCount - 3].forEach((value) => pages.add(value))
      }
      const sorted = [...pages].filter((value) => value >= 1 && value <= totalCount).sort((a, b) => a - b)
      const out: Array<number | string> = []
      let previous = 0
      for (const value of sorted) {
        if (previous && value - previous > 1) out.push(`gap-${previous}`)
        out.push(value)
        previous = value
      }
      return out
    })

    const gridStyle = computed<CSSProperties | undefined>(() => {
      const grid = props.grid
      if (!grid) return undefined
      const column = typeof grid === 'number' ? grid : (grid.column ?? 2)
      const gutter = typeof grid === 'number' ? 16 : (grid.gutter ?? 16)
      return {
        display: 'grid',
        gridTemplateColumns: `repeat(${Math.max(1, column)}, minmax(0, 1fr))`,
        gap: `${Math.max(0, gutter)}px`,
      }
    })

    function itemKey(item: any, index: number): string {
      if (item && typeof item === 'object' && 'key' in item) return String(item.key)
      return String(index)
    }

    function renderItem(item: any, index: number): VNodeChild {
      if (props.renderItem) return props.renderItem(item, index)
      if (slots.renderItem) return slots.renderItem({ item, index })
      if (item && typeof item === 'object' && 'title' in item) return String(item.title)
      return String(item)
    }

    function renderPagination() {
      const current = currentPage.value
      return (
        <div class={s.pagination}>
          <button
            type="button"
            class={s.pageButton}
            disabled={current <= 1}
            aria-label="上一页"
            onClick={() => go(current - 1)}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M7.5 2 4 6l3.5 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>

          {pageNumbers.value.map((entry) =>
            typeof entry === 'string' ? (
              <span key={entry} class={s.ellipsis}>
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                class={s.pageButton}
                data-active={dataAttr(entry === current)}
                aria-current={entry === current ? 'page' : undefined}
                onClick={() => go(entry)}
              >
                {entry}
              </button>
            ),
          )}

          <button
            type="button"
            class={s.pageButton}
            disabled={current >= totalPages.value}
            aria-label="下一页"
            onClick={() => go(current + 1)}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M4.5 2 8 6l-3.5 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </div>
      )
    }

    return () => {
      const header = slots.header?.() ?? props.header
      const footer = slots.footer?.() ?? props.footer
      const isEmpty = !pagedItems.value.length
      const showGrid = Boolean(props.grid)

      return (
        <div
          {...attrs}
          class={cx(
            s.list,
            s[`size${props.size.charAt(0).toUpperCase()}${props.size.slice(1)}`],
            props.bordered && s.bordered,
            props.split && !showGrid && s.split,
            showGrid && s.grid,
            props.loading && s.loading,
            attrs.class as string,
          )}
          data-bordered={dataAttr(props.bordered)}
          data-loading={dataAttr(props.loading)}
        >
          {header ? <div class={s.header}>{header}</div> : null}

          <div class={s.body} style={gridStyle.value}>
            {props.loading && isEmpty ? (
              Array.from({ length: 3 }, (_, index) => (
                <div key={`skeleton-${index}`} class={cx(s.item, s.skeletonItem)}>
                  <span class={s.skeletonCircle} />
                  <span class={s.skeletonLine} />
                </div>
              ))
            ) : isEmpty ? (
              props.empty === false ? null : (
                <div class={s.empty}>
                  {slots.empty?.() ?? props.empty ?? <Empty size="sm" description={props.emptyText} />}
                </div>
              )
            ) : (
              pagedItems.value.map((item, index) => (
                <div key={itemKey(item, index)} class={s.item}>
                  <div class={s.itemContent} data-layout={props.itemLayout}>
                    {renderItem(item, index)}
                  </div>
                </div>
              ))
            )}
          </div>

          {props.loading && !isEmpty ? (
            <div class={s.spinner} aria-live="polite" aria-label="加载中">
              <span class={s.spinDot} />
            </div>
          ) : null}

          {footer || props.pagination ? (
            <div class={s.footer}>
              {footer ? <div class={s.footerContent}>{footer}</div> : null}
              {props.pagination ? renderPagination() : null}
            </div>
          ) : null}
        </div>
      )
    }
  },
})
