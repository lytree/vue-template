import { defineComponent, h, ref } from 'vue'
import { Breadcrumb, Button, Collapsible, Dropdown, Steps, Tabs, message } from '@/ui'
import { ArrowLeft, ArrowUp, ChevronDown, Settings } from '@lucide/vue'

import PageContainer from '@/components/PageContainer'
import DemoBlock from '@/components/DemoBlock'
import * as u from '@/styles/utility'
import s from './navigation.module.scss'

const ANCHOR_SECTIONS = ['锚点一', '锚点二', '锚点三']

export default defineComponent({
  name: 'ComponentsNavigationPage',
  setup() {
    const tabActive = ref('first')
    const tabCardActive = ref('first')
    const backtopRef = ref<HTMLElement | null>(null)
    const backtopVisible = ref(false)
    const anchorRef = ref<HTMLElement | null>(null)

    function onBacktopScroll(event: Event): void {
      backtopVisible.value = (event.target as HTMLElement).scrollTop > 80
    }

    function scrollBacktop(): void {
      backtopRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
    }

    function scrollToAnchor(index: number): void {
      const container = anchorRef.value
      const target = container?.querySelector<HTMLElement>(`#nav-anchor-${index + 1}`)
      if (!container || !target) return
      container.scrollTo({ top: target.offsetTop - 12, behavior: 'smooth' })
    }

    return () => (
      <PageContainer
        title="导航组件"
        subtitle="菜单、标签页、面包屑、步骤条等导航类组件。带具名插槽的组件（如 Collapsible、Dropdown）必须用对象字面量写法。"
      >
        {{
          default: () => (
            <div class={u.stackCol}>
              <DemoBlock
                title="Menu"
                desc="菜单；分组标题区分区域，子菜单用 Collapsible 实现二级展开。"
                block
              >
                <div class={s.menuBox}>
                  <div class={s.menuItem}>
                    <Settings size={16} />
                    <span>导航一</span>
                  </div>
                  <div class={s.menuItem}>
                    <Settings size={16} />
                    <span>导航二</span>
                  </div>
                  <div class={s.menuGroupTitle}>分组标题</div>
                  <div class={s.menuItem}>
                    <span>分组项一</span>
                  </div>
                  <div class={s.menuItem}>
                    <span>分组项二</span>
                  </div>
                  <Collapsible.Root defaultOpen>
                    <Collapsible.Trigger class={s.menuItem}>
                      <Settings size={16} />
                      <span class={s.menuLabel}>子菜单</span>
                      <ChevronDown size={14} class={s.menuArrow} />
                    </Collapsible.Trigger>
                    <Collapsible.Panel>
                      <div class={s.submenu}>
                        <div class={s.submenuItem}>子项一</div>
                        <div class={s.submenuItem}>子项二</div>
                      </div>
                    </Collapsible.Panel>
                  </Collapsible.Root>
                </div>
              </DemoBlock>

              <DemoBlock
                title="Tabs"
                desc="标签页；activeKey 绑定激活项，label 可以是字符串或带图标的节点。"
                block
              >
                <div class={s.tabStack}>
                  <Tabs
                    activeKey={tabActive.value}
                    onChange={(key) => (tabActive.value = String(key))}
                    items={[
                      {
                        key: 'first',
                        label: '用户管理',
                        children: h('div', { class: s.tabPaneText }, '用户管理的内容面板。'),
                      },
                      {
                        key: 'second',
                        label: '配置管理',
                        children: h('div', { class: s.tabPaneText }, '配置管理的内容面板。'),
                      },
                      {
                        key: 'third',
                        label: '角色管理（禁用）',
                        disabled: true,
                        children: h('div', { class: s.tabPaneText }, '禁用项不可切换。'),
                      },
                    ]}
                    class={s.tabsBox}
                  />

                  <Tabs
                    activeKey={tabCardActive.value}
                    onChange={(key) => (tabCardActive.value = String(key))}
                    type="card"
                    items={[
                      {
                        key: 'first',
                        label: '具名插槽标签',
                        icon: h(Settings, { size: 14 }),
                        children: h(
                          'div',
                          { class: s.tabPaneText },
                          'label 用对象字面量插槽，可放图标与自定义结构。',
                        ),
                      },
                      {
                        key: 'second',
                        label: '普通标签',
                        children: h('div', { class: s.tabPaneText }, '卡片风格。'),
                      },
                    ]}
                    class={s.tabsBox}
                  />
                </div>
              </DemoBlock>

              <DemoBlock
                title="Breadcrumb"
                desc="面包屑；separator 自定义分隔符，path 让某一级可点击跳转。"
                block
              >
                <div class={s.breadcrumbStack}>
                  <Breadcrumb
                    separator="/"
                    items={[
                      { title: '首页', path: '/dashboard' },
                      { title: '组件示例' },
                      { title: '导航组件' },
                    ]}
                  />
                  <Breadcrumb
                    separator=">"
                    items={[{ title: '首页', path: '/dashboard' }, { title: '自定义分隔符' }]}
                  />
                </div>
              </DemoBlock>

              <DemoBlock
                title="Dropdown"
                desc="下拉菜单；trigger 放触发元素，items 描述菜单项，点击项通过 onCommand 回传 key。"
              >
                <Dropdown
                  trigger={h(Button, null, [
                    '下拉菜单',
                    h(ChevronDown, { size: 16, class: s.dropdownArrow }),
                  ])}
                  items={[
                    { key: 'a', label: '选项 A' },
                    { key: 'b', label: '选项 B' },
                    { key: 'c', label: '选项 C（上方有分隔线）', divided: true },
                    { key: 'd', label: '禁用项', disabled: true },
                  ]}
                  onCommand={(key) => message.success(`点击了 ${key}`)}
                />
              </DemoBlock>

              <DemoBlock
                title="Steps"
                desc="步骤条；current 指定当前步骤下标，size 控制紧凑程度。"
                block
              >
                <div class={s.stepsStack}>
                  <Steps
                    current={1}
                    items={[
                      { title: '已完成', description: '创建项目模板' },
                      { title: '进行中', description: '补充组件示例' },
                      { title: '待开始', description: '接入后端接口' },
                    ]}
                    class={s.stepsBox}
                  />
                  <Steps
                    current={1}
                    size="sm"
                    items={[{ title: '已完成' }, { title: '进行中' }, { title: '待开始' }]}
                    class={s.stepsBox}
                  />
                </div>
              </DemoBlock>

              <DemoBlock
                title="PageHeader"
                desc="页头；返回按钮 + 标题 + 描述，用原生结构与 Button 组合实现。"
                block
              >
                <div class={s.pageHeader}>
                  <Button size="sm" onClick={() => message.info('点击了返回')}>
                    {{
                      icon: () => <ArrowLeft size={16} />,
                      default: () => '返回',
                    }}
                  </Button>
                  <div>
                    <div class={s.pageHeaderTitle}>页面标题</div>
                    <div class={s.pageHeaderContent}>这是一段页面描述</div>
                  </div>
                </div>
                <div class={s.tabPaneText}>正文内容走默认插槽。</div>
              </DemoBlock>

              <DemoBlock
                title="Backtop"
                desc="回到顶部；监听滚动容器，滚动超过 80px 后显示按钮。"
                block
              >
                <div class={s.backtopWrap}>
                  <div class={s.backtopScope} ref={backtopRef} onScroll={onBacktopScroll}>
                    <div class={s.backtopList}>
                      {Array.from({ length: 20 }, (_, index) => (
                        <div key={index} class={s.backtopItem}>
                          滚动内容 {index + 1}
                        </div>
                      ))}
                    </div>
                  </div>
                  {backtopVisible.value ? (
                    <Button
                      size="sm"
                      shape="circle"
                      class={s.backtopButton}
                      onClick={scrollBacktop}
                    >
                      <ArrowUp size={16} />
                    </Button>
                  ) : null}
                </div>
              </DemoBlock>

              <DemoBlock
                title="Anchor"
                desc="锚点导航；点击链接平滑滚动到容器内的对应区块。"
                block
              >
                <div class={s.anchorScope} ref={anchorRef}>
                  <div class={s.anchorLayout}>
                    <div class={s.anchorMain}>
                      {ANCHOR_SECTIONS.map((label, index) => (
                        <div
                          key={label}
                          id={`nav-anchor-${index + 1}`}
                          class={s.anchorTarget}
                        >
                          {label}
                        </div>
                      ))}
                    </div>
                    <div class={s.anchorNav}>
                      {ANCHOR_SECTIONS.map((label, index) => (
                        <a
                          key={label}
                          href={`#nav-anchor-${index + 1}`}
                          class={s.anchorLink}
                          onClick={(event: MouseEvent) => {
                            event.preventDefault()
                            scrollToAnchor(index)
                          }}
                        >
                          {label}
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </DemoBlock>
            </div>
          ),
        }}
      </PageContainer>
    )
  },
})
