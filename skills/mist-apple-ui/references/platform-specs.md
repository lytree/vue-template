# 四端平台设计规范（布局、组件与交互范式）

## 1. 安卓端 Apple 方案（`apple-android`）

在 Android（原生 Compose 定制、WebView H5 或跨端容器）中完整执行 Apple HIG 移动规范，色板为雾白浅底 / 黑底淡紫。

### 尺寸与安全区
- 最小触控目标 **44×44pt**：视觉较小的图标按钮（如 24px 图标）外层必须加 `.apple-tap-target` 或 padding 撑到 44px。
- 主控件高度 **44px**（sm 32 / md 44 / lg 50px）。底部主 CTA 高度建议 50px 胶囊或 18px 圆角。
- 底部 Tab Bar 内容高 **49px**（`--apple-tabbar-height`），底部叠加 `padding-bottom: env(safe-area-inset-bottom, 0px)`；手势导航条区域不放置可点击元素。
- 顶部状态栏避让 `env(safe-area-inset-top, 0px)`，其下导航栏标准高 **44px**。

### 导航与排版
- 导航栏：`.apple-material-nav`（44px 毛玻璃），左侧返回图标+「返回」链接色文字，中间标题 17px/600。
- 大标题页：首屏顶部 34px Large Title（`--apple-text-large-title`），滚动后折叠为 44px 居中标题。
- 正文 17px、字距 `--apple-tracking-body`；页面左右边距 `--apple-page-gutter`（20px，窄屏自动 16px）。

### 列表与容器
- 使用 **inset-grouped 分组列表**：页面底 `--apple-canvas`（浅 `#F6F5F8` / 深 `#121212`），分组容器 `.apple-inset-group`（白卡 18px 圆角 / 深 `#212121`），组间留白 24px，组标题用 13px Footnote 次要文字置于卡片外上方。
- 列表行最小高 `--apple-list-row-min: 44px`（带副标题行 56–60px），行间分隔线左缩进 16px 对齐文字起始位。
- 开关、选择等即时生效项用 `Switch` / `Checkmark` 行内控件，不弹确认框；破坏性操作（删除）用红色文字行并二次确认。

### 动效与手势
- 页面转场使用 `--apple-ease-out` + `--apple-duration-base`（0.28s），遵循系统「减弱动态效果」（`prefers-reduced-motion`）。
- 通知反馈沿用 sonner 风格 Toast（底部堆叠、上滑或沿屏幕外侧滑动关闭、悬停/按住暂停计时）。

---

## 2. C 端方案（`apple-c`）

面向消费者 H5 / Web App（学习端、个人中心、商城、内容社区等）：

- **容器**：最大阅读宽度 `--apple-content-width: 980px` 居中；左右内边距 `--apple-page-gutter: 24px`（手机端媒体查询降到 16–20px）。
- **控件**：主按钮/输入框高 **44px**（sm 36 / lg 48），圆角 16–18px；主按钮文案 15–17px、字重 500–600。
- **卡片**：白卡（`--apple-card`）置于雾白底（`--apple-canvas`）上，18px 圆角、弱边框（`--apple-border-soft`）或 `--apple-shadow-card` 柔和阴影二选一为主，不叠加重边框+重阴影。
- **层级**：减少分割线，用留白分组；强调信息靠字号阶梯（20/22/28px）和字重，不滥用彩色背景。
- **可访问性**：正文与按钮文字对比度 ≥4.5:1；键盘焦点统一 4px 雾紫外环 `box-shadow: 0 0 0 4px var(--apple-focus-ring)`。

---

## 3. 官网方案（`apple-web`）

完整对齐 apple.com 的信息节奏与版式，主色用雾白紫：

### 页面骨架
1. **44px 全局毛玻璃导航**（`.apple-material-nav`）：高度 `var(--apple-nav-height)`，内容最大宽 `--apple-content-width`（1024px）居中，链接 12–14px、字重 400、间距 28–32px；背景 `var(--apple-material-nav-bg)`。
2. **Hero 区块**：
   - 居中排版，上下 padding 80–120px，背景纯白 `#FFFFFF` 或雾白 `#F6F5F8`。
   - 眉标（Eyebrow）20–24px / 500；主标题 `.apple-display` 设置 `--apple-display-size: var(--apple-hero-size)`（`clamp(40px, 6vw, 80px)`）；副标题 21–28px、次要色 `#625C71`、最大宽 680px 居中。
   - CTA 行：主 CTA 用 `<Button variant="solid" tone="primary" class="apple-pill">`，次 CTA 用 `<Button variant="link">`（`--apple-link` 色）或带 `→` 箭头链接。
   - 产品主视觉大图置于 CTA 下方，容器宽可达 `--apple-content-wide`（1440px）。
3. **交替内容分区**：
   - 分区之间不留传统 gap，而是用整区块背景交替（白 `#FFFFFF` 与 `.apple-section-alt` 雾白 `#F6F5F8`）。
   - 章节标题 40px / 600（`--apple-section-title-size`）、紧字距 `--apple-tracking-heading`。
   - Bento 网格功能卡：2–3 列、18–28px 圆角、大内边距（32–48px）、卡片内标题 24–28px，卡片内图片贴底出血展示。
4. **深色专题段落**：对重点技术/旗舰特性，可在该 `<section class="dark ...">` 局部包 `.dark` 祖先类，切换为黑底 `#121212` + 淡紫文字/按钮 `#C0B2E5`（深字按钮文字 `#23212B`），其余区块保持雾白，形成强烈对比。
5. **页脚**：雾白底 `--apple-well`（`#EEEDF3`）或 `--apple-canvas`，小字 12px 次要色，分栏链接 + 底部版权与分隔线。

### 栅格与断点
- 主栅格宽 `1024px`，宽屏媒体 `1440px`，栅格左右边距 `22px`。
- 建议断点：`< 734px` 单列移动版式（Hero 字号自动由 clamp 缩小）、`734–1068px` 平板版式（双列）、`> 1068px` 桌面版式（完整 1024/1440 栅格）。

---

## 4. 后端 SaaS 方案（`antd-saas`）

使用 AntD 5 的设计方案、组件与密度规范，视觉全部替换为苹果令牌（雾白紫）。

### 4.1 布局骨架
- **左侧导航 Sider**：展开宽 `208px`（`--ui-layout-sider-width`），折叠 `64px`；浅色用白卡/白底（`--apple-card`），右侧 1px `--apple-border-soft` 分隔；选中项为 8px 圆角矩形 + `--apple-tint` 淡紫底 + `--apple-link` 文字，**不显示左侧竖向亮条**。
- **顶部 Header**：高 `64px`（`--ui-layout-header-height`），白底或雾白毛玻璃，左侧面包屑 `Breadcrumb` 或折叠按钮，右侧全局搜索、通知 `Badge`、用户 `Avatar` + `Dropdown`。
- **内容区**：背景 `--ant-color-bg-layout`（`--apple-canvas`），内边距 `--ant-content-padding`（24px），模块间距 16–24px（4px 网格）。

### 4.2 标准查询列表页（黄金模板）
从上到下四层结构：
1. **页头**：页面标题（20px / 600）+ 一句话说明（14px 次要色）+ 右侧主操作按钮（仅 1 个 `variant="solid"` 主按钮，其余用 outline）。
2. **筛选卡片**（`.antd-page-card`）：3–4 个常用筛选项横排（Input、Select），label 与控件水平或垂直对齐保持一致，右侧「重置（outline/text）」+「查询（solid primary）」；超过 4 项折叠为「展开/收起」。
3. **数据卡片**（`.antd-page-card`）：
   - 工具栏：左侧批量操作（仅勾选行后出现或可用）+ 已选提示；右侧新增按钮、刷新图标、密度切换 `Segmented`（默认 / 中等 / 紧凑 → 切 `data-antd-size`）、列设置。
   - `Table`（或 `vxe-table`）：表头雾白底 `--ant-table-header-bg`（`#F6F5F8` / 深 `#121212`）、字重 600；状态列用 `Tag` 语义色；操作列用 `variant="link"` 或 `text` 按钮（查看/编辑用 `--apple-link`，删除用 danger 色并弹确认）。行 hover 自动为 6% 淡紫。
   - 分页：卡片右下 `Pagination`（与表格间距 16px），默认 10/20/50 条每页。

### 4.3 表单与详情规范
- **输入控件**：默认高度 32px、14px 字号、8px 圆角（`--ant-border-radius`）；输入框边框 `--apple-border`（`#DED9E6`），focus 时边框主色 + 雾紫外环。
- **Label 排版**：横排表单 Label 宽 `--ant-form-label-width`（120px）右对齐；抽屉/窄栏用垂直 Label（Label 在上，间距 8px）。
- **必填与校验**：必填星号用 `--apple-red`；校验失败错误文案 12–14px `--apple-red` 置于控件下方，输入框边框同步变红；表单提交期间主按钮 `loading` 防重复提交。
- **字段数量 → 载体选择**：
  - ≤6 个简单字段：`Dialog`（Modal，宽 520px `var(--ant-modal-width)`），底部右对齐「取消（outline）+ 确定（solid）」。
  - 6–15 个字段或需对照详情：`Drawer` 右侧滑出，宽 480px（`var(--ant-drawer-width)`）或 736px（`--ant-drawer-width-lg`）。
  - 复杂多步流程 / 大型配置：独立页面 + `Steps` + 底部固定操作条（毛玻璃底）。

### 4.4 反馈规范（对应 AntD message / Modal / notification 分层）
- **轻量即时结果**（保存成功、复制成功）：`message.success('已保存')` 或 sonner 风格 `toast.success(...)`（3–5s 自动消失，不阻断操作）。
- **需要用户决策的阻断确认**（删除、提交审核）：`Dialog` / `AlertDialog` 确认框，标题明确动作后果（如「确认删除该题库？」），危险动作按钮用 `tone="danger" variant="solid"`。
- **异步任务进度**（导入、导出）：`toast.promise` 或 `toast.loading` → 完成后 `handle.update` / 重新触发 `toast.success`；长任务用 `notification` 通知结果。

### 4.5 表格密度切换
在 `.platform-antd-saas` 根元素或表格卡片上加 `data-antd-size`：
- 不设 / `"default"`：cell 上下 padding 16px（标准 AntD 默认密度）
- `"middle"`：cell 上下 padding 12px（适中）
- `"small"`：cell 上下 padding 8px（紧凑，同时该作用域 `--ui-control` 降为 28px 适配行内小按钮）
