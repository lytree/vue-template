import { computed, defineComponent, h, ref } from 'vue'
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Card,
  Carousel,
  Collapse,
  Countdown,
  Descriptions,
  Empty,
  Image,
  Pagination,
  Progress,
  ScrollArea,
  Skeleton,
  SkeletonItem,
  Statistic,
  Table,
  Tag,
  Timeline,
  Tree,
} from '@/ui'
import type { TableColumn, TimelineItem, TreeNodeData } from '@/ui'
import { ChevronLeft, ChevronRight } from '@lucide/vue'

import PageContainer from '@/components/PageContainer'
import DemoBlock from '@/components/DemoBlock'
import * as u from '@/styles/utility'
import s from './data.module.scss'

type Row = {
  id: number
  name: string
  email: string
  score: number
}

const ROWS: Row[] = Array.from({ length: 5 }, (_, index) => ({
  id: index + 1,
  name: `成员 ${index + 1}`,
  email: `user${index + 1}@example.com`,
  score: 60 + index * 5,
}))

const TABLE_COLUMNS: TableColumn[] = [
  { field: 'id', title: '编号', width: 90 },
  { field: 'name', title: '姓名', width: 120 },
  { field: 'email', title: '邮箱', minWidth: 200 },
  { title: '评分', width: 120, slot: 'score' },
]

const V2_COLUMNS: TableColumn[] = [
  { field: 'id', title: '编号', width: 90 },
  { field: 'name', title: '姓名', width: 140 },
  { field: 'email', title: '邮箱', width: 220 },
  { field: 'score', title: '评分', width: 100 },
]

const V2_ROWS = Array.from({ length: 200 }, (_, index) => ({
  id: index + 1,
  name: `成员 ${index + 1}`,
  email: `user${index + 1}@example.com`,
  score: 60 + (index % 40),
}))

const TREE_NODES: TreeNodeData[] = [
  {
    key: '1',
    title: '一级 1',
    children: [
      { key: '1-1', title: '二级 1-1' },
      { key: '1-2', title: '二级 1-2' },
    ],
  },
  {
    key: '2',
    title: '一级 2',
    children: [{ key: '2-1', title: '二级 2-1' }],
  },
]

const TREE_V2_NODES: TreeNodeData[] = Array.from({ length: 200 }, (_, index) => ({
  key: String(index + 1),
  title: `节点 ${index + 1}`,
}))

const IMG_SRC =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180">' +
      '<rect width="320" height="180" fill="#1677ff"/>' +
      '<text x="160" y="98" font-size="20" fill="#ffffff" text-anchor="middle">自建 UI Image</text>' +
      '</svg>',
  )

const COUNTDOWN_MS = 1000 * 60 * 60 * 26 + 1000 * 61

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export default defineComponent({
  name: 'ComponentsDataPage',
  setup() {
    const page = ref(1)
    const pageSize = ref(10)
    const activeNames = ref<string[]>(['1'])
    const calendarDate = ref(new Date())
    const treeChecked = ref<string[]>(['1-1'])

    const infiniteItems = ref(
      Array.from({ length: 12 }, (_, i) => ({ id: i + 1, label: `条目 ${i + 1}` })),
    )
    const infiniteLoading = ref(false)
    const infiniteFinished = ref(false)

    function loadMore() {
      if (infiniteLoading.value || infiniteFinished.value) return
      infiniteLoading.value = true
      // 模拟接口请求延迟
      window.setTimeout(() => {
        const start = infiniteItems.value.length
        infiniteItems.value.push(
          ...Array.from({ length: 8 }, (_, i) => ({
            id: start + i + 1,
            label: `条目 ${start + i + 1}`,
          })),
        )
        infiniteLoading.value = false
        if (infiniteItems.value.length >= 36) infiniteFinished.value = true
      }, 600)
    }

    function onInfiniteScroll(event: Event) {
      const el = event.target as HTMLElement
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 24) loadMore()
    }

    const calendarTitle = computed(
      () => `${calendarDate.value.getFullYear()} 年 ${calendarDate.value.getMonth() + 1} 月`,
    )

    const calendarCells = computed(() => {
      const base = calendarDate.value
      const year = base.getFullYear()
      const month = base.getMonth()
      const firstWeekday = new Date(year, month, 1).getDay()
      const days = new Date(year, month + 1, 0).getDate()
      const prevDays = new Date(year, month, 0).getDate()

      const cells: Array<{ key: string; day: number; outside: boolean; date: Date }> = []

      for (let i = firstWeekday - 1; i >= 0; i -= 1) {
        const day = prevDays - i
        cells.push({ key: `prev-${day}`, day, outside: true, date: new Date(year, month - 1, day) })
      }
      for (let day = 1; day <= days; day += 1) {
        cells.push({ key: `cur-${day}`, day, outside: false, date: new Date(year, month, day) })
      }
      let next = 1
      while (cells.length % 7 !== 0) {
        cells.push({ key: `next-${next}`, day: next, outside: true, date: new Date(year, month + 1, next) })
        next += 1
      }
      return cells
    })

    function shiftMonth(delta: number) {
      const base = calendarDate.value
      calendarDate.value = new Date(base.getFullYear(), base.getMonth() + delta, 1)
    }

    const timelineItems: TimelineItem[] = [
      { content: '创建项目模板', time: '2026-09-01', color: 'var(--ui-primary)' },
      { content: '接入自建 UI 与 shadcn/ui 令牌', time: '2026-09-05', color: 'var(--ui-success)' },
      { content: '完成组件示例补充', time: '2026-09-10', color: 'var(--ui-warning)' },
      { content: '补充单元测试', time: '待办' },
    ]

    return () => (
      <PageContainer
        title="数据展示"
        subtitle="表格、树、分页、标签等数据类组件的 TSX 调用。表格的自定义列要用对象字面量写具名插槽。"
      >
        {{
          default: () => (
            <div class={u.stackCol}>
              <DemoBlock
                title="Table"
                desc="columns 传列配置；普通列用 field，自定义列在 columns 里写 slot，再用同名具名插槽渲染。"
                block
              >
                <Table columns={TABLE_COLUMNS} data={ROWS} rowKey="id">
                  {{
                    score: ({ row }: { row: Row }) => (
                      <Tag tone={row.score >= 75 ? 'success' : 'warning'}>
                        {row.score}
                      </Tag>
                    ),
                  }}
                </Table>
              </DemoBlock>

              <DemoBlock
                title="Table · 虚拟滚动"
                desc="固定 height 并开启 virtualY，200 行只渲染可视区域，适合大数据量列表。"
                block
              >
                <Table columns={V2_COLUMNS} data={V2_ROWS} height={260} virtualY />
              </DemoBlock>

              <DemoBlock
                title="Pagination"
                desc="分页。current / pageSize 受控，onChange 同时回传页码与每页条数。"
                block
              >
                <Pagination
                  current={page.value}
                  pageSize={pageSize.value}
                  total={86}
                  pageSizes={[10, 20, 50]}
                  showSizeChanger
                  showQuickJumper
                  showTotal
                  onChange={(current: number, size: number) => {
                    page.value = current
                    pageSize.value = size
                  }}
                />
              </DemoBlock>

              <DemoBlock title="Tag" desc="标签；tone 控制语义色，variant 控制填充风格，closable 支持关闭。">
                <Tag>默认</Tag>
                <Tag tone="primary">主要</Tag>
                <Tag tone="success">成功</Tag>
                <Tag tone="warning">警告</Tag>
                <Tag tone="danger">危险</Tag>
                <Tag tone="info">信息</Tag>
                <Tag tone="primary" variant="filled">
                  深色
                </Tag>
                <Tag tone="success" variant="outlined">
                  朴素
                </Tag>
                <Tag tone="primary" class={s.tagRound}>
                  圆角
                </Tag>
                <Tag tone="danger" closable>
                  可关闭
                </Tag>
                <Tag tone="info" size="sm">
                  小号
                </Tag>
              </DemoBlock>

              <DemoBlock title="Progress" desc="进度条；type 支持 line / circle / dashboard，status 切换结果态。">
                <div class={s.progressWrap}>
                  <Progress percent={68} />
                  <Progress percent={100} status="success" />
                  <Progress percent={42} />
                  <Progress percent={24} status="exception" />
                  <Progress percent={75} strokeWidth={16} striped />
                </div>
                <div class={s.progressCircleRow}>
                  <Progress type="circle" percent={72} />
                  <Progress type="dashboard" percent={48} />
                </div>
              </DemoBlock>

              <DemoBlock
                title="Tree"
                desc="树形控件；nodes 用 key 作为唯一标识，defaultExpandAll 默认展开，checkable 开启父子联动勾选。"
                block
              >
                <Tree
                  nodes={TREE_NODES}
                  defaultExpandAll
                  checkable
                  defaultCheckedKeys={treeChecked.value}
                  onCheck={(keys: Array<string | number>) =>
                    (treeChecked.value = keys.map(String))
                  }
                  class={s.maxWmd}
                />
              </DemoBlock>

              <DemoBlock
                title="Tree · 大数据量"
                desc="Tree 没有内置虚拟滚动；节点量大时用 ScrollArea 限定高度，让容器承担滚动。"
                block
              >
                <ScrollArea class={s.treeV2Box} type="hover">
                  <Tree nodes={TREE_V2_NODES} />
                </ScrollArea>
              </DemoBlock>

              <DemoBlock title="Badge" desc="徽标；count 传数字，isDot 只显示小圆点，status + text 展示状态文本。">
                <Badge count={12}>
                  <div class={s.badgeSlot}>消息</div>
                </Badge>
                <Badge count={200} maxCount={99}>
                  <div class={s.badgeSlot}>上限</div>
                </Badge>
                <Badge isDot>
                  <div class={s.badgeSlot}>圆点</div>
                </Badge>
                <Badge status="processing" text="new" />
              </DemoBlock>

              <DemoBlock
                title="Avatar / AvatarGroup"
                desc="头像；Avatar.Root 包裹 Avatar.Image 与 Avatar.Fallback，AvatarGroup 用 max 限制折叠数量。"
              >
                <Avatar.Root size={44} class={s.avatarPrimary}>
                  <Avatar.Fallback>V</Avatar.Fallback>
                </Avatar.Root>
                <Avatar.Root size={44} shape="square" class={s.avatarSuccess}>
                  <Avatar.Fallback>A</Avatar.Fallback>
                </Avatar.Root>
                <Avatar.Root size={44}>
                  <Avatar.Image src={IMG_SRC} alt="头像" />
                </Avatar.Root>
                <AvatarGroup max={3}>
                  {['V', 'A', 'N', 'T'].map((text) => (
                    <Avatar.Root key={text} class={s.avatarPrimary}>
                      <Avatar.Fallback>{text}</Avatar.Fallback>
                    </Avatar.Root>
                  ))}
                </AvatarGroup>
              </DemoBlock>

              <DemoBlock
                title="Skeleton / SkeletonItem"
                desc="骨架屏；Skeleton 用 rows 或 avatar / title / paragraph 组合，SkeletonItem 用 variant 指定占位形状。"
                block
              >
                <div class={s.skeletonRow}>
                  <Skeleton rows={3} animated />
                  <div class={s.skeletonInline}>
                    <SkeletonItem variant="circle" width={48} height={48} />
                    <div class={s.skeletonTextCol}>
                      <SkeletonItem variant="text" width="40%" />
                      <SkeletonItem variant="text" width="70%" />
                    </div>
                  </div>
                </div>
              </DemoBlock>

              <DemoBlock
                title="Carousel"
                desc="走马灯；height 固定可视高度，autoplay 开启自动播放，interval 控制切换间隔。"
              >
                <Carousel autoplay interval={3500} height="160px" class={s.carousel}>
                  {['#1677ff', '#52c41a', '#faad14'].map((bg, index) => (
                    <div key={bg} class={s.carouselSlide} style={{ background: bg }}>
                      第 {index + 1} 屏
                    </div>
                  ))}
                </Carousel>
              </DemoBlock>

              <DemoBlock
                title="Descriptions"
                desc="描述列表；items 传 label / children，column 控制每行列数，bordered 开启边框。"
                block
              >
                <Descriptions
                  title="账号信息"
                  column={3}
                  bordered
                  items={[
                    { label: '用户名', children: 'admin' },
                    { label: '角色', children: '管理员' },
                    {
                      label: '状态',
                      children: h(Tag, { tone: 'success', variant: 'outlined' }, () => '正常'),
                    },
                    { label: '邮箱', children: 'admin@example.com', span: 3 },
                  ]}
                />
              </DemoBlock>

              <DemoBlock
                title="Image"
                desc="图片；preview 开启内置大图预览，fit 控制填充方式，加载失败走 fallback 插槽。"
                block
              >
                <div class={s.imageGrid}>
                  <Image src={IMG_SRC} fit="cover" width={160} height={90} />
                  <Image
                    src={IMG_SRC}
                    fit="contain"
                    width={160}
                    height={90}
                    preview
                    previewSrcList={[IMG_SRC]}
                  />
                  <Image width={160} height={90}>
                    {{
                      fallback: () => <Empty size="sm" description="加载失败" />,
                    }}
                  </Image>
                </div>
              </DemoBlock>

              <DemoBlock
                title="Statistic"
                desc="统计数值；precision 控制小数位，前缀后缀可用 prop 或具名插槽。"
              >
                <Statistic title="活跃用户" value={128460} />
                <Statistic title="转化率" value={0.6824} precision={2} suffix="%" />
                <Statistic title="营收" value={9876543.21} precision={2}>
                  {{
                    prefix: () => <span class={u.textBase}>¥</span>,
                  }}
                </Statistic>
              </DemoBlock>

              <DemoBlock
                title="Countdown"
                desc="倒计时；value 传剩余毫秒数，天数为 0 时自动隐藏「天」位。"
              >
                <Countdown value={COUNTDOWN_MS} class={s.countdown} />
              </DemoBlock>

              <DemoBlock
                title="Timeline"
                desc="时间线；items 传 content / time，color 控制节点颜色。"
              >
                <Timeline class={s.maxWxl} items={timelineItems} />
              </DemoBlock>

              <DemoBlock
                title="Collapse"
                desc="折叠面板；activeKey 是展开项 key 的数组，items 用 label 传标题、children 传内容。"
                block
              >
                <Collapse
                  activeKey={activeNames.value}
                  onChange={(value: string | string[]) =>
                    (activeNames.value = Array.isArray(value) ? value : [value])
                  }
                  class={s.maxWxl}
                  items={[
                    {
                      key: '1',
                      label: '用 label 属性',
                      children: h(
                        'div',
                        { class: s.textSmSecondary },
                        '这是通过 label 属性传标题的写法，内容走 children。',
                      ),
                    },
                    {
                      key: '2',
                      label: h('span', { class: u.fontMedium }, '用 label 节点'),
                      children: h(
                        'div',
                        { class: s.textSmSecondary },
                        '需要自定义标题结构时，label 直接传任意节点。',
                      ),
                    },
                  ]}
                />
              </DemoBlock>

              <DemoBlock
                title="Card"
                desc="卡片；title 可用 prop 传字符串，也可用 title 具名插槽传节点，hoverable 开启悬停阴影。"
              >
                <div class={s.cardRow}>
                  <Card title="属性标题" class={s.cardSmall}>
                    <div class={s.cardBody}>title 直接传字符串。</div>
                  </Card>
                  <Card hoverable class={s.cardSmall}>
                    {{
                      title: () => <span class={s.cardHeader}>具名插槽标题</span>,
                      default: () => <div class={s.cardBody}>hoverable 悬停有阴影。</div>,
                    }}
                  </Card>
                </div>
              </DemoBlock>

              <DemoBlock title="Empty" desc="空状态；description 可传字符串，也可用 description 插槽替换文案。">
                <Empty description="暂无数据" />
                <Empty>
                  {{
                    description: () => <span class={u.textSm}>自定义描述插槽</span>,
                  }}
                </Empty>
              </DemoBlock>

              <DemoBlock
                title="Calendar · 原生实现"
                desc="自建 UI 没有日历组件，这里用原生日期网格实现：月份切换、日期选中，外部只维护一个 Date。"
                block
              >
                <div class={s.calendarBox}>
                  <div class={s.calendarHeader}>
                    <Button
                      variant="text"
                      size="sm"
                      aria-label="上一月"
                      onClick={() => shiftMonth(-1)}
                    >
                      {h(ChevronLeft, { size: 16 })}
                    </Button>
                    <span class={s.calendarTitle}>{calendarTitle.value}</span>
                    <Button
                      variant="text"
                      size="sm"
                      aria-label="下一月"
                      onClick={() => shiftMonth(1)}
                    >
                      {h(ChevronRight, { size: 16 })}
                    </Button>
                  </div>
                  <div class={s.calendarGrid}>
                    {WEEKDAYS.map((weekday) => (
                      <span key={weekday} class={s.calendarWeekday}>
                        {weekday}
                      </span>
                    ))}
                  </div>
                  <div class={s.calendarGrid}>
                    {calendarCells.value.map((cell) => (
                      <button
                        key={cell.key}
                        type="button"
                        class={s.calendarCell}
                        data-outside={cell.outside || undefined}
                        data-selected={
                          toDateKey(cell.date) === toDateKey(calendarDate.value) || undefined
                        }
                        onClick={() => (calendarDate.value = cell.date)}
                      >
                        {cell.day}
                      </button>
                    ))}
                  </div>
                </div>
              </DemoBlock>

              <DemoBlock
                title="无限滚动 · 原生实现"
                desc="自建 UI 没有无限滚动指令，直接监听容器的 scroll 事件，距底部不足 24px 时加载下一页。"
                block
              >
                <div class={s.infiniteBox} onScroll={onInfiniteScroll}>
                  {infiniteItems.value.map((item) => (
                    <div key={item.id} class={s.infiniteItem}>
                      {item.label}
                    </div>
                  ))}
                  {infiniteLoading.value ? (
                    <div class={s.infiniteTip}>加载中…</div>
                  ) : infiniteFinished.value ? (
                    <div class={s.infiniteTip}>没有更多了</div>
                  ) : (
                    <div class={s.infiniteTip}>下滑加载更多</div>
                  )}
                </div>
              </DemoBlock>
            </div>
          ),
        }}
      </PageContainer>
    )
  },
})
