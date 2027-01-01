# MIST · Apple HIG Vue Template

## MIST 设计系统

在项目根目录运行 `pnpm install --frozen-lockfile`，再运行 `pnpm run docs` 打开 [组件与模板中心](http://127.0.0.1:5180/)。`pnpm dev` 仍启动后台模板。工作区使用 Vue TSX 和 SCSS Modules。

| 入口 | 用途 |
| --- | --- |
| [产品设计与品牌手册](DESIGN.md) | Apple HIG 语义、布局、动效和 Android 原生交接 |
| [组件接入](COMPONENT-GUIDE.md) | 安装、样式、表格和事件 |
| [逐组件介绍](https://lytree.github.io/vue-template/#components) | 80 个 Web 独立介绍（含 9 个 VXE）；实际交互、接入片段、属性和事件，支持搜索 |
| [Fenbi 独立讲解](https://lytree.github.io/vue-template/?tool=lecture#lecture/fenbi) | 选卷自动生成、逐页人工配置、独立放映快照 |
| [页面模板索引](templates/README.md) | 42 个通用页面、Android/iOS 双平台移动预览与两个完整产品案例 |
| [三端组件实验室](templates/native-components/README.md) | Web、Android、iOS 的组件规范和交互样板 |
| [移动端逐组件功能](https://lytree.github.io/vue-template/#components/android) | 统一组件库中的 Android/iOS 各 82 个功能介绍、可操作预览与原生接入指引 |
| [第三方组件适配](templates/integrations/README.md) | VXE 真组件和动态色板样式适配 |
| [迁移说明](MIGRATION.md) | 从项目内置组件过渡到独立包 |
| [验收记录](VALIDATION.md) | 本地复用与浏览器检查 |

`pnpm run build:ui` 生成组件与令牌。修改源组件后重新运行该命令并刷新文档页。`pnpm run build:docs` 输出可静态托管的 `apps/docs/dist`，使用 HTTP 服务访问。`pnpm run pack:mist` 将两份内部安装包放到 `artifacts/dist`，不发布到注册表。

一个 **Vue 3.6 + 纯 TSX（无 `.vue` 单文件组件）+ Vite** 的中后台模板：

- 视觉体系使用 **Apple HIG 语义令牌**（兼容原 shadcn HSL 变量）（不引入 Tailwind，样式走 SCSS Modules）
- 组件层是**手写的 Base UI 契约转译层**（`src/ui`），无 headless 运行时依赖
- 表格直接使用官方 **vxe-table 4（VxeGrid）**，不提供自建表格组件，图标使用 **Lucide**（shadcn/ui 默认图标集）
- 多端样式方案（Android / C 端 / 官网 / SaaS 全部 Apple HIG，宿主自定义配色）：见 [STYLE-SYSTEM.md](./STYLE-SYSTEM.md)、组件用法见 [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md)（在线演示 `/components/platform`，全局 Skill：`mist-apple-ui`，完整包已收录于仓库 [skills/mist-apple-ui](./skills/mist-apple-ui/SKILL.md)，需要跨项目触发时复制到所用客户端的全局 skills 目录即可）

## 技术栈

| 领域 | 选型 |
| --- | --- |
| 框架 | `vue@3.6.0-rc.19` |
| 语言 | TypeScript + **TSX only**（禁止 `.vue`） |
| 构建 | Vite 8 |
| JSX 编译器 | **`vue-jsx`**（Oxc 驱动，虚拟 DOM 模式） |
| 路由 | `vue-router@5` |
| 状态 | `pinia@4`（Setup Store） |
| UI 组件 | 自建 Base UI 转译层 `src/ui` |
| 表格 | `vxe-table@4` + `vxe-pc-ui@4` |
| 图标 | `@lucide/vue` |
| 样式 | shadcn/ui 令牌 + SCSS Modules + `u.*` 原子类 |
| 包管理 | `pnpm@11`（`packageManager` 已固定） |

## 快速开始

```bash
pnpm install
pnpm dev          # 开发
pnpm type-check   # 类型检查（含 .vue 禁用检查）
pnpm test         # vitest
pnpm build        # 类型检查 + 生产构建
pnpm preview      # 预览产物
pnpm create:page  # 生成页面骨架
```

> 请使用 **pnpm**。`node_modules` 是硬链接 + 符号链接结构，
> 用 `npm install` / `yarn` 重复安装会破坏链接。
> 没有 pnpm 时：`corepack enable` 或 `npm i -g pnpm`。

## 目录结构

```
src/
├── main.tsx                     # 入口：挂载 + 样式引入顺序
├── App.tsx                      # 根组件（ToastProvider + RouterView）
├── ui/                          # 自建 UI 层（Base UI 契约 → Vue TSX）
│   ├── index.ts                 # 统一出口
│   ├── core/                    # context / state / interactions / position / Portal
│   ├── components/              # 50 个组件 + 同名 .module.scss
│   └── styles/                  # base.scss / vxe-theme.scss
├── router/index.tsx             # 路由表（meta.title / icon / order 驱动菜单）
├── layouts/
│   ├── BasicLayout.tsx          # 侧边栏 + 顶栏 + 内容区
│   └── menu.ts                  # 由路由表推导菜单树
├── stores/                      # app（折叠 / 明暗）、user
├── components/                  # PageContainer / DemoBlock / StatCard
├── views/                       # 页面
│   ├── dashboard/               # 工作台
│   ├── list/table.tsx           # 查询表格
│   ├── form/basic.tsx           # 表单 + 校验
│   ├── settings/                # 系统设置（主题 / 令牌展示）
│   ├── components/              # 组件示例（basic / form / data / feedback / navigation）
│   ├── theme/                   # 主题切换动画演示
│   └── exception/404.tsx
├── styles/
│   ├── tokens.scss              # shadcn/ui 令牌唯一源（原始 HSL + --ui-* 语义层）
│   ├── themes.scss              # 4 套主题子树（light / dark / brand / accent）
│   ├── globals.scss             # reset / scrollbar / 主题过渡
│   ├── useTheme.ts              # 主题与动画控制器
│   └── utility.scss + utility.ts # u.* 原子类（类型安全命名空间）
├── types/router.d.ts            # RouteMeta 类型扩展
└── __tests__/                   # vitest 用例
```

## 样式体系：shadcn/ui 令牌

Apple 示例色板的**唯一源**是 [`src/styles/apple-hig.scss`](src/styles/apple-hig.scss)，兼容层见 [`src/styles/tokens.scss`](src/styles/tokens.scss)：

```css
:root {
  --background: 0 0% 100%;        /* shadcn 原始令牌：HSL 三元组 */
  --primary: 240 5.9% 10%;
  --border: 240 5.9% 90%;
  --radius: 0.5rem;

  --ui-primary: hsl(var(--primary));       /* 语义层：组件只消费 --ui-* */
  --ui-border: hsl(var(--border));
  --ui-radius-lg: var(--radius);
}
.dark {
  --background: 240 10% 3.9%;     /* 只覆盖原始令牌，--ui-* 自动重算 */
  --primary: 0 0% 98%;
}
```

约定：

1. **不要写 hex**。需要颜色时用 `var(--ui-*)` 或 `hsl(var(--原始令牌))`。
2. 组件样式只消费 `--ui-*`；新增令牌先加到 `tokens.scss` 语义层。
3. 暗色模式由 `<html class="dark">` 控制，`useTheme` 负责切换与动画。
4. vxe-table 的 `--vxe-ui-*` 已在 `src/ui/styles/vxe-theme.scss` 全量映射到 `--ui-*`，
   表格与自建组件共用同一套色板。
5. 工具类通过 `import * as u from '@/styles/utility'` 使用，例如
   `class={`${u.flex} ${u.itemsCenter} ${u.gap2} ${u.textSm}`}`。

SCSS Modules 已开启 `localsConvention: 'camelCaseOnly'`，`foo-bar` 写作 `s.fooBar`。

## UI 层用法示例

```tsx
import { Button, Dialog, Select, Tag, message } from '@/ui'
import { VxeGrid } from 'vxe-table'
import { Plus } from '@lucide/vue'

// 按钮
<Button variant="solid" tone="primary" onClick={() => message.success('ok')}>
  <Plus size={14} /> 新建
</Button>

// part 组合（Base UI 契约）
<Dialog.Root>
  <Dialog.Trigger>打开</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Backdrop />
    <Dialog.Popup>
      <Dialog.Title>标题</Dialog.Title>
      <Dialog.Description>描述</Dialog.Description>
    </Dialog.Popup>
  </Dialog.Portal>
</Dialog.Root>

// 官方 VXE 表格：columns + slots.default + 具名插槽
<VxeGrid columns={columns} data={rows} rowConfig={{ keyField: "id" }} pagerConfig={pager}>
  {{
    status: ({ row }) => <Tag tone="success">{(row as Row).status}</Tag>,
    actions: () => <Button variant="text">编辑</Button>,
  }}
</VxeGrid>
```

可用组件清单见 [`src/ui/index.ts`](src/ui/index.ts)。


## 产品案例与界面文档

`#cases` 入口包含 OpenList.Net 42 个视图、Fenbi 121 个视图，共 163 个合成设计样例。支持功能关键词、平台/模块和源码检索，分页及每个视图的独立说明；组件映射提供实际组件名称、交互规则、布局与入口。

- [OpenList.Net 案例](https://lytree.github.io/vue-template/#case/openlist)：资源库与媒体库独立、媒体治理、审核、清理、标签；[组件与界面规范](templates/cases/openlist/COMPONENTS.md)。
- [Fenbi 案例](https://lytree.github.io/vue-template/#case/fenbi)：Android、学习 Web/桌面、编辑、讲解与管理，含客观与主观题统一作答、错题收藏复习、速算复盘及学习记录；[组件与界面规范](templates/cases/fenbi/COMPONENTS.md)。
- 完整索引：`?palette=host&view=<catalog-id>#case/openlist` 或 `#case/fenbi`。视图 ID 从目录读取，未知 ID 回退默认界面；使用 `palette=mist` 预览可选雾白紫。
- 界面文档直接显示目录功能、源码和交互边界，详细 Markdown 渲染为安全的结构化说明、组件接口表格和代码。无真实业务 API 调用、用户数据、实际设备或正式服务写入。

## TSX 约定

- 禁止 `.vue`；`pnpm build` 与 `pnpm type-check` 都会先执行 `check-no-vue`。
- 具名插槽用**对象字面量**：

  ```tsx
  <PageContainer title="标题">
    {{ default: () => <div />, extra: () => <Button>新建</Button> }}
  </PageContainer>
  ```

- 双向绑定：`modelValue` + `onUpdate:modelValue`；Base UI 风格组件用 `value` + `onValueChange`。
- 动态图标统一 `h(Icon, { size: 16 })`，静态图标直接 `<Plus size={14} />`。
- props 未声明的原生属性（如 `placeholder`）可透传：`{...{ placeholder: '搜索' }}`。

## 新增页面

1. 在 `src/views/` 下写 `xxx.tsx` 与 `xxx.module.scss`；
2. 在 [`src/router/index.tsx`](src/router/index.tsx) 注册路由，配置
   `meta: { title, icon, order }`；
3. 侧边栏菜单由 `buildMenu()` 自动生成，无需手动维护。

## 验证

```bash
pnpm type-check   # tsc --noEmit
pnpm test         # 67 个用例
pnpm build        # 生产构建
```

迁移进度、已知限制与下一步计划见 [MIGRATION.md](MIGRATION.md)。
