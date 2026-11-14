import { computed, defineComponent, ref, type CSSProperties, type PropType, type VNodeChild } from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import s from './Transfer.module.scss'

/**
 * Transfer —— 穿梭框。
 *
 * 数据流：dataSource 是全集，targetKeys 决定每一项落在左/右哪一栏。
 * 两侧的勾选、搜索都是纯视图状态；真正变更只有「移动」这一个动作，
 * 统一回调 `onChange(nextTargetKeys, direction, moveKeys)`，
 * 因此受控（targetKeys）与非受控（defaultTargetKeys）行为完全一致。
 */

export type TransferKey = string | number

export interface TransferItem {
  key: TransferKey
  label?: VNodeChild
  title?: string
  disabled?: boolean
}

type TransferDirection = 'left' | 'right'

function textOf(item: TransferItem): string {
  if (typeof item.label === 'string') return item.label
  if (typeof item.label === 'number') return String(item.label)
  return item.title ?? String(item.key)
}

export const Transfer = defineComponent({
  name: 'UITransfer',
  inheritAttrs: false,
  props: {
    dataSource: { type: Array as PropType<TransferItem[]>, default: () => [] },
    targetKeys: { type: Array as PropType<TransferKey[]>, default: undefined },
    defaultTargetKeys: { type: Array as PropType<TransferKey[]>, default: () => [] },
    /** [左标题, 右标题]；留空则用「源列表 / 目标列表」 */
    titles: { type: Array as PropType<VNodeChild[]>, default: undefined },
    /** [左移文案, 右移文案]；留空则用箭头图标 */
    operations: { type: Array as PropType<VNodeChild[]>, default: undefined },
    render: { type: Function as PropType<(item: TransferItem) => VNodeChild>, default: undefined },
    showSearch: { type: Boolean, default: false },
    /** 单向模式：隐藏「移回左侧」按钮 */
    oneWay: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    emptyText: { type: String, default: '暂无数据' },
    listStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    filterOption: {
      type: Function as PropType<(input: string, item: TransferItem) => boolean>,
      default: undefined,
    },
    onChange: {
      type: Function as PropType<
        (targetKeys: TransferKey[], direction: TransferDirection, moveKeys: TransferKey[]) => void
      >,
      default: undefined,
    },
  },
  emits: {
    'update:targetKeys': (_keys: TransferKey[]) => true,
  },
  setup(props, { attrs, emit }) {
    const [targetKeys, setTargetKeys] = useControllableState<TransferKey[]>({
      prop: () => props.targetKeys,
      defaultProp: props.defaultTargetKeys.slice(),
    })

    const leftQuery = ref('')
    const rightQuery = ref('')
    const leftSelected = ref<string[]>([])
    const rightSelected = ref<string[]>([])

    const targetSet = computed(() => new Set(targetKeys.value.map(String)))
    const itemMap = computed(() => new Map(props.dataSource.map((item) => [String(item.key), item])))

    const leftItems = computed(() =>
      props.dataSource.filter((item) => !targetSet.value.has(String(item.key))),
    )
    const rightItems = computed(() => {
      const out: TransferItem[] = []
      for (const key of targetKeys.value) {
        const item = itemMap.value.get(String(key))
        if (item) out.push(item)
      }
      return out
    })

    function matches(item: TransferItem, keyword: string): boolean {
      const query = keyword.trim()
      if (!query) return true
      if (props.filterOption) return props.filterOption(query, item)
      return textOf(item).toLowerCase().includes(query.toLowerCase())
    }

    const filteredLeft = computed(() => leftItems.value.filter((item) => matches(item, leftQuery.value)))
    const filteredRight = computed(() =>
      rightItems.value.filter((item) => matches(item, rightQuery.value)),
    )

    function selectedRef(direction: TransferDirection) {
      return direction === 'left' ? leftSelected : rightSelected
    }

    function toggleItem(direction: TransferDirection, item: TransferItem): void {
      if (props.disabled || item.disabled) return
      const keys = selectedRef(direction)
      const key = String(item.key)
      keys.value = keys.value.includes(key)
        ? keys.value.filter((entry) => entry !== key)
        : [...keys.value, key]
    }

    function toggleAll(direction: TransferDirection, items: TransferItem[]): void {
      if (props.disabled) return
      const keys = selectedRef(direction)
      const enabled = items.filter((item) => !item.disabled).map((item) => String(item.key))
      if (!enabled.length) return
      const current = new Set(keys.value)
      const allChecked = enabled.every((key) => current.has(key))
      keys.value = allChecked
        ? keys.value.filter((key) => !enabled.includes(key))
        : [...new Set([...keys.value, ...enabled])]
    }

    function move(direction: TransferDirection): void {
      if (props.disabled) return
      const from = direction === 'right' ? leftItems.value : rightItems.value
      const picked = new Set(selectedRef(direction === 'right' ? 'left' : 'right').value)
      const moved = from.filter((item) => !item.disabled && picked.has(String(item.key)))
      if (!moved.length) return

      const movedKeys = moved.map((item) => item.key)
      const movedSet = new Set(movedKeys.map(String))
      const next =
        direction === 'right'
          ? [...targetKeys.value, ...movedKeys.filter((key) => !targetSet.value.has(String(key)))]
          : targetKeys.value.filter((key) => !movedSet.has(String(key)))

      setTargetKeys(next)
      selectedRef(direction === 'right' ? 'left' : 'right').value = []
      props.onChange?.(next, direction, movedKeys)
      emit('update:targetKeys', next)
    }

    function renderSearch(direction: TransferDirection) {
      const model = direction === 'left' ? leftQuery : rightQuery
      return (
        <div class={s.search}>
          <svg class={s.searchIcon} viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4" />
            <path d="M10.5 10.5 14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
          <input
            class={s.searchInput}
            value={model.value}
            placeholder="请输入搜索内容"
            aria-label="搜索"
            onInput={(event: Event) => {
              model.value = (event.target as HTMLInputElement).value
            }}
          />
          {model.value ? (
            <button
              type="button"
              class={s.searchClear}
              aria-label="清除"
              onClick={() => {
                model.value = ''
              }}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
              </svg>
            </button>
          ) : null}
        </div>
      )
    }

    function renderPanel(direction: TransferDirection) {
      const isLeft = direction === 'left'
      const items = isLeft ? leftItems.value : rightItems.value
      const filtered = isLeft ? filteredLeft.value : filteredRight.value
      const selected = new Set(selectedRef(direction).value)
      const enabled = filtered.filter((item) => !item.disabled)
      const allChecked = enabled.length > 0 && enabled.every((item) => selected.has(String(item.key)))
      const someChecked = enabled.some((item) => selected.has(String(item.key)))
      const selectedCount = items.filter((item) => selected.has(String(item.key))).length
      const title = props.titles?.[isLeft ? 0 : 1] ?? (isLeft ? '源列表' : '目标列表')

      return (
        <div class={s.panel} data-disabled={dataAttr(props.disabled)}>
          <div class={s.panelHeader}>
            <span
              class={s.checkbox}
              role="checkbox"
              aria-checked={someChecked ? (allChecked ? true : 'mixed') : false}
              aria-disabled={!enabled.length || undefined}
              aria-label="全选"
              data-checked={dataAttr(allChecked)}
              data-indeterminate={dataAttr(someChecked && !allChecked)}
              onClick={() => toggleAll(direction, filtered)}
            >
              {allChecked ? (
                <svg class={s.checkIcon} viewBox="0 0 12 10" aria-hidden="true">
                  <path d="M1 5.2 4.4 8.6 11 1.4" fill="none" stroke="currentColor" stroke-width="2" />
                </svg>
              ) : someChecked ? (
                <span class={s.dash} aria-hidden="true" />
              ) : null}
            </span>
            <span class={s.panelTitle}>{title}</span>
            <span class={s.count}>
              {selectedCount}/{items.length}
            </span>
          </div>

          {props.showSearch ? renderSearch(direction) : null}

          <div
            class={s.list}
            role="listbox"
            aria-multiselectable="true"
            aria-label={isLeft ? '源列表' : '目标列表'}
            style={props.listStyle}
          >
            {filtered.length ? (
              filtered.map((item) => {
                const checked = selected.has(String(item.key))
                return (
                  <div
                    key={String(item.key)}
                    role="option"
                    aria-selected={checked}
                    aria-disabled={item.disabled || undefined}
                    class={s.item}
                    data-checked={dataAttr(checked)}
                    data-disabled={dataAttr(item.disabled || props.disabled)}
                    onClick={() => toggleItem(direction, item)}
                  >
                    <span
                      class={s.checkbox}
                      aria-hidden="true"
                      data-checked={dataAttr(checked)}
                      data-disabled={dataAttr(item.disabled || props.disabled)}
                    >
                      {checked ? (
                        <svg class={s.checkIcon} viewBox="0 0 12 10" aria-hidden="true">
                          <path d="M1 5.2 4.4 8.6 11 1.4" fill="none" stroke="currentColor" stroke-width="2" />
                        </svg>
                      ) : null}
                    </span>
                    <span class={s.itemLabel}>
                      {props.render ? props.render(item) : (item.label ?? item.title ?? String(item.key))}
                    </span>
                  </div>
                )
              })
            ) : (
              <div class={s.empty}>{props.emptyText}</div>
            )}
          </div>
        </div>
      )
    }

    return () => {
      const arrow = (path: string) => (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      )

      const rightDisabled =
        props.disabled ||
        !leftItems.value.some(
          (item) => !item.disabled && leftSelected.value.includes(String(item.key)),
        )

      const leftDisabled =
        props.disabled ||
        !rightItems.value.some(
          (item) => !item.disabled && rightSelected.value.includes(String(item.key)),
        )

      return (
        <div {...attrs} class={cx(s.transfer, attrs.class as string)} data-disabled={dataAttr(props.disabled)}>
          {renderPanel('left')}

          <div class={s.operations}>
            {props.oneWay ? null : (
              <button
                type="button"
                class={s.opButton}
                disabled={leftDisabled}
                aria-label="移入左侧"
                onClick={() => move('left')}
              >
                {props.operations?.[0] ?? arrow('M13 8H3M7 4 3 8l4 4')}
              </button>
            )}
            <button
              type="button"
              class={s.opButton}
              disabled={rightDisabled}
              aria-label="移入右侧"
              onClick={() => move('right')}
            >
              {props.operations?.[1] ?? arrow('M3 8h10M9 4l4 4-4 4')}
            </button>
          </div>

          {renderPanel('right')}
        </div>
      )
    }
  },
})
