import { useCompactRowHeight } from '../../../templates/saas/compact-density'
import { computed, defineComponent, reactive, ref } from 'vue'
import { VxeGrid, type VxeGridPropTypes } from 'vxe-table'
import { Pencil, Plus, RefreshCw, Search, Trash2 } from '@lucide/vue'
import {
  AlertDialog,
  Button,
  Input,
  Select,
  Tag,
  message,
} from '@/ui'
import PageContainer from '@/components/PageContainer'
import * as u from '@/styles/utility'
import s from './table.module.scss'

type Status = 'active' | 'pending' | 'disabled'

interface Row {
  id: string
  name: string
  email: string
  role: string
  status: Status
  amount: number
  createdAt: string
}

const STATUS: Record<Status, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  active: { label: '已启用', tone: 'success' },
  pending: { label: '待审核', tone: 'warning' },
  disabled: { label: '已停用', tone: 'danger' },
}

const ROLES = ['管理员', '运营', '财务', '访客']
const NAMES = [
  '林晚', '周予安', '许知遥', '陈墨', '沈观澜', '苏辞',
  '叶回舟', '白露', '江雪', '陆离', '温言', '程放',
]

function createRows(): Row[] {
  const statuses: Status[] = ['active', 'pending', 'disabled']
  return Array.from({ length: 46 }, (_, index) => ({
    id: `U${String(index + 1).padStart(4, '0')}`,
    name: `${NAMES[index % NAMES.length]}${index >= NAMES.length ? `·${Math.floor(index / NAMES.length) + 1}` : ''}`,
    email: `user${index + 1}@example.com`,
    role: ROLES[index % ROLES.length],
    status: statuses[index % statuses.length],
    amount: 1200 + ((index * 137) % 9800),
    createdAt: `2026-${String((index % 9) + 1).padStart(2, '0')}-${String((index % 28) + 1).padStart(2, '0')} ${String(9 + (index % 9)).padStart(2, '0')}:${String((index * 7) % 60).padStart(2, '0')}`,
  }))
}

export default defineComponent({
  name: 'TableListPage',
  setup() {
    const rowHeight = useCompactRowHeight()
    const rows = ref<Row[]>(createRows())

    const query = reactive({
      keyword: '',
      role: '',
      status: '' as '' | Status,
    })

    const page = ref(1)
    const pageSize = ref(10)
    const pendingDelete = ref<Row | null>(null)

    const filtered = computed(() => {
      const keyword = query.keyword.trim().toLowerCase()
      return rows.value.filter((row) => {
        if (keyword && !row.name.toLowerCase().includes(keyword) && !row.email.includes(keyword)) {
          return false
        }
        if (query.role && row.role !== query.role) return false
        if (query.status && row.status !== query.status) return false
        return true
      })
    })

    const paged = computed(() => {
      const start = (page.value - 1) * pageSize.value
      return filtered.value.slice(start, start + pageSize.value)
    })

    const columns: VxeGridPropTypes.Columns<Row> = [
      { field: 'id', title: '编号', width: 100 },
      { field: 'name', title: '姓名', minWidth: 120 },
      { field: 'email', title: '邮箱', minWidth: 200 },
      { field: 'role', title: '角色', width: 110 },
      { title: '状态', width: 110, slots: { default: 'status' } },
      { title: '额度', width: 130, align: 'right', slots: { default: 'amount' } },
      { field: 'createdAt', title: '创建时间', width: 180 },
      { title: '操作', width: 150, fixed: 'right', slots: { default: 'actions' } },
    ]

    function handleSearch() {
      page.value = 1
      message.success(`共匹配到 ${filtered.value.length} 条记录`)
    }

    function handleReset() {
      query.keyword = ''
      query.role = ''
      query.status = ''
      page.value = 1
    }

    function handleCreate() {
      message.info('这里可以打开新建抽屉或弹窗（示例）')
    }

    function handleEdit(row: Row) {
      message.info(`编辑 ${row.name}`)
    }

    function confirmDelete() {
      const row = pendingDelete.value
      if (!row) return
      rows.value = rows.value.filter((item) => item.id !== row.id)
      pendingDelete.value = null
      message.success(`已删除 ${row.name}`)
    }

    return () => (
      <PageContainer title="查询表格" subtitle="典型的中后台列表页：筛选 → 展示 → 行内操作。">
        {{
          extra: () => (
            <>
              <Button onClick={handleReset}>
                <RefreshCw size={14} />
                重置
              </Button>
              <Button variant="solid" tone="primary" onClick={handleCreate}>
                <Plus size={14} />
                新建
              </Button>
            </>
          ),
          default: () => (
            <div class={u.stackCol}>
              {/* 筛选区 */}
              <div class={`${u.appCard} ${u.p5}`}>
                <div class={s.filterRow}>
                  <label class={s.filterItem}>
                    <span class={s.filterLabel}>关键字</span>
                    <div
                      class={s.inputWrap}
                      onKeydown={(event: KeyboardEvent) => {
                        if (event.key === 'Enter') handleSearch()
                      }}
                    >
                      <Input
                        modelValue={query.keyword}
                        clearable
                        {...{ placeholder: '姓名 / 邮箱，回车搜索' }}
                        onUpdate:modelValue={(value: string) => (query.keyword = value)}
                      />
                    </div>
                  </label>

                  <div class={s.filterItem}>
                    <span class={s.filterLabel}>角色</span>
                    <Select.Root
                      value={query.role || undefined}
                      onValueChange={(value) => {
                        query.role = value ? String(value) : ''
                      }}
                    >
                      <Select.Trigger placeholder="全部角色" class={s.filterSelect} />
                      <Select.Portal>
                        <Select.Positioner>
                          <Select.Popup>
                            <Select.Item value="" label="全部角色">
                              全部角色
                            </Select.Item>
                            {ROLES.map((role) => (
                              <Select.Item key={role} value={role} label={role}>
                                {role}
                              </Select.Item>
                            ))}
                          </Select.Popup>
                        </Select.Positioner>
                      </Select.Portal>
                    </Select.Root>
                  </div>

                  <div class={s.filterItem}>
                    <span class={s.filterLabel}>状态</span>
                    <Select.Root
                      value={query.status || undefined}
                      onValueChange={(value) => {
                        query.status = (value ? String(value) : '') as '' | Status
                      }}
                    >
                      <Select.Trigger placeholder="全部状态" class={s.filterSelect} />
                      <Select.Portal>
                        <Select.Positioner>
                          <Select.Popup>
                            <Select.Item value="" label="全部状态">
                              全部状态
                            </Select.Item>
                            {(Object.keys(STATUS) as Status[]).map((key) => (
                              <Select.Item key={key} value={key} label={STATUS[key].label}>
                                {STATUS[key].label}
                              </Select.Item>
                            ))}
                          </Select.Popup>
                        </Select.Positioner>
                      </Select.Portal>
                    </Select.Root>
                  </div>

                  <Button variant="solid" tone="primary" onClick={handleSearch}>
                    <Search size={14} />
                    查询
                  </Button>
                </div>
              </div>

              {/* 表格区 */}
              <div class={`${u.appCard} ${u.overflowHidden}`}>
                <VxeGrid
                  columns={columns}
                  data={paged.value}
                  rowConfig={{ keyField: 'id', isHover: true, height:rowHeight.value }}
                  border="full"
                  round
                  size="small"
                  showOverflow="tooltip"
                  columnConfig={{ resizable: true, minWidth: 80 }}
                  pagerConfig={{
                    currentPage: page.value,
                    pageSize: pageSize.value,
                    total: filtered.value.length,
                    pageSizes: [10, 20, 50],
                    layouts: ['Total', 'Sizes', 'PrevPage', 'Number', 'NextPage'],
                  }}
                  onPageChange={({ currentPage, pageSize: size }) => {
                    page.value = currentPage
                    pageSize.value = size
                  }}
                >
                  {{
                    status: ({ row }: { row: unknown }) => (
                      <Tag tone={STATUS[(row as Row).status].tone} variant="outlined" size="sm">
                        {STATUS[(row as Row).status].label}
                      </Tag>
                    ),
                    amount: ({ row }: { row: unknown }) => (
                      <span class={s.amountCell}>
                        ¥ {(row as Row).amount.toLocaleString('zh-CN')}
                      </span>
                    ),
                    actions: ({ row }: { row: unknown }) => (
                      <div class={s.actionGroup}>
                        <Button
                          variant="text"
                          tone="primary"
                          size="sm"
                          onClick={() => handleEdit(row as Row)}
                        >
                          <Pencil size={13} />
                          编辑
                        </Button>
                        <Button
                          variant="text"
                          tone="danger"
                          size="sm"
                          onClick={() => (pendingDelete.value = row as Row)}
                        >
                          <Trash2 size={13} />
                          删除
                        </Button>
                      </div>
                    ),
                  }}
                </VxeGrid>
              </div>

              {/* 删除确认 */}
              <AlertDialog.Root
                open={pendingDelete.value !== null}
                onOpenChange={(open) => {
                  if (!open) pendingDelete.value = null
                }}
              >
                <AlertDialog.Portal>
                  <AlertDialog.Backdrop />
                  <AlertDialog.Popup class={s.dialog}>
                    <AlertDialog.Title>删除确认</AlertDialog.Title>
                    <AlertDialog.Description>
                      确定要删除用户「{pendingDelete.value?.name ?? ''}」吗？
                    </AlertDialog.Description>
                    <div class={s.dialogActions}>
                      <AlertDialog.Close>
                        <Button size="sm">取消</Button>
                      </AlertDialog.Close>
                      <Button size="sm" variant="solid" tone="danger" onClick={confirmDelete}>
                        确定删除
                      </Button>
                    </div>
                  </AlertDialog.Popup>
                </AlertDialog.Portal>
              </AlertDialog.Root>
            </div>
          ),
        }}
      </PageContainer>
    )
  },
})
