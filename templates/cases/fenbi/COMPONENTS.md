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

- **结构**：默认展开全部 10 个合成套卷/目录，包含 17 份试卷（归档和本机草稿单独列出）。连续平铺行使用统一卡片表面；目录行左侧为实心主蓝 22px 圆形展开图标，子目录与试卷为中性灰 22px 圆形图标（外层 44px / Android 48px 热区）；标题下由 `CatalogArcProgress` 渲染 5 段弧线与真实 `已练 done/total` 数字（`data-answered` / `data-total`），右侧保留来源/动作按钮，不再渲染横向进度条。展开试卷查看题型大类和材料分组。
- **交互**：名称搜索同时匹配套卷与试卷并临时展开祖先，不修改原折叠状态；清除搜索恢复。来源、练习状态筛选和展开状态在进入详情再返回时保留；Android 服务端试卷下载需确认，取消不修改状态。编辑后台显示直属卷/题数、含子级卷/题数、归档、本机草稿、导入和新增合成套卷动作。
- **组件 API**：`PaperCatalogWorkflow({ screen, state, paper, pick, navigate })`；外部用 `createCatalogState()` 建立独立平台会话，`filterCatalog(sets, state)` 计算可见树，`summarize(sets)` 汇总题数和已练题数，`allSets/allPapers` 获取完整节点。目录内局部元数据变更保留至会话结束。
- **源码映射**：Android `PaperListFragment / PaperTreeAdapter / PaperDetailActivity`，Web/桌面 `LearningApp / LearningLibrary / paperCatalogTree`，编辑后台 `EditorV2Header / paperCatalogTree`。案例使用合成数据，不导入实际试卷、评分或真实下载。
- **布局与可访问性**：单列树形列表为默认布局，宽屏紧凑、窄屏以图标压缩次操作，保留名称、题数和进度；Android 48px 点击目标。复用 Dialog 键盘焦点循环和取消。

## 5. 统一题型与整卷工作流（现行设计）

取消独立申论目录、训练入口和专属背诵入口。客观、主观、混合试卷共用同一套卷树、题面、材料、题卡、练习/模拟考试、交卷、原稿、解析、人工评分和学习记录。原有 112 个 Fenbi 示例合并三项重复入口后为 109 个可见示例，其他 ID 保持稳定；旧链接通过 `resolveScreen()` 回到普通题库或共用背诵。

| 层级 | 统一规则 |
|---|---|
| 题库 | 周练、专项、真题目录按套卷组织，不按申论单建模块；`Paper.questionType` 可选客观题、主观题、混合题型，支持同一列表筛选。 |
| 作答 | `MixedWorkflow({screen,paperType,paperTitle})` 为唯一题面组件，单选/多选/判断/填空/主观题仅切换输入区，共用材料、标记、题卡和翻题。 |
| 主观题工具 | 原稿、文本、摘录、提纲和评分位于同一题面内；其他题不出现不适用的字段。原稿顺序、加载失败、取消删除、文本与提交状态统一冻结。 |
| 计时与交卷 | 计时适用于任意题型；整份答卷同一按钮确认和冻结。客观题只按标准答案统计，主观题待人工评分，人工确认不改客观题正确率。 |
| 解析及复习 | 原题解析按题型显示答案字母或原文与人工点评；错题/收藏/重练及学习记录共用筛选，主观题重练不伪造客观正确率。 |
| 编辑 | 同一题目目录与字段编辑器，客观题配置标准答案，主观题配置字数和人工评分规则；切换题目保留各题草稿，不另建申论编辑器。 |

Android 与 Web/桌面使用同一设计组件和语义令牌。历史原稿与严格计时、评分等案例是题型相关的**状态预览**而非另设业务模块。合成示例不会接触真实文件、账户、数据库、模型、正式成绩或生产服务。

## 6. 独立讲解：试卷生成、人工调整、独立放映

入口为 `?tool=lecture#lecture/fenbi`；案例库、讲解编辑状态、试卷详情及编辑后台试卷行可直接打开。编辑工作台的「生成讲解课件」按当前编辑内容创建**独立来源快照**，不保存或修改原试卷，也不访问正式服务。

| 部件 | 功能与接口 |
|---|---|
| `question-fixtures.ts` | 统一题型案例与讲题生成共用题干、选项、答案与材料图表，避免重复数据。 |
| `lecture-model.ts` | `sourceFromPaper()`、`generateLecture()` 将来源的共享材料及每个实际已提供题面生成独立、有稳定 ID 的讲解页；`moveSlide()`、`addManualSlide()`、`effectiveSlide()` 处理页序与覆盖配置。 |
| `FenbiLectureStudio` | 选卷后自动生成材料页和逐题页；每页标题、题面、选项、共享材料及表格、答案、讲师备注、版式和字号可以独立修改；增删、排序、白板页、重生成确认与本地保存。 |
| `LectureStage` | 共享唯一放映画布，支持 16:9/4:3、雾白/淡紫/深色、分屏/题目/材料/白板、全局字号、页级字号覆盖、答案始终显示/手动揭示/隐藏。讲师备注不进入放映画面。 |
| `LecturePlayer` | `?tool=lecture&paper=<id>#lecture/play` 读取独立放映快照，保留每页暂存笔迹、撤销/重做、白板和手动揭示、翻页和浏览器全屏；不连接 WPS/Office。 |

保存的讲解草稿和试卷编辑来源、放映快照是三种独立、本地版本化对象。现有草稿重新开启时优先恢复；重新生成及切换未保存的课件均要求确认，明确覆盖范围。播放快照打开后不随后台手工编辑变化。JSON 导出仅包含当前合成课件配置。独立讲解默认完整五题样例（材料页 + 五题）；其他合成套卷仅生成实际提供的题面，标明元数据题数与已载示例题数差异，不伪造缺失题目、真实 AI 讲解或 PPTX 内容。

WPS/PowerPoint 原生独立放映批注工具仍作为不同的设计参考，不由 Web 放映模拟器代替。

### 双端选择题样式（作答 / 解析）

共享 `fb-options`、`fb-option`、`fb-abc`：空心未选、实心强调色已选、实心绿色正确、实心红色错误；解析中的原答与正确答案可访问语义明确。选项行、正文在任何状态均不着色，不添加逐项底板或阴影。单选徽标为正圆；多选加 `fb-multi` 为圆角方形（5px / Android 6px）；判断题加 `fb-tf` 显示 `✓` / `✗`（2 个选项）。徽标描边取 `--fb-badge-stroke`（浅 `#76767F` / 深 `#8D8D96`），结果实心色固定为 `#087B69` / `#C13E4E` 及深色 `#286E61` / `#A03E49`，不受全局 MIST 强调色切换影响。

## 2026-12-31 后续同步业务组件

| 组件 | 入口 | 主要属性与事件 | 边界 |
|---|---|---|---|
| TaskCenterCase | -100-23 | screen、navigate；搜索、来源和状态筛选，详情侧栏、入口、取消确认；所有状态仅本会话 | 同一目录表头和工作台，AI 建议非人工成绩 |
| ExportPreviewCase | -89-12、Android-19-19 | screen、paperTitle、paperId；模式、页码、缩放、就绪/失败/重试、取消会话所有权 | A4 页面合成；没有实际 PDF；关闭与切换不能接受旧任务 |
| ReportCase / gradedResults | Android-17-17、Web-56-10、-96-19 | screen、navigate；明细/仅汇总；统计只使用已评分已作答，缺失条件显示 — | 不推断未答与待评交集 |
| RemoteAdminCase | -107-0 | screen；本地/远程状态，刷新与连接失败示例 | 远程不允许进程控制，不访问主机 |
| GeometryCase | Web-66-20、Web-67-21 | screen；绑定状态、三视图、线框、复位 | 缺少冻结来源或指纹/题号不符时只显示当前合成可信题图 |
| LoginCase | Web-47-1 | screen；模拟服务地址、账号与离线状态 | 不读取真实登录信息，不发送请求 |
| PaperConfigCase | -82-5 | screen；卷型、材料布局、时长、总分、高级 JSON | 共享 Dialog 键盘焦点，非法 JSON 提示；不变更真实卷 |
| PaperCatalogWorkflow | 原目录与试卷详情 | 新增 essayAccess 设计状态；仅可用且已发布样本显示严格计时，未知和关闭状态隐藏 | 不独立新增申论模块；Web 最近作答及 Android 已练分别解读 |
| AnswerSheetWorkflow | Android-11-11、Web-53-7 | 当前题与已答、未答、标记、待评分，题型筛选及平台交卷确认 | 合成答卷，仅当前会话，无实际交卷 |
| CatalogArcProgress | 原目录与详情 | done、total、label、showCount；真实比例五弧，Web 无记录仅提示 | 不估计未知进度，保留 Android 已练与 Web 最近作答语义 |

详细源码及验收范围见 [SOURCE-SYNC.md](./SOURCE-SYNC.md)。

## 完整整套试卷业务模板

| 组件 | 属性/API | 交互 | 边界 |
|---|---|---|---|
| WholePaperWorkflow | screen/editor/paperTitle/onBack | 3模块12题、连续/单题及材料排版、进度、只读或作答、冻结答卷、错题/笔记 | 原详情子视图，保留返回详情同次会话 |
| WholeMaterialBlock / WholeStem | material/compact/question | 长材料、图表、公式、共享材料 | 同一模型，无网络素材 |
| WholeA4Page | page/mode/paperTitle | 四页、答案模式、主观书写区域 | 同一合成卷，非实际PDF |
| AnswerSheetSurface / SubmitConfirmDialog | 原接口新增 readOnly | 整卷和逐题共用，阅读/解析/编辑下不出现交卷 | 原生/ Web 交卷区别保留 |

见 [WHOLE-PAPER-DESIGN.md](./WHOLE-PAPER-DESIGN.md) 完整逐页结构与实际源码映射。

### 独立整卷作答
默认整套试卷入口是 `FullExamWorkflow`：固定顶部控制、五个章节、130道合成题、逐题中性卡片、左下折叠答题卡，复用 `AnswerSheetSurface` 和 `SubmitConfirmDialog`。纯本地计时/冻结/笔记/收藏。旧12题混合样卷通过设置或 `whole=sample` 保留。

### SubjectStudio

按 Screen.id 切换学科，复用 frame、button、ic。仅 .ss 内应用学科样式。详见 [学科专练](./SUBJECT-STUDIO.md)。
