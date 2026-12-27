# 端与平台样式设计方案（Apple HIG × 雾白紫色调 × AntD 组件范式）

> 适用范围：安卓端、C 端（H5 / Web）、官网、后端 SaaS 管理系统。
> 实现位置：`src/styles/platforms.scss`（平台令牌与构件类）、`src/styles/antdAppleTheme.ts`（AntD v5 `ConfigProvider` 主题对象）、`src/styles/useTheme.ts`（`setPlatform` / `setTheme`）。
> 配套资料：
> - 组件使用手册：[COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md)（AntD ↔ 自研组件映射、可编译 TSX/JSX 示例、常见误用纠正）
> - 在线演示页：路由 **`/components/platform`**（菜单「组件示例 → 平台方案与组件」，源码 `src/views/components/platform.tsx`）
> - 全局可复用 Skill：`mist-apple-ui`（完整包随仓库收录于 [`./skills/mist-apple-ui/`](./skills/mist-apple-ui/SKILL.md)；需要跨项目触发时，将整个目录复制到所用客户端的全局 skills 目录即可，文档内一律按相对 `SKILL.md` 的路径解析，不写死安装位置）

---

## 1. 总体方案矩阵

把「平台组件/交互范式」与「视觉样式令牌」拆成正交两层，避免不同端互相串味：

| 端 / 场景 | 设计方案（结构与交互语言） | 组件体系 | 视觉样式令牌 | 平台预设值 | CSS class / 属性 |
|---|---|---|---|---|---|
| **安卓端** | **完整 Apple HIG 移动方案** | Apple 规范组件（分组列表、底部 Tab、原生感控件） | 浅色雾白 / 深色黑底+淡紫 | `apple-android` | `.platform-apple-android` |
| **C 端（H5 / Web）** | **完整苹果 C 端方案** | 大触控、大圆角卡片、轻层级组件 | 浅色雾白 / 深色黑底+淡紫 | `apple-c` | `.platform-apple-c` |
| **官网** | **完整苹果官网方案**（apple.com 语言） | 营销区块、胶囊 CTA、毛玻璃导航 | 浅色雾白 / 深色黑底+淡紫 | `apple-web` | `.platform-apple-web` |
| **后端 SaaS 管理系统** | **Ant Design 5 设计方案**（页面骨架、表格/表单范式、密度） | **AntD 组件**（或按 AntD 规格映射的自研组件 / vxe-table） | **苹果样式令牌**（雾白浅底 / 黑底淡紫、苹果圆角阴影字体） | `antd-saas` | `.platform-antd-saas` |

核心原则：
- 平台预设**自带浅/深两套令牌**，不依赖先切 `setTheme`；明暗跟随全局 `.dark`（或局部祖先 `.dark`）。
- 平台预设与 `ThemeName` 解耦：`setPlatform` 只切换平台 class、`data-platform` 属性与响应式状态，不改 `darkMode`。
- 每个平台预设内部令牌以 `.platform-*` 单类承载，且在 `platforms.scss`（于 `mist.scss` 之后引入）中定义，激活时稳定覆盖同名基础主题变量；`setPlatform('none')` 立即还原。

---

## 2. 统一色彩基调（最终确认版）

### 2.1 浅色：雾白色调 + 雾紫主色

| 令牌（`--apple-*`） | 色值 | 用途 | 对比度（白字/底字实测） |
|---|---|---|---|
| `--apple-canvas` | `#F6F5F8` | 雾白色页面画布（带极轻微紫调，不刺眼） | — |
| `--apple-card` / `--apple-bg` | `#FFFFFF` | 卡片、弹窗、一级表面（浮在雾白底上） | — |
| `--apple-well` | `#EEEDF3` | 凹面、分组底、次级填充 | 次要文字 `#625C71` 在其上 **5.49:1** |
| `--apple-tint` | `#F1ECFA` | 淡紫选中底（菜单、列表选中、Tag） | 链接紫 `#5B4A83` 在其上 **6.58:1** |
| `--apple-highlight` | `#EEE7F8` | 高亮紫（hover 强调） | — |
| `--apple-primary` | `#7664A0` | 雾紫主按钮 / 主强调 | 白字 **5.12:1**（AA） |
| `--apple-primary-hover` | `#69568F` | 主按钮悬停 | 白字 **6.31:1** |
| `--apple-primary-pressed` | `#594777` | 主按钮按压 | 白字 **8.10:1** |
| `--apple-on-primary` | `#FFFFFF` | 主按钮文字 | — |
| `--apple-link` | `#5B4A83` | 文字链接、次级强调 | 白卡 **7.63:1**、雾白底 **7.03:1** |
| `--apple-label` | `#23212B` | 主文字（雾墨） | 雾白底 **14.60:1** |
| `--apple-label-secondary` | `#625C71` | 次要文字 | 雾白底 **5.88:1** |
| `--apple-label-tertiary` | `#80798D` | 辅助说明/图标（不用于长正文） | — |
| `--apple-border` / `--apple-border-soft` | `#DED9E6` / `#E7E3EE` | 控件描边 / 卡片弱分隔线 | — |
| `--apple-green` / `--apple-orange` / `--apple-red` | `#176B50` / `#8A5108` / `#B33350` | 成功 / 警告 / 危险 | 白字 **6.45 / 6.44 / 5.99:1** |

### 2.2 深色：黑色暗底 + 淡紫强调色

| 令牌 | 色值 | 用途 | 对比度 |
|---|---|---|---|
| `--apple-canvas` | `#121212` | 黑色暗底页面画布 | — |
| `--apple-card` / `--apple-bg` | `#212121` | 深色卡片、弹窗表面 | 主文字 `#EDEDED` **13.75:1** |
| `--apple-well` | `#191919` | 深凹面（输入框底、分组内嵌槽） | — |
| `--apple-primary` | `#C0B2E5` | **淡紫主色**（按钮、开关、关键强调） | 配深雾墨字 `#23212B` **8.11:1** |
| `--apple-primary-hover` / `pressed` | `#D0C4ED` / `#B0A0D9` | 主按钮悬停 / 按压（文字仍为 `#23212B`） | — |
| `--apple-on-primary` | `#23212B` | **浅淡紫底专用深字** | — |
| `--apple-link` | `#D0C4ED` | 淡紫链接、图标强调 | 暗底 **10.57:1**、卡片底 **9.45:1** |
| `--apple-tint` | `#3E354E` | 深紫选中底 | 链接色 `#D0C4ED` 在其上 **7.02:1** |
| `--apple-highlight` | `#504263` | 高亮紫 | — |
| `--apple-label` / `secondary` | `#EDEDED` / `#B8B3C4` | 主文字 / 次要文字 | 暗底 **14+ :1** / **9.17:1** |
| `--apple-border` / `border-soft` | `#3E3948` / `#2B2930` | 控件描边 / 弱分隔线 | — |
| `--apple-green` / `orange` / `red` | `#7AD3B1` / `#F4C279` / `#FF9DB1` | 粉彩语义色（实色填充时必须配深字 `#23212B`） | 深字 **8.90 / 9.70 / 8.09:1** |

> **深色铁律**：淡紫 `#C0B2E5` 与粉彩语义色都是浅亮色，做按钮实底时文字必须用深雾墨 `#23212B`，**严禁配白字**（对比度不足 2:1）。项目 Button 已消费 `--ui-primary-foreground`，切换主题自动适配；接 AntD 原版组件时由 `antdAppleDarkOverrides` 的 `Button.primaryColor` 显式指定。

---

## 3. Apple 造型令牌（三端 Apple 共用，后端 SaaS 复用其圆角/字体/阴影）

| 维度 | 令牌 / 值 |
|---|---|
| 字体栈 | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, "PingFang SC", "Noto Sans SC", ...`（安卓端自动回退 Roboto + Noto Sans SC / 系统中文字体） |
| 字号阶梯 | Large Title `34` / Title1 `28` / Title2 `22` / Title3 `20` / Body `17` / Callout `16` / Subhead `15` / Footnote `13` / Caption `12`（px），变量 `--apple-text-*` |
| 字距 | 大标题紧字距 `--apple-tracking-display: -0.022em`、标题 `-0.015em`、正文 `-0.004em` |
| 圆角阶梯 | `--apple-radius-xs/sm/md/lg/xl/2xl/3xl` = `4 / 6 / 8 / 10 / 14 / 18 / 28px`，胶囊 `--apple-radius-pill: 999px` |
| 毛玻璃 | 导航 `--apple-blur-material: saturate(180%) blur(20px)`，浮层 `--apple-blur-glass: blur(30px) saturate(180%)`；浅色雾白半透明 `rgba(246,245,248,0.8)`，深色黑底半透明 `rgba(18,18,18,0.8)` |
| 阴影 | 以雾墨色 `#23212B`（深色纯黑）做基色的大扩散低透明度双层阴影 `--apple-shadow-xs/card/lg/modal`，避免脏灰重投影 |
| 动效 | 曲线 `--apple-ease-out: cubic-bezier(0.22, 1, 0.36, 1)`（回弹 `--apple-spring`）；时长 `0.16s / 0.28s / 0.45s`；尊重系统 `prefers-reduced-motion`（自动降级毛玻璃） |

---

## 4. 三端「完整苹果方案」设计细则

### 4.1 安卓端（`apple-android` / `.platform-apple-android`）

在 Android 容器 / Compose / WebView 中完整还原 Apple 移动体验：

- **触控与命中**：最小触控目标 **44×44dp**（`--apple-tap-size: 44px`，小图标按钮外包 `.apple-tap-target`）；主输入框/主按钮高 **44px**、大 CTA **50px**、次级按钮 32px。
- **圆角**：基准 `--radius: 18px`（卡片 18px、输入框 16px、小控件 14px）；分组列表容器圆角 18px（`.apple-inset-group`）。
- **布局与字号**：正文 **17px**、页面左右边距 **20px**（≤360px 窄屏自动降为 16px，`--apple-page-gutter`）。
- **导航与底部栏**：导航栏标准高 **44px**（配 `.apple-material-nav` 雾白毛玻璃），大标题页用 34px Large Title 展开、滚动收缩为居中标题；底部 Tab Bar 高 **49px**（`--apple-tabbar-height`）+ 底部手势安全区 `env(safe-area-inset-bottom)`。
- **列表**：使用 inset-grouped 圆角分组列表（灰白凹面底 `--apple-well` + 白色圆角卡 `--apple-card`），行最小高 `--apple-list-row-min: 44px`。
- **手势**：侧滑返回热区避开左边缘 20px 自定义滑动组件；卡片/通知支持拖动关闭（沿用已实现的 sonner 风格 Toast 手势，阻尼曲线使用 `--apple-ease-out`）。

### 4.2 C 端（`apple-c` / `.platform-apple-c`）

面向消费者 H5 与 Web 产品页：

- 主控件高 **44px**（sm 36 / lg 48），圆角 **18px**，卡片柔和阴影 `--apple-shadow-card`、边框极简。
- 阅读容器最大宽 `--apple-content-width: 980px`，左右边距 24px，移动端自适应流式。
- 按钮文案短促动词化；操作反馈优先用内联状态或 sonner Toast，减少打断式弹窗。
- 键盘可达：所有可交互元素保留 `:focus-visible` 雾紫焦点环（`--apple-focus-ring`）。

### 4.3 官网（`apple-web` / `.platform-apple-web`）

完整复刻苹果官网的设计语言，色板换为雾白紫：

- **全局导航**：`.apple-material-nav` —— 高度 **44px**（`--apple-nav-height`）、`saturate(180%) blur(20px)` 毛玻璃、浅色底 `rgba(246,245,248,0.8)`、深色底 `rgba(18,18,18,0.8)`，底部 1px 半透明分隔线，吸顶常驻。
- **分区节奏**：纯白 `#FFFFFF` 区块与雾白 `#F6F5F8` 区块（`.apple-section-alt`）交替；深色专题段落切 `.dark` 子树（黑底 `#121212` + 淡紫标题/按钮），形成发布会式段落反差。
- **排版**：
  - Hero 大标题 `.apple-display`：`clamp(40px, 6vw, 80px)`、字重 600、行高 1.07、字距 `-0.022em`。
  - 章节标题 40px / 副标题 24–28px；正文 **17px / 行高 1.47**，字色 `--apple-label`，辅助文案 `--apple-label-secondary`。
- **栅格**：主内容栅格 `--apple-content-width: 1024px`，宽屏 Hero 媒体容器 `--apple-content-wide: 1440px`，栅格左右边距 `--apple-page-gutter: 22px`。
- **CTA**：胶囊形（给 Button 加 `class="apple-pill"` 或内联 style 圆角 999px），主按钮雾紫 `#7664A0` 白字（深色 `#C0B2E5` 配深字），次级 CTA 用链接样式 + 右箭头 `>` 与 `--apple-link` 色。
- **产品图/卡片**：大留白、产品图居中放大、少边框多层级阴影；悬浮卡片可轻抬升（位移 ≤4px，避免夸张缩放）。

---

## 5. 后端 SaaS：AntD 设计方案与组件 + 苹果样式令牌（`antd-saas`）

### 5.1 「用 AntD 的部分」与「用苹果的部分」边界

| 层面 | 采用来源 | 具体值 |
|---|---|---|
| 页面骨架与导航 | **AntD** | Sider 宽 208px / 折叠 64px，Header 高 64px，内容区背景 `var(--apple-canvas)`（雾白）/ 深色 `#121212`，页面内边距 24px，卡片内边距 24px |
| 控件高度 | **AntD** | **small 24px / middle（默认）32px / large 40px**（`--ui-control-sm/--ui-control/--ui-control-lg`），不套用 Apple 44px |
| 字号与行高 | **AntD** | 正文 **14px**、辅助 12px、大号 16px、卡片/页头标题 20px、行高 `1.5714`（22/14） |
| 间距网格 | **AntD** | **4px 基准**：`4 / 8 / 12 / 16 / 20 / 24 / 32px`（`--ant-padding-*`、`--ant-margin-*`） |
| 表格密度 | **AntD** | 默认单元格上下 padding **16px**、左右 16px（行高约 54px）；支持 `data-antd-size="middle"`（12px）/ `"small"`（8px）切换 |
| 弹窗与抽屉 | **AntD** | Modal 默认宽 **520px**；Drawer 常规宽 **480px**、大抽屉 **736px**（`--ant-modal-width`、`--ant-drawer-width[-lg]`） |
| 表单布局 | **AntD** | Label 宽 **120px** 右对齐（`--ant-form-label-width`）或垂直表单；表单项底部间距 **24px**；12 栅格 gutter **24px** |
| 反馈分层 | **AntD** | 轻提示 `message`（顶部居中短反馈）、操作结果 `toast`、不可逆操作 `Modal.confirm`（对应自研 `Dialog` 确认框）、系统公告 `notification` |
| **色彩令牌** | **苹果（雾白紫）** | 主色雾紫 `#7664A0`（深 `#C0B2E5`）、画布 `#F6F5F8`（深 `#121212`）、文字 `#23212B`/`#625C71`（深 `#EDEDED`/`#B8B3C4`）、边框 `#DED9E6`（深 `#3E3948`） |
| **圆角令牌** | **苹果阶梯** | 控件 **8px**（`--apple-radius-md`）、小控件 **6px**、大控件 **10px**（lg 10 / md 8 / sm 6 由 `--radius: 10px` 派生），卡片 **12px**、弹窗/抽屉 **14px** |
| **字体 / 阴影 / 动效** | **苹果令牌** | SF Pro / -apple-system 字体栈；按钮与输入框无硬投影（`box-shadow: none`）；卡片柔和大扩散阴影；动效缓动 `cubic-bezier(0.22, 1, 0.36, 1)`，时长 `0.1 / 0.2 / 0.3s` |

### 5.2 AntD 交互范式（后端必须遵守）

1. **标准列表页**：PageHeader（面包屑 + 20px 标题 + 右侧主操作按钮）→ 筛选区 Card（常用 3–4 项平铺 +「展开更多」，查询/重置右对齐）→ 表格 Card（工具栏左侧批量操作、右侧刷新/密度/列设置 → Table → 右下 Pagination）。一屏只保留 **一个主按钮**。
2. **表格视觉**：表头底色雾白 `--apple-canvas`（深 `#121212`）、字重 600；行 hover 使用 **6% 雾紫淡色**（`rgba(118,100,160,0.06)`，深 `rgba(192,178,229,0.12)`）而非纯灰；选中行使用 `--apple-tint`；操作列用链接紫 `--apple-link` 文字按钮，删除用 `--apple-red` 文字按钮并二次确认。
3. **菜单选中**：去掉 AntD 默认竖向色条，改用 **8px 圆角 + 淡紫底 `--apple-tint` + 深紫字 `--apple-link`**（`#5B4A83` / 深 `#D0C4ED`），更贴近 macOS / Apple 侧栏手感。
4. **表单页 vs 弹窗 vs 抽屉**：
   - 新建/编辑字段 ≤6 个：Modal（520px）；
   - 字段 6–15 个或需要边填边看详情：右侧 Drawer（480px），复杂业务 736px；
   - 独立多步骤/复杂实体：独立路由页 + Steps + 底部固定操作栏。
5. **空态与异常**：空表格用 `Empty` + 一句原因 + 主行动按钮；加载优先骨架屏 `Skeleton` 或表格局部 loading，避免全屏遮罩闪白。

### 5.3 组件对照表（AntD ↔ 本模板自研组件）

| Ant Design 组件 | 本模板对应组件 | 平台适配说明 |
|---|---|---|
| Button | `Button` | 自动消费 `--ui-control-*`（24/32/40）与 `--ui-radius-*`（6/8/10） |
| Input / Input.Search / TextArea | `Input` / `Textarea` | 高度与圆角自动适配；focus 用苹果雾紫环 |
| Select / AutoComplete / Cascader | `Select` / `Combobox` / `Autocomplete` | 浮层圆角 `--ui-radius-lg`、popover 背景与阴影自动继承 |
| Form / Form.Item | `Form` / `Field` / `Fieldset` | Label 间距与字号遵循 AntD 度量 |
| Table / Pagination | `Table` / `vxe-table` / `Pagination` | 已在 `.platform-antd-saas` 内桥接 `--vxe-ui-table-*`（雾白表头、淡紫行 hover、14px 字号） |
| Modal / Drawer | `Dialog` / `Drawer` | 宽度规范按 `--ant-modal-width` / `--ant-drawer-width` 传参 |
| Menu / Breadcrumb / Steps / Tabs | `Menu` / `Breadcrumb` / `Steps` / `Tabs` | 选中色走 `--apple-tint` + `--apple-link` |
| Tag / Badge / Alert / message | `Tag` / `Badge` / `Alert` / `message`（`toast` 门面） | 深色浅粉彩底自动配深字前景 |
| DatePicker / Upload / TreeSelect | 按 AntD 度量扩展或封装输入触发器 + `Popover` / `Tree` | 触发器高度必须绑 `var(--ui-control)`，禁止写死 44px |

> 如果后端子应用是 React 并直接安装 `antd` v5：`.platform-antd-saas` 内置了 `.ant-btn`、`.ant-input`、`.ant-card`、`.ant-table`、`.ant-modal-content` 等 CSS 桥接，同时使用下一节的 `ConfigProvider` 可做到 100% Token 级一致。

---

## 6. 工程接入方式

### 6.1 Vue / 当前模板（全局或局部）

```tsx
// 相对路径按文件位置调整（下方以相对 src/ 根目录示意）；若工程配置了别名也可换成别名路径
import { setPlatform, setTheme, useTheme } from './styles/useTheme'
import * as u from './styles/utility'

// 全局切到后端 SaaS 方案（AntD 度量 + 雾白/黑底淡紫令牌）
setPlatform('antd-saas')

// 切到安卓端完整 Apple 方案
setPlatform('apple-android')

// 官网完整 Apple 方案
setPlatform('apple-web')

// 恢复默认（清除平台预设，回到当前 ThemeName）
setPlatform('none')

// 配合顶栏日月按钮切明/暗：浅色为雾白 #F6F5F8，深色自动切黑色暗底 #121212 + 淡紫 #C0B2E5
const { toggleTheme } = useTheme()
await toggleTheme({ animate: false })
```

局部子树隔离（例如同一页面内嵌一段官网预览或独立后台微模块，不影响全局）：

```tsx
// 只在这一块用 C 端 Apple 方案
<section class={u.platformAppleC}>…</section>

// 只在这一块用后端 AntD 度量 + 苹果令牌；加 data-antd-size="small" 切紧凑表格
<section class={u.platformAntdSaas} data-antd-size="small">…</section>

// 纯调色板主题（不带平台尺寸约束）：'apple' 同样支持明暗切换
setTheme('apple')
// 或子树 class：u.appleTheme / u.mistTheme
```

### 6.2 React AntD v5 工程直接使用主题对象

`src/styles/antdAppleTheme.ts` 为纯 TS 常量，不依赖 `antd` 包，可直接复制或跨包引用：

```tsx
import { ConfigProvider, theme as antdTheme } from 'antd'
import { antdAppleTheme, antdAppleDarkOverrides } from './styles/antdAppleTheme'

function BackendApp({ isDark }: { isDark: boolean }) {
  const base = {
    ...antdAppleTheme,
    algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  }
  const merged = isDark
    ? {
        ...base,
        token: { ...base.token, ...antdAppleDarkOverrides.token },
        components: {
          ...base.components,
          // 逐组件合并（此处以 Button / Table / Menu 为例，其余同理展开）
          Button: { ...base.components.Button, ...antdAppleDarkOverrides.components.Button },
          Table: { ...base.components.Table, ...antdAppleDarkOverrides.components.Table },
          Menu: { ...base.components.Menu, ...antdAppleDarkOverrides.components.Menu },
          Tabs: { ...base.components.Tabs, ...antdAppleDarkOverrides.components.Tabs },
          Input: { ...base.components.Input, ...antdAppleDarkOverrides.components.Input },
        },
      }
    : base

  return <ConfigProvider theme={merged}>{/* AntD 页面 */}</ConfigProvider>
}
```

> 为什么要先 `darkAlgorithm` 再覆盖 `token` / `components`？因为 AntD 的深色算法会根据 `colorPrimary` 自动生成浅背景映射与文字色，若不覆盖 `Button.primaryColor`（设为 `#23212B`），浅淡紫 `#C0B2E5` 主按钮会被算法配上白字导致看不清。

### 6.3 配套 CSS 构件类速查

| 类名 | 用途 |
|---|---|
| `.apple-material-nav` | 44px 吸顶毛玻璃导航（背景随浅雾白 / 深黑底切换） |
| `.apple-pill` | 胶囊圆角按钮 / 标签 |
| `.apple-section-alt` | 官网雾白交替分区背景 |
| `.apple-display` | 官网大标题（紧字距、600 字重） |
| `.apple-glass-card` | 毛玻璃浮层卡片（18px 圆角） |
| `.apple-inset-group` | 移动端 inset-grouped 分组列表容器 |
| `.apple-tap-target` | 最小 44×44px 触控命中盒 |
| `.antd-page-card` | 后端 AntD PageContainer 风格内容卡（24px 内边距、12px 圆角） |

### 6.4 演示入口

打开 `/components/theme`（主题动画演示页），底部新增「平台样式方案切换」区块，可一键切换默认 / 安卓端 Apple / C 端 Apple / 官网 Apple / 后端 SaaS AntD+苹果令牌，实时观察按钮尺寸与圆角变化；点顶栏日月按钮可验证浅色雾白与深色黑底淡紫的切换。

---

## 7. 设计红线（Do / Don't）

- **不要跨端混用密度**：后端工具栏/表格里不要出现 44px 控件；安卓/C 端主 CTA 不要压成 32px。
- **不要给深淡紫按钮配白字**：深色 `#C0B2E5` 主按钮文字固定 `#23212B`。
- **不要在 Apple 三端使用 AntD 式密集灰边框卡片堆叠**：移动端用分组留白（雾白底 + 圆角白卡），官网用大区块留白与浅灰分区。
- **不要硬编码 `#fff` / `#000` 文字色**：统一使用 `var(--apple-label)`、`var(--ui-foreground)`、`var(--apple-on-primary)`，保证深浅色与 MIST 兼容主题无缝换肤。
