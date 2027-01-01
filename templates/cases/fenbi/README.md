# Fenbi · Apple HIG V1.X 案例库

这是 template 的合成数据设计演示，不是 Fenbi 的实时业务客户端。V1.X 页面结构、功能名称与源代码对照；V2.X 不在修改范围内。默认使用 Apple HIG 的中性背景与蓝色语义强调；全局案例配色面板统一调整 Apple / MIST / 自定义强调色；宿主提供明暗主题，案例消费语义 token。Android 用底部导航和较大触控区域；桌面支持紧凑图标控制。宽、窄视图和功能导航都可改变演示布局。

## 清单与源码映射

[本轮同步及入口](./SOURCE-SYNC.md) · Android 与 Web 的同步、记录备份恢复、编辑后台定向迁移、四科作答和编辑预览。

`catalog.ts` 是现行 121 个设计视图的逐项清单（3 个独立入口已合并，旧 ID 兼容）：每条包含平台、功能组、标题、布局类型、源码符号、真实功能名和访问门控说明。源码文件路径以下列目录为前缀（同名符号可用 Git 搜索定位）。

| 平台 | 源码目录 | 对照范围 |
|---|---|---|
| Android | app/src/main/java/com/lytree/qbank/ui/ | MainActivity、paper/、ExamActivity、QuestionReviewActivity、AnswerCardActivity、ReportActivity、review/、essay/、record/、calculation/、collection/、recite/、study/、word/、search/、settings/、backup/ |
| Web / 学习桌面 | frontend/src/components/learning/、exam/、records/、grading/、system/、editor/ | LearningApp、LearningLibrary、LearningExam、LearningReport、LearningRecordsPanel、LearningStudy、LearningCalc、CalcReplayReview、ContrastStudy、LearningRecite、VisualImageReview、VisualCubeReview、VisualMeshReview、StudyExportPanel、ControlledStudyRecovery、Essay*Preview |
| 编辑后台 | frontend/src/components/editor/、library/、workspace/、grading/、records/、system/ | FocusedQuestionEditor、QTextField（common/）、PaperPreviewPage、PaperExportDialog、MaterialList、GroupBoard、ImportReview、DedupePane、CompletenessPane、ResourcePane、WorkspacePage、VisualGeometryLab、VisualSolidsPanel、EssayConfigurationPane、GradingPane、TaskCenter |
| 讲解、批注 | frontend/src/components/lesson/；src/QBank.Lecture.Assistant/ | LessonEditor、LessonPlayer、SlideFrame；NativeStrip、NativeCanvas、NativePenPanel、NativeTray、NativeToolMenu、OfficeController |
| 服务管理 | src/QBank.Admin/Views/ | DashboardView、MainWindow、ImportView、LogsView、SettingsView、AboutView；Services/ServerLogParser |

页面组合采用 15 种布局骨架（目录、列表、题目、解析、报告、设置、申论、几何、编辑、整卷预览、讲解、管理、日志、对话框、专项练习），各视图拥有对应的功能导航和示意控件；共享布局骨架并非每个页面完全独立实现。

## 交互与边界

- 左右分屏材料保持独立滚动；切题只更新问题区域。窄屏采用上下阅读。解析状态仅 A/B/C/D 徽标改色，选项底色保持中性；正确答案、用户答案及时间并列。
- 整卷预览单独页面，无需进入编辑态；编辑区用紧凑图标操作，宽屏可查看实时预览。
- 批注工具使用一行图标，退出、撤销、橡皮、白板；桌面助手仅示意附着 WPS / Office 放映，不引入题面播放器、独立 PPT 渲染或 WebView2。
- 申论、私有原稿和严格计时的门控仍默认关闭。视图供预览，所有计时、评分、导出、同步、保存、上传、服务控制均为本地 UI 示意，不调用业务 API、模型或数据库；不包含用户题库/学习记录，不提供新的真实业务功能。
- 日志展示结构化消息，不输出 SQL；今日计划不作为入口。宽窄视图只影响本案例；强调色继承宿主统一配色。
- 辅助几何仅示意静态图形，不实现真实 mesh 校验、折叠或任意遮挡；Android 和 Windows 均为浏览器内设计稿而非安装包。

此前 137 个 HTML 原型为设计历史；该批次临时 HTML 路径未找到，因此以当前 V1.X 的实际跟踪源码清单为准重新归并 112 个功能视图，而不声称逐个复刻旧原型的 137 个状态。

## 最终验收

Edge 在 1440px 和 390px 两种尺寸、浅深两主题的 第一轮 444/444 设计视图渲染均通过，无整体页面或设备区横溢。Android 按钮和图标 48dp 对应触控区域，在狭窄分屏的批注工具保持单行并可横向滚动。2 项目录及渲染回归纳入根 Vitest。第二轮 112 × 1440/390px × 浅深主题 = 448/448 最终静态产物验证通过，新增工作流 5 项回归，总计 7 项。

## 第二轮：更深入的本地交互流程

`workflows.tsx` 将关键流程从布局骨架升级为独立交互组件，仍然是合成数据案例：

- **混合卷（Android / 学习 Web）**：单选、多选、判断、填空和主观五道示例题；每题独立作答状态、答题卡、题目切换和取消交卷；确认后冻结，客观题按示例答案算分，主观题明确待人工评分。解析仅字母徽标改变正确/错误颜色；材料不随题目切换重建。
- **申论原稿及审核**：原稿页面预览、重排、删除确认、加载、失败重试、清空和新增合成页；提交冻结后禁改，仍允许只读预览。60 秒倒计时使用本地演示时钟，不是正式服务的权威计时；到期自动冻结。人工评分仅为示意，0–20 分并显式确认，不调用 AI、不产生真实分数。
- **编辑工作台**：共享材料 Markdown 输入、格式工具、分屏预览、未保存状态、显式更新确认、独立整卷 5 题预览、答案开关和预览异常重试。无真实附件访问、文件生成、数据库写入。
- **讲解批注**：可用指针绘制 SVG 临时笔迹、擦除、撤销和重做、按页内存保留、白板示意以及颜色线宽选择。实际 Office/Win32 透明窗口、鼠标穿透和批注协议不在通过浏览器进行的案例验证范围内。
- **Android 触控目标**：图标和动作至少 48px，窄屏动作换行。在主机中演示不同窗口尺寸，不构建 Android 安装包。

`workflows.test.ts` 为项目现有 Vitest 的局部交互测试。真实 Edge 入口验证五题作答与冻结、原稿重排/重试/空状态/新增、倒计时到期自动冻结（测试页时钟加速）、共享材料更新、整卷答案切换、实际指针绘制与撤销重做、390px 视口及 48px 点击目标；该检查不涉及生产服务、用户账户或真实学习数据。

## 第三轮：场景动效与统一强调色

- 普通答题、解析及混合卷切换只重建题面容器，材料节点、材料滚动位置与答题状态不变。下一题从右、上一题从左，约 200ms、12px、透明度 0.65→1，连续点击不会积累位移。同题不重复播放。
- 选项状态使用短时颜色/描边过渡；按压反馈限于字母徽标，不改变整行几何位置。解析状态仍只给正确/错误字母徽标着色。
- 分屏材料展开、答题卡/确认弹层、白板内容、原稿页重排/插入具有适量入场或位置动效。原稿使用有稳定 ID 的 TransitionGroup；白板仅内容变化，SVG 批注层保留。
- 使用宿主的动效语义 token（若无定义则以 140/200ms 为回退），同时尊重系统 `prefers-reduced-motion: reduce` 和祖先 `.hig-motion-off`，立即显示最终状态。
- 强调色统一继承宿主 Apple/MIST/自定义配色板及浅深独立语义 token。旧局部淡紫按钮和覆盖已移除，避免冲突。
- 回归测试：新增题面方向、连续切换及材料节点保持断言；两个 Fenbi 测试文件共 8 项通过。独立 Edge 验证下一题正位移/上一题负位移、材料滚动 80 保持、连续切换最终稳定、系统和宿主减少动画均零动画、答题卡及白板入场，390px 下触控框 48px 且无横向溢出。

## 第四轮：复习、速算复盘及历史记录

七个现有视图升级为独立业务组件，保留原 112 个目录 ID。组件接口、交互状态、界面布局和源码映射见 [学习业务组件与界面规范](./COMPONENTS.md)。深链接通过 URL 参数 view 定位现有目录项。新增 6 项回归，Fenbi 局部测试共 14/14 通过。

## 套卷目录（第 5 轮）

题库首页与编辑后台改为完整层级列表，默认展示所有非归档、非草稿的合成套卷与试卷，支持搜索、展开/折叠、试卷详情、来源/练习状态筛选、返回保留和模拟下载确认。详见 [组件与界面规范](COMPONENTS.md) 第 4 节。

## 第 6 轮：统一题型

取消独立申论目录、训练及背诵入口；所有试卷在同一题库中按客观、主观与混合题型筛选，作答、解析、交卷、原稿、评分、记录和编辑共享结构。详细接口和边界见 [组件规范](COMPONENTS.md) 第 5 节。

## 第 7 轮：独立讲解生成工作台

[独立讲解](https://lytree.github.io/vue-template/?tool=lecture#lecture/fenbi) 从已有试卷或编辑快照自动生成讲解草稿，允许逐页人工配置、单独保存并打开独立放映。详见 [组件与界面规范](COMPONENTS.md) 第 6 节。

## 2026-12-29 选项样式修订（Android / 学习 Web）

- 作答、普通/分屏解析、错题重练与混合卷共用无卡片选项：整行透明、正文颜色不随选中或判分改变。单选为圆形徽标、多选为圆角方形徽标（5px / Android 6px）、判断题显示勾叉（`✓` / `✗`）。未选为空心细描边；已选仅填充当前强调色。解析正确为绿色实心，错误原答为红色实心，其他为空心。
- 徽标使用专用结果色而非全局成功/危险令牌：浅色正确 `#087B69`、错误 `#C13E4E`、描边 `#76767F`，深色实心 `#286E61` / `#A03E49`、描边 `#8D8D96`，均配白色字形。
- Web 徽标 34px、行最小 44px；Android 徽标 40px、行最小 52px（不低于 48dp 触控要求）。长文自然换行、保留整行触控与键盘焦点。答题、计分及导航逻辑不变。不增加依赖、业务功能或真实统计。

## 2026-12-31 同步 Fenbi v1.12.4 / v1.12.5 界面设计

对照 Fenbi 当前 `V1.X`（`68133334`，含 `68133334` 任务中心目录统一、`3c6db39e` v1.12.5 批注与学习统计修复、`2e625b52` 题目搜索与五段进度、套卷目录 v1.12.4）同步：

- **套卷目录（`CatalogArcProgress` / `PaperCatalogWorkflow`）**：取消目录灰色底块、标题前文件夹图标和右侧横向进度条，改为统一表面上的连续平铺行；每行左侧为独立圆形展开按钮（根目录实心主蓝底白箭头，子级及试卷为中性灰圆底白箭头，外层保留 44px / Android 48px 点击热区），标题下方固定 78×16 的五段弧形进度与真实 `已练 a/b` 数字，弧长只按真实比例计算。试卷详情同步使用五段弧进度。
- **Android 底部导航**：顺序与名称严格对齐 `bottom_nav.xml`——`学习中心` / `练习` / `专项训练` / `设置`，默认选中「练习」（对应 `学习首页`）；未选中为次级文字色、选中为主色并带浅底高亮，标签 10px，分别映射到学习中心、学习首页、训练列表与设置视图。
- **任务中心统一目录**（编辑后台 `任务中心与版本`）：不再落入通用列表模板，改由 `TaskCenterCase` 展示状态胶囊（含数量）、任务搜索与来源筛选、导入试卷（主色图标）/ 批改工作台 / 作答记录三个快捷入口、任务目录列表与右侧「任务详情」检查器（仅图标关闭按钮），底部固定提示「本机会话作业不自动重放；服务端作业可持续执行。」点击快捷入口可在案例内切换到「文件导入与校对 / 人工批改 / 历史答卷」工作面板，或进入完整对应视图。
- **其余同步口径**：Windows 服务概览状态文案对齐「远端可达」（取代本地进程运行状态）；作答记录统计口径保持只统计已提交且已评分记录，未作答与待评分不计入错题数与错题率。权威主色与底面仍由宿主 `src/styles/apple-hig.scss`（浅色 `#0062CE / #F2F2F7 / #FFFFFF`，深色 `#8FC4FF / #1C1C1E / #2C2C2E`）提供，案例未覆写宿主主色。

## 2026-12-31 答题卡与交卷样式修订

- **独立入口不再是占位表单**：Android「答题卡」与学习 Web「答题卡与交卷」改由 `AnswerSheetWorkflow` 渲染内嵌舞台，打开即可看到真实底部弹层样式并操作跳题、筛选、交卷与重新演示。
- **答题卡样式分离「当前」与「已答」**：当前题只加 2px 主色外描边（`outline-offset:2px`），不再把未答当前题染成实心蓝块。Web 使用圆形 42px 格（浅蓝底蓝字已答、暖色底“待”角标待评、暖色 2px 描边“标”角标标记），5 格状态胶囊（全部/已答/未答/标记/待评，带数量）、题型筛选、章节小标题、5 项图例和底部「下一未答 / 继续作答」+「交卷（N 题未答）」。Android 使用浅灰未答圆、浅蓝已答圆、右上标记点、分组题号、14sp 统计行（`已答 X / N · 未答 Y · 标记 Z 项`）和通栏主色「交卷」。
- **交卷确认样式按平台区分**：Web（对齐 `LearningExam.doSubmit`）仅在有未答时弹出标题 `还有 N 题未作答`、按钮 `仍然交卷 / 取消`，全部答完直接交卷；答题末题底栏右按钮切换为「交卷」。Android（对齐 `ExamActivity.confirmSubmit`）始终显示 `确认交卷` 摘要（试卷、完全/部分/未作答统计、未答/标记/主观题题号、剩余时间与冻结提示），按钮为「继续答题 / 仍然交卷」（无未答时「交卷」）。

## 2026-12-31 V1.X 后续界面同步

[源项目变更对照及 109 个稳定视图 ID](./SOURCE-SYNC.md)。本轮沿用原 109 个目录入口，补充后续实际项目已实现的任务中心、A4 打印与导出、历史几何复核、记录统计、远程服务状态、账号能力门控、卷配置和速算响应式交互。区分发布分支 6813333 和隔离验收分支 d3e6fe8；所有示例只使用合成数据，不连接真实业务。

## 整套试卷设计（完整样卷）

[整套试卷设计与逐页说明](./WHOLE-PAPER-DESIGN.md)：试卷详情的“整套试卷”入口可进行 12 题原创混合合成卷的连续阅读、作答、答题卡与冻结复核；原编辑整卷预览和 A4 导出共用同一四页样张。组件映射可直接打开 Android/iOS 响应式设计、学习 Web、编辑预览。保留原 109 视图 ID，iOS 仅设计概念，数据均合成。

默认完整独立作答页面（130题合成示例）：`?view=Web-48-2&whole=1#case/fenbi` 或 `?view=Android-2-2&whole=1#case/fenbi`。12题样卷使用 whole=sample。

### 独立整卷作答（更新）

- **Android 专有130题整卷**（手机/竖屏平板/横屏平板均独立适配，实际入口参数 `?view=Android-2-2&whole=1#case/fenbi`）。Android 专有工具栏、进度、底部折叠答题卡；考试期间隐藏原学习导航。
- Web 完整整卷参数 `?view=Web-48-2&whole=1#case/fenbi`；原12题混合样卷使用 `whole=sample`，原A4打印/编辑预览保留。两端均复用同一原创130题模型。
- [手机/平板布局、功能及验收说明](./WHOLE-PAPER-DESIGN.md#8-android-独立整卷考试--手机--平板)，全部为设计案例，不修改真实 Fenbi 数据或客户端。

## 四科学科专练

[三端入口、状态、实施顺序与验收](./SUBJECT-STUDIO.md) · 109 个已有视图外新增 12 个本地演示。
