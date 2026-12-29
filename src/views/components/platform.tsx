/**
 * 平台方案与组件使用演示页（/components/platform）
 *
 * 覆盖 STYLE-SYSTEM.md 与 COMPONENT-GUIDE.md 的四个平台预设：
 *   • apple-android / apple-c / apple-web：Apple HIG，配色跟随宿主
 *   • apple-saas：macOS HIG 紧凑工作台（28/32/40px、36px 列表）
 *
 * 平台预设通过 setPlatform 挂在 <html> 上，确保 Dialog / Drawer / Select / Toast
 * 等 Portal 弹层也能正确继承当前平台的令牌与尺寸。
 */
import { computed, defineComponent, nextTick, onMounted, ref, watch } from 'vue'
import type { VNodeChild } from 'vue'
import { Moon, Sun } from '@lucide/vue'
import {
  Badge,
  Button,
  Card,
  Dialog,
  Drawer,
  FormItem,
  Input,
  Pagination,
  Select,
  Space,
  Switch,
  Tabs,
  Tag,
  message,
  notification,
  toast,
} from '@/ui'
import { VxeGrid, type VxeGridPropTypes } from 'vxe-table'
import PageContainer from '@/components/PageContainer'
import * as u from '@/styles/utility'
import {
  darkMode,
  platformOptions,
  useTheme,
  type PlatformPreset,
} from '@/styles/useTheme'

interface DemoRow {
  [key: string]: unknown
  id: number
  name: string
  score: number
  status: string
}

const COLUMNS: VxeGridPropTypes.Columns<DemoRow> = [
  { field: 'id', title: '编号', width: 80 },
  { field: 'name', title: '试卷名称', minWidth: 200 },
  { field: 'score', title: '平均分', width: 110 },
  { title: '状态', width: 120, slots: { default: 'status' } },
]

const ROWS: DemoRow[] = [
  { id: 1, name: '2026 行测模拟卷（一）', score: 78, status: '已发布' },
  { id: 2, name: '申论专项突破卷', score: 65, status: '草稿' },
  { id: 3, name: '判断推理高频题库', score: 84, status: '已发布' },
]

export default defineComponent({
  name: 'PlatformComponentsDemo',
  setup() {
    const { platform, setPlatform } = useTheme()

    const keyword = ref('')
    const city = ref<string | undefined>(undefined)
    const notifyOn = ref(true)
    const density = ref<'default' | 'comfortable' | 'compact'>('default')
    const page = ref(1)
    const pageSize = ref(10)
    const activeTab = ref('usage')
    const dialogOpen = ref(false)
    const drawerOpen = ref(false)

    /** 实时读取 <html> 上的关键 CSS 变量，验证平台切换生效 */
    const tokenSnapshot = ref({ control: '', radius: '', canvas: '', primary: '' })
    function refreshSnapshot() {
      nextTick(() => {
        const style = getComputedStyle(document.documentElement)
        tokenSnapshot.value = {
          control: style.getPropertyValue('--ui-control').trim() || '默认',
          radius: style.getPropertyValue('--ui-radius').trim() || '默认',
          canvas: style.getPropertyValue('--apple-canvas').trim() || '—',
          primary: style.getPropertyValue('--apple-primary').trim() || '—',
        }
      })
    }
    onMounted(refreshSnapshot)
    watch(
      [platform, () => darkMode.value],
      () => refreshSnapshot(),
      { flush: 'post' },
    )

    const currentOption = computed(
      () => platformOptions.find((o) => o.name === platform.value) ?? platformOptions[0]!,
    )

    const codeSample = computed(() => {
      const name = platform.value
      const codeMap: Record<PlatformPreset, string> = {
        none: `// 默认方案：使用当前 ThemeName 的基础样式\nsetPlatform('none')`,
        'apple-android': `// 安卓端完整 Apple 方案（48dp 触控、17sp 正文）\nimport { setPlatform } from '@/styles/useTheme'\nsetPlatform('apple-android')\n\n// 局部子树也可用：<section class={u.platformAppleAndroid}>…</section>`,
        'apple-c': `// C 端完整 Apple 方案（44px 控件、18px 圆角、980px 容器）\nimport { setPlatform } from '@/styles/useTheme'\nsetPlatform('apple-c')\n\n// 局部子树也可用：<section class={u.platformAppleC}>…</section>`,
        'apple-web': `// 官网完整 Apple 方案（44px 毛玻璃导航、胶囊 CTA）\nimport { setPlatform } from '@/styles/useTheme'\nsetPlatform('apple-web')\n\n// <nav class="apple-material-nav">…</nav>\n// <Button variant="solid" tone="primary" class="apple-pill">立即体验</Button>`,
        'apple-saas': `// macOS HIG 紧凑后台\nimport { setPlatform, setThemeSync } from '@/styles/useTheme'\nsetThemeSync('apple')\nsetPlatform('apple-saas')\n// <section class="apple-panel" data-apple-density="compact">…</section>`,
        'antd-saas': `// 已弃用的兼容预设；新项目请迁移到 apple-saas。`,
      }
      return codeMap[name]
    })

    function onToggleDark(checked: boolean) {
      darkMode.value = checked
    }

    return () => (
      <PageContainer
        title="平台方案与组件使用"
        subtitle="四端统一 Apple HIG，后台使用 macOS 紧凑工作台。品牌和深浅配色独立。"
      >
        <div class={u.flexCol} style={{ gap: '20px' }}>
          {/* 顶部控制面板 */}
          <section class="apple-panel" style={{ background: 'var(--ui-card)', padding: '20px' }}>
            <div class={u.textSm} style={{ marginBottom: '12px', fontWeight: 600 }}>
              切换平台预设（作用于全局 &lt;html&gt;，Portal 弹层同步生效）
            </div>
            <Space wrap>
              {platformOptions.map((opt) => (
                <Button
                  key={opt.name}
                  size="sm"
                  variant={platform.value === opt.name ? 'solid' : 'outline'}
                  tone={platform.value === opt.name ? 'primary' : 'neutral'}
                  onClick={() => setPlatform(opt.name)}
                >
                  {opt.label}
                </Button>
              ))}
            </Space>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px',
                marginTop: '16px',
                paddingTop: '16px',
                borderTop: '1px solid var(--apple-border-soft, var(--ui-border))',
              }}
            >
              <Space align="center">
                <Switch checked={darkMode.value} onCheckedChange={onToggleDark} />
                <span class={u.textSm}>{darkMode.value ? '深色' : '浅色'}</span>
                <Button
                  size="sm"
                  variant="text"
                  onClick={() => onToggleDark(!darkMode.value)}
                  aria-label="切换明暗"
                >
                  {darkMode.value ? <Moon size={16} /> : <Sun size={16} />}
                </Button>
              </Space>
              <div class={u.textSm} style={{ color: 'var(--apple-label-secondary, var(--ui-muted-foreground))' }}>
                实测令牌：控件高 <code>{tokenSnapshot.value.control}</code> · 圆角 <code>{tokenSnapshot.value.radius}</code> · 画布 <code>{tokenSnapshot.value.canvas}</code> · 主色 <code>{tokenSnapshot.value.primary}</code>
              </div>
            </div>
            <p class={u.textSm} style={{ marginTop: '10px', color: 'var(--apple-label-secondary, var(--ui-muted-foreground))' }}>
              当前方案：{currentOption.value.description}
            </p>
          </section>

          {/* 组件演示 */}
          <Tabs
            activeKey={activeTab.value}
            onChange={(key) => (activeTab.value = String(key))}
            items={[
              {
                key: 'basic',
                label: '按钮 / 表单 / 标签',
                children: (
                  <Space direction="vertical" size="lg" style={{ width: '100%' }}>
                    <Card title="按钮体系（尺寸自动跟随平台 --ui-control-*）">
                      <Space wrap>
                        <Button size="sm" variant="solid" tone="primary">小按钮 sm</Button>
                        <Button variant="solid" tone="primary">默认主按钮</Button>
                        <Button size="lg" variant="solid" tone="primary">大按钮 lg</Button>
                        <Button variant="outline">描边次要</Button>
                        <Button variant="link">链接按钮</Button>
                        <Button variant="solid" tone="danger">危险按钮</Button>
                        <Button variant="solid" tone="primary" class="apple-pill">胶囊 CTA (.apple-pill)</Button>
                      </Space>
                    </Card>

                    <Card title="表单控件">
                      <Space direction="vertical" size="md" style={{ width: '100%' }}>
                        <FormItem label="题库名称" name="title" required>
                          <Input
                            modelValue={keyword.value}
                            {...{ placeholder: '输入题库名称试试焦点环' }}
                            clearable
                            onUpdate:modelValue={(v: string) => (keyword.value = v)}
                          />
                        </FormItem>
                        <FormItem label="归属城市" name="city">
                          <Select.Root
                            value={city.value}
                            onValueChange={(v) => (city.value = v ? String(v) : undefined)}
                          >
                            <Select.Trigger placeholder="请选择城市（下拉为 Portal）" />
                            <Select.Portal>
                              <Select.Positioner>
                                <Select.Popup>
                                  {['北京', '上海', '杭州', '深圳'].map((item) => (
                                    <Select.Item key={item} value={item} label={item}>
                                      {item}
                                    </Select.Item>
                                  ))}
                                </Select.Popup>
                              </Select.Positioner>
                            </Select.Portal>
                          </Select.Root>
                        </FormItem>
                        <Space align="center">
                          <Switch checked={notifyOn.value} onCheckedChange={(v: boolean) => (notifyOn.value = v)} />
                          <span class={u.textSm}>开启学习提醒（开关颜色跟随主色）</span>
                        </Space>
                      </Space>
                    </Card>

                    <Card title="标签与徽标">
                      <Space wrap align="center">
                        <Tag>默认</Tag>
                        <Tag tone="success">已发布</Tag>
                        <Tag tone="warning">待审核</Tag>
                        <Tag closable onClose={() => { message.info('标签已移除') }}>可关闭</Tag>
                        <Badge count={12}><Button variant="outline">消息</Button></Badge>
                        <Badge status="processing" text="同步中" />
                      </Space>
                    </Card>
                  </Space>
                ) as unknown as VNodeChild,
              },
              {
                key: 'table',
                label: '表格 / 分页',
                children: (
                  <div class="apple-panel" data-apple-density={density.value} style={{ background: 'var(--ui-card)' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                        marginBottom: '16px',
                      }}
                    >
                      <Space wrap>
                        <Button variant="solid" tone="primary" onClick={() => { message.success('已新建试卷') }}>新建试卷</Button>
                        <Button variant="outline">批量导出</Button>
                      </Space>
                      <Space align="center">
                        <span class={u.textSm}>表格密度 data-apple-density：</span>
                        {(['default', 'comfortable', 'compact'] as const).map((size) => (
                          <Button
                            key={size}
                            size="sm"
                            variant={density.value === size ? 'solid' : 'outline'}
                            tone={density.value === size ? 'primary' : 'neutral'}
                            onClick={() => (density.value = size)}
                          >
                            {size === 'default' ? '标准 36' : size === 'comfortable' ? '舒适 44' : '紧凑 32'}
                          </Button>
                        ))}
                      </Space>
                    </div>

                    <VxeGrid
                      columns={COLUMNS}
                      data={ROWS}
                      rowConfig={{ keyField: 'id', isHover: true }}
                      border="full"
                      round
                      showOverflow="tooltip"
                      columnConfig={{ resizable: true, minWidth: 80 }}
                      stripe
                      size={density.value === 'compact' ? 'small' : 'medium'}
                    >
                      {{
                        status: ({ row }: { row: DemoRow }) => (
                          <Tag tone={row.status === '已发布' ? 'success' : 'warning'}>{row.status}</Tag>
                        ),
                      }}
                    </VxeGrid>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                      <Pagination
                        current={page.value}
                        pageSize={pageSize.value}
                        total={86}
                        pageSizes={[10, 20, 50]}
                        showSizeChanger
                        showTotal
                        onChange={(current: number, size: number) => {
                          page.value = current
                          pageSize.value = size
                        }}
                      />
                    </div>
                    <p class={u.textSm} style={{ marginTop: '12px', color: 'var(--apple-label-secondary, var(--ui-muted-foreground))' }}>
                      提示：后台 Apple 预设使用标准 36、舒适 44、紧凑 32px 行高，隔行底色与选中态来自语义令牌。
                    </p>
                  </div>
                ) as unknown as VNodeChild,
              },
              {
                key: 'feedback',
                label: '反馈 / 弹窗',
                children: (
                  <Card title="命令式反馈与 Portal 弹层（挂到 body 也能吃到平台令牌）">
                    <Space wrap>
                      <Button variant="outline" onClick={() => { message.success('保存成功') }}>message 轻提示</Button>
                      <Button variant="outline" onClick={() => { toast.success('操作已完成', { description: 'sonner 风格卡片，悬停展开、滑动关闭' }) }}>sonner Toast</Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          void toast.promise(new Promise((r) => setTimeout(r, 1200)), {
                            loading: '正在提交…',
                            success: '提交成功',
                            error: '提交失败',
                          })
                        }}
                      >
                        toast.promise
                      </Button>
                      <Button variant="outline" onClick={() => { notification.info('导入完成', '共导入 120 道题目') }}>notification</Button>
                      <Button variant="solid" tone="primary" onClick={() => (dialogOpen.value = true)}>打开 Modal (520px)</Button>
                      <Button variant="outline" onClick={() => (drawerOpen.value = true)}>打开 Drawer (480px)</Button>
                    </Space>
                  </Card>
                ) as unknown as VNodeChild,
              },
              {
                key: 'usage',
                label: '接入代码速查',
                children: (
                  <Card title="当前方案的代码接入片段（可直接复制）">
                    <pre
                      style={{
                        margin: 0,
                        padding: '16px',
                        borderRadius: '10px',
                        background: 'var(--apple-well, var(--ui-muted))',
                        color: 'var(--ui-foreground)',
                        fontFamily: 'var(--apple-font-mono, monospace)',
                        fontSize: '13px',
                        lineHeight: 1.6,
                        overflowX: 'auto',
                      }}
                    >
                      {codeSample.value}
                    </pre>
                  </Card>
                ) as unknown as VNodeChild,
              },
            ]}
          />
        </div>

        {/* Modal 与 Drawer 放在组件树根层，由 Portal 渲染 */}
        <Dialog.Root open={dialogOpen.value} onOpenChange={(open: boolean) => (dialogOpen.value = open)}>
          <Dialog.Portal>
            <Dialog.Backdrop />
            <Dialog.Popup style={{ width: 'min(92vw, var(--apple-modal-width, 480px))' }}>
              <Dialog.Title>确认发布试卷？</Dialog.Title>
              <Dialog.Description>
                发布后学员将立即可见。当前弹窗圆角、按钮尺寸与色彩均取自平台预设。
              </Dialog.Description>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                <Button variant="outline" onClick={() => (dialogOpen.value = false)}>取消</Button>
                <Button
                  variant="solid"
                  tone="primary"
                  onClick={() => {
                    dialogOpen.value = false
                    message.success('已发布')
                  }}
                >
                  确认发布
                </Button>
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>

        <Drawer.Root
          open={drawerOpen.value}
          onOpenChange={(open: boolean) => (drawerOpen.value = open)}
          side="right"
          size="var(--apple-drawer-width, 440px)"
        >
          <Drawer.Portal>
            <Drawer.Backdrop />
            <Drawer.Popup>
              <Drawer.Title>试卷详情编辑</Drawer.Title>
              <Drawer.Description>后端规范推荐 480px 抽屉承载中等复杂度表单。</Drawer.Description>
              <div style={{ marginTop: '24px' }}>
                <FormItem label="试卷名称" name="drawerTitle" required>
                  <Input
                    modelValue={keyword.value}
                    {...{ placeholder: '请输入试卷名称' }}
                    onUpdate:modelValue={(v: string) => (keyword.value = v)}
                  />
                </FormItem>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                <Button variant="outline" onClick={() => (drawerOpen.value = false)}>取消</Button>
                <Button
                  variant="solid"
                  tone="primary"
                  onClick={() => {
                    drawerOpen.value = false
                    message.success('抽屉已保存')
                  }}
                >
                  保存
                </Button>
              </div>
            </Drawer.Popup>
          </Drawer.Portal>
        </Drawer.Root>
      </PageContainer>
    )
  },
})
