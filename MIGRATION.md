# 迁移进度：Element Plus → Base UI 转译层

记录本次重构的边界、已完成部分与未完成项。**下次接着干的人先读这一节。**

## 目标

1. 移除 Element Plus（`element-plus` + `@element-plus/icons-vue`）
2. 以 [Base UI](https://base-ui.com) v1.9.0 的组件契约为蓝本，**手写转译为 Vue 3 TSX 实现**（不引入任何 headless 依赖）
3. 表格层交由 **vxe-table 4** 全量接管
4. 全量覆盖原有 100+ 组件的示例页

## 已完成

### 转译层地基 `src/ui/core/`

| 文件 | 职责 |
| --- | --- |
| `types.ts` | Side / Align / Size / Variant / Tone / DismissReason 等公共类型 |
| `utils.ts` | `cx` / `dataAttr` / `getTabbable` / `lockBodyScroll` / `parsePlacement` |
| `context.ts` | 类型安全的 `createContext`，part 脱离 Root 使用时会立即抛错而不是静默降级 |
| `state.ts` | `useControllableState`（受控/非受控双模式）、`usePresence`（`data-starting-style` / `data-ending-style` 状态机）、`nextFrame` |
| `interactions.ts` | `useDismiss`（capture 阶段监听 pointerdown + Esc）、`useFocusTrap`（Tab 循环 + 焦点归还）、`useScrollLock` |
| `position.ts` | 基于 `@floating-ui/vue` 的定位，`transform: false` 把 `transform` 让给进场动画；输出 `data-side` / `data-align` / 箭头样式 |
| `Portal.tsx` | `Teleport` 封装，弹层默认挂 `body` |
| `mergeProps.ts` | class 拼接 / style 合并且 on* 合并成数组，用于 `asChild` 类场景 |

### 组件 `src/ui/components/`（50 个）

- **基础**：Button / ButtonGroup、Input、Textarea、Space
- **排版展示**：Text / Title / Paragraph、Tag / CheckableTag、Badge、Avatar / AvatarGroup、Card、Alert、Separator / Divider、Empty、Skeleton、Statistic / Countdown、Descriptions、Timeline、Result、List、Image、Carousel、Progress、Meter
- **表单**：Field / FormItem、Fieldset、Form / useFormValidation、Checkbox、CheckboxGroup / CheckboxButton、RadioGroup / Radio / RadioButton、Switch、Slider、NumberField、OTPField、Rate、Segmented、Toggle、ToggleGroup、Toolbar
- **导航**：Tabs、Accordion / Collapse / CollapseTransition、Collapsible、Breadcrumb、Steps、Pagination
- **弹层**：Dialog / AlertDialog、Drawer、Popover、Tooltip、Menu / Dropdown / ContextMenu、Select、Toast / message / notification
- **数据**：Table（vxe-table 封装）、Tree、Transfer、ScrollArea

### vxe-table 集成

- `Table.tsx`：声明式 `columns` + `data` + `pager`，把「自定义单元格」收敛成 `slot` 字段而非 vxe 的全局 cellRender 注册
- `src/ui/styles/vxe-theme.scss`：`--vxe-ui-*` 全量映射到 `--ant-*`，暗色只需覆盖一套令牌
- `main.tsx`：全局 `app.use(VxeUITable)`

### 验证状态

- `pnpm exec tsc --noEmit`：**0 错误**
- `pnpm build`：通过

---

## 未完成项

### P0 —— 页面仍未迁移，功能上是「两套 UI 并存」

以下文件**全部还在 import Element Plus**，是剩余工作量的绝大部分（约 3000 行）：

- `src/App.tsx`（`ElConfigProvider` + 中文语言包）
- `src/layouts/BasicLayout.tsx`（`ElMenu` / `ElBreadcrumb` / `ElDropdown` / `ElAvatar` / `ElTooltip` / `ElBadge`）
- `src/router/index.tsx` 与 `src/layouts/menu.ts`（图标来自 `@element-plus/icons-vue`）
- `src/views/dashboard/index.tsx`
- `src/views/list/table.tsx`（待换成 `Table`）
- `src/views/form/basic.tsx`
- `src/views/settings/index.tsx`
- `src/views/theme/index.tsx`
- `src/views/components/basic.tsx`（331 行）
- `src/views/components/form.tsx`（748 行）
- `src/views/components/data.tsx`（545 行）
- `src/views/components/feedback.tsx`（404 行）
- `src/views/components/navigation.tsx`（291 行）
- 各页的 `*.module.scss` 里可能仍有 `--el-*` 变量引用

### P0 —— Element Plus 未真正移除

- `package.json`：`element-plus`、`@element-plus/icons-vue` 两个依赖
- `vite.config.ts`：`AutoImport` 的 `ElementPlusResolver()`、`Components` 的 `ElementPlusResolver({ importStyle: 'sass' })`
- `src/types/element-plus-locale.d.ts`
- `src/styles/tokens.scss` 里约 60 行 `--el-*` 映射（迁移完页面后应删掉，只保留 `--ant-*`）

### P1 —— Base UI 37 个组件中还差 5 个

| 组件 | 说明 |
| --- | --- |
| `Autocomplete` | 输入 + 过滤候选列表，与 Combobox 共用大量逻辑 |
| `Combobox` | 可搜索下拉，比 Select 多一个 input 与自由输入能力 |
| `Menubar` | 桌面应用式菜单栏，多 Menu 横向排列 + 方向键跨菜单移动 |
| `Navigation Menu` | 网站级导航菜单，含 hover 展开与视口共享动画 |
| `Preview Card` | 链接悬浮预览卡，带 grace area |

### P1 —— vxe-table 全量注册导致包体偏大

`app.use(VxeUITable)` 让 index chunk 从 93 kB 涨到 **630 kB**（gzip 199 kB）。
应改为按需注册（只 `VxeTable` / `VxeColumn` / `VxeGrid` / `VxePager` + 必需的 `vxe-pc-ui` 局部组件），或至少对 `Table` 组件做异步分包（`defineAsyncComponent`）。

### P1 —— 只在类型和构建层面验证过，没在浏览器里跑过

这批组件（尤其 Select / Menu / Drawer / Tree / Toast / Carousel）的**交互正确性未经实机验证**。
建议先把 5 个 demo 页迁移完，然后用 `pnpm dev` 逐页过一遍，重点看：

- Select / Menu 的键盘导航与 typeahead
- Drawer 的 swipe-to-dismiss
- Toast 的队列与 hover 暂停
- Tree 的半选与父子联动
- 暗色模式下自建组件与 vxe-table 的视觉一致性

### P2 —— 测试与文档

- `src/__tests__/` 现有用例针对的是旧页面，**没有一条覆盖 `src/ui`**
- `README.md` 仍写着「UI 组件 element-plus@2.14」，目录结构也没有 `src/ui`
- `index.html` 标题仍是 `Vue Antd Template`
- `BasicLayout` 页脚文案写死「Element Plus」

### P2 —— 没有对应转译源的 EP 专有组件

以下 Element Plus 组件在 Base UI 中**没有对应物**，demo 页迁移时需要决策（自建简化版 / 删除示例 / 用近似组件替代）：

`DatePicker` `TimePicker` `Cascader` `TreeSelect` `Upload` `Calendar` `Watermark` `Splitter` `Anchor` `Affix` `Backtop` `Tour` `Mention` `InputTag` `Countdown`（已自建）`PageHeader` `ImageViewer`（Image 已含预览）

其中 **DatePicker / Cascader / TreeSelect / Upload** 是业务真实会用到、绕不开的四类，建议下一轮优先自建。

## 建议的推进顺序

1. `App.tsx` + `BasicLayout.tsx` + `router` 图标 → 先把「壳」切干净（影响所有页面的观感）
2. `views/list/table.tsx` → 验证 `Table` + vxe-table 全链路
3. `views/form/basic.tsx` → 验证 `Form` + `Field` + 校验
4. `views/components/*` 五个 demo 页 → 量最大，可并行
5. 删 `element-plus` 依赖与 `vite.config.ts` 里的 resolver
6. 浏览器逐页自查 + 补 `src/ui` 的单元测试
