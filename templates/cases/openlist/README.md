# OpenList.Net · Apple HIG 设计案例

入口：文档中心 `#case/openlist`，从案例索引也可打开。该案例是独立可交互的设计样板，不是 OpenList.Net 源码迁移、正式服务或新的媒体后端。所有文件、账户、任务、封面都是合成样本；不连接本地真实媒体、接口或数据库。默认 Apple 语义色，文档根节点切换明暗模式，支持可选 MIST 色板。

## 结构与约束

- 资源库与媒体库通过案例目录独立进入，顶部不再提供重复的分段切换；检索与展示保持独立；资源库面包屑可复制完整路径、返回上一级、刷新。没有全局目录导航抽屉。文件预览保留当前目录列表和父目录列表。
- 资源列表/网格/图墙以及浮动反色图标批处理工具栏；选择、文件级媒体展示/取消展示，删除合成文件需确认。批量复制/移动等只示范对话框，不进行实际文件操作。
- 预览的共同功能保持同一工具栏位置；图片使用滚轮缩放，不放置轮播/缩放按钮。手动上一/下一项跨同级目录时先确认，取消保留当前项；媒体播放自然结束停留当前项。
- 采用共享 `--mist-*`、`--ui-font-family`，浅/深色语义由文档根提供。紧凑桌面可见控件 30px，狭窄布局 44px，图标带文字可访问名称，焦点高亮，减少动画。
- 设计目录用于切换案例视图，不代表产品中的额外导航菜单；搜索仅过滤案例目录或合成列表。

## 实际路由覆盖

来源：`OpenList.Net/frontend/src/router.ts`，共 40 个有名称的实际页面。案例 42 项含两项资源库子视图。以下均为独立可导航的**设计视图**，相同业务结构使用共用布局/组件，不声称全部真实业务已经实现。

| 实际路由 | 设计视图 |
|---|---|
| /@init | 首次安装表单 |
| /@login | 登录表单 |
| /files | 资源文件列表、网格、图墙 |
| /files?path=...&preview=... | 文件预览（案例目录独立项） |
| /files（上传面板/文件操作弹窗） | 上传与文件操作（案例目录独立项） |
| /media | 媒体首页 |
| /media/library | 媒体墙 |
| /media/search | 媒体搜索 |
| /media/item/:id | 媒体详情 |
| /media/play/:id | 独立沉浸播放 |
| /media/persons | 人物集合 |
| /media/persons/:id | 人物详情/作品 |
| /media/studios | 片商集合 |
| /media/studios/:id | 片商详情/作品 |
| /media/series | 系列集合 |
| /media/series/:id | 系列详情/作品 |
| /media/watch-later | 稍后观看 |
| /media/follow | 关注集合 |
| /media/wants | 想看集合 |
| /media/history | 历史作品 |
| /media/playlists | 播放列表 |
| /media/playlists/:id | 播放列表详情/作品 |
| /media/taste | 偏好统计 |
| /media/favorites | 收藏 |
| /media/flagged | 标记 |
| /media/unseen | 未观看 |
| /@manage/dashboard | 服务概览 |
| /@manage/users | 用户列表 |
| /@manage/storages | 存储列表 |
| /@manage/storages/edit/:id? | 存储编辑表单 |
| /@manage/metas | 元信息列表 |
| /@manage/indexes | 搜索索引 |
| /@manage/tasks | 任务进度 |
| /@manage/media | 媒体库配置 |
| /@manage/media-items | 媒体管理 |
| /@manage/media-review | 媒体审核 |
| /@manage/media-cleanup | 媒体清理 |
| /@manage/tags | 标签 |
| /@manage/stats | 媒体统计 |
| /@manage/settings | 站点配置 |
| /@manage/backup-restore | 备份恢复工具 |
| /@manage/about | 关于 |

`/`、`/media/home`、`/@manage` 默认子路径及未知路由是重定向而非新增独立业务视图。

预览原始源码的注册类型包含 Image、Video/Video360、Audio、PDF、Office（Doc/Ppt/Xls）、Text/TextEditor、Markdown、Archive、HTML/Iframe、Asciinema、External、Flash、IPA、Plist、Torrent、URL、Info、Download/Fallback；案例以图片、视频/音频共用播放区、文档/通用阅读区、链接/信息样式表示这些类型，不执行格式解码或加载任意 URI。文件操作源码涵盖新建、上传、批量重命名、解压缩、打包下载、离线下载、递归移动、清理空目录，均有样例交互入口。

## 测试与限制

- `case.test.ts`：42 项目录渲染、合成文件关联/取消且源文件保留、自然结束不跳转、共同工具栏；从 template 根运行 `pnpm exec vitest run --config templates/cases/openlist/vitest.config.ts templates/cases/openlist/case.test.ts`。
- `edge-test.mjs`：独立 docs Vite 服务（例如 49105）及独立 Edge CDP（例如 49114），打开实际 `#case/openlist` 入口。验证 1440/390px、双主题、所有视图无整页横溢、无 JS 异常，媒体关联/取消、手动切换、父目录确认/取消。环境变量 `OPENLIST_APP`、`OPENLIST_CDP` 可调整，`OPENLIST_CAPTURE=1` 可生成合成界面截图。
- 未连接正式服务：认证、权限、安全确认、真实媒体解码、导入/导出、任务进度、备份恢复、实际存储配置以及原生桌面 WebView 环境均须在产品实施后重新验证。部分稀有管理/个人视图复用列表骨架和合成记录，未细化每个原始页面中的全部内嵌弹窗/状态；设计视图不可视为完整业务替代。

## 第二轮深化：管理与真实功能结构

在 2a34d5b 案例基础上的补充，仍然只使用合成数据。

| 源码对照 | 新增设计及交互 |
|---|---|
| pages/manage/users/Users.tsx | ID、账号状态、2FA、LDAP、创建时间；仅编辑用户名、密码与 LDAP，密码仅临时输入并清除。实际 SHOW_CREATE/SHOW_DISABLE=false，严禁示意未实现的新增、删除、禁用及角色权限编辑 |
| pages/manage/storages/StorageEdit.tsx、LocalDriver.cs、WebDavDriver.cs | 挂载列表、启停确认、驱动切换；基础字段、Local 缩略图/按需转码、WebDAV endpoint/根路径/账号/Basic 认证、通用签名/代理/WebDAV 策略/排序；必填校验。仅两种实际驱动样例，尚未枚举其他驱动动态字段 |
| pages/manage/metas/Metas.tsx | 独立创建/编辑布局，路径、访问密码、隐藏规则、README、页头及四个子目录继承开关、删除确认 |
| pages/manage/tasks/Tasks.tsx | 未完成/已完成/需确认分组，类型筛选、进度、耗时、错误、详情；重试、取消、完成确认与清理成功记录 |
| pages/manage/backup/BackupRestore.tsx | 备份计划与编辑（时区、时间、保留、目录、加密、异地备份），执行记录、手动执行确认、手动备份/恢复及汇总 |
| pages/manage/media/MediaLibraries.tsx | 扫描来源、类型、可见性、自动扫描、语言、包含/排除规则、扫描状态、历史 |
| pages/manage/indexes/Indexes.tsx、settings/Settings.tsx | 独立索引范围、构建/清空样例；站点/访问/搜索设置分组、搜索、保存及重置确认 |
| pages/home/toolbar/dialogs | 新建文件/目录、单文件重命名、选中文件移动/复制的合成变更；目标目录、冲突和同源校验，打包、解压、离线下载等表单参数仅演示，不执行真实文件任务 |
| pages/media/index.tsx、ItemDetail.tsx | 类型/年份/类别/观看状态/名称排序组合筛选，空结果/错误/加载/重试；详情概览/文件/元数据分区，评分、标记、加入合成播放列表。播放结束不切项 |
| 管理列表、资源/媒体列表 | 可切换正常、加载中、空列表、请求失败四种展示状态，重试和清除筛选均可交互 |

本轮使用独立组件 \`management.tsx\`，案例入口保留原有 42 项视图；管理组内的草稿、变更和确认状态可切换页面，离开管理组后恢复样例。所有参数包括密码均为临时合成输入，不能提交真实凭据。各驱动真实连通性、实际索引、定时备份、恢复文件内容、任务调度及后端权限仍未测试；不模拟真实后端成功。管理的媒体审核、项目、清理、标签/统计等仍沿用共享列表或信息布局，下一轮可继续深化具体操作。

\`case.test.ts\`：新增 5 组，共 8/8 合成回归。Edge 脚本补充新增管理/资源/媒体交互断言。案例静态数据与实际语义字段仅为界面设计参考，不得视为服务运行记录。

### 动效补充

- 使用根语义时长令牌 --ui-duration-fast / --ui-duration 和 Apple ease-out，资源列表/网格切换仅淡入内容，图片与媒体前后项仅内容轻微 10px 定向移动和淡入。
- 批量工具条与确认弹层只做轻量入场；所有固定导航、预览/播放功能工具栏不使用尺寸/位置动画。媒体详情淡入，不改变播放结束逻辑，无自动联播。
- 同时尊重浏览器 prefers-reduced-motion: reduce 与文档根 .hig-motion-off，均禁用动画和过渡；仍可以正常切换及确认。
- Edge 脚本在 168 页面、14 组交互回归上补充 6 组动效检查（列表/网格、正反向、关联工具栏坐标、系统减弱动效、全局减弱动效）。

## 第三轮：媒体治理细化

原 42 项目录不变。媒体项目、媒体审核、清理、标签由通用占位表改成独立可交互的合成业务界面；详见 [组件与界面规范](./COMPONENTS.md)。支持 `?view=manage-media-items#case/openlist` 等视图深链接，未知 ID 安全回退资源库。新增 5 组 Vitest 流程测试，累计 13/13 通过（2026-12-29 本地）；实际浏览器验收另见验证记录。

Edge（静态 docs 5181，独立禁用扩展的测试浏览器）`governance-edge-test.mjs`：4 页 × 1440/390px × 浅/深色 = 16/16，5 组流程（深链接、明确选择与编辑、低置信度复核、标签迁移、清理恢复撤销），Enter 打开模态、Tab 焦点限制、Esc 取消并返回触发位置、390px CDP 真实触控选择/文件弹窗均通过，0 JS 异常。环境变量 `OPENLIST_GOV_APP`（默认 http://127.0.0.1:5181/）和 `OPENLIST_GOV_CDP`（默认 49119）可指定独立测试端口。此为浏览器设计验收，不代表后端或原生 App 实施验收。

## 顶部导航精简

移除顶部资源库 / 媒体库重复切换；案例目录的独立入口、媒体搜索与管理仍保留。42 项 × 双主题 × 桌面/390px = 168 项导航浏览器检查通过，173/173 项全库单测通过。`OPENLIST_NAV_ONLY=1` 可运行针对导航的 Edge 验收；完整脚本的跨路由媒体筛选按钮标签检查另有待修复。


## 资源库与媒体库联动（后台统一管理）

新版增设 5 个可交互合成设计视图（入库工作台、内容分级、处理策略、目录规则、来源修复），扩展既有媒体库配置为多根紧凑布局，保留原 42 个视图 ID，共 47 个。完整方案见 LINKAGE-DESIGN.md。资源库文件选中后进入后台预览；媒体库维持独立浏览播放体验。新增设计不连接真实媒体和服务，不等于功能已经上线。
验收记录（2026-12-30）：17 个合成业务回归、3 个案例索引测试及 TypeScript / 文档站构建通过。Edge 47×4（1440/390px × 深浅主题）188 项导航无 JS 异常和页面横向溢出，六个联动配置页专项 24 项展示、7 个流程组通过。完整旧交互脚本尾段从文件复制转媒体墙时未找到筛选按钮；独立打开媒体墙确认按钮存在，旧链路仍需复核，不计全部交互通过。正式 OpenList 服务、原媒体数据未访问或修改。
