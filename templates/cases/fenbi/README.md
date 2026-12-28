# Fenbi · Apple HIG V1.X 案例库

这是 template 的合成数据设计演示，不是 Fenbi 的实时业务客户端。V1.X 页面结构、功能名称与源代码对照；V2.X 不在修改范围内。默认使用 Apple HIG 的中性背景与蓝色语义强调；可切换淡紫强调示例。宿主提供明暗主题，案例消费语义 token。Android 用底部导航和较大触控区域；桌面支持紧凑图标控制。宽、窄视图和功能导航都可改变演示布局。

## 清单与源码映射

`catalog.ts` 是全部 111 个设计视图的逐项清单：每条包含平台、功能组、标题、布局类型、源码符号、真实功能名和访问门控说明。源码文件路径以下列目录为前缀（同名符号可用 Git 搜索定位）。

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
- 日志展示结构化消息，不输出 SQL；今日计划不作为入口。宽窄视图和案例配色只影响本案例。
- 辅助几何仅示意静态图形，不实现真实 mesh 校验、折叠或任意遮挡；Android 和 Windows 均为浏览器内设计稿而非安装包。

此前 137 个 HTML 原型为设计历史；该批次临时 HTML 路径未找到，因此以当前 V1.X 的实际跟踪源码清单为准重新归并 111 个功能视图，而不声称逐个复刻旧原型的 137 个状态。

## 最终验收

Edge 在 1440px 和 390px 两种尺寸、浅深两主题的 444/444 设计视图渲染均通过，无整体页面或设备区横溢。Android 按钮和图标 48dp 对应触控区域，在狭窄分屏的批注工具保持单行并可横向滚动。2 项目录及渲染回归纳入根 Vitest。
