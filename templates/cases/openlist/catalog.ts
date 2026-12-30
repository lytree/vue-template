export const groups: [string, [string,string][]][] = [
  ['接入', [['init','初始化'],['login','登录']]],
  ['资源库', [['files','文件列表 / 网格 / 图墙'],['preview','文件预览'],['upload','上传与文件操作']]],
  ['媒体库', [['media','首页'],['media-library','媒体墙'],['media-search','全站媒体搜索'],['media-item','媒体详情'],['media-play','沉浸播放'],['media-persons','人物'],['media-person','人物详情'],['media-studios','片商'],['media-studio','片商详情'],['media-series','系列'],['media-series-detail','系列详情'],['media-watch-later','稍后观看'],['media-follow','关注'],['media-wants','想看'],['media-history','观看历史'],['media-playlists','播放列表'],['media-playlist','播放列表详情'],['media-taste','偏好'],['media-favorites','收藏'],['media-flagged','标记'],['media-unseen','未观看']]],
  ['管理', [['dashboard','概览'],['users','用户'],['storages','存储'],['storage-edit','存储编辑'],['metas','元信息'],['indexes','索引'],['tasks','任务'],['media-libraries','媒体库配置'],['media-import','入库工作台'],['media-grading','内容分级'],['media-policy','处理策略'],['media-rules','目录规则'],['media-relink','来源修复'],['manage-media-items','媒体项目'],['manage-media-review','媒体审核'],['media-cleanup','清理'],['manage-tags','标签'],['manage-stats','统计'],['settings','站点设置'],['backup-restore','备份恢复'],['about','关于']]]
]

export function openListInitialView(search = typeof window === 'undefined' ? '' : window.location.search): string {
  const requested = new URLSearchParams(search).get('view')
  return requested && groups.some(([,links])=>links.some(([id])=>id===requested)) ? requested : 'files'
}
