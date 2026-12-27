---
name: mist-apple-ui
description: Android、C 端、官网和 SaaS 后台布局、组件与交互指南。Apple HIG 与 AntD 规范按平台选择。品牌色、画布和明暗色板由产品决定。
agent_created: true
---

# MIST 多端布局与交互规范

在 MIST 项目中，先读根目录 DESIGN.md 和 templates/README.md。优先复用同类页面和已有组件。独立项目从 `@mist/ui` 引入组件，从 `@mist/ui/table` 按需引入表格。主题与明暗设置挂到 html，避免弹层丢失样式。支持任意品牌色，粉笔截图样本只用作界面参考。使用 apple-design 检查视觉层级、键盘与触控、放大字体和降低透明度。Android 原生按 dp、sp 和窗口 Insets 适配。

## 一句话原则

平台决定布局、操作方式和信息密度。颜色来自项目主题。用户未指定配色时沿用宿主主题，不自动应用示例色板。

## 第一步：先判断目标属于哪一端（强制）

写任何代码或设计稿前，先确认目标端，套用对应预设，**禁止跨端混用密度**：

| 目标端 | 预设 `PlatformPreset` | CSS class（与 `data-platform` 同名值） | 控件高度 sm/md/lg | 正文 / 标题 | 核心圆角 | 关键特征 |
|---|---|---|---|---|---|---|
| 安卓端 | `apple-android` | `.platform-apple-android` | 32 / **44** / 50px（触控命中 ≥44px） | 17px / 28–34px | 14/16/18px | inset-grouped 分组列表、44px 导航、49px Tab Bar、安全区 |
| C 端 H5/Web | `apple-c` | `.platform-apple-c` | 36 / **44** / 48px | 17px / 28px | 14/16/18px | 980px 阅读容器、18px 卡片圆角、44px 触控 |
| 官网 | `apple-web` | `.platform-apple-web` | 32 / **40** / 44px | 17px / Hero 40–80px | 16px + 胶囊 999px | 44px 毛玻璃吸顶导航、紧字距大标题、1024/1440 栅格、分区留白 |
| 后端 SaaS | `antd-saas` | `.platform-antd-saas` | **24 / 32 / 40px** | **14px** / 16–20px | **6 / 8 / 10px**（卡片 12、弹窗 14） | 208px 侧栏、64px 顶栏、4px 间距网格、Table/Form/Modal(520)/Drawer(480) 范式 |

`none`（或不调用 `setPlatform`）= 不叠加平台预设，保留宿主项目原主题。

## 设计检查

1. 主色、页面背景、卡片和选中态由产品定义。雾白紫与粉笔取样都仅为可选参考。
2. 明暗模式分别验证内容层次和交互状态，提供文字与图标提示。
3. 主按钮文字和背景成对选择，正文与按钮文字对比度目标至少 4.5∶1。
4. **后端不用 Apple 大控件与大圆角**：后端 `controlHeight` 固定 AntD 的 24/32/40px、`fontSize: 14`、4px 间距网格；可参考其圆角（6/8/10）、字体（SF Pro 栈）、柔和阴影与缓动。
5. **Apple 三端不用 AntD 密集范式**：官网/安卓/C 端避免灰边框密表格堆叠与竖向菜单色条，改用留白分区、圆角分组卡、清晰的选中态。
6. **不写死颜色与控件尺寸**：组件与业务 CSS 消费 `var(--ui-*)` / `var(--apple-*)`；高度绑 `var(--ui-control)` 而非写死 `44px` 或 `32px`（否则切平台不生效）。

## 路径解析规则（先读）

- **技能包内文件**：下文所有 `./references/...` 与 `./assets/...` 均相对于**当前加载的 `SKILL.md` 所在目录**解析（记为 `<skill-dir>`，运行时从技能加载路径推导，**禁止写死 `~/.workbuddy/...`、盘符路径等固定安装位置**）。
- **代码示例中的导入路径**：统一写成相对路径（如 `./styles/useTheme`、`./ui`，相对于项目 `src/` 根目录示意）。落地时按目标文件相对源码目录的实际层级换算（如 `src/views/xxx.tsx` 中写 `../styles/useTheme`）；若宿主工程已配置路径别名（如 `@` → `src`），可等价替换为别名，**不强制绑定 `@` 别名**。
- **项目内文件位置**：`platforms.scss`、`useTheme.ts`、`utility.ts` 建议放在项目的样式目录（如 `styles/`）下，导入代码中的 `./styles/` 代表该样式目录，按实际放置位置替换。

## 落地方式（按目标工程类型三选一）

### 方式 A：已接入本系统的 Vue 模板（存在 `platforms.scss` 与 `useTheme.ts`）
1. 确认入口文件（如 `main.tsx`）已按顺序引入样式（`platforms.scss` 必须在 `mist.scss` 之后）：
   `tokens.scss` → … → `themes.scss` → `mist.scss` → `platforms.scss`。
2. 全局切换（推荐用于路由级页面 / 演示页；弹层 Portal 挂 `<body>` 也能吃到令牌）：
   ```ts
   // 路径相对于 src/ 根目录示意；子目录文件请改成对应相对路径，或换成工程已配置的别名
   import { setPlatform, setTheme, useTheme } from './styles/useTheme'
   setPlatform('antd-saas')          // 后端 AntD 范式 + 苹果令牌
   // 明暗切换（不会改变平台）：
   const { toggleTheme } = useTheme()
   await toggleTheme({ animate: false })
   // 纯调色板（不带平台尺寸约束）：setTheme('apple')；单用 setPlatform 时保留宿主配色
   ```
3. 局部子树隔离（`u` 指 `utility.ts` 导出的样式工具命名空间，不影响全局；Portal 类弹层需配合全局预设）：
   ```tsx
   import * as u from './styles/utility' // 相对路径，按实际位置调整
   <section class={u.platformAppleC}>…</section>
   <section class={u.platformAntdSaas} data-antd-size="small">…</section>
   ```
4. 若宿主工程带有平台演示页（如路由 `/components/platform`）可直接参考；没有演示页时不依赖它，直接按方式 B/C 接入。

### 方式 B：任意非 Sass 项目 / React / 原生 HTML / 安卓 WebView（无构建依赖）
1. 把 `<skill-dir>/assets/mist-apple-tokens.css`（纯 CSS，已编译全部变量和类）复制进目标工程并全局引入（`import './mist-apple-tokens.css'` 或 `<link>`，相对路径按存放位置调整）。
2. 在根容器或 `<html>` 上写 `class="platform-antd-saas" data-platform="antd-saas"`（或换成 `platform-apple-c` 等），切换明暗时增删祖先 `.dark` 类。
3. 组件按 `./references/component-usage.md`（相对 `<skill-dir>`）消费 `var(--ui-*)`、`var(--apple-*)`、`var(--ant-*)` 变量；也可直接复用 `.apple-material-nav`、`.apple-pill`、`.apple-section-alt`、`.apple-display`、`.apple-glass-card`、`.apple-inset-group`、`.apple-tap-target`、`.antd-page-card`。

### 方式 C：React 后端选择使用 AntD v5 的 MIST 示例色板时
1. 把 `<skill-dir>/assets/antd-apple-theme.ts`（纯 TS，含 `antdAppleTheme` 与 `antdAppleDarkOverrides`、`getAntdAppleTheme`）复制到工程内合适目录，业务文件按实际相对路径（如 `./theme/antd-apple-theme`）导入。
2. 用 `<ConfigProvider theme={...}>` 注入：**深色时必须先用 `theme.darkAlgorithm`，再展开合并 `antdAppleDarkOverrides` 的 `token` 和 `components`**（否则浅淡紫 `#C0B2E5` 按钮会被算法配白字）。
3. 完整合并代码与组件级 token 覆盖表见 `./references/component-usage.md`（相对 `<skill-dir>`）。

## 按需读取参考资料

以下路径均相对于本 `SKILL.md` 所在目录（`<skill-dir>`）拼接，使用时先解析 `<skill-dir>` 再读取，不要写死绝对路径：

- `./references/design-tokens.md` —— 全部色值 hex / HSL / CSS 变量名、对比度表、圆角/字体/阴影/毛玻璃/动效/字号阶梯完整字典。
- `./references/platform-specs.md` —— 四端详细布局与交互规范（安卓安全区与列表、C 端容器、官网分区块规格、后端 AntD 列表页/表单/弹窗/表格密度规范）。
- `./references/component-usage.md` —— 组件选型与代码示例：AntD ↔ 自研组件对照、Button/Input/Select/Form/Table/Tabs/Dialog/Drawer/Toast 等完整 TSX 用法、AntD v5 React 写法、常见误用纠正。
- `./assets/mist-apple-platforms.scss` —— Sass 源文件（含 mixin，可单独定制修改后编译）。
- `./assets/mist-apple-tokens.css` —— 编译好的纯 CSS，开箱即用。
- `./assets/antd-apple-theme.ts` —— AntD v5 `ConfigProvider` 主题对象（纯 TS，复制到工程后按相对位置引用，无固定落盘路径要求）。

方式 B / C 中引用的 `references/...`、`assets/...` 同理，均指 `<skill-dir>` 下的文件；复制进目标工程后按目标工程内的相对位置引用即可。

## 自检清单（交付前过一遍）

- [ ] 目标端用了对应的平台预设，且页面 `background` 绑定的是画布令牌而非写死 `#fff`。
- [ ] 后台页面正文 14px、控件 32px，圆角 6/8/10px。官网普通控件 40px，C 端与 Android 预览 44px。以上按 16px 根字号检查。
- [ ] 切换平台时保留当前产品配色，并检查浅色、深色下的文字与焦点对比度。
- [ ] 弹窗、抽屉、消息提示（Portal 渲染到 body）在局部演示时没有被漏掉平台作用域（必要时平台预设挂到 `<html>`）。
- [ ] 若项目支持测试，补一条平台切换测试（验证 class / `data-platform` 属性与互斥清理）并跑通测试和构建。
