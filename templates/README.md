# 19 个 MIST 页面模板

在仓库执行 `pnpm run docs`，打开 [模板库](http://127.0.0.1:5180/#templates)，切换宽窄预览或打开独立页面。预览地址是 `/#preview/平台目录/文件名`，不含扩展名。模板之间没有路由依赖，交互状态仅在当次预览保留。

## 接入一个页面

按 [组件手册](../COMPONENT-GUIDE.md) 安装依赖。TSX 入口使用 `vue-jsx/vite`，TypeScript 设置 `jsx: preserve` 和 `jsxImportSource: vue-jsx`。复制所需页面、表中共用代码和根目录的 `shared.css`、`hills.svg`，保留相对目录。平台默认沿用宿主配色，可额外添加 `theme-mist` 预览示例色板。选择对应平台 class，使用本地路由或 createApp 挂载。

```tsx
import { createApp } from 'vue'
import '@mist/tokens/theme.css'
import '@mist/ui/style.css'
import Home from './website/home'
document.documentElement.classList.add('platform-apple-web')
createApp(Home).mount('#app')
```

| 平台预设 | 页面源码 | 共用代码 | 更换数据和接入行为 |
| --- | --- | --- | --- |
| apple-android | [今日首页](android/home.tsx) | shared.tsx | 更换提醒与 Tasks 的 items、done |
| apple-android | [功能中心](android/hub.tsx) | shared.tsx | 替换工具入口，持久化便签和计时偏好 |
| apple-android | [任务详情](android/detail.tsx) | 无 | 根据任务 ID 读取内容并提交 done |
| apple-android | [个人中心](android/profile.tsx) | 无 | 将 name、draft 连接用户资料接口 |
| apple-android | [偏好设置](android/settings.tsx) | 无 | 保存 flags，失败时恢复之前的值 |
| apple-c | [内容首页](consumer/home.tsx) | consumer/stories.tsx | 调整推荐文案、封面和文章数组 |
| apple-c | [搜索](consumer/search.tsx) | consumer/stories.tsx | 将 query 传给检索接口，忽略过期请求 |
| apple-c | [内容列表](consumer/list.tsx) | consumer/stories.tsx | 替换分类、标题和正文 |
| apple-c | [文章详情](consumer/detail.tsx) | consumer/stories.tsx | 用业务 ID 加载文章并保存收藏状态 |
| apple-c | [登录注册](consumer/login.tsx) | 无 | 当前仅用浏览器校验输入，不保存凭据 |
| apple-web | [品牌首页](website/home.tsx) | shared.tsx | 更换品牌、插画、按钮与联系入口 |
| apple-web | [产品介绍](website/product.tsx) | shared.tsx | 替换 items 与对应的展示内容 |
| apple-web | [价格方案](website/pricing.tsx) | shared.tsx | 用真实价格与计费周期替换示例，无扣款 |
| apple-web | [下载中心](website/download.tsx) | shared.tsx | 将本地示例指南替换为对应平台制品 |
| antd-saas | [工作台](saas/dashboard.tsx) | shared.tsx、saas/metrics.tsx | 替换任务列表和交付数 |
| antd-saas | [查询列表](saas/table.tsx) | 表格入口 | 用分页请求替代 rows 与模拟计时器，返回数据和总数 |
| antd-saas | [编辑表单](saas/edit.tsx) | 无 | 读取 FormData 后调用业务提交接口 |
| antd-saas | [数据分析](saas/analytics.tsx) | saas/metrics.tsx | 分别提供七天和六个月的统计序列 |
| antd-saas | [系统设置](saas/settings.tsx) | 无 | 仅演示角色选择与通知开关，无实际权限变更 |

表格插件接入见 [apps/docs/table.ts](../apps/docs/table.ts)。统一图标为 Lucide。模板中的图片为仓库自带 SVG，不依赖外部图片服务器。
