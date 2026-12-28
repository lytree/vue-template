export const basic = `// 在内部制品目录安装同一版本的两个本地包
// pnpm add vue@3.6.0-rc.19 vue-jsx@3.3.0-rc.8 ./mist-tokens-1.1.0.tgz ./mist-ui-1.0.0.tgz
import { createApp, h } from 'vue'
import { Button } from '@mist/ui'
import '@mist/tokens/theme.css'
import '@mist/ui/style.css'

document.documentElement.classList.add('theme-apple', 'platform-apple-c')
createApp({
  render: () => h(Button, {
    variant: 'solid', tone: 'primary',
    onClick: () => document.documentElement.classList.toggle('dark')
  }, () => '切换明暗')
}).mount('#app')`
export const table = `import VxeUITable from 'vxe-table'
import 'vxe-pc-ui/es/ui'
import 'vxe-pc-ui/es/pager'
import 'vxe-pc-ui/lib/style.css'
import 'vxe-table/lib/style.css'
import '@mist/ui/table.css'
import { Table } from '@mist/ui/table'
// 在 mount 之前调用
app.use(VxeUITable)`
