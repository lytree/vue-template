# 可选 MIST 示例色板与设计令牌

下方颜色和色彩搭配仅适用于该示例。使用其他主题时请沿用宿主语义颜色，重新检查实际对比度。

所有令牌定义在 `platforms.scss` / `mist-apple-tokens.css` 中。原始令牌用 `--apple-*`（业务与手册推荐），同时映射到 shadcn HSL 原始变量（`--background` 等）与语义层 `--ui-*`，使现有组件零改动换肤。

## 1. 浅色令牌（雾白色调 + 雾紫主色）

| 用途 | `--apple-*` 原始令牌 | 精确 Hex | 映射到 `--ui-*` / shadcn | 对比度参考 |
|---|---|---|---|---|
| 页面画布 | `--apple-canvas` | `#F6F5F8` | `--background` / `--ui-background` | — |
| 卡片 / 一级表面 | `--apple-card` / `--apple-bg` | `#FFFFFF` | `--card` / `--ui-card` / `--popover` | — |
| 凹面 / 分组底 | `--apple-well` | `#EEEDF3` | `--secondary` / `--muted` / `--ui-well` | 次要文字在其上 5.49:1 |
| 淡紫选中底 | `--apple-tint` | `#F1ECFA` | `--accent` / `--ui-tint` | 链接紫在其上 6.58:1 |
| 高亮紫 | `--apple-highlight` | `#EEE7F8` | `--ui-highlight` | — |
| 主色（雾紫） | `--apple-primary`（别名 `--apple-blue`） | `#7664A0` | `--primary` / `--ui-primary` | 白字 **5.12:1** |
| 主色悬停 | `--apple-primary-hover` | `#69568F` | `--ui-primary-hover` | 白字 6.31:1 |
| 主色按压 | `--apple-primary-pressed` | `#594777` | `--ui-primary-active` | 白字 8.10:1 |
| 主色文字 | `--apple-on-primary` | `#FFFFFF` | `--primary-foreground` | — |
| 文字链接 | `--apple-link` | `#5B4A83` | `--ui-link` / `--accent-foreground` | 白卡 7.63:1 / 雾白底 7.03:1 |
| 主文字 | `--apple-label` | `#23212B` | `--foreground` / `--ui-foreground` | 雾白底 **14.60:1** |
| 次要文字 | `--apple-label-secondary` | `#625C71` | `--muted-foreground` / `--ui-muted-foreground` | 雾白底 **5.88:1** |
| 辅助文字/图标 | `--apple-label-tertiary` | `#80798D` | — | 仅图标/短提示 |
| 控件描边 | `--apple-border` | `#DED9E6` | `--border` / `--input` | — |
| 弱分隔线 | `--apple-border-soft` | `#E7E3EE` | — | — |
| 成功 | `--apple-green` | `#176B50` | `--ui-success`（白前景） | 白字 6.45:1 |
| 警告 | `--apple-orange` | `#8A5108` | `--ui-warning`（白前景） | 白字 6.44:1 |
| 危险 | `--apple-red` | `#B33350` | `--ui-destructive`（白前景） | 白字 5.99:1 |
| 信息 | `--apple-info` | `#315E9C` | `--ui-info`（白前景） | 白字 6.54:1 |
| 焦点环 | `--apple-focus-ring` | `rgba(119,96,159,0.26)` | `--ring` | — |
| 导航毛玻璃底 | `--apple-material-nav-bg` | `rgba(246,245,248,0.8)` | — | — |

## 2. 深色令牌（黑色暗底 + 淡紫强调色）

| 用途 | `--apple-*` 原始令牌 | 精确 Hex | 映射说明 | 对比度参考 |
|---|---|---|---|---|
| 黑色暗底画布 | `--apple-canvas` | `#121212` | `--background` / `--ui-background` | — |
| 深色卡片表面 | `--apple-card` / `--apple-bg` | `#212121` | `--card` / `--popover` | 主文字在其上 13.75:1 |
| 深凹面 | `--apple-well` | `#191919` | `--secondary` / `--muted` | — |
| **淡紫主色** | `--apple-primary` | `#C0B2E5` | `--primary` / `--ui-primary` | 深字 `#23212B` **8.11:1** |
| 淡紫悬停/按压 | `--apple-primary-hover` / `pressed` | `#D0C4ED` / `#B0A0D9` | `--ui-primary-hover` / `active` | 文字仍用深字 |
| **主色文字** | `--apple-on-primary` | `#23212B` | `--primary-foreground` | — |
| 淡紫链接 | `--apple-link` | `#D0C4ED` | `--ui-link` / `--accent-foreground` | 画布底 10.57:1 / tint 底 7.02:1 |
| 深紫选中底 | `--apple-tint` | `#3E354E` | `--accent` / `--ui-tint` | — |
| 高亮紫 | `--apple-highlight` | `#504263` | `--ui-highlight` | — |
| 主文字 | `--apple-label` | `#EDEDED` | `--foreground` | 画布 14+ :1 |
| 次要文字 | `--apple-label-secondary` | `#B8B3C4` | `--muted-foreground` | 画布 **9.17:1** |
| 描边 / 弱分隔 | `--apple-border` / `--apple-border-soft` | `#3E3948` / `#2B2930` | `--border` / `--input` | — |
| 成功（粉彩） | `--apple-green` | `#7AD3B1` | `--ui-success`（`--ui-success-foreground: #23212B`） | 深字 8.90:1 |
| 警告（粉彩） | `--apple-orange` | `#F4C279` | `--ui-warning`（深前景） | 深字 9.70:1 |
| 危险（粉彩） | `--apple-red` | `#FF9DB1` | `--ui-destructive`（深前景） | 深字 8.09:1 |
| 信息（粉彩） | `--apple-info` | `#A2C7FF` | `--ui-info`（深前景） | 深字 9.18:1 |
| 导航毛玻璃底 | `--apple-material-nav-bg` | `rgba(18,18,18,0.8)` | — | — |

## 3. 造型与材质令牌（明暗无关，所有平台共用基因）

```css
/* 圆角阶梯（--radius 驱动 --ui-radius-sm/md/lg 派生：calc(var(--radius) ± 2/4px)） */
--apple-radius-xs: 4px;   --apple-radius-sm: 6px;    --apple-radius-md: 8px;
--apple-radius-lg: 10px;  --apple-radius-xl: 14px;   --apple-radius-2xl: 18px;
--apple-radius-3xl: 28px; --apple-radius-pill: 999px;

/* 字体（安卓自动回退 Roboto + Noto Sans SC） */
--ui-font-family;          /* 正文 Text 栈 */
--apple-font-display;      /* 大标题 Display 栈 */
--apple-font-mono;         /* SF Mono 等宽栈 */

/* 字号阶梯（--apple-text-*） */
--apple-text-large-title: 34px;  --apple-text-title1: 28px;  --apple-text-title2: 22px;
--apple-text-title3: 20px;       --apple-text-body: 17px;    --apple-text-callout: 16px;
--apple-text-subhead: 15px;      --apple-text-footnote: 13px; --apple-text-caption: 12px;
--apple-tracking-display: -0.022em; --apple-tracking-heading: -0.015em; --apple-tracking-body: -0.004em;

/* 材质与动效 */
--apple-blur-material: saturate(180%) blur(20px);
--apple-blur-glass: blur(30px) saturate(180%);
--apple-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
--apple-spring: cubic-bezier(0.175, 0.885, 0.32, 1.275);
--apple-duration-fast: 0.16s; --apple-duration-base: 0.28s; --apple-duration-slow: 0.45s;

/* 阴影（--apple-shadow-xs / card / lg / modal），浅色以雾墨色 #23212B 为投影基色，深色以纯黑为基色 */
```

## 4. 控件与尺寸派生变量（各平台不同）

| 平台 class | `--radius` | `--ui-control-sm` | `--ui-control` | `--ui-control-lg` | 特有变量 |
|---|---|---|---|---|---|
| `.platform-apple-android` | 18px | 32px | 44px | 50px | `--apple-tap-size: 44px`、`--apple-tabbar-height: 49px`、`--apple-navbar-height: 44px`、`--apple-page-gutter: 20px`（≤360px 为 16px） |
| `.platform-apple-c` | 18px | 36px | 44px | 48px | `--apple-content-width: 980px`、`--apple-page-gutter: 24px` |
| `.platform-apple-web` | 16px | 32px | 40px | 44px | `--apple-nav-height: 44px`、`--apple-content-width: 1024px`、`--apple-content-wide: 1440px`、`--apple-hero-size: clamp(40px, 6vw, 80px)` |
| `.platform-antd-saas` | 10px | 24px | 32px | 40px | `--ant-*` 系列（见下表） |

## 5. 后端专属 `--ant-*` 令牌（仅在 `.platform-antd-saas` 内定义）

- 度量：`--ant-font-size: 14px`、`--ant-font-size-lg: 16px`、`--ant-font-size-sm: 12px`、`--ant-line-height: 1.5714`、`--ant-title-size: 20px`
- 4px 网格：`--ant-padding-xxs/xs/sm/(默认)/md/lg/xl` = `4/8/12/16/20/24/32px`；`--ant-margin-*` 同名映射
- 圆角：`--ant-border-radius: var(--apple-radius-md)`（8px）、`-sm` 6px、`-lg` 10px
- 颜色映射：`--ant-color-primary`（→ `--apple-primary`）、`--ant-color-link`、`--ant-color-bg-layout`（→ `--apple-canvas`）、`--ant-color-bg-container`（→ `--apple-card`）、`--ant-color-bg-elevated`、`--ant-color-text`、`--ant-color-text-secondary`、`--ant-color-border`、`--ant-color-border-secondary`
- 布局构件：`--ui-layout-sider-width: 208px`、`--ui-layout-sider-collapsed-width: 64px`、`--ui-layout-header-height: 64px`、`--ant-content-padding: 24px`、`--ant-card-padding: 24px`、`--ant-grid-gutter: 24px`
- 表格与表单：`--ant-table-cell-padding-block: 16px`（`[data-antd-size="middle"]` → 12px，`"small"` → 8px 且 `--ui-control` 变 28px）、`--ant-table-cell-padding-inline: 16px`、`--ant-table-header-bg`（→ `--apple-canvas`）、`--ant-table-row-hover-bg`（浅 `rgba(118,100,160,0.06)` / 深 `rgba(192,178,229,0.12)`）、`--ant-form-label-width: 120px`
- 弹层：`--ant-modal-width: 520px`、`--ant-drawer-width: 480px`、`--ant-drawer-width-lg: 736px`、`--ant-z-index-modal: 1000`、`--ant-z-index-message: 1010`、`--ant-z-index-popover: 1030`

## 6. 通用构件类

| 类名 | 作用 |
|---|---|
| `.apple-material-nav` | 吸顶毛玻璃导航（高 `var(--apple-nav-height, 44px)`、模糊材质、底部 1px 分隔线） |
| `.apple-pill` | 强制胶囊圆角 `999px`（可覆盖 Button CSS Module） |
| `.apple-section-alt` | 雾白画布色分区背景（官网交替区块） |
| `.apple-display` | 大标题（`var(--apple-display-size, 56px)`、600 字重、-0.022em 字距、1.07 行高） |
| `.apple-glass-card` | 毛玻璃浮层卡（blur 30px + saturate 180%、18px 圆角、柔和阴影） |
| `.apple-inset-group` | 移动端圆角白卡分组列表容器 |
| `.apple-tap-target` | 最小 44×44px 触控命中区域 |
| `.antd-page-card` | 后端内容卡（24px 内边距、12px 圆角、淡边框与轻阴影） |
