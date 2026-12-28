import { computed, defineComponent, h, onMounted, onUnmounted } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import {
  Bell,
  ChevronDown,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings as SettingsIcon,
  Sun,
} from '@lucide/vue'
import { Avatar, Badge, Breadcrumb, Dropdown, Tooltip, message } from '@/ui'

import { buildMenu, type MenuItem } from './menu'
import { useAppStore, useUserStore } from '@/stores'
import * as u from '@/styles/utility'
import s from './BasicLayout.module.scss'

export default defineComponent({
  name: 'BasicLayout',
  setup() {
    const route = useRoute()
    const router = useRouter()
    const appStore = useAppStore()
    const userStore = useUserStore()
    const compact = window.matchMedia('(max-width: 760px)')
    const fit = () => { if (compact.matches) appStore.setCollapsed(true) }
    onMounted(() => { fit(); compact.addEventListener('change', fit) })
    onUnmounted(() => compact.removeEventListener('change', fit))

    const menuItems = computed(() => buildMenu(router.options.routes))

    const breadcrumbs = computed(() => {
      const list = route.matched
        .filter((item) => item.meta.title)
        .map((item) => ({ path: item.path, title: item.meta.title as string }))

      if (list[0]?.path !== '/dashboard') {
        list.unshift({ path: '/dashboard', title: '首页' })
      }
      return list
    })

    /** 侧边栏折叠时，分组上浮成「只显示父级图标」的入口 */
    const collapsedMenu = computed(() => {
      const flatten = (items: MenuItem[]): MenuItem[] =>
        items.map((item) => {
          if (!item.children?.length) return item
          const first = item.children[0]
          return { ...item, key: first?.key ?? item.key, children: undefined }
        })
      return flatten(menuItems.value)
    })

    function isActive(key: string): boolean {
      return route.path === key || route.path.startsWith(`${key}/`)
    }

    function renderLeaf(item: MenuItem) {
      const Icon = item.icon
      const active = isActive(item.key)

      return (
        <RouterLink
          key={item.key}
          to={item.key}
          title={appStore.collapsed ? item.label : undefined}
          class={[s.navItem, active && s.navItemActive, appStore.collapsed && s.navItemCollapsed]}
        >
          <span class={s.navIcon}>{Icon ? h(Icon, { size: 18 }) : null}</span>
          {appStore.collapsed ? null : <span class={s.navLabel}>{item.label}</span>}
        </RouterLink>
      )
    }

    function renderGroup(item: MenuItem) {
      const Icon = item.icon
      const active = isActive(item.key)

      return (
        <div key={item.key} class={s.navGroup}>
          <div class={[s.navGroupLabel, active && s.navGroupLabelActive]}>
            {Icon ? <span class={s.navIcon}>{h(Icon, { size: 16 })}</span> : null}
            <span>{item.label}</span>
          </div>
          {item.children?.map((child) => renderLeaf(child))}
        </div>
      )
    }

    const dropdownItems = [
      {
        key: 'settings',
        label: '个人设置',
        icon: h(SettingsIcon, { size: 14 }),
      },
      {
        key: 'logout',
        label: '退出登录',
        icon: h(LogOut, { size: 14 }),
        divided: true,
      },
    ]

    function handleCommand(command: string) {
      if (command === 'settings') {
        void router.push('/settings')
      } else if (command === 'logout') {
        userStore.reset()
        message.success('已退出登录（示例）')
      }
    }

    return () => (
      <div class={`${s.shell} ${u.flex} ${u.hFull} ${u.minHScreen} ${u.bgLayout}`}>
        {/* ============ 侧边栏 ============ */}
        <aside
          class={[
            s.aside,
            appStore.collapsed ? s.asideNarrow : s.asideWide,
          ]}
        >
          <div class={s.brand}>
            <div class={s.logoBlock} aria-hidden="true">M</div>
            {appStore.collapsed ? null : <span class={s.brandName}>MIST 工作台</span>}
          </div>

          <nav class={s.nav} aria-label="主导航">
            {appStore.collapsed
              ? collapsedMenu.value.map((item) => renderLeaf(item))
              : menuItems.value.map((item) =>
                  item.children?.length ? renderGroup(item) : renderLeaf(item),
                )}
          </nav>
        </aside>

        {/* ============ 主区域 ============ */}
        <div class={`${u.flex} ${u.minW0} ${u.flex1} ${u.flexCol}`}>
          <header class={s.header}>
            <button
              type="button"
              class={u.iconButton}
              aria-label="切换侧边栏"
              onClick={appStore.toggleCollapsed}
            >
              {appStore.collapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>

            <Breadcrumb
              items={breadcrumbs.value}
              itemRender={(item, index, items) =>
                index === items.length - 1
                  ? h('span', { class: s.crumbCurrent }, item.title as string)
                  : h(
                      RouterLink,
                      { to: item.path ?? '/', class: s.crumbLink },
                      { default: () => item.title },
                    )
              }
            />

            <div class={u.flex1} />

            <Tooltip.Root side="bottom">
              <Tooltip.Trigger as="button" class={u.iconButton} aria-label="切换主题" {...{ onClick: appStore.toggleDark }}>
                {appStore.dark ? <Sun size={18} /> : <Moon size={18} />}
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Positioner>
                  <Tooltip.Popup>
                    {appStore.dark ? '切换到亮色模式' : '切换到暗色模式'}
                  </Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>

            <Badge isDot>
              <button type="button" class={u.iconButton} aria-label="通知">
                <Bell size={18} />
              </button>
            </Badge>

            <Dropdown
              items={dropdownItems}
              align="end"
              onCommand={handleCommand}
              trigger={h('div', { class: u.userTrigger }, [
                h(
                  Avatar.Root,
                  { size: 28, class: s.avatar },
                  { default: () => h(Avatar.Fallback, null, { default: () => userStore.initials }) },
                ),
                h('span', { class: u.textSm }, userStore.info.name),
                h(ChevronDown, { size: 14, class: s.headerArrow }),
              ])}
            />
          </header>

          <main class={`${s.content} ${u.minH0} ${u.flex1} ${u.overflowYAuto}`}>
            <RouterView />
          </main>

          <footer class={s.footerText}>
            MIST · Apple HIG · Vue TSX
          </footer>
        </div>
      </div>
    )
  },
})
