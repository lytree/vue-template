import { subjects } from './subject-data'
export type Platform = 'Android' | '学习 Web / 桌面' | '编辑后台' | '讲解工具' | '管理端'
export type Layout = 'library'|'exam'|'review'|'report'|'list'|'settings'|'essay'|'geometry'|'editor'|'preview'|'lesson'|'admin'|'logs'|'dialog'|'drill'
export interface Screen { id:string; platform:Platform; group:string; title:string; layout:Layout; source:string; items:string[]; note?:string }
const rows:Screen[]=[]
const add=(platform:Platform,group:string,defs:string[])=>defs.forEach((line,i)=>{const [title,layout,source,items,note]=line.split('|');rows.push({id:platform.replace(/[^A-Za-z]/g,'')+'-'+rows.length+'-'+i,platform,group,title,layout:layout as Layout,source,items:items.split('、'),note})})
const a='Android',w='学习 Web / 桌面',e='编辑后台',l='讲解工具',m='管理端'
add(a,'题库与作答',[
'学习首页|library|MainActivity / PaperListFragment|全部套卷、下载来源、练习状态、层级展开、学习中心、收藏、设置',
'整卷列表|library|PaperListFragment / PaperTreeAdapter|套卷目录、子套卷、试卷、大类、材料、进度',
'试卷详情|library|PaperDetailActivity|按题型、试卷结构、练习记录、开始答题、预览',
'普通答题|exam|ExamActivity|客观题、主观题、上一题、下一题、答题卡、原稿',
'材料左右分屏|exam|ExamActivity / MaterialPopupActivity|固定材料、弹出材料、收起材料、答题卡',
'单选题|exam|ExamActivity / StructuredAnswerView|A、B、C、D',
'多选题|exam|StructuredAnswerView|多选、确认、答题卡',
'判断题|exam|StructuredAnswerView|正确、错误',
'填空题|exam|StructuredAnswerView|填写答案、跳过',
'主观题录入|essay|AnswerEntryActivity / WritingActivity|文本答题、原稿、保存',
'混合卷练习|essay|PrivatePaperPracticeActivity|客观题、主观题、原稿、提交',
'答题卡|dialog|AnswerCardActivity|已答、未答、标记、交卷',
'交卷确认|dialog|ExamActivity|检查未答、继续答题、交卷',
'标注|lesson|ExamActivity / LessonInkPadView|画笔、橡皮、撤销、关闭标注',
'解析首页|review|QuestionReviewActivity|正确答案、你的答案、答题时间、笔记',
'解析左右分屏|review|QuestionReviewActivity|材料固定、题目列表、笔记、收藏',
'错题解析|review|QuestionReviewActivity|错题筛选、答案、解析、笔记',
'成绩报告|report|ReportActivity|正确率、耗时、模块统计、查看解析',
'原稿查看|essay|OriginalImageReview|原稿页码、只读预览、校验',
'试卷打印预览|preview|PaperPrintPreview|整卷预览、A4、导出'])
add(a,'学习中心',[
'学习中心|library|StudyFragment|错题、收藏、练习历史、专项训练',
'错题本|list|CollectionFragment / StudyFragment|按试卷、按题型、重做、筛选',
'收藏与笔记|list|CollectionFragment|收藏题目、笔记、查看解析',
'历史记录|list|StudyHistoryFragment|答题记录、日期、恢复进度',
'题目搜索|list|QuestionSearchActivity|关键词、题型、套卷、定位',
'速算训练|drill|CalculationFragment / PenBoardView|加减乘除、计时、跳过、草稿板',
'速算复盘|report|CalculationFragment / StudyHistoryFragment|正确率、用时、错误回放',
'词语辨析|drill|ContrastHubView / ContrastPracticeView|词语、辨析、释义、练习',
'背诵工作集|library|ReciteHubFragment / WorkspaceStudyView|工作集、复习、掌握、再学',
'训练列表|list|TrainingListFragment|专项训练、筛选、历史',
'词库|list|WordListFragment / WordImportActivity|词条、搜索、导入',
'思维导图|geometry|MindMapGraphView|知识点、图谱、重置',
'学习导出|dialog|StudyExportView|错题、复习册、词语折叠'])
add(a,'申论与设置',[
'申论训练入口|library|EssayLearningActivity|材料阅读、作答、复习、原稿|能力门控：默认隐藏，案例可预览',
'申论严格计时|essay|EssayLearningActivity|服务器截止时间、草稿、交卷、冻结|能力门控：默认隐藏',
'申论原稿管理|essay|EssayPrivatePagesActivity|原稿页、排序、移除、上传状态|能力门控：默认隐藏',
'申论学练工具|essay|EssayStudyToolsActivity|材料拆解、提纲、摘录、背诵|能力门控：默认隐藏',
'阅卷与评分|essay|GradingActivity|原稿、人工评分、建议、证据',
'设置|settings|SettingsFragment|外观、练习、数据、同步、服务、关于',
'外观设置|settings|SettingsAppearanceFragment|浅色、深色、系统、字号',
'练习设置|settings|SettingsPracticeFragment / ReviewSettingsFragment|自动下一题、左右分屏、解析设置',
'服务与同步|settings|SettingsServerFragment / SettingsSyncFragment|服务地址、登录、同步状态、全量同步、题库与同步、学习记录备份、离线缓存',
'数据与备份|settings|SettingsDataFragment / LocalBackupFragment|备份、恢复、导出、导入',
'任务与关于|settings|SettingsTaskFragment / SettingsAboutFragment|任务、版本、开源许可',
'私有记录迁移|dialog|PrivateMixedTransferActivity|导出、校验、导入、冲突处理',
'讲解回放|lesson|LessonPlayerActivity|题目讲解、画笔、翻页'])
add(w,'题库、作答及报告',[
'学习首页|library|LearningApp / LearningLibrary / paperCatalogTree|全部套卷、试卷列表、搜索、练习状态、续答、学习中心',
'服务登录|dialog|ServerLogin|服务地址、账号、密码、登录',
'试卷详情|library|LearningLibrary|套卷、试卷、开始练习、记录',
'练习配置|dialog|ExamSetupDialog / PaceSetup|练习模式、计时、模块配速',
'普通作答|exam|LearningExam / AnswerBlock|客观题、主观题、答题、标记、下一题、答题卡',
'混合卷练习|essay|LearningExam / AnswerBlock / PrivatePageUploader|客观题、主观题、原稿、交卷',
'材料左右分屏|exam|LearningExam / SplitPane|固定材料、题目、标注、收起',
'答题卡与交卷|dialog|ExamOverlay / PaperDock|已答、未答、标记、交卷',
'全卷解析|review|LearningReport / ReviewPane|正确答案、你的答案、笔记、解析',
'错题解析|review|LearningStudy / ReviewPane|错题筛选、收藏、重做、笔记',
'成绩报告|report|LearningReport / PaceReportPanel|正确率、模块耗时、配速、开始复习',
'学习记录|list|LearningRecordsPanel|全部、进行中、已完成、恢复',
'错题与收藏|list|LearningStudy|错误题目、收藏、笔记、复习',
'速算|drill|LearningCalc / CalcCustomDialog|自定义难度、计时、跳过、检查',
'速算回放|report|CalcReplayReview|答题过程、错误、用时',
'词语辨析|drill|ContrastStudy|辨析题、释义、历史、重做',
'背诵工作集|library|LearningRecite|工作集、背诵、复习、掌握',
'背诵练习|drill|LearningRecite / ReciteDrill|显示答案、已掌握、再学',
'学习导出|dialog|StudyExportPanel / FoldStudySelection|错题重做、复习册、词语折叠',
'图推图片工具|geometry|VisualImageReview|裁剪、旋转、对照、复位',
'立体图形|geometry|VisualCubeReview|展开图、折叠、三视图、复位',
'复杂静态模型|geometry|VisualMeshReview|主视图、俯视图、左视图、线框',
'设置及同步|settings|OfflineSyncBadge / ControlledStudyRecovery|登录、同步、恢复文件、校验、受控恢复、离线补传、学习流、备份版本'])
add(w,'申论专项',[
'申论目录|library|EssayCatalogPreview|材料、练习、严格计时、复习|能力门控：默认隐藏',
'申论材料及作答|essay|EssayAttemptPreview / EssayStudyPreview|固定材料、答题文本、草稿、计时|能力门控：默认隐藏',
'申论原稿上传|essay|PrivatePageUploader / PrivateAnswerPagesPanel|上传页、排序、预览、校验|能力门控：默认隐藏',
'申论材料拆解|essay|EssayStudyPreview|材料摘录、提纲、人工确认|能力门控：默认隐藏',
'人工评分及建议|essay|LearningGrading / GradingEvidence|原稿、评分依据、人工确认|能力门控：默认隐藏；不调用 AI',
'评分任务|list|LearningGradingBatch / GradingJobList|任务状态、待批改、已确认|能力门控：默认隐藏',
'申论背诵|drill|EssayRecitationPreview / EssayRecitationQueue|金句摘录、掌握、再学、分页|能力门控：默认隐藏',
'桌面迁移与恢复|dialog|PrivateRecordTransferPanel / LearningTransfer|导出、校验、导入、冲突处理'])
add(e,'题库编辑',[
'套卷工作台|list|EditorV2Header / paperCatalogTree|全部套卷、套卷目录、直属卷数、归档、本机草稿、导入试卷、新建',
'试卷编辑工作台|editor|FocusedQuestionEditor / QuestionList / QuestionCard|题干、选项、答案、解析、共享材料',
'共享材料编辑|editor|MaterialList / QTextField|格式、表格、公式、图片、预览、更新',
'整卷单独预览|preview|PaperPreviewPage / PreviewPane|整卷、材料、题目、答案显示、打印',
'导入试卷|editor|ImportPane / ImportReview|导入文件、校验、确认、问题列表',
'试卷设置|settings|PaperConfig / SpecEditor|题型、分值、试卷配置、计数单位、字数口径、计算器、草稿纸、排序',
'试卷统计|report|PaperStatsPane / EditorStats|题型分布、完整度、题目数',
'完整性检查|list|CompletenessPane / IssuePane|缺失答案、材料、解析、定位、批量设置、单题保护、预览、撤销',
'查重|list|DedupePane|重复题目、相似度、对比',
'材料分组|editor|GroupBoard / MaterialList|材料组、子题、调整',
'资源文件|list|ResourcePane|资源、上传、筛选、引用',
'题目搜索|list|SearchResults|关键词、题型、定位、筛选',
'试卷导出|dialog|PaperExportDialog|PDF、PPTX、答案、页面设置',
'背诵工作集管理|list|WorkspacePage / WorkspaceEntryList|工作集、导入、词条、关联题目',
'词条编辑|editor|WordsPane / ContrastGroupEditor|词条、辨析、释义、保存',
'导图编辑|geometry|MindMapPane / MindMapGraph|节点、连线、复位',
'立体模型编辑|geometry|VisualGeometryLab / VisualSolidsPanel / VisualSceneStorage|模型、顶点、三视图、线框',
'向量图与模型请求|geometry|VisualVectorPreview / VisualModelRequest|预览、校验、模型请求、状态',
'申论配置|editor|EssayConfigurationPane / EssayDraftPagesPanel|材料、字数、参考答案、评分细则|能力门控：独立草稿与发布快照',
'答题记录与统计|list|RecordsPane / LocalStats|用户、试卷、记录、统计',
'学习客户端管理|list|LearningClientManager|设备、同步、状态、管理、定向迁移备份、目标学习端',
'评分管理|essay|GradingPane / GradingJobsPanel / GradingEvidence|待评分、证据、人工确认、原稿',
'私有答卷交换|dialog|PrivateAnswerPackagePanel / PrivateAnswerTransferPanel|导入、签名、预检、冲突',
'任务中心与版本|list|TaskCenter / VersionPane|任务、日志、版本、状态'])
add(l,'讲题及标注',[
'讲解编辑|editor|LessonEditor / DesktopLectureButton|步骤、讲稿、显示策略、导出 PPTX',
'独立整卷讲解|lesson|LessonPlayer / SlideFrame|上一题、下一题、画笔、白板',
'试卷下拉白板|lesson|LessonPlayer / LessonInkPadView|笔、荧光笔、橡皮、撤销、收起白板',
'PPT 放映浮动工具|lesson|NativeStrip / OfficeController|上一页、下一页、画笔、橡皮、更多',
'PPT 工具颜色面板|lesson|NativePenPanel / NativeCanvas|颜色、线宽、荧光笔、撤销',
'PPT 托盘菜单|dialog|NativeTray / NativeToolMenu|恢复、暂停、退出、计时'])
add(m,'Windows 服务管理',[
'服务概览|admin|DashboardView.axaml / MainWindow.axaml|启动、停止、重启、刷新、打开管理台',
'数据导入|editor|ImportView.axaml|文件、目标、校验、开始导入',
'结构化日志|logs|LogsView.axaml / ServerLogParser|时间、级别、来源、消息、筛选',
'服务设置|settings|SettingsView.axaml|监听地址、数据目录、数据库、备份',
'关于|settings|AboutView.axaml|版本、更新、许可、项目主页'])
const hiddenTargets:Record<string,string>={'申论训练入口':'学习首页','申论目录':'学习首页','申论背诵':'背诵练习'}
const renamed:Record<string,string>={'申论严格计时':'严格计时','申论材料及作答':'严格计时','申论原稿管理':'主观题原稿管理','申论原稿上传':'主观题原稿上传','申论学练工具':'材料摘录与提纲','申论材料拆解':'材料摘录与提纲','申论配置':'主观题评分规则'}
const normalized=(s:Screen):Screen=>{
 const title=renamed[s.title]||s.title
 let group=s.group
 if(group==='申论与设置')group=['主观题原稿管理','严格计时','材料摘录与提纲','阅卷与评分'].includes(title)?'题库与作答':'设置与资料'
 if(group==='申论专项')group='题库、作答及报告'
 const layout=s.layout==='essay'?(title.includes('评分')||title.includes('阅卷')||title.includes('原稿查看')?'review':'exam'):s.layout
 return {...s,group,title,layout}
}
/** Retain the existing IDs of all remaining case views; retired standalone entries redirect to the shared library or review. */
for(const [platform,prefix] of [[a,'android'],[w,'web'],[e,'editor']] as const) subjects.forEach(({name,tasks},i)=>rows.push({platform,id:'subject-'+prefix+'-'+i,group:'学科专练',title:name+' · '+(platform===e?'编辑预览':'专属作答'),layout:platform===e?'editor':'exam',source:'SubjectStudio',items:[...tasks,...[['作文格纸','字数上限','GridPaperTextarea'],['作文格纸','段首缩进','GridPaperTextarea'],['计算器','单位','ExamCalculator'],['英文词','大小写','标点','englishInput']][i],platform===e?'SpecEditor':platform===a?'QuestionCardBinder':'LearningExam']}))
const visible=rows.filter(s=>!hiddenTargets[s.title]).map(normalized)
export const screens=[a,w,e,l,m].flatMap(platform=>{const subset=visible.filter(s=>s.platform===platform);return [...new Set(subset.map(s=>s.group))].flatMap(group=>subset.filter(s=>s.group===group))})
export function resolveScreen(id:string|null|undefined):Screen{
 const exact=screens.find(s=>s.id===id);if(exact)return exact
 const previous=rows.find(s=>s.id===id)
 if(previous&&hiddenTargets[previous.title])return screens.find(s=>s.platform===previous.platform&&s.title===hiddenTargets[previous.title])||screens[0]!
 return screens[0]!
}

export const platforms=[a,w,e,l,m] as Platform[]
