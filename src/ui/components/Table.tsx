import { computed, defineComponent, type PropType } from 'vue'
import { VxeGrid } from 'vxe-table'
import { cx } from '../core/utils'
import s from './Table.module.scss'

/**
 * Table —— 由 vxe-table 承载的表格层。
 *
 * 说明：Base UI 没有表格组件（它只做交互原语），所以这一层不是「转译」，
 * 而是用 vxe-table 4 作为渲染引擎，外面套一层声明式 API，与自建组件保持
 * 一致的命名与视觉（border / stripe / size / loading 走同一套 AntD 令牌）。
 *
 * 设计取舍：
 *  • 保留 vxe 的 `columns` 配置语义（field / type / sortable / filters），
 *    但把「自定义单元格」收敛成一个 `slot` 字段 → 对应组件插槽，
 *    避免业务侧去记 vxe 的 cellRender 全局注册机制。
 *  • 分页通过 `pager` 对象声明，事件统一为 onPageChange / onSortChange。
 */

export interface TableColumn {
  field?: string
  title?: string
  type?: 'seq' | 'checkbox' | 'expand'
  width?: number | string
  minWidth?: number | string
  align?: 'left' | 'center' | 'right'
  fixed?: 'left' | 'right'
  sortable?: boolean
  /** 自定义单元格渲染：填写插槽名，组件上用同名插槽接收 (params) => VNode */
  slot?: string
  formatter?: (params: { row: Record<string, unknown>; cellValue: unknown }) => string
  /** 树形表格：把该列作为展开列 */
  treeNode?: boolean
  visible?: boolean
  className?: string
}

export interface TablePager {
  currentPage: number
  pageSize: number
  total: number
  pageSizes?: number[]
}

const PAGER_LAYOUTS = ['Total', 'Sizes', 'PrevPage', 'Number', 'NextPage', 'JumpNumber'] as const

export const Table = defineComponent({
  name: 'UITable',
  props: {
    columns: { type: Array as PropType<TableColumn[]>, required: true },
    data: { type: Array as PropType<Record<string, unknown>[]>, default: () => [] },
    loading: { type: Boolean, default: false },
    height: { type: [Number, String] as PropType<number | string>, default: undefined },
    maxHeight: { type: [Number, String] as PropType<number | string>, default: undefined },
    border: { type: Boolean, default: true },
    stripe: { type: Boolean, default: false },
    size: { type: String as PropType<'mini' | 'small' | 'medium'>, default: 'medium' },
    rowKey: { type: String, default: 'id' },
    showOverflow: { type: [Boolean, String] as PropType<boolean | 'tooltip'>, default: 'tooltip' },
    /** 显示序号列 */
    seq: { type: Boolean, default: false },
    /** 多选列 */
    selectable: { type: Boolean, default: false },
    /** 行内编辑 */
    editable: { type: Boolean, default: false },
    /** 空数据文案 */
    emptyText: { type: String, default: '暂无数据' },
    /** 分页；传 false 或省略表示不分页 */
    pager: { type: [Object, Boolean] as PropType<TablePager | false>, default: false },
    /** 大数据量虚拟滚动（行数 > 500 建议开启） */
    virtualY: { type: Boolean, default: false },
    onPageChange: {
      type: Function as PropType<(payload: { currentPage: number; pageSize: number }) => void>,
      default: undefined,
    },
    onSortChange: {
      type: Function as PropType<(payload: { field?: string; order?: string | null }) => void>,
      default: undefined,
    },
    onSelectionChange: {
      type: Function as PropType<(rows: Record<string, unknown>[]) => void>,
      default: undefined,
    },
    onCellEdit: {
      type: Function as PropType<(payload: { row: Record<string, unknown>; field: string }) => void>,
      default: undefined,
    },
  },
  setup(props, { slots, attrs }) {
    /** 把业务侧的简洁列定义翻译成 vxe 的列配置 */
    const gridColumns = computed(() => {
      const list: TableColumn[] = []

      if (props.seq) {
        list.push({ type: 'seq', title: '#', width: 64, align: 'center' })
      }
      if (props.selectable) {
        list.push({ type: 'checkbox', width: 48, align: 'center' })
      }

      list.push(...props.columns)

      return list.map((col) => ({
        field: col.field,
        title: col.title,
        type: col.type,
        width: col.width,
        minWidth: col.minWidth,
        align: col.align,
        fixed: col.fixed,
        sortable: col.sortable,
        visible: col.visible,
        className: col.className,
        treeNode: col.treeNode,
        formatter: col.formatter
          ? (params: { row: Record<string, unknown>; cellValue: unknown }) => col.formatter!(params)
          : undefined,
        // vxe 的自定义单元格靠「插槽名」引用，这里把 slot 字段翻译过去
        slots: col.slot ? { default: col.slot } : undefined,
        editRender: props.editable && col.field ? { name: 'input' } : undefined,
      }))
    })

    const pagerConfig = computed(() => {
      if (!props.pager) return undefined
      return {
        currentPage: props.pager.currentPage,
        pageSize: props.pager.pageSize,
        total: props.pager.total,
        pageSizes: props.pager.pageSizes ?? [10, 20, 50, 100],
        // 展开成可变数组：vxe 的 PagerConfig.layouts 是可变联合类型数组，
        // 直接给 `as const` 会因 readonly 不兼容而报错。
        layouts: [...PAGER_LAYOUTS],
      }
    })

    return () => (
      <div class={cx(s.wrapper, attrs.class as string)}>
        <VxeGrid
          class={s.grid}
          columns={gridColumns.value}
          data={props.data}
          loading={props.loading}
          height={props.height}
          maxHeight={props.maxHeight}
          border={props.border ? 'full' : false}
          stripe={props.stripe}
          size={props.size}
          showOverflow={props.showOverflow}
          round
          rowConfig={{ keyField: props.rowKey, isHover: true }}
          columnConfig={{ resizable: true, minWidth: 80 }}
          checkboxConfig={props.selectable ? { highlight: true, range: true } : undefined}
          sortConfig={props.onSortChange ? { remote: true, trigger: 'cell' } : undefined}
          pagerConfig={pagerConfig.value}
          emptyText={props.emptyText}
          editConfig={props.editable ? { trigger: 'click', mode: 'cell', showStatus: true } : undefined}
          virtualYConfig={props.virtualY ? { enabled: true, gt: 60 } : undefined}
          onPageChange={(payload: { currentPage: number; pageSize: number }) => {
            props.onPageChange?.(payload)
          }}
          onSortChange={(payload: { field?: string; order?: string | null }) => {
            props.onSortChange?.({ field: payload.field, order: payload.order })
          }}
          onCheckboxChange={(payload: { records: Record<string, unknown>[] }) => {
            props.onSelectionChange?.(payload.records)
          }}
          onEditClosed={(payload: { row: Record<string, unknown> }) => {
            if (!props.onCellEdit) return
            const field = Object.keys(payload.row).find((key) => key !== props.rowKey) ?? ''
            props.onCellEdit({ row: payload.row, field })
          }}
        >
          {slots}
        </VxeGrid>
      </div>
    )
  },
})
