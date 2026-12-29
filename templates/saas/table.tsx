import { defineComponent, ref, onMounted, onUnmounted } from 'vue'
import { Button } from '@mist/ui'
import { VxeGrid } from 'vxe-table'
import '../shared.css'
import { useCompactRowHeight } from './compact-density'

export default defineComponent({
  setup() {
    const rowHeight=useCompactRowHeight()
    const rows = Array.from({ length: 26 }, (_, i) => ({
      id: 1001 + i,
      name: ['官网设计', '品牌手册', '移动组件', '春季企划'][i % 4] + ' · ' + (i + 1),
      owner: ['林夏', '陈海', '方舟'][i % 3],
      status: i % 3 ? '进行中' : '已交付',
    }))
    const keyword = ref(''),
      query = ref(''),
      page = ref(1),
      size = ref(5),
      state = ref('loading')
    let timer: number
    function load(fail = false) {
      state.value = 'loading'
      clearTimeout(timer)
      timer = window.setTimeout(() => (state.value = fail ? 'error' : 'ready'), 350)
    }
    onMounted(() => load())
    onUnmounted(() => clearTimeout(timer))
    function search() {
      page.value = 1
      query.value = keyword.value.trim()
      load()
    }
    return () => {
      const filtered = rows.filter((r) =>
        [r.name, r.owner, r.status].some((field) => field.includes(query.value)),
      )
      return (
        <main class="mt">
          <h1>项目列表</h1>
          <section class="mt-card">
            <form
              class="mt-row"
              onSubmit={(e) => {
                e.preventDefault()
                search()
              }}
            >
              <div style="flex:1;min-width:min(100%,12rem)">
                <input
                  aria-label="查询项目"
                  placeholder="项目、负责人或状态"
                  value={keyword.value}
                  onInput={(e) => (keyword.value = (e.target as HTMLInputElement).value)}
                />
              </div>
              <Button type="submit" variant="solid" tone="primary">
                查询
              </Button>
              <Button
                onClick={() => {
                  keyword.value = ''
                  search()
                }}
              >
                重置
              </Button>
              <Button variant="text" onClick={() => load(true)}>
                模拟错误
              </Button>
            </form>
            {state.value === 'error' ? (
              <div role="alert">
                暂时无法加载项目。<Button onClick={() => load()}>重试</Button>
              </div>
            ) : (
              <div class="mt-scroll">
                <div style="min-width:580px">
                  <VxeGrid
                    columns={[
                      { field: 'id', title: '编号', width: 100 },
                      { field: 'name', title: '项目名称' },
                      { field: 'owner', title: '负责人' },
                      { field: 'status', title: '状态' },
                    ]}
                    loading={state.value === 'loading'}
                    data={filtered.slice((page.value - 1) * size.value, page.value * size.value)}
                    emptyText="未找到项目，请更换关键词"
                    rowConfig={{ keyField: 'id', isHover: true, height: rowHeight.value }}
                    border="full"
                    round
                    size="small"
                    showOverflow="tooltip"
                    columnConfig={{ resizable: true, minWidth: 80 }}
                    pagerConfig={{
                      currentPage: page.value,
                      pageSize: size.value,
                      pageSizes: [5, 10, 20, 50],
                      layouts: ['Total', 'Sizes', 'PrevPage', 'Number', 'NextPage'],
                      total: filtered.length,
                    }}
                    onPageChange={({ currentPage, pageSize }) => {
                      page.value = pageSize === size.value ? currentPage : 1
                      size.value = pageSize
                    }}
                  />
                </div>
              </div>
            )}
          </section>
        </main>
      )
    }
  },
})
