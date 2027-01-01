import { groups as openListGroups } from '../../templates/cases/openlist/catalog'
import { screens } from '../../templates/cases/fenbi/catalog'

export type CaseProduct = 'openlist' | 'fenbi'
export type CaseEntry = {
  product: CaseProduct
  id: string
  title: string
  platform: string
  group: string
  source: string
  keywords: string[]
}
export const productNames: Record<CaseProduct, string> = {openlist:'OpenList.Net',fenbi:'Fenbi'}
const openListFeatures: Record<string,string[]> = {
 init:['初始管理员设置','配置校验','初始化成功 / 失败'],
 login:['账号','密码','登录失败','登录成功'],
 files:['路径复制','上一级','搜索 / 排序','列表 / 网格 / 图墙','批量选择','文件级媒体关联'],
 preview:['图片 / 视频 / 文档预览','共享位置的图标工具','相邻文件','同级目录切换确认','完整路径复制'],
 upload:['新建 / 上传','移动 / 复制','重命名','确认','失败校验'],
 media:['独立媒体入口','媒体分类','快捷入口'],
 'media-library':['封面墙','类型 / 标签 / 年份 / 观看状态','搜索 / 排序','空与失败状态'],
 'media-search':['媒体名称搜索','分类筛选','结果状态'],
 'media-item':['媒体详情','概览 / 文件 / 元数据','收藏','稍后观看','播放列表','来源路径'],
 'media-play':['沉浸播放','手动上一项 / 下一项','自然结束停留','返回详情'],
 'media-persons':['人物列表','搜索','人物详情'], 'media-person':['人物资料','关联媒体'],
 'media-studios':['片商列表','搜索','片商详情'], 'media-studio':['片商资料','关联媒体'],
 'media-series':['系列列表','搜索','系列详情'], 'media-series-detail':['系列信息','关联媒体'],
 'media-watch-later':['稍后观看列表','筛选','进入详情'],
 'media-follow':['关注列表','筛选','进入详情'], 'media-wants':['想看列表','筛选','进入详情'],
 'media-history':['观看历史','筛选','详情'], 'media-playlists':['播放列表','手动选播'],
 'media-playlist':['列表详情','手动播放','上一项 / 下一项'],
 'media-taste':['偏好展示','分类','筛选'], 'media-favorites':['收藏列表','查看详情'],
 'media-flagged':['标记媒体','筛选','查看详情'], 'media-unseen':['未观看列表','筛选'],
 dashboard:['概览指标','服务状态','管理入口'], users:['账号列表','权限信息','编辑凭据'],
 storages:['挂载列表','驱动','状态','配置详情'], 'storage-edit':['驱动字段','挂载路径','字段校验','保存确认'],
 metas:['路径元信息','密码保护','隐藏规则'], indexes:['索引范围','状态','重新索引'],
 tasks:['任务类型','进度','状态','重试 / 取消'], 'media-libraries':['媒体库配置','多存储根','默认分级','处理策略','保存'],
 'media-import':['入库预览','文件级关联','解除关联','目标媒体库','跳过'],
 'media-grading':['内容分级','文件覆盖','审核状态','可见性'],
 'media-policy':['自动补全','本地优先','自定义','处理阶段'],
 'media-rules':['目录规则','最近祖先','继承','冲突'],
 'media-relink':['来源修复','缺失','挂载离线','保持媒体ID'],
 'manage-media-items':['搜索 / 分页','批量编辑','元数据校验','来源文件','标签'],
 'manage-media-review':['置信度阈值','筛选','元数据校对','确认审核'],
 'media-cleanup':['孤立条目','重复项','回收站路径','模拟恢复与清理'],
 'manage-tags':['筛选标签','新增 / 合并 / 删除','批量关联确认'],
 'manage-stats':['媒体统计','分类与时间'], settings:['站点设置','配置字段','保存'],
 'backup-restore':['备份计划','备份列表','恢复确认','失败重试'], about:['应用信息','许可']
}
export const caseEntries: CaseEntry[] = [
  ...openListGroups.flatMap(([group, links]) => links.map(([id,title])=>({
    product:'openlist' as const,id,title,platform:'Web / 桌面',group,source:'templates/cases/openlist/' + (['media-libraries','media-import','media-grading','media-policy','media-rules','media-relink'].includes(id)?'linkage.tsx':['manage-media-items','manage-media-review','media-cleanup','manage-tags'].includes(id)?'governance.tsx':['users','storages','storage-edit','metas','tasks','backup-restore','media-libraries','indexes','settings'].includes(id)?'management.tsx':'index.tsx'),keywords:[id,...(openListFeatures[id]||[])]
  }))),
  ...screens.map(s=>({product:'fenbi' as const,id:s.id,title:s.title,platform:s.platform,group:s.group,source:s.source,keywords:s.items}))
]
export function caseHref(product:CaseProduct,id?:string,palette:'host'|'mist'='host',whole=false) {
  const params = new URLSearchParams({palette})
  if(id) params.set('view',id)
  if(whole&&product==='fenbi'&&(id==='Android-2-2'||id==='Web-48-2'))params.set('whole','1')
  return '?' + params.toString() + '#case/' + product
}
export function searchCases(query:string,product:CaseProduct|'all'='all',scope='all') {
  const words=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  return caseEntries.filter(row=>(product==='all'||row.product===product)&&(scope==='all'||row.platform===scope||row.group===scope)
    &&words.every(word=>[row.title,row.platform,row.group,row.source,productNames[row.product],...row.keywords].join(' ').toLocaleLowerCase().includes(word)))
}
export const caseComponents = [
  {title:'题库与同步',product:'fenbi' as const,view:'Android-41-8',source:'learning-sync.tsx · LearningSync / SettingsSyncFragment',kind:'业务组件',summary:'登录、题库全量下载、记录增量同步与离线资源。',interaction:'登录后可备份与恢复，恢复前先校验并生成安全副本。清理缓存仅影响公式和配图。',layout:'服务器与题库分组，窄屏自动换行，主操作保留触控空间。'},
  {title:'离线补传与受控恢复',product:'fenbi' as const,view:'Web-68-22',source:'learning-sync.tsx · Recovery / OfflineSyncBadge',kind:'业务组件',summary:'待同步、失败、冲突和代际变化。',interaction:'检查待发、保护备份、回选校验、预览五类学习流、确认解除暂停。',layout:'状态按钮与备份版本列表，受控恢复使用共享弹窗。'},
  {title:'学习端与备份迁移',product:'fenbi' as const,view:'-97-20',source:'learning-sync.tsx · createSyncDemo / LearningClientManager',kind:'共享状态模式',summary:'同一案例会话内跨端分配合成备份。',interaction:'排除源端，保留原件。切换到目标端的同步页，打开备份版本确认恢复。',layout:'设备、来源、目标、分配结果分区。'},
  {title:'学科作答与作文格纸',product:'fenbi' as const,view:'subject-editor-0',source:'subject-fields.tsx · WritingArea / GridPaperTextarea',kind:'业务组件',summary:'卷级计数、单题覆盖与实时试答。',interaction:'选择大作文可以试用格纸、段首缩进、字数提醒和输入限制。',layout:'材料与答题区响应式排列，窄屏仅格纸内部横向滚动。'},
  {title:'数学计算器与数值单位',product:'fenbi' as const,view:'subject-web-2',source:'exam-calculator.tsx · ExamCalculator',kind:'业务组件',summary:'独立演算、公式步骤与数值填空。',interaction:'卷级配置决定工具入口，演算不进入答案。',layout:'四列按键与独立输出。'},
  {title:'批量校对与单题保护',product:'fenbi' as const,view:'-84-7',source:'batch-review.tsx · BatchReview',kind:'业务组件',summary:'分值或题型调整前预览跳过项与总分。',interaction:'默认保护单题设置，仅本次可覆盖，撤销保留后续手改。',layout:'筛选、题目、预览和批次历史。'},
  {title:'路径导航与紧凑工具栏',product:'openlist' as const,view:'files',source:'index.tsx · IconButton',kind:'组合模式',summary:'完整路径复制、返回上一级、刷新、列表与网格切换。',interaction:'相同动作固定位置；选择状态与浏览状态分离；图标保留可读名称和悬停说明。',layout:'桌面紧凑、窄屏换行；批量栏独立于列表，避免最后一行被遮挡。'},
  {title:'文件与媒体关联',product:'openlist' as const,view:'files',source:'index.tsx · assoc',kind:'组合模式',summary:'选定文件关联或解除媒体库展示。',interaction:'仅处理明确选择的媒体文件，取消关联不删除源文件；确认前不变更。',layout:'文件行状态与媒体墙展示独立；保留资源路径。'},
  {title:'媒体详情与沉浸预览',product:'openlist' as const,view:'media-item',source:'index.tsx · item',kind:'组合模式',summary:'封面、信息、来源、手动播放及列表选择。',interaction:'自然结束停留在当前项，不自动联播；上一项、下一项由用户明确触发。',layout:'详情区与播放区分离；宽屏并列，窄屏纵向排列。'},
  {title:'挂载、编辑与后台任务',product:'openlist' as const,view:'storages',source:'management.tsx · Management',kind:'业务组件',summary:'管理端配置字段、表格状态、后台操作与备份恢复。',interaction:'校验、明确确认、失败提示、重试和取消；仅合成操作。',layout:'macOS 风格紧凑表单；管理操作与资源浏览保持独立。'},
  {title:'统一题型作答与解析',product:'fenbi' as const,view:screens.find(s=>s.title.includes('混合卷'))!.id,source:'workflows.tsx · MixedWorkflow',kind:'业务组件',summary:'单选、多选、判断、填空、主观题共用答题卡与材料。',interaction:'答题确认、未答提醒、冻结后的只读状态；主观评分等待人工。',layout:'材料与题面分屏；仅题目区域切换动画，材料滚动不重置。'},
  {title:'统一答卷的原稿与严格计时',product:'fenbi' as const,view:screens.find(s=>s.title==='严格计时')!.id,source:'workflows.tsx · MixedWorkflow',kind:'共享状态模式',summary:'同一题面内的原稿页管理、文本草稿、倒计时和提交冻结。',interaction:'页序调整、缺页和冲突提示、明确删除确认；计时为模拟，不声称服务器验收。',layout:'阅读、草稿和原稿控制保持可读；窄屏顺序自然堆叠。'},
  {title:'试卷编辑与整卷预览',product:'fenbi' as const,view:screens.find(s=>s.title==='整卷单独预览')!.id,source:'workflows.tsx · EditorWorkflow',kind:'业务组件',summary:'题目导航、共享材料确认、独立整卷预览和答案显示。',interaction:'材料更新需确认、取消不写入；预览只读，与编辑状态、导出用途区分。',layout:'紧凑工具栏，宽屏编辑与预览并排，窄屏纵向展开。'},
  {title:'透明批注与白板',product:'fenbi' as const,view:screens.find(s=>s.title==='PPT 放映浮动工具')!.id,source:'workflows.tsx · LessonWorkflow',kind:'业务组件',summary:'画笔、橡皮、翻页、撤销和重做、独立白板。',interaction:'按页保留笔迹；清除前确认；图标化工具；仅模拟，实际放映由 WPS/Office 负责。',layout:'浮动透明工具采用图标；保持内容主体、按需展开辅助面板。'},

  {title:'资源与媒体后台联动',product:'openlist' as const,view:'media-import',source:'linkage.tsx · LinkSelection / OpenListMediaLinkageCase',kind:'业务组件',summary:'独立前台与统一后台：文件级入库、分级、处理策略、目录规则、多根与来源重联。',interaction:'先预览后确认；离线与冲突保留原引用，解除关联不移除源文件。',layout:'紧凑列表和右侧详情；窄屏单列，语义色和无障碍名称。'},
  {title:'媒体元数据治理',product:'openlist' as const,view:'manage-media-items',source:'governance.tsx · governance-components.tsx',kind:'业务组件',summary:'项目检索、元数据校正、低置信度审核、标签与清理。',interaction:'换页、筛选清空选择，标题/年份/评分校验；审核确认后才移出队列；清理和恢复仅模拟记录。',layout:'紧凑语义表格，窄屏表格内部滚动；公共字段和确认弹层共享。'},
  {title:'错题与收藏复习',product:'fenbi' as const,view:screens.find(s=>s.title==='错题本')!.id,source:'study-workflows.tsx · CollectionWorkflow',kind:'业务组件',summary:'作用域、题型、掌握状态、跨页选择及原题重练。',interaction:'笔记保存与掌握状态独立；重练结束不覆盖历史答卷或自动掌握。解析颜色落在答案字母。',layout:'宽屏列表/详情并列；窄屏详情顺序呈现；交互目标符合平台触控尺度。'},
  {title:'速算复盘',product:'fenbi' as const,view:screens.find(s=>s.title==='速算复盘')!.id,source:'study-workflows.tsx · CalcReplayWorkflow',kind:'业务组件',summary:'错题和超时、达标记录的分组复盘。',interaction:'保留原答案和耗时，重练为独立会话；未判定不当作错误或正确。',layout:'指标、筛选、列表与题目细节分区；窄屏自然堆叠。'},
  {title:'学习记录与恢复',product:'fenbi' as const,view:screens.find(s=>s.title==='历史记录')!.id,source:'study-workflows.tsx · RecordsWorkflow',kind:'业务组件',summary:'日期汇总、试卷/状态检索、待评阅与恢复。',interaction:'未完成答卷恢复至当前题，不伪造交卷；待人工评阅无正确率；支持加载失败和重试。',layout:'Android 按日折叠，学习 Web 分页；状态、耗时、进度同一视线层级。'},

  {title:'治理图标按钮',product:'openlist' as const,view:'manage-media-items',source:'GovernanceIconAction · icon / label / run / disabled?',kind:'可复用控件',summary:'将管理操作压缩为统一图标。',interaction:'title 与 aria-label 一致，disabled 禁止操作；键盘可聚焦。',layout:'桌面 30px 紧凑尺寸，触屏至少 44px。'},
  {title:'治理受控文本字段',product:'openlist' as const,view:'manage-media-review',source:'GovernanceField · label / model / change(value) / placeholder?',kind:'可复用控件',summary:'字段标签与受控值统一交由业务验证。',interaction:'输入回传，不自动保存；错误留在确认弹层。',layout:'使用语义表单色，深浅主题和窄屏自适应。'},
  {title:'治理原生下拉选择',product:'openlist' as const,view:'manage-media-items',source:'GovernanceSelect · label / model / options / change(value)',kind:'可复用控件',summary:'媒体库、匹配状态和筛选条件。',interaction:'原生选择器支持键盘和触摸；业务清理旧筛选状态。',layout:'宽屏同行，窄屏换行，44px 触控区。'},
  {title:'治理语义表格',product:'openlist' as const,view:'manage-media-items',source:'GovernanceDataTable · headers / rows',kind:'可复用控件',summary:'表头与业务行独立传入，复用同一表格结构。',interaction:'列头 scope=col；选中、分页和异常由业务方控制。',layout:'窄屏仅表格内部横向滚动，页面不溢出。'},
  {title:'治理标签集合',product:'openlist' as const,view:'manage-tags',source:'GovernanceChips · values',kind:'可复用控件',summary:'呈现多个关联标签与空标签状态。',interaction:'标签为空显示占位符，关联删除须另行确认。',layout:'紧凑圆角语义标记，自动换行。'},
  {title:'治理结果状态',product:'openlist' as const,view:'manage-media-review',source:'GovernanceResult · scenario / count / query / reset / content',kind:'可复用控件',summary:'正常、加载、空列表、请求失败的统一容器。',interaction:'异常时屏蔽数据内容；允许重试或清除筛选，加载中无重复动作。',layout:'内容反馈区居中，正常状态交给业务表格。'},

  {title:'完整套卷目录与试卷行',product:'fenbi' as const,view:screens.find(s=>s.platform==='Android'&&s.title==='学习首页')!.id,source:'paper-catalog.tsx · PaperCatalogWorkflow / filterCatalog / CatalogState',kind:'业务组件',summary:'全部套卷、子目录、试卷、题型大类与材料逐级显示；按来源、进度和名称筛选。',interaction:'默认完整列表，独立展开/收起，查询临时揭示匹配父级；详情返回保留目录与筛选，服务端试卷仅显式确认后模拟下载。',layout:'Android 48px 触控与底部导航；学习 Web/桌面紧凑层级列表；编辑后台区分套卷、目录、试卷和归档/本机草稿。'},
  {title:'试卷自动生成独立讲解',product:'fenbi' as const,view:screens.find(s=>s.title==='讲解编辑')!.id,source:'lecture-model.ts · LectureStage / LecturePlayer / FenbiLectureStudio',kind:'业务组件',summary:'从试卷生成材料和题目页，保存可独立调整的讲解课件。',interaction:'不修改原题；支持逐页复制内容、增删排序、全局与本页覆盖、答案揭示和放映快照。',layout:'独立三栏配置工作台、16:9 / 4:3 画布，放映页独立于题库外壳。'},
  {title:'任务中心目录与详情',product:'fenbi' as const,view:'-100-23',source:'sync-workflows.tsx · TaskCenterCase',kind:'业务组件',summary:'统一紧凑表头、任务来源、状态和详情。',interaction:'本机会话不重放，服务端作业模拟持续，取消未开始任务须确认。',layout:'目录主体和详情侧栏；窄屏纵向。'},
  {title:'A4 打印与异步导出',product:'fenbi' as const,view:'-89-12',source:'sync-workflows.tsx · ExportPreviewCase',kind:'业务组件',summary:'答案模式、逐页预览、缩放、失败重试。',interaction:'关闭与会话变化取消旧结果，只预览合成页。',layout:'共享 Dialog，原生打印页独立。'},
  {title:'答卷统计与正确率',product:'fenbi' as const,view:'-96-19',source:'sync-workflows.tsx · ReportCase / gradedResults',kind:'共享状态模式',summary:'明细和汇总的有效分母。',interaction:'未答与待评不计错题、部分得分不算全错。',layout:'统计条和按题型明细。'},
  {title:'远程与本地服务概览',product:'fenbi' as const,view:'-107-0',source:'sync-workflows.tsx · RemoteAdminCase',kind:'业务组件',summary:'本地进程、远程可达性区分。',interaction:'远程模式不控制进程，连接状态只为合成示例。',layout:'状态、连接操作和服务卡片分区。'},
  {title:'历史几何冻结复核',product:'fenbi' as const,view:'Web-67-21',source:'sync-workflows.tsx · GeometryCase',kind:'共享状态模式',summary:'源版本、题号、指纹约束及回退图。',interaction:'不明来源隐藏旧模型工具，复位不改变题目。',layout:'三视图和线框独立。'},
  {title:'卷配置抽屉与会话登录',product:'fenbi' as const,view:'-82-5',source:'sync-workflows.tsx · PaperConfigCase / LoginCase',kind:'业务组件',summary:'卷属性、来源及常用配置；独立账号会话模板。',interaction:'合法 JSON、错误提示、共享 Dialog 焦点；不访问实际账号。',layout:'紧凑字段、选项和反馈区分。'},

  {title:'平台答题卡与交卷确认',product:'fenbi' as const,view:'Android-11-11',source:'workflows.tsx · AnswerSheetWorkflow / MixedWorkflow',kind:'业务组件',summary:'圆形答题卡、状态筛选、当前题描边和平台差异化交卷。',interaction:'Android 交卷总确认；学习 Web 有未答才确认，答完直接交卷，原答和待评分分开。',layout:'Android 底部弹层，Web 答题卡内嵌面板和状态胶囊。'},
  {title:'五弧进度与层级目录',product:'fenbi' as const,view:'Web-46-0',source:'paper-catalog.tsx · CatalogArcProgress / PaperCatalogWorkflow',kind:'业务组件',summary:'按实际比例绘制五段圆弧；保留目录/试卷层级和已练、最近作答的区别。',interaction:'展开、筛选、详情和严格计时能力门控独立；无记录不推断已练数。',layout:'扁平连续目录行，圆形展开按钮与标题下五弧。'},

  {title:'整套试卷 · Android / iOS 响应式设计',product:'fenbi' as const,view:'Android-2-2',whole:true as const,source:'full-exam-workflow.tsx · FullExamWorkflow',kind:'业务模板',summary:'130道原创合成题独立卷面，保留12题混合样卷入口。',interaction:'计时暂停、折叠答题卡、题号跳转、标记、笔记收藏；iOS为响应式概念。',layout:'固定顶栏、连续章节和题卡、左下答题卡，适配窄屏。'},
  {title:'整套试卷 · 学习 Web / 桌面',product:'fenbi' as const,view:'Web-48-2',whole:true as const,source:'full-exam-workflow.tsx · FullExamWorkflow',kind:'业务模板',summary:'130题独立作答页面，参考实际网页版整卷布局。',interaction:'暂停计时、设置、模拟下载、交卷、答题卡定位、冻结答案；设置进入旧12题设计。',layout:'宽屏单列滚动，固定顶栏与左下折叠题卡，徽标独立结果色。'},
  {title:'整套试卷 · 编辑预览与 A4 四页',product:'fenbi' as const,view:'-80-3',source:'whole-paper-content.tsx · WholeA4Page / ExportPreviewCase',kind:'业务模板',summary:'同一合成12题、三模块、四页A4学生/教师/练习解析样张。',interaction:'独立只读预览、题号跳页、答案显示、已发布导出和草稿分离。',layout:'紧凑编辑预览、单栏或分屏；A4 210:297 等比例。'},

] as const
