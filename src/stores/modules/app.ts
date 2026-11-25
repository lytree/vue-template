import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { darkMode } from '@/styles/useTheme'

/**
 * 全局 UI 状态：侧边栏折叠、明暗主题。
 *
 * 暗色态的真源在 useTheme.ts 的 darkMode（VueUse useDark）：
 * • `.dark` 类挂载、`data-vxe-ui-theme` 属性同步、localStorage 持久化
 *   （key 仍为 'vue-antd-template:theme'，旧偏好无缝迁移）都由它统一负责；
 * • 这里只暴露只读代理与切换动作，保证两条入口（settings 开关 /
 *   theme 演示页 setTheme）永远不会分叉。
 */
export const useAppStore = defineStore('app', () => {
  const collapsed = ref(false)

  const dark = computed(() => darkMode.value)

  function toggleCollapsed() {
    collapsed.value = !collapsed.value
  }

  function setCollapsed(value: boolean) {
    collapsed.value = value
  }

  function toggleDark() {
    darkMode.value = !darkMode.value
  }

  return { collapsed, dark, toggleCollapsed, setCollapsed, toggleDark }
})
