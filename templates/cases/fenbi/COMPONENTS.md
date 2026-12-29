# Fenbi 学习业务组件与界面规范（第四轮）

本轮在原先 112 个界面目录中升级 7 个已有视图，保留全部目录 ID、原有导航位置和设计 token。数据完全合成；不连接 Fenbi、账户、模型、历史记录或文件系统。

## 1. 可复用组件

组件位于 study-workflows.tsx，使用已有 frame/button/ic/empty 等 Fenbi 案例构件，不增加依赖。三个组件均接受唯一必需属性 screen: Screen（负责平台、标题、设计来源标注）；在案例索引中以稳定 screen.id 作为 key，切换视图会结束当前本地演示会话，避免把某个演示状态当成跨端同步。

| 组件 | 适用视图 / 源码映射 | 主要状态与行为 |
|---|---|---|
| CollectionWorkflow | Android 错题本、收藏与笔记：CollectionFragment / StudyFragment；Web/桌面错题与收藏：LearningStudy | 错题、收藏模式；全部题库、当前试卷；题型、掌握状态、搜索；分页 6 条，跨页多选；单题解析、独立笔记、收藏切换、掌握确认与恢复；所选原题重练、结束确认、结果。掌握标记只变更合成复习投影，不删题或旧成绩。 |
| CalcReplayWorkflow | Android 速算复盘：CalculationFragment / StudyHistoryFragment；Web/桌面速算回放：CalcReplayReview | 待复盘、原答错误、原答超时、已达标、未判定、全部；筛选内全选、跨筛选选择、来源批次数；冻结题次的原答、最近答、目标及正确答案；数字键盘、键盘输入、跳过、判题、用时、重练报告。原始记录保持只读。未知目标或历史用时不伪造达标。 |
| RecordsWorkflow | Android 历史记录：StudyHistoryFragment；Web/桌面学习记录：LearningRecordsPanel | 状态、试卷、日期或标题搜索；Android 按日汇总并可展开，Web 列表分页；合成记录的报告/继续位置/待人工评阅只读态；加载、失败、重试和空列表。未交卷记录不显示正确率；待评主观题不生成成绩。 |

局部公共辅助：toggleGroup(labels, value, change) 使用标记 aria-pressed 的分段按钮；field(label, value, change, options) 使用真实原生 select；pagination(page, total, size, move) 采用有名称的上/下一页图标，边界禁用且显示结果范围。公共样式见 case.css 的 Study workflows 段落。本模块只负责 UI 示例，不是业务 API，也不是可安装 Android 客户端。

## 2. 界面规范

- 复习：视图顶部显示两种模式及筛选条，宽屏为左侧题列和右侧解析；选项、标准答案/原答/用时、笔记、收藏及掌握操作在同一详情面。窄屏保留相同功能，列表与解析上下排列。只允许字母徽标改变正确错误语义色，选项行背景统一中性色；当前选中列表项使用中性背景及细强调色边线。
- 速算复盘：一行筛选分段、多选和批次统计，宽屏两列卡片，窄屏单列。题次详情用四个对齐字段，不把原答与最近重练混写。重练独立输入区域包含数字键盘、确认、跳过及后续报告；练习计时为当前浏览器本地示例时间。
- 历史：Android 默认展开最近的一天，其余日期卡以汇总行折叠；Web 显示分页列表；继续练习及人工待评以明确状态展示。数据的加载态、失败态、空筛选都可直接预览并恢复，无网络请求。
- 强调色、正文、次级正文、背景、卡面、边界和成功/错误语义色继承 --fb-* 到宿主 Apple/MIST/自定义配色。复盘和历史页不引入大面积红绿或额外品牌色；深浅模式不会改变数据或控件布局。
- Android 保持底部导航；主要动作、图标、复习复选框与选择控件最少 48px 触控尺寸，Web 保持紧凑。焦点可见、原生复选框和选择器支持键盘，短时动效沿用宿主减少动态效果设置。
- 深链接：案例页面从 URL 查询参数 view 读取 screen.id，自动定位平台与视图；未知 ID 回退默认视图。没有新的公开业务路由，不修改历史浏览 API。

## 3. 设计验证

新增 study-workflows.test.ts 6 项覆盖：分页跨页选择与结束确认；收藏/掌握状态、单题笔记、空筛选；原题速算重练、原始历史只读、未知时长状态；记录分页、筛选、继续位置和待评；Android 日卡展开；深链接及无效回退。结合前三轮工作流，Fenbi 局部 Vitest 14/14 通过。

真实 Edge 验收使用 1440px、390px CSS 视口及浅深主题，7 × 2 × 2 = 28 个布局通过；复习选择、笔记、掌握确认、仅字母着色、速算 Enter 键确认与原答保留、记录分页/待评/加载失败恢复均通过。390px Android 触控独立深链接实测：目标尺寸至少 48px，浏览器 elementFromPoint 命中题目按钮，CDP touchStart/touchEnd 后显示原题解析。可用 edge-study-test.mjs 复现，FENBI_APP、FENBI_CDP 分别指定静态预览地址和专用 Edge CDP 端口。最终组合脚本已完整通过：28 个布局、5 组交互、真实键盘与仿真触控、0 运行时异常。该验收不等同真实 Android APK。

## 4. 完整题库目录与套卷列表

用户要求学习端首页直接展示所有套卷，不以功能卡片、最近练习代替题库。新增 `paper-catalog.tsx` 的 `PaperCatalogWorkflow`，覆盖 Android 学习首页、整卷列表、试卷详情，学习 Web/桌面学习首页、试卷详情，编辑后台套卷工作台。

- **结构**：默认展开全部 10 个合成套卷/目录，包含 17 份试卷（归档和本机草稿单独列出）。保持父子关系、试卷题数/建议时长、练习进度、来源标签；展开试卷查看题型大类和材料分组。目录与试卷动作分离。
- **交互**：名称搜索同时匹配套卷与试卷并临时展开祖先，不修改原折叠状态；清除搜索恢复。来源、练习状态筛选和展开状态在进入详情再返回时保留；Android 服务端试卷下载需确认，取消不修改状态。编辑后台显示直属卷/题数、含子级卷/题数、归档、本机草稿、导入和新增合成套卷动作。
- **组件 API**：`PaperCatalogWorkflow({ screen, state, paper, pick, navigate })`；外部用 `createCatalogState()` 建立独立平台会话，`filterCatalog(sets, state)` 计算可见树，`summarize(sets)` 汇总题数和已练题数，`allSets/allPapers` 获取完整节点。目录内局部元数据变更保留至会话结束。
- **源码映射**：Android `PaperListFragment / PaperTreeAdapter / PaperDetailActivity`，Web/桌面 `LearningApp / LearningLibrary / paperCatalogTree`，编辑后台 `EditorV2Header / paperCatalogTree`。案例使用合成数据，不导入实际试卷、评分或真实下载。
- **布局与可访问性**：单列树形列表为默认布局，宽屏紧凑、窄屏以图标压缩次操作，保留名称、题数和进度；Android 48px 点击目标。复用 Dialog 键盘焦点循环和取消。
