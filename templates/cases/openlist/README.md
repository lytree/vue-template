# OpenList.Net · Apple HIG 设计案例

入口：文档中心 `#case/openlist`，从案例索引也可打开。该案例是独立可交互的设计样板，不是 OpenList.Net 源码迁移、正式服务或新的媒体后端。所有文件、账户、任务、封面都是合成样本；不连接本地真实媒体、接口或数据库。默认 Apple 语义色，文档根节点切换明暗模式，支持可选 MIST 色板。

## 结构与约束

- 资源库与媒体库独立入口、检索与展示；资源库面包屑可复制完整路径、返回上一级、刷新。没有全局目录导航抽屉。文件预览保留当前目录列表和父目录列表。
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
