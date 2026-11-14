import { computed, defineComponent, ref, watch, type PropType, type VNodeChild } from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import s from './Pagination.module.scss'

/**
 * Pagination —— AntD 风格分页器。
 *
 * 页码折叠规则（sibling = showLessItems ? 0 : 1）：
 *  • 总页数 ≤ 5 + sibling*2 时全部平铺
 *  • 否则首尾页、当前页及其左右邻居始终可见，中间的缺口：
 *      - 缺 1 页 → 直接补上那一页（不出现省略号）
 *      - 缺 ≥ 2 页 → 生成省略号，点击一次跳 5 页
 *  • 靠近首页时只出现右侧省略号，靠近末页时只出现左侧省略号
 */

export type PaginationToken = number | 'jump-prev' | 'jump-next'
export type PaginationShowTotal = (total: number, range: [number, number]) => VNodeChild

const PrevIcon = defineComponent({
  name: 'UIPaginationPrev',
  setup() {
    return () => (
      <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
        <path d="M6.5 1.5 3 5l3.5 3.5" />
      </svg>
    )
  },
})

const NextIcon = defineComponent({
  name: 'UIPaginationNext',
  setup() {
    return () => (
      <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
        <path d="M3.5 1.5 7 5 3.5 8.5" />
      </svg>
    )
  },
})

const EllipsisIcon = defineComponent({
  name: 'UIPaginationEllipsis',
  setup() {
    return () => (
      <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
        <circle cx="2" cy="6" r="1.2" />
        <circle cx="6" cy="6" r="1.2" />
        <circle cx="10" cy="6" r="1.2" />
      </svg>
    )
  },
})

export const Pagination = defineComponent({
  name: 'UIPagination',
  inheritAttrs: false,
  props: {
    current: { type: Number, default: undefined },
    defaultCurrent: { type: Number, default: 1 },
    pageSize: { type: Number, default: undefined },
    defaultPageSize: { type: Number, default: 10 },
    total: { type: Number, default: 0 },
    pageSizes: { type: Array as PropType<number[]>, default: () => [10, 20, 50, 100] },
    showSizeChanger: { type: Boolean, default: false },
    showQuickJumper: { type: Boolean, default: false },
    showTotal: {
      type: [Boolean, Function] as PropType<boolean | PaginationShowTotal>,
      default: false,
    },
    simple: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    hideOnSinglePage: { type: Boolean, default: false },
    showLessItems: { type: Boolean, default: false },
    onChange: {
      type: Function as PropType<(page: number, pageSize: number) => void>,
      default: undefined,
    },
    onShowSizeChange: {
      type: Function as PropType<(current: number, size: number) => void>,
      default: undefined,
    },
  },
  emits: {
    'update:current': (_page: number) => true,
    'update:pageSize': (_size: number) => true,
  },
  setup(props, { slots, attrs, emit }) {
    const [current, setCurrent] = useControllableState<number>({
      prop: () => props.current,
      defaultProp: props.defaultCurrent,
    })

    const [pageSize, setPageSize] = useControllableState<number>({
      prop: () => props.pageSize,
      defaultProp: props.defaultPageSize,
    })

    const simpleDraft = ref(String(current.value))
    const jumperDraft = ref('')

    watch(current, (value) => {
      simpleDraft.value = String(value)
    })

    const pageCount = computed(() => Math.max(1, Math.ceil(props.total / Math.max(1, pageSize.value))))

    const sizeOptions = computed(() => {
      const list = props.pageSizes.slice()
      if (!list.includes(pageSize.value)) list.push(pageSize.value)
      return list.sort((a, b) => a - b)
    })

    /** 渲染用的页码永远夹在合法区间内（total 变小时不产生越界页码） */
    const clampedCurrent = computed(() =>
      Math.min(Math.max(1, current.value), pageCount.value),
    )

    const range = computed<[number, number]>(() => {
      if (props.total <= 0) return [0, 0]
      const start = (clampedCurrent.value - 1) * pageSize.value + 1
      const end = Math.min(clampedCurrent.value * pageSize.value, props.total)
      return [start, end]
    })

    function commit(page: number, size: number): void {
      setCurrent(page)
      props.onChange?.(page, size)
      emit('update:current', page)
    }

    function go(page: number): void {
      if (props.disabled) return
      const target = Math.min(Math.max(1, Math.floor(page)), pageCount.value)
      if (target === clampedCurrent.value) return
      commit(target, pageSize.value)
    }

    function changePageSize(size: number): void {
      if (props.disabled || size === pageSize.value) return

      const nextPageCount = Math.max(1, Math.ceil(props.total / Math.max(1, size)))
      const nextPage = Math.min(clampedCurrent.value, nextPageCount)

      setPageSize(size)
      setCurrent(nextPage)
      props.onShowSizeChange?.(clampedCurrent.value, size)
      emit('update:pageSize', size)
      props.onChange?.(nextPage, size)
      emit('update:current', nextPage)
    }

    function buildTokens(): PaginationToken[] {
      const count = pageCount.value
      const cur = clampedCurrent.value
      const sibling = props.showLessItems ? 0 : 1
      const plainLimit = sibling * 2 + 5

      if (count <= plainLimit) {
        return Array.from({ length: count }, (_, index) => index + 1)
      }

      const visible = new Set<number>([1, count, cur])
      for (let offset = -sibling; offset <= sibling; offset += 1) {
        const page = cur + offset
        if (page > 1 && page < count) visible.add(page)
      }

      const sorted = [...visible].sort((a, b) => a - b)
      const tokens: PaginationToken[] = []
      let previous = 0

      for (const page of sorted) {
        if (previous > 0) {
          const gap = page - previous
          if (gap === 2) {
            tokens.push(previous + 1)
          } else if (gap > 2) {
            tokens.push(page <= cur ? 'jump-prev' : 'jump-next')
          }
        }
        tokens.push(page)
        previous = page
      }

      return tokens
    }

    function onSimpleInput(event: Event): void {
      simpleDraft.value = (event.target as HTMLInputElement).value
    }

    function onSimpleCommit(): void {
      if (props.disabled) return
      const parsed = Number.parseInt(simpleDraft.value, 10)
      if (Number.isNaN(parsed)) {
        simpleDraft.value = String(clampedCurrent.value)
        return
      }
      go(parsed)
      simpleDraft.value = String(Math.min(Math.max(1, parsed), pageCount.value))
    }

    function onJumperCommit(): void {
      if (props.disabled) return
      const parsed = Number.parseInt(jumperDraft.value, 10)
      jumperDraft.value = ''
      if (Number.isNaN(parsed)) return
      go(parsed)
    }

    function totalText(): VNodeChild {
      if (slots.showTotal) return slots.showTotal({ total: props.total, range: range.value })
      if (typeof props.showTotal === 'function') return props.showTotal(props.total, range.value)
      if (props.showTotal) return `共 ${props.total} 条`
      return null
    }

    return () => {
      if (props.hideOnSinglePage && pageCount.value <= 1) return null

      const disabled = props.disabled
      const prevDisabled = disabled || clampedCurrent.value <= 1
      const nextDisabled = disabled || clampedCurrent.value >= pageCount.value

      /** 简单模式：只有上一页 / 输入框 / 下一页 */
      if (props.simple) {
        return (
          <nav
            {...attrs}
            aria-label="pagination"
            data-disabled={dataAttr(disabled)}
            class={cx(s.pagination, s.simple, attrs.class as string)}
          >
            <button
              type="button"
              class={cx(s.button, s.nav)}
              aria-label="Previous Page"
              disabled={prevDisabled}
              onClick={() => go(clampedCurrent.value - 1)}
            >
              <PrevIcon />
            </button>
            <input
              class={cx(s.input, s.simpleInput)}
              type="text"
              inputmode="numeric"
              aria-label="Page number"
              disabled={disabled}
              value={simpleDraft.value}
              onInput={onSimpleInput}
              onBlur={onSimpleCommit}
              onKeydown={(event: KeyboardEvent) => {
                if (event.key === 'Enter') onSimpleCommit()
              }}
            />
            <span class={s.slash}>/</span>
            <span class={s.simpleTotal}>{pageCount.value}</span>
            <button
              type="button"
              class={cx(s.button, s.nav)}
              aria-label="Next Page"
              disabled={nextDisabled}
              onClick={() => go(clampedCurrent.value + 1)}
            >
              <NextIcon />
            </button>
          </nav>
        )
      }

      const tokens = buildTokens()

      return (
        <nav
          {...attrs}
          aria-label="pagination"
          data-disabled={dataAttr(disabled)}
          class={cx(s.pagination, attrs.class as string)}
        >
          {props.showTotal || slots.showTotal ? <span class={s.total}>{totalText()}</span> : null}

          <ul class={s.list}>
            <li>
              <button
                type="button"
                class={cx(s.button, s.nav)}
                aria-label="Previous Page"
                disabled={prevDisabled}
                onClick={() => go(clampedCurrent.value - 1)}
              >
                <PrevIcon />
              </button>
            </li>

            {tokens.map((token) =>
              typeof token === 'number' ? (
                <li key={token}>
                  <button
                    type="button"
                    class={cx(s.button, s.page)}
                    aria-current={token === clampedCurrent.value ? 'page' : undefined}
                    disabled={disabled}
                    onClick={() => go(token)}
                  >
                    {token}
                  </button>
                </li>
              ) : (
                <li key={token}>
                  <button
                    type="button"
                    class={cx(s.button, s.ellipsis)}
                    aria-label={token === 'jump-prev' ? 'Jump prev 5 Pages' : 'Jump next 5 Pages'}
                    disabled={disabled}
                    onClick={() =>
                      go(clampedCurrent.value + (token === 'jump-prev' ? -5 : 5))
                    }
                  >
                    <EllipsisIcon />
                  </button>
                </li>
              ),
            )}

            <li>
              <button
                type="button"
                class={cx(s.button, s.nav)}
                aria-label="Next Page"
                disabled={nextDisabled}
                onClick={() => go(clampedCurrent.value + 1)}
              >
                <NextIcon />
              </button>
            </li>
          </ul>

          {props.showSizeChanger ? (
            <select
              class={s.sizeChanger}
              aria-label="Page size"
              disabled={disabled}
              value={String(pageSize.value)}
              onChange={(event: Event) => {
                changePageSize(Number((event.target as HTMLSelectElement).value))
              }}
            >
              {sizeOptions.value.map((size) => (
                <option key={size} value={String(size)}>
                  {size} 条/页
                </option>
              ))}
            </select>
          ) : null}

          {props.showQuickJumper ? (
            <span class={s.jumper}>
              跳至
              <input
                class={s.input}
                type="text"
                inputmode="numeric"
                aria-label="Jump to page"
                disabled={disabled}
                value={jumperDraft.value}
                onInput={(event: Event) => {
                  jumperDraft.value = (event.target as HTMLInputElement).value
                }}
                onKeydown={(event: KeyboardEvent) => {
                  if (event.key === 'Enter') onJumperCommit()
                }}
                onBlur={onJumperCommit}
              />
              页
            </span>
          ) : null}
        </nav>
      )
    }
  },
})
