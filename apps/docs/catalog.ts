export const groups = [
  {
    id: 'android',
    name: 'Android',
    preset: 'apple-android',
    pages: {
      home: '今日首页',
      hub: '功能中心',
      detail: '任务详情',
      profile: '个人中心',
      settings: '偏好设置',
      notifications: '通知中心',
      offline: '离线与下载',
    },
  },
  {
    id: 'consumer',
    name: 'C 端',
    preset: 'apple-c',
    pages: { home: '内容首页', search: '搜索', list: '内容列表', detail: '文章详情', login: '登录注册', collection: '我的收藏', orders: '订单记录' },
  },
  {
    id: 'website',
    name: '官网',
    preset: 'apple-web',
    pages: { home: '品牌首页', product: '产品介绍', pricing: '价格方案', download: '下载中心', help: '帮助中心', changelog: '更新日志' },
  },
  {
    id: 'saas',
    name: 'SaaS',
    preset: 'apple-saas',
    pages: {
      dashboard: '当前工作台',
      table: '查询列表',
      edit: '编辑表单',
      analytics: '数据分析',
      settings: '系统设置',
      members: '成员管理',
      audit: '操作日志',
      jobs: '任务中心',
    },
  },
]
export const pages = groups.flatMap((group) =>
  Object.entries(group.pages).map(([key, name]) => ({
    id: group.id + '/' + key,
    name,
    group: group.name,
    preset: group.preset,
  })),
)
export const demos = {
  basic: '基础组件',
  form: '表单控件',
  data: '数据展示',
  navigation: '导航',
  feedback: '弹层与反馈',
}
export const links = {
  home: '概览',
  brand: '设计基础',
  components: '组件',
  templates: '页面模板',
  cases: '项目案例',
  integrations: '第三方组件',
  native: '三端组件',
  guide: '接入指南',
}
export const selection = (id: string) => pages.find((p) => p.id === id) || pages[0]
