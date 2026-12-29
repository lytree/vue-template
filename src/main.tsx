import { createApp } from 'vue'
import VxeUITable from 'vxe-table'
// vxe-grid 的分页器由 vxe-pc-ui 提供：
//   • es/ui 注册图标与基础配置（PAGER_HOME 等）
//   • es/pager 注册 VxePager 组件
import 'vxe-pc-ui/es/ui'
import 'vxe-pc-ui/es/pager'

import App from './App'
import router from './router'
import pinia from './stores'
import { setPlatform, setThemeSync } from './styles/useTheme'

// 样式引入顺序（顺序有语义，别随意调换）：
//   1. vxe-pc-ui / vxe-table 官方样式 —— 先把引擎自己的默认值铺好
//   2. 设计令牌（CSS 变量唯一源）
//   3. 转译层基座（keyframes / .ui-positioner / .ui-arrow）
//   4. vxe 主题桥接（把 --vxe-ui-* 映射到 --ui-*，必须晚于 1 与 2）
//   5. 全局样式（reset / scrollbar / body / 主题过渡）
//   6. 主题子树作用域 CSS（4 套主题颜色）
//   7. 主题切换整页动画 keyframes + className
//   8. 原子 utility（u.xxx 兼容垫片）
//
// 业务级样式按需 `import s from './xxx.module.scss'` 走 SCSS Modules（scoped）。
import 'vxe-pc-ui/lib/style.css'
import 'vxe-table/lib/style.css'
import './styles/tokens.scss'
import './ui/styles/base.scss'
import './ui/styles/vxe-theme.scss'
import './styles/globals.scss'
import './styles/themes.scss'
import './styles/mist.scss'
import './styles/platforms.scss'
import './styles/animations.scss'
import './styles/hig-motion.scss'
import './styles/utility.scss'

setThemeSync('apple')
setPlatform('apple-saas')
document.documentElement.dataset.appleDensity = 'compact'

createApp(App)
  .use(pinia)
  .use(router)
  // vxe-table 的表格 / 分页 / 工具栏内部有跨组件依赖，
  // 必须整体注册，不能只局部 import 单个组件。
  .use(VxeUITable)
  .mount('#app')
