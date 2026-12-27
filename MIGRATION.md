# 迁移进度：Element Plus → 自建 UI 层 + shadcn/ui 令牌

## 1.1 平台与配色分离

更新 `@mist/tokens` 到 1.1.0。组件 API 没有变化，继续使用 `@mist/ui` 1.0.0。只设置 `platform-*` 时沿用宿主语义变量。若旧页面需要继续使用雾白紫，在同一元素加上 `theme-mist`。在文档中心的「页面模板」中可切换两种预览。

自定义配色请在主题样式之后设置实际产品的变量。以下 HSL 值仅用于说明接入方式，换色时同时检查主按钮文字。

```css
:root {
  --primary: 172 80% 24%;
  --primary-foreground: 0 0% 100%;
}
:root.dark {
  --primary: 172 80% 60%;
  --primary-foreground: 0 0% 10%;
}
```

## MIST 1.0 内部包迁移

1. 原应用保留 `src/ui/index.ts`，从 `public.ts` 转发基础组件并继续导出表格。原路由、Pinia 和页面结构无需迁移。
2. 新项目先按 [安装说明](COMPONENT-GUIDE.md) 引入令牌和 Button，再接入表格、ToastProvider 等有额外依赖的功能。不要把业务路由或应用级 reset 打进 UI 包。
3. 组件源码继续放在 `src/ui`，独立包使用同一份代码。更新公开组件时修改 `src/ui/public.ts`，运行 `pnpm run build:docs` 检查类型与展示。
4. 内部升级时调整有变动的包版本、重新打包并在消费端更新本地文件引用。保留上一版制品与锁文件供回退。不要用同一版本文件名分发不同构建。

下面保留原有组件迁移记录。

记录本轮重构的边界、已完成部分与未完成项。**下次接着干的人先读这一节。**

## 目标

1. 移除 Element Plus（`element-plus` + `@element-plus/icons-vue`）
2. 以 [Base UI](https://base-ui.com) 的组件契约为蓝本，手写 Vue 3 TSX 转译层（`src/ui`）
3. 表格层交由 **vxe-table 4** 接管，图标切到 **Lucide**
4. 全站视觉切换为 **shadcn/ui 设计令牌**（SCSS Modules，不引入 Tailwind）

## 已完成

### 1. shadcn/ui 令牌体系

- `src/styles/tokens.scss` 重写为唯一令牌源：
  - shadcn 原始令牌（`--background` / `--foreground` / `--primary` / `--muted` / `--border` / `--ring` / `--radius`，HSL 三元组）
  - `--ui-*` 语义层（颜色 / 圆角 / 控件高度 / 阴影 / 遮罩 / 字体 / 布局尺寸）
  - `.dark` 仅覆盖原始令牌，`--ui-*` 自动重算
- `src/ui/**/*.module.scss` 与 `utility.scss`、`DemoBlock`、`globals` 全部从 `--ant-*` 切到 `--ui-*`
- 关键组件按 shadcn 视觉校准：Button（focus ring / outline hover）、Input / Select（ring 焦点）、Card（`rounded-lg` + `shadow-sm`、去掉 header 分割线）
- `themes.scss` 的 `.theme-dark` 改为覆盖 shadcn 原始令牌，子树内组件自动跟随

### 2. 应用外壳

- `App.tsx`：`ToastProvider` + `RouterView`，移除 `ElConfigProvider`
- `BasicLayout.tsx`：自建侧边栏导航（分组 / 折叠 / 当前项高亮）、Breadcrumb、Dropdown、Avatar、Badge、Tooltip
- `router/index.tsx`：图标改为 `@lucide/vue`；`menu.ts` 注释同步
- `StatCard`、404 页迁移完成

### 3. 页面全量迁移

| 文件 | 结果 |
| --- | --- |
| `views/dashboard/index.tsx` | 指标卡 / 快捷入口 / 趋势条 / 动态列表 |
| `views/list/table.tsx` | Input + Select 筛选、vxe `Table`、`AlertDialog` 删除确认 |
| `views/form/basic.tsx` | `Form` + `FormItem` + `useFormValidation`、Select / RadioGroup / NumberField / Switch / Textarea |
| `views/settings/index.tsx` | `Switch` 控制明暗与折叠；令牌展示改为 shadcn 变量 |
| `views/theme/index.tsx` | Button / Tag / Space + Lucide，动画演示全部保留 |
| `views/components/basic.tsx` | 布局 / 栅格 / 按钮 / 文本 / 分割线 / 滚动区域等 |
| `views/components/form.tsx` | 全量表单控件；Upload 用原生文件选择实现简化版 |
| `views/components/data.tsx` | Table / Pagination / Tree / Tag / Progress / Calendar（自建）/ 无限滚动 |
| `views/components/feedback.tsx` | Alert / message / notification / AlertDialog / Dialog / Drawer / Popover / Tooltip |
| `views/components/navigation.tsx` | 菜单 / Tabs / Breadcrumb / Dropdown / Steps / Anchor / Backtop |

无法映射而删除的示例：`Watermark`、`Tour`、`ConfigProvider`（无对应物）。

### 4. 清理

- `package.json` 移除 `element-plus`、`@element-plus/icons-vue`、`unplugin-vue-components`
- `vite.config.ts` 移除 `Components` 插件与 `ElementPlusResolver`
- 删除 `src/types/element-plus-locale.d.ts`、`src/components.d.ts`
- 删除 `--el-*` / `--ant-*` 令牌映射与 `.el-*` 覆盖
- 新增依赖：`@lucide/vue`、`@floating-ui/dom`（`src/ui/core/position.ts` 直接引用）

### 5. 冒烟测试中修掉的两个真实缺陷

| 问题 | 修复 |
| --- | --- |
| `ToastProvider` 只渲染了 toast 视口，丢弃默认插槽，导致整页空白 | `Toast.tsx` 渲染 `slots.default?.()` + 视口 |
| vxe 分页器容器为空、进而缺少 `PAGER_HOME` 图标而崩溃 | `main.tsx` 追加 `vxe-pc-ui/es/ui`（注册图标）与 `vxe-pc-ui/es/pager`（注册组件） |

### 6. 验证状态

- `pnpm type-check`：**0 错误**
- `pnpm test`：**67 passed / 4 files**
- `pnpm build`：通过
- 浏览器冒烟：工作台、查询表格（筛选 / 翻页 / 删除取消）、系统设置（明暗切换）、基础组件示例页均正常，控制台无错误

---

## 未完成项

### P1 —— vxe-table 全量注册导致包体偏大

`app.use(VxeUITable)` + `vxe-pc-ui/es/ui`（分页器图标配置）让入口 chunk 偏大
（当前 `index-*.js` 约 966 kB / gzip 291 kB，CSS 约 736 kB / gzip 124 kB，
主要来自 vxe 样式、图标配置与 iconfont）。

建议：
- 只注册 `VxeTable` / `VxeColumn` / `VxeGrid` / `VxePager` 与必需的 `vxe-pc-ui` 局部组件；
- 或对 `Table` 做异步分包（`defineAsyncComponent`）；
- 再评估是否需要替换 iconfont。

### P1 —— 交互未做实机验证

已用浏览器冒烟覆盖工作台、表格、设置与基础组件页，但以下细节仍需逐项确认：

- Select / Menu 键盘导航与 typeahead
- Drawer 的 swipe-to-dismiss
- Toast 队列与 hover 暂停
- Tree 半选与父子联动
- 暗色模式下自建组件与 vxe-table 的一致性
- 表格分页与筛选联动（已验证翻页与关键字筛选）

### P2 —— 测试与文档

- `src/__tests__/` 已有 `ui-combobox.test.ts`（Autocomplete / Combobox 挂载冒烟）；
  其余 `src/ui` 组件尚无用例
- 无浏览器自动化回归（可接 Playwright）
- 注意：vitest 引用 `.tsx` 组件需要 `vitest.config.ts` 里的 `vueJsxHelperShim`
  （vue-jsx 的 `/vue-jsx/*` 虚拟模块在 vitest 管道中不会被内联）

### P2 —— 业务增强

- `DatePicker` / `Cascader` / `TreeSelect` / 真正的 `Upload` 仍是简化版或原生控件，
  业务落地前建议优先自建
- `NavigationMenu` 未做 Base UI 的「视口共享动画」，各 Item 独立定位；
  `PreviewCard` 的 grace area 用 closeDelay 等效实现

## 2026-11-25 补齐记录

- **Base UI 转译层补齐最后 5 个组件**（均在 `src/ui/components/`）：
  `Autocomplete`（输入过滤候选，aria-activedescendant）、
  `Combobox`（可搜索下拉，选中值 + 输入回显 + clearable/Backspace 清空）、
  `Menubar`（复用 Menu 部件 + 横向协调：单开、悬停切换、ArrowLeft/Right 跨菜单）、
  `NavigationMenu`（hover 展开面板，openDelay/closeDelay 调度）、
  `PreviewCard`（链接预览卡，closeDelay 等效 grace area）。
  已接入 `ui/index.ts` 导出、`views/components/form.tsx`（Autocomplete / Combobox 示例）
  与 `views/components/navigation.tsx`（Menubar / NavigationMenu / PreviewCard 示例）。
- **依赖全量升级**（`pnpm update --latest`）：vue-jsx 3.3.0-rc.7、vue-router 5.5.1、
  vxe-table 4.24.3、TypeScript 7.0.2、vite 8.3.8、vitest 5.1.1 等；升级后
  type-check / test / build 均通过。
- **新增测试** `src/__tests__/ui-combobox.test.ts`（Autocomplete / Combobox 挂载交互冒烟），
  并在 `vitest.config.ts` 增加 `vueJsxHelperShim` 修复 vue-jsx 虚拟模块在 vitest 中的解析。

## 建议的下一步

1. 用 `pnpm dev` 人工过一遍所有页面，修交互问题
2. 做 vxe-table 按需注册，压缩入口包体
3. 补 5 个缺失的 Base UI 组件
4. 为 `src/ui` 增加组件级单测与 Playwright 冒烟
