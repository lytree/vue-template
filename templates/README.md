# 42 个 Apple HIG 通用模板与项目案例

在仓库执行 `pnpm run docs`，打开 [模板库](http://127.0.0.1:5180/#templates)，切换宽窄预览或打开独立页面。预览地址是 `/#preview/平台目录/文件名`，不含扩展名。模板独立且可复制，Android/iOS 移动端与 SaaS 通过共享 platform-shells 实现真实案例导航，交互状态仅在当次预览保留。

## 接入一个页面

按 [组件手册](../COMPONENT-GUIDE.md) 安装依赖。TSX 入口使用 `vue-jsx/vite`，TypeScript 设置 `jsx: preserve` 和 `jsxImportSource: vue-jsx`。复制所需页面、表中共用代码和根目录的 `shared.css`、`hills.svg`，保留相对目录。文档默认 `theme-apple` 双主题，产品可选 `theme-mist` 或由宿主定义配色。选择对应平台 class，使用本地路由或 createApp 挂载。

```tsx
import { createApp } from 'vue'
import '@mist/tokens/theme.css'
import '@mist/ui/style.css'
import Home from './website/home'
document.documentElement.classList.add('theme-apple', 'platform-apple-web')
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
| apple-saas | [当前工作台](saas/dashboard.tsx) | saas/workbench.tsx、saas/workbench.css | 替换任务列表和交付数 |
| apple-saas | [查询列表](saas/table.tsx) | 表格入口 | 用分页请求替代 rows 与模拟计时器，返回数据和总数 |
| apple-saas | [编辑表单](saas/edit.tsx) | 无 | 读取 FormData 后调用业务提交接口 |
| apple-saas | [数据分析](saas/analytics.tsx) | saas/metrics.tsx | 分别提供七天和六个月的统计序列 |
| apple-saas | [系统设置](saas/settings.tsx) | 无 | 仅演示角色选择与通知开关，无实际权限变更 |

表格插件接入见 [apps/docs/table.ts](../apps/docs/table.ts)。统一图标为 Lucide。模板中的图片为仓库自带 SVG，不依赖外部图片服务器。

## 真实项目设计案例（本地模拟数据）

- [OpenList.Net](cases/openlist/README.md)：资源库与媒体库独立；资源预览、媒体播放及管理界面。
- [Fenbi](cases/fenbi/README.md)：Android、学习 Web、编辑/讲解、Windows 管理及放映辅助工具。
- 访问 `/#cases` 选择产品，或直接 `/?palette=host#case/openlist`、`/?palette=host#case/fenbi`。使用主题切换查看浅色、深色；案例不访问真实业务数据和服务。

## 三端组件与第三方组件

- [三端组件实验室](native-components/README.md)（/#components/lab）：Web、Android、iOS 同组组件与平台布局。
- [第三方组件适配](integrations/README.md)（/#components/third-party）：实际 VXE PC UI 日期、搜索选择、树、级联、颜色选择、数值输入与声明式 VxeGrid。
- [Android 原生组件](android-native/README.md)；[iOS SwiftUI 原生组件](ios-native/README.md)。构建 UI 后从 tokens/dist/android 和 tokens/dist/ios 取原生源码与 token。

## 新增界面模板与真实工作台

| 平台 | 新增页面 | 可验证交互 |
|---|---|---|
| Android | [通知中心](android/notifications.tsx)、[离线与下载](android/offline.tsx) | 未读筛选、全部已读、模拟断网/联网和手动重试 |
| C 端 | [我的收藏](consumer/collection.tsx)、[订单记录](consumer/orders.tsx) | 搜索、分类、取消收藏撤销、只读订单详情 |
| 官网 | [帮助中心](website/help.tsx)、[更新日志](website/changelog.tsx) | 问题检索、展开、版本类型筛选 |
| SaaS | [成员管理](saas/members.tsx)、[操作日志](saas/audit.tsx)、[任务中心](saas/jobs.tsx) | 成员状态确认、审计筛选、暂停/继续/重试 |

新增模板共用 `extra-pages.tsx` 与 `extra-pages.css`，真实管理端与 SaaS 当前工作台共用 `saas/workbench.tsx`，保持现有查询、表单、设置入口；示例统计、搜索和筛选不会访问业务服务。

## 第二轮扩展：移动端共用与 SaaS 紧凑模式

模板库共有 **42** 个页面；原 android/ 路由保留，Android/iOS 共用页面源码。页面目录或独立预览中选择平台：Android 48dp（Web 近似 48px），iOS 44pt（Web 近似 44px）；URL 支持参量 `?mobile=ios#preview/android/calendar` 和别名 `#preview/ios/calendar`。这是两端视觉与交互模板，不代表原生安装包。

| 平台 | 新增页面 | 功能范围 |
|---|---|---|
| Android / iOS | [全局搜索](android/search.tsx)、[日历日程](android/calendar.tsx)、[账号登录](android/login.tsx) | 分类检索、月份切换、添加本地日程、验证码与登录示例 |
| C 端 | [账户中心](consumer/account.tsx)、[购物车](consumer/cart.tsx)、[地址管理](consumer/addresses.tsx) | 资料修改、数量与结算预览、地址编辑与删除确认 |
| 官网 | [联系支持](website/contact.tsx)、[服务状态](website/status.tsx) | 工单本地预览、确认和模拟状态刷新 |
| SaaS | [资源管理](saas/resources.tsx)、[批量导入](saas/import.tsx)、[审批中心](saas/approvals.tsx)、[项目看板](saas/kanban.tsx)、[角色权限](saas/roles.tsx)、[详情与操作](saas/record.tsx) | 目录检索与确认、CSV 校验、审批状态、拖动和键盘可达移动、权限矩阵、详情编辑和活动记录 |

SaaS 默认 compact：桌面 32px VXE 原生行高、28–36px 控件、40px 工具栏、8px 卡片间距、12px 内容边距；窄屏或触控提升到 44px。下拉、弹窗与键盘仍由既有 UI 库处理，表格直接使用官方 VxeGrid。行高由 `saas/compact-density.ts` 匹配视口 / pointer，显式配置 VXE 官方 `rowConfig.height`，避免只改 CSS 变量而实际行高未变化。实际管理后台同样读取 compact。

所有新增页面使用合成数据、本地内存状态；不发送验证码、联系工单、支付、上传种子数据或修改真实业务权限。完整的可复制依赖与源文件随页面展示。
