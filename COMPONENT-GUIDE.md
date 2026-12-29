> **现行规范**：四端采用 Apple HIG 新预设（后台 `apple-saas`）。组件契约及原来的业务 API 仍兼容。文中的 AntD 组件对照和迁移示例属于存量适配，不能当作新项目设计。新项目根使用 `theme-apple platform-apple-saas`，详情见 [STYLE-SYSTEM.md](STYLE-SYSTEM.md)。

# 对应组件使用手册（Apple 三端 & AntD SaaS + 苹果令牌）

## 独立安装包

在仓库根目录运行 `pnpm run pack:mist`。将 `artifacts/dist` 中两个 tgz 放入目标应用目录，使用下列命令安装。Vue 和 JSX 编译器采用本项目验证过的版本。

```powershell
pnpm add vue@3.6.0-rc.19 vue-jsx@3.3.0-rc.8 ./mist-tokens-1.1.0.tgz ./mist-ui-1.0.0.tgz
```

```tsx
import { Button, ToastProvider, message } from '@mist/ui'
import '@mist/tokens/theme.css'
import '@mist/ui/style.css'

document.documentElement.classList.add('platform-apple-c')
export default () => (
  <ToastProvider>
    <Button variant="solid" tone="primary" onClick={() => message.success('已保存')}>保存</Button>
  </ToastProvider>
)
```

项目内原有 `@/ui` 导入继续可用。跨项目复制下文示例时，从 `@mist/ui` 导入基础组件，表格和表格类型直接从 `vxe-table` 导入（无自建表格封装）。模板中的 Lucide 图标需安装 `@lucide/vue@1.91.0`。按钮的 icon 插槽放图标，默认插槽放动作文字。弹层与通知的主题跟随 html 上的 class。

查询列表另装 `vxe-table@4.24.16`、`vxe-pc-ui@4.21.28`。按 [表格入口](apps/docs/table.ts) 注册插件与样式，并在挂载前调用 `app.use(table)`。分页事件将 currentPage、pageSize 交给页面，由页面更新数据与总数。可运行示例见 [查询列表](templates/saas/table.tsx)。

> 本手册中的 Vue/TSX 示例对应设计系统宿主模板的自研组件库导出（Base UI 风格复合组件 API，**TSX only，无 `.vue` SFC**）。
> 注：宿主模板 `Input` 的 `placeholder` 为原生属性透传，TSX 严格模式下推荐写成 `{...{ placeholder: '...' }}`。
>
> **导入路径约定（重要）**：代码块中的 `./ui`、`./styles/useTheme`、`./styles/utility` 均为**相对项目 `src/` 根目录**的示意路径，不写死 `@` 别名或固定盘符/绝对路径。实际落地时：
> - 若文件位于 `src/` 直接子级（如 `src/App.tsx`），可直接用 `./ui`、`./styles/useTheme`；
> - 若文件位于 `src/` 子目录（如 `src/views/foo/index.tsx`），按实际层级改为 `../../ui`、`../../styles/useTheme` 等；
> - 若宿主工程已在 `tsconfig.json` 与构建工具中配置了路径别名（例如 `@` 指向 `src`），也可等价替换为别名导入。

> 配套实时演示页：若宿主模板带有 `/components/platform` 路由（菜单「组件示例 → 平台方案与组件」），可在四个平台预设与明暗模式间实时切换；没有该路由时直接按下方代码接入。

## 1. 使用前必知的三件事

1. **平台作用域要包住 Portal 弹层**：
   - `Dialog`、`Drawer`、`Select` 下拉、`Popover`、命令式 `toast` / `message` 默认通过 Portal 挂载到 `<body>`。
   - 若把 `.platform-antd-saas` 只写在一个局部 `<div>` 上，弹出的 Modal/Select/Toast 会落到 `<body>` 下而**丢失平台令牌**。
   - 规则：页面级方案一律用 `setPlatform(...)` 挂到 `<html>`（推荐）；只有不含 Portal 弹层的纯展示片段才用局部子树 class 隔离。
2. **尺寸跟随平台**。控件高度来自 `--ui-control`。默认根字号 16px 时，后台 32px，官网 40px，C 端与 Android 预览 44px。业务样式使用 `min-height: var(--ui-control)`，为大字体保留空间。
3. **组件库复合 API 与 AntD 的差异**：
   - `Select`、`Dialog`、`Drawer` 采用命名空间复合写法（`Select.Root` / `Dialog.Root`），不是 `<Select options={...} />`。
   - 官方 `VxeGrid` 列配置字段是 **`field` / `title` / `slots.default`**（见下文），不是 AntD 的 `dataIndex` / `render`。
4. **宿主严格 `tsc` 类型细节**（下面示例均已遵守）：
   - `Space` 的 `size` 只接受 `'sm' | 'md' | 'lg' | number`（不能写 `'medium'` / `'large'`）。
   - `Button` 的 `onClick`、`Tag` 的 `onClose` 期望返回 `void | boolean`：弹消息请写 `onClick={() => { message.success('...') }}`（块语句包裹，别直接返回 `ToastHandle`）。
   - `Tabs` 的 `items[].children` 类型为 Vue `VNodeChild`：纯文本面板用 `h('div', '文本')`；含复杂 JSX 面板的写 `<div>…</div> as unknown as VNodeChild`（Oxc JSX 的 `Element` 与 Vue `VNodeChild` 类型声明不重叠，运行时即为 VNode，断言零副作用）。

## 2. AntD 组件 ↔ 宿主自研组件对照

| Ant Design 5 | 宿主自研组件（从组件库目录导入，如 `./ui` 或相对路径 `../ui`） | 关键写法 / 受控属性差异 |
|---|---|---|
| `<Button type="primary" size="large">` | `Button`（`variant="solid" tone="primary" size="lg"`） | 尺寸 `sm / md / lg` 自动映射平台控件高；圆角用 `class="apple-pill"` 变胶囊 |
| `<Input placeholder="..." />` | `Input`（`modelValue` + `onUpdate:modelValue`） | 值属性是 `modelValue`，不是 `value` |
| `<Input.TextArea />` | `Textarea` | 同 `modelValue` |
| `<InputNumber />` | `NumberField` | 复合/受控数值输入 |
| `<Select options={...} />` | `Select.Root` + `Select.Trigger` + `Select.Item` | 子节点 `<Select.Item value label>` 声明选项；受控 `value` + `onValueChange` |
| `<AutoComplete />` / `<Cascader />` | `Autocomplete` / `Combobox` | `Combobox` 支持搜索联想与值选择 |
| `<Checkbox />` / `<Radio.Group />` | `Checkbox` / `RadioGroup`（或 `CheckboxGroup`） | `checked` + `onCheckedChange`（Checkbox） |
| `<Switch />` | `Switch` | `checked` + `onCheckedChange` |
| `<Segmented />` | `Segmented` | `value` + `options` + `onChange`（适合做表格密度/视图切换） |
| `<Form>` + `<Form.Item label>` | `Form` / `FormItem`（或 `Field`） | `FormItem` 传 `label`、`required`、`name`、`error` |
| `<Table columns dataSource rowKey>` | 官方 `VxeGrid`（从 `vxe-table` 导入） | `{ field, title, width, slots: { default: "status" } }` + 同名具名插槽 |
| `<Pagination />` | `Pagination` | `current`、`pageSize`、`total`、`onChange(current, size)` |
| `<Tabs items={...} />` | `Tabs` | `activeKey`、`onChange(key)`、`items=[{ key, label, children }]` |
| `<Tag color="success">` / `<Badge count>` | `Tag` / `Badge` | `Tag` 用 `tone="success" | "warning" | ...`；`Badge` 支持 `count`、`isDot`、`status` |
| `<Alert message type>` | `Alert` | 语义 `tone` / 标题正文属性见演示页 `basic.tsx` / `data.tsx` |
| `<Empty />` / `<Skeleton />` | `Empty` / `Skeleton` | 空态与加载占位 |
| `message.success()` | `message` / `toast`（从组件库入口导入，如 `./ui`） | `message` 是 `toast` 的兼容门面；`toast.promise` / `toast.loading` 支持 sonner 式更新 |
| `<Modal open onCancel footer>` | `Dialog.Root` + `Dialog.Popup` + `Dialog.Title` + `Dialog.Description` | `open` + `onOpenChange` 控制显隐；底部按钮自己放在 footer `<div>` 中 |
| `<Drawer open placement="right" width={480}>` | `Drawer.Root`（`side="right"`、`size="480px"`） | `open` + `onOpenChange`；宽度 `size` |
| `<Descriptions>` / `<Steps>` / `<Breadcrumb>` / `<Menu>` | `Descriptions` / `Steps` / `Breadcrumb` / `Menu` | 选中色自动走 `--apple-tint` + `--apple-link` |

## 3. 基础与表单组件代码示例（TSX）

以下代码在任意平台预设下都能自适应尺寸与颜色，**无需按端修改**：

```tsx
import { defineComponent, ref } from 'vue'
import {
  Button, Input, Textarea, Select, Switch, Segmented, FormItem,
  Tag, Badge, Card, Space, message,
} from './ui' // 相对 src/ 根目录；子目录文件请改为 ../ui 等实际相对路径

export default defineComponent({
  setup() {
    const keyword = ref('')
    const city = ref<string | undefined>(undefined)
    const enabled = ref(true)
    const period = ref('日')
    const checked = ref(false)

    return () => (
      <Space direction="vertical" size="lg" style={{ width: '100%' }}>
        {/* 按钮：尺寸随平台变（后端 24/32/40px；移动/C端 32/44/48 或 50px） */}
        <Space wrap>
          <Button variant="solid" tone="primary" size="sm">小按钮</Button>
          <Button variant="solid" tone="primary">主要操作</Button>
          <Button variant="solid" tone="primary" size="lg">大型 CTA</Button>
          <Button variant="outline">次要操作</Button>
          <Button variant="link">文字链接</Button>
          <Button variant="solid" tone="danger">危险操作</Button>
          {/* 官网 / Apple 三端推荐胶囊主按钮 */}
          <Button variant="solid" tone="primary" class="apple-pill">胶囊 CTA</Button>
        </Space>

        {/* 输入与选择 */}
        <Input
          modelValue={keyword.value}
          {...{ placeholder: '搜索课程 / 题库关键词' }}
          clearable
          onUpdate:modelValue={(v: string) => (keyword.value = v)}
        />
        <Textarea modelValue={keyword.value} onUpdate:modelValue={(v: string) => (keyword.value = v)} />

        <Select.Root
          value={city.value}
          onValueChange={(v) => (city.value = v ? String(v) : undefined)}
        >
          <Select.Trigger placeholder="请选择城市" />
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                {['北京', '上海', '杭州'].map((item) => (
                  <Select.Item key={item} value={item} label={item}>{item}</Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>

        {/* 开关、分段器 */}
        <Space align="center">
          <Switch checked={enabled.value} onCheckedChange={(v: boolean) => (enabled.value = v)} />
          <Segmented
            value={period.value}
            options={['日', '周', '月']}
            onChange={(v) => (period.value = String(v))}
          />
        </Space>

        {/* 表单行 */}
        <FormItem label="题库名称" name="title" required>
          <Input
            modelValue={keyword.value}
            {...{ placeholder: '请输入题库名称' }}
            onUpdate:modelValue={(v: string) => (keyword.value = v)}
          />
        </FormItem>

        {/* 标签与徽标 */}
        <Space wrap>
          <Tag>默认</Tag>
          <Tag tone="success">已发布</Tag>
          <Tag tone="warning">待审核</Tag>
          <Tag closable onClose={() => { message.info('已移除标签') }}>可关闭</Tag>
          <Badge count={12}><Button variant="outline">消息</Button></Badge>
          <Badge status="processing" text="同步中" />
        </Space>

        {/* 卡片 */}
        <Card title="今日学习概览" hoverable>
          <p>卡片背景、圆角与阴影全部来自当前平台令牌。</p>
          <Button variant="outline" onClick={() => { message.success('操作成功') }}>触发轻提示</Button>
        </Card>
      </Space>
    )
  },
})
```

## 4. 数据展示：表格与分页（后端核心场景）

后端在 `.platform-antd-saas` 下自动获得：14px 字号、雾白表头（`#F6F5F8` / 深 `#121212`）、淡紫行 hover（6% 雾紫）、8px 圆角外框。表格密度通过外层 `data-antd-size` 控制：

```tsx
import { defineComponent, ref } from 'vue'
import { Button, Pagination, Space, Tag } from './ui' // 按文件相对 ui 目录的实际位置调整
import { VxeGrid, type VxeGridPropTypes } from 'vxe-table'

type Row = { id: number; name: string; score: number; status: string }

const columns: VxeGridPropTypes.Columns<Row> = [
  { field: 'id', title: 'ID', width: 80 },
  { field: 'name', title: '试卷名称', minWidth: 200 },
  { field: 'score', title: '平均分', width: 110 },
  { title: '状态', width: 120, slots: { default: 'status' } }, // 官方列插槽与下方插槽名对应
]

const rows: Row[] = [
  { id: 1, name: '2026 行测模拟卷（一）', score: 78, status: '已发布' },
  { id: 2, name: '申论专项突破卷', score: 65, status: '草稿' },
]

export default defineComponent({
  setup() {
    const current = ref(1)
    const pageSize = ref(10)
    const density = ref<'default' | 'middle' | 'small'>('default')

    return () => (
      // data-antd-size 驱动 cell padding：default 16 / middle 12 / small 8
      <div class="antd-page-card" data-antd-size={density.value}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
          <Space>
            <Button variant="solid" tone="primary">新建试卷</Button>
            <Button variant="outline">批量导出</Button>
          </Space>
          <Space>
            <Button
              variant={density.value === 'default' ? 'solid' : 'outline'}
              onClick={() => (density.value = 'default')}
            >默认</Button>
            <Button
              variant={density.value === 'middle' ? 'solid' : 'outline'}
              onClick={() => (density.value = 'middle')}
            >中等</Button>
            <Button
              variant={density.value === 'small' ? 'solid' : 'outline'}
              onClick={() => (density.value = 'small')}
            >紧凑</Button>
          </Space>
        </div>

        <VxeGrid columns={columns} data={rows} rowConfig={{ keyField: "id" }} border="full" round>
          {{
            // 具名插槽自定义单元格：函数参数解构 { row }
            status: ({ row }: { row: Row }) => (
              <Tag tone={row.status === '已发布' ? 'success' : 'warning'}>{row.status}</Tag>
            ),
          }}
        </VxeGrid>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
          <Pagination
            current={current.value}
            pageSize={pageSize.value}
            total={86}
            pageSizes={[10, 20, 50]}
            showSizeChanger
            showTotal
            onChange={(page: number, size: number) => {
              current.value = page
              pageSize.value = size
            }}
          />
        </div>
      </div>
    )
  },
})
```

> 全部交互表格直接使用 `vxe-table`（模板已全局注册并桥接 `--vxe-ui-table-*`）：`.platform-antd-saas` 已把 `--vxe-ui-table-header-background-color` 映射到 `--apple-canvas`、行 hover 映射到淡紫 `--ant-table-row-hover-bg`，无需额外改色。

## 5. 标签页 Tabs 与反馈组件（toast / Dialog / Drawer）

```tsx
import { defineComponent, h, ref } from 'vue'
import { Button, Dialog, Drawer, Tabs, toast, message, notification } from './ui' // 按相对路径调整

export default defineComponent({
  setup() {
    const tab = ref('overview')
    const modalOpen = ref(false)
    const drawerOpen = ref(false)

    return () => (
      <div>
        <Tabs
          activeKey={tab.value}
          onChange={(key) => (tab.value = String(key))}
          items={[
            { key: 'overview', label: '数据概览', children: h('div', '概览内容') },
            { key: 'config', label: '参数配置', children: h('div', '配置表单') },
          ]}
        />

        {/* 后端：轻提示用 message/toast；复杂异步用 toast.promise；系统级通知用 notification */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '16px' }}>
          <Button variant="outline" onClick={() => { message.success('保存成功') }}>保存（轻提示）</Button>
          <Button
            variant="outline"
            onClick={() => {
              void toast.promise(new Promise((r) => setTimeout(r, 1200)), {
                loading: '正在提交…',
                success: '提交成功',
                error: '提交失败，请重试',
              })
            }}
          >异步提交（promise）</Button>
          <Button
            variant="outline"
            onClick={() => { notification.info('导入完成', '共导入 120 道题目') }}
          >系统通知</Button>

          {/* Modal：AntD 规范默认宽 520px（var(--ant-modal-width)） */}
          <Button variant="solid" tone="primary" onClick={() => (modalOpen.value = true)}>打开弹窗</Button>
          <Dialog.Root open={modalOpen.value} onOpenChange={(open: boolean) => (modalOpen.value = open)}>
            <Dialog.Portal>
              <Dialog.Backdrop />
              <Dialog.Popup style={{ width: 'min(92vw, var(--ant-modal-width, 480px))' }}>
                <Dialog.Title>确认发布试卷</Dialog.Title>
                <Dialog.Description>
                  发布后学员将立即看到这套试卷，是否继续？
                </Dialog.Description>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                  <Button variant="outline" onClick={() => (modalOpen.value = false)}>取消</Button>
                  <Button
                    variant="solid"
                    tone="primary"
                    onClick={() => { modalOpen.value = false; message.success('已发布') }}
                  >确认发布</Button>
                </div>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>

          {/* Drawer：后端详情/编辑抽屉用 480px（var(--ant-drawer-width)），复杂详情 736px */}
          <Button variant="outline" onClick={() => (drawerOpen.value = true)}>打开抽屉</Button>
          <Drawer.Root
            open={drawerOpen.value}
            onOpenChange={(open: boolean) => (drawerOpen.value = open)}
            side="right"
            size="var(--ant-drawer-width, 480px)"
          >
            <Drawer.Portal>
              <Drawer.Backdrop />
              <Drawer.Popup>
                <Drawer.Title>编辑试卷详情</Drawer.Title>
                <Drawer.Description>字段 6–15 个时优先用抽屉承载。</Drawer.Description>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                  <Button variant="outline" onClick={() => (drawerOpen.value = false)}>取消</Button>
                  <Button variant="solid" tone="primary" onClick={() => (drawerOpen.value = false)}>保存</Button>
                </div>
              </Drawer.Popup>
            </Drawer.Portal>
          </Drawer.Root>
        </div>
      </div>
    )
  },
})
```

## 6. 平台预设与主题切换代码（Vue 宿主模板）

```ts
// 路径相对 src/ 根目录示意；子目录文件按层级改为 ../styles/...，或换成工程已配置的路径别名
import { setPlatform, getPlatform, setTheme, setThemeSync, useTheme, type PlatformPreset } from './styles/useTheme'
import * as u from './styles/utility'

// 1) 切换平台（写入 <html> 的 .platform-* 与 data-platform，不改动明暗状态）
setPlatform('apple-android')  // 安卓完整 Apple
setPlatform('apple-c')        // C 端完整 Apple
setPlatform('apple-web')      // 官网完整 Apple
setPlatform('antd-saas')      // 后端 AntD 组件规范 + 苹果令牌
setPlatform('none')           // 还原

// 2) 纯调色板（不带平台尺寸约束，适合局部卡片或自由组合）
setThemeSync('apple')         // theme-apple：浅雾白 / 深黑底淡紫

// 3) 切换明暗（深色 = 黑底 #121212 + 淡紫 #C0B2E5，浅色 = 雾白 #F6F5F8）
const { toggleTheme, isDark } = useTheme()
await toggleTheme({ animate: false })

// 4) 局部子树 class 常量
// u.platformAppleAndroid / u.platformAppleC / u.platformAppleWeb / u.platformAntdSaas
// u.appleTheme / u.mistTheme
```

### 平台切换路由守卫推荐写法（后端与前台共存于一个工程时）
按路由 meta 声明平台，进入页面自动切换、离开后台子系统恢复：

```ts
// router meta 扩展：meta.platform = 'antd-saas' | 'apple-c' | ...
router.afterEach((to) => {
  const platform = (to.meta.platform as PlatformPreset | undefined) ?? 'none'
  setPlatform(platform)
})
```
若仅个别后台子系统用 AntD 方案、官网整站用 Apple 方案，推荐官网应用与后端应用独立部署（各自设默认平台），避免单页来回切换整页令牌闪烁。

## 7. React AntD v5 原版组件用法（后端非 Vue 工程时）

复制 `assets/antd-apple-theme.ts` 到工程（导出 `getAntdAppleTheme(isDark)`，零 `antd` 依赖）：

```tsx
import { useState } from 'react'
import {
  ConfigProvider, theme as antdTheme, Button, Input, Select, Table, Tag,
  Card, Form, Modal, Drawer, Pagination, Space, message,
} from 'antd'
import { PlusOutlined, SearchOutlined } from '@ant-design/icons'
import { getAntdAppleTheme } from './styles/antd-apple-theme'

export default function AdminPage() {
  const [isDark, setIsDark] = useState(false)
  const [open, setOpen] = useState(false)
  const [msgApi, contextHolder] = message.useMessage()

  // 深色：先 darkAlgorithm 计算，再用 getAntdAppleTheme(true) 覆盖为黑底淡紫 + 深字主按钮
  const mergedTheme = {
    ...getAntdAppleTheme(isDark),
    algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  }

  return (
    <ConfigProvider theme={mergedTheme}>
      {contextHolder}
      <div style={{ minHeight: '100vh', background: 'var(--ant-color-bg-layout)', padding: 24 }}>
        <Card
          title={<span style={{ fontSize: 20, fontWeight: 600 }}>试卷管理</span>}
          extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>新建试卷</Button>}
        >
          <Space style={{ marginBottom: 16 }} wrap>
            <Input placeholder="搜索试卷名称" prefix={<SearchOutlined />} style={{ width: 240 }} allowClear />
            <Select
              placeholder="状态筛选"
              style={{ width: 160 }}
              options={[{ value: 'published', label: '已发布' }, { value: 'draft', label: '草稿' }]}
            />
            <Button type="primary">查询</Button>
            <Button>重置</Button>
            <Button type="text" onClick={() => setIsDark(!isDark)}>切换{isDark ? '浅色' : '深色'}</Button>
          </Space>

          <Table
            rowKey="id"
            dataSource={[{ id: 1, name: '行测模拟卷', status: 'published' }]}
            columns={[
              { title: 'ID', dataIndex: 'id', width: 80 },
              { title: '试卷名称', dataIndex: 'name' },
              {
                title: '状态',
                dataIndex: 'status',
                render: (s: string) => <Tag color={s === 'published' ? 'success' : 'warning'}>{s === 'published' ? '已发布' : '草稿'}</Tag>,
              },
            ]}
            pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
          />
        </Card>

        <Modal
          title="新建试卷"
          open={open}
          width={520} // 对应 --ant-modal-width
          onCancel={() => setOpen(false)}
          onOk={() => { setOpen(false); msgApi.success('创建成功') }}
        >
          <Form layout="vertical">
            <Form.Item label="试卷名称" required>
              <Input {...{ placeholder: '请输入试卷名称' }} />
            </Form.Item>
          </Form>
        </Modal>

        <Drawer title="编辑详情" open={false} width={480} onClose={() => {}} />
      </div>
    </ConfigProvider>
  )
}
```

注意：若外层没有在 `<html>` 挂 `.platform-antd-saas`（上面代码里的 `var(--ant-color-bg-layout)` 来自该 class），可在根容器加上 `className="platform-antd-saas"` 并引入 `mist-apple-tokens.css`，或者直接使用 `ConfigProvider` 主题变量（`theme.useToken()`）。建议两者同时挂上：CSS 变量供自定义布局 div 用，ConfigProvider 供 AntD 组件内部用。

## 8. 常见误用与纠正（Code Review 重点）

| 误用（Don't） | 正确做法（Do） | 原因 |
|---|---|---|
| 后端输入框写死 `style={{ height: '44px' }}` | 不写死，让 `--ui-control` 生效（后端自动 32px） | 44px 是 Apple 移动端触控尺寸，后端会臃肿 |
| 深色主按钮背景设成 `#C0B2E5` 又手动写 `color: #fff` | 文字用 `var(--apple-on-primary)`（深 `#23212B`） | 浅淡紫配白字对比度不足 2:1 |
| 把页面底色直接写成 `#fff` 或 `#F5F5F7` | `background: var(--apple-canvas)` | 忽略宿主主题切换 |
| 官网 Hero 标题用默认正文字号加粗、字距 0 | `.apple-display`（56px 基准、600 字重、-0.022em 紧字距） | 苹果官网标志性版式 |
| 在局部 `<div class="platform-antd-saas">` 里直接弹 `Dialog` / `Select` 下拉并疑惑样式没生效 | 改用 `setPlatform('antd-saas')` 挂到 `<html>` | Portal 弹层挂载到 `body`，脱离了局部 class 祖先链 |
| 将 AntD 列配置 `{ dataIndex: 'name', render: ... }` 用于 VxeGrid | `{ field: 'name', title: '名称', slots: { default: 'status' } }` + 具名插槽 | 直接采用官方 VXE 列契约 |
| AntD 原版菜单保留左侧竖向蓝条 | 主题 token 里 `Menu.activeBarBorderWidth: 0` + 主题选中底色 | 苹果侧栏用色块选中而非亮条 |

## 三端组件及第三方适配

文档站 #components/lab 以真实 Web 组件展示三端设备尺寸和同一组业务状态；#components/third-party 使用实际 VXE 4.21.28 / 4.24.16 组件。Android 与 iOS 使用宿主原生 Compose / SwiftUI 源文件，不以 WebView 替代。详见 [三端组件](templates/native-components/README.md)、[VXE 样式桥接](templates/integrations/README.md)、[Android](templates/android-native/README.md)、[iOS](templates/ios-native/README.md)。构建后原生交接集中 tokens/dist/android 与 tokens/dist/ios。动态颜色与减少动画由宿主语义 token 驱动，而不是写死第三方主题。
