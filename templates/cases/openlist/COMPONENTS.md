# OpenList.Net · 媒体治理组件规范（第 3 轮）

这些组件用于 `#case/openlist` 的四个管理页，采用 Apple HIG 风格及共享语义色。所有数据只在内存中模拟；不使用现实文件、接口、用户账号、数据库、真实刮削器或下载服务。离开治理页面组后重新进入会重置样本。

## 公共组件 API

组件位于 `governance-components.tsx`；使用原生输入、选择框、语义表格与现有共享 Dialog，未添加依赖。可直接在 TSX 中使用，也可通过函数调用复用。

| 组件 | 属性 | 交互和无障碍 |
|---|---|---|
| `GovernanceIconAction` | `icon: Component, label: string, run: () => void, disabled?: boolean` | 图标动作；title 与 aria-label 同源；禁止状态；键盘焦点可见 |
| `GovernanceField` | `label, model, change(value), placeholder?` | 受控文本字段；明确 label；不持久化数据 |
| `GovernanceSelect` | `label, model, options: string[], change(value)` | 原生下拉；键盘、触屏兼容；选项由业务方提供 |
| `GovernanceDataTable` | `headers: string[], rows: VNodeChild` | 表头 scope=col；窄屏表格内横向滚动，不造成页面横向溢出 |
| `GovernanceChips` | `values: string[]` | 标签自动换行；无标签显示 — |
| `GovernanceResult` | `scenario: '正常'/'加载中'/'空列表'/'请求失败', count, query, reset(), content()` | 加载进度、筛选无结果、清空/重试、错误反馈；非正常状态不调用 content |
| 共享 `Dialog.Root / Backdrop / Popup / Title / Description` | `open, onOpenChange`；内容插槽 | 模态、Tab 焦点循环、Esc 取消、焦点返回、滚动锁；取消不执行业务动作 |

`governance.tsx` 导出 `governanceViews`、`validateMetadata(form, batch)` 与主组件。主组件 props：`view: string, navigate(id), notify(message)`。路由目录 `catalog.ts` 提供 `groups: [string,[string,string][]][]` 和 `openListInitialView(search?)`，合法 `?view=<id>` 深链接初始化，未知回退 files。现有 42 视图不增加虚构路由。

## 数据和状态规则

- 表格选择每次换页、搜索或筛选都清空；批量内容仅针对打开弹窗时明确勾选的 ID，空字段不改写、年份必须为 1800–2200 整数，评分 0–10；标签以中英文逗号/换行分隔，添加与移除不允许重名。
- 审核按阈值筛已匹配低置信度；手工修改保留原文件并标注人工持有。示例用本地标记演示修正后退出待审清单；正式服务是否重新列出取决于服务端实现。
- 标签合并可保留一个已选标签或新建目标；去重迁移合成关联，媒体条目不删除。删除仅移除标签及关联。
- 清理反映孤立条目、重复组、单库回收站和整理记录。确认后仅改变对应示例索引，回收站恢复先展示源 → 目标，完成后可在整理记录撤销。清空示例回收站不可撤销，需显式确认；不执行磁盘删除。
- 文件弹窗分别展示媒体和字幕，文件级刮削开关仅为模拟状态；没有模拟“真实刮削成功”、真实磁盘扫描、自动联播或下载。

## 设计变量和响应式

沿用上层 `--mist-card/canvas/well/text/muted/border/primary/tint`、全局主题以及自定义配色联动。文字、焦点、状态反馈不只依赖颜色。桌面图标按钮沿用 30px 紧凑高度；窄屏 44px 按钮/输入触控区域，表格固定语义列并允许内部滚动；弹窗在 85dvh 内纵向滚动。全局用户减少动效和系统 reduced-motion 同时有效。

## 实际界面映射

| 案例 view | 原项目页面 | 组件和覆盖的状态 |
|---|---|---|
| manage-media-items | `frontend/src/pages/manage/media/MediaItems.tsx` | 库/匹配状态/搜索、当页选择、批量修改与标签、文件清单/单文件允许刮削、分页、加载/异常/空状态 |
| manage-media-review | `frontend/src/pages/manage/media/MediaReview.tsx` | 低置信度阈值、分页、人工修正标题/年份/评分/简介、错误留在弹窗、修正后本地人工持有 |
| media-cleanup | `frontend/src/pages/manage/media/MediaCleanup.tsx` | 单库/全部库、孤立/重复组清理确认、回收站目录、恢复预览、操作记录及撤销 |
| manage-tags | `frontend/src/pages/media/Tags.tsx` | 标签搜索、新建、合并、取消/删除确认、关联条目计数和就地浏览 |

暂未实现：真实 provider 刮削、文件整理的复杂批处理分组、正式服务端字段所有权、权限/并发冲突、实际磁盘和数据库操作。这些必须在产品中单独验收。

### 图片 / 视频预览统一配色

文件预览共享同一配色：预览画布为纯黑（浅色/深色均一致，保持媒体原始色彩）；目录侧栏、标题、筛选、普通行及选中行均继承当前主题的 surface/page/text/accent-soft 语义色，选中行使用淡强调色和左侧细线。切换图片与视频不得更改目录栏背景或突出样式；不改变媒体内容、播放控制、目录切换及权限。
