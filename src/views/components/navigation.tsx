import { defineComponent, h, ref } from 'vue'
import {
  Breadcrumb,
  Button,
  Collapsible,
  Dropdown,
  Menubar,
  NavigationMenu,
  PreviewCard,
  Steps,
  Tabs,
  message,
} from '@/ui'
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
                title="Menubar"
                desc="桌面应用式菜单栏；同一时刻只开一个菜单，打开状态下 ArrowLeft/Right 跨菜单切换，悬停相邻 Trigger 也会自动切换。"
                block
              >
                <div class={s.menubarWrap}>
                  <Menubar.Root>
                    <Menubar.List>
                      <Menubar.Menu>
                        <Menubar.Trigger>文件</Menubar.Trigger>
                        <Menubar.Portal>
                          <Menubar.Positioner>
                            <Menubar.Popup>
                              <Menubar.Item onSelect={() => message.success('新建文件')}>
                                新建
                              </Menubar.Item>
                              <Menubar.Item disabled>打开最近文件</Menubar.Item>
                              <Menubar.Separator />
                              <Menubar.Item onSelect={() => message.success('已退出')}>
                                退出
                              </Menubar.Item>
                            </Menubar.Popup>
                          </Menubar.Positioner>
                        </Menubar.Portal>
                      </Menubar.Menu>

                      <Menubar.Menu>
                        <Menubar.Trigger>编辑</Menubar.Trigger>
                        <Menubar.Portal>
                          <Menubar.Positioner>
                            <Menubar.Popup>
                              <Menubar.CheckboxItem defaultChecked>自动保存</Menubar.CheckboxItem>
                              <Menubar.Item onSelect={() => message.success('查找')}>查找</Menubar.Item>
                              <Menubar.Separator />
                              <Menubar.RadioGroup defaultValue="zh">
                                <Menubar.RadioItem value="zh">中文界面</Menubar.RadioItem>
                                <Menubar.RadioItem value="en">English</Menubar.RadioItem>
                              </Menubar.RadioGroup>
                            </Menubar.Popup>
                          </Menubar.Positioner>
                        </Menubar.Portal>
                      </Menubar.Menu>

                      <Menubar.Menu>
                        <Menubar.Trigger>视图</Menubar.Trigger>
                        <Menubar.Portal>
                          <Menubar.Positioner>
                            <Menubar.Popup>
                              <Menubar.Item onSelect={() => message.success('放大')}>放大</Menubar.Item>
                              <Menubar.Item onSelect={() => message.success('缩小')}>缩小</Menubar.Item>
                              <Menubar.Item onSelect={() => message.success('重置缩放')}>
                                重置缩放
                              </Menubar.Item>
                            </Menubar.Popup>
                          </Menubar.Positioner>
                        </Menubar.Portal>
                      </Menubar.Menu>

                      <Menubar.Menu disabled>
                        <Menubar.Trigger>帮助（禁用）</Menubar.Trigger>
                        <Menubar.Portal>
                          <Menubar.Positioner>
                            <Menubar.Popup>
                              <Menubar.Item>关于</Menubar.Item>
                            </Menubar.Popup>
                          </Menubar.Positioner>
                        </Menubar.Portal>
                      </Menubar.Menu>
                    </Menubar.List>
                  </Menubar.Root>
                </div>
              </DemoBlock>

              <DemoBlock
                title="NavigationMenu"
                desc="网站级导航；悬停展开面板，移出后短延迟内进入面板则保持打开，点击 Trigger 立即开/关。"
                block
              >
                <NavigationMenu.Root openDelay={80} closeDelay={180}>
                  <NavigationMenu.List>
                    <NavigationMenu.Item value="guide">
                      <NavigationMenu.Trigger>使用指南</NavigationMenu.Trigger>
                      <NavigationMenu.Portal>
                        <NavigationMenu.Positioner>
                          <NavigationMenu.Popup>
                            <div class={s.navPanel}>
                              <div class={s.navPanelTitle}>快速上手</div>
                              <div class={s.navPanelItem}>安装与初始化</div>
                              <div class={s.navPanelItem}>目录结构约定</div>
                              <div class={s.navPanelItem}>构建与部署</div>
                              <div class={s.navPanelFooter}>悬停各项查看详情</div>
                            </div>
                          </NavigationMenu.Popup>
                        </NavigationMenu.Positioner>
                      </NavigationMenu.Portal>
                    </NavigationMenu.Item>

                    <NavigationMenu.Item value="components">
                      <NavigationMenu.Trigger>组件</NavigationMenu.Trigger>
                      <NavigationMenu.Portal>
                        <NavigationMenu.Positioner>
                          <NavigationMenu.Popup>
                            <div class={s.navPanel}>
                              <div class={s.navPanelTitle}>基础组件</div>
                              <div class={s.navPanelItem}>Button / Input / Select</div>
                              <div class={s.navPanelItem}>Dialog / Drawer / Popover</div>
                              <div class={s.navPanelItem}>Table / Tree / Pagination</div>
                            </div>
                          </NavigationMenu.Popup>
                        </NavigationMenu.Positioner>
                      </NavigationMenu.Portal>
                    </NavigationMenu.Item>

                    <NavigationMenu.Item value="resource">
                      <NavigationMenu.Trigger>资源</NavigationMenu.Trigger>
                      <NavigationMenu.Portal>
                        <NavigationMenu.Positioner>
                          <NavigationMenu.Popup>
                            <div class={s.navPanel}>
                              <div class={s.navPanelTitle}>外部资源</div>
                              <div class={s.navPanelItem}>Base UI 文档</div>
                              <div class={s.navPanelItem}>shadcn/ui 令牌参考</div>
                              <div class={s.navPanelItem}>Floating UI 定位文档</div>
                            </div>
                          </NavigationMenu.Popup>
                        </NavigationMenu.Positioner>
                      </NavigationMenu.Portal>
                    </NavigationMenu.Item>
                  </NavigationMenu.List>
                </NavigationMenu.Root>
              </DemoBlock>

              <DemoBlock
                title="PreviewCard"
                desc="链接悬浮预览卡；Trigger 就是链接本身，closeDelay 内移入卡片不关闭（宽限区），Esc / 点击外部立即关闭。"
                block
              >
                <div class={u.flexRow}>
                  <PreviewCard.Root delay={120} closeDelay={240}>
                    <PreviewCard.Trigger {...{ href: 'https://vuejs.org', target: '_blank', rel: 'noreferrer' }}>
                      Vue 官网
                    </PreviewCard.Trigger>
                    <PreviewCard.Portal>
                      <PreviewCard.Positioner>
                        <PreviewCard.Popup>
                          <div class={s.previewCard}>
                            <div class={s.previewCardTitle}>Vue.js</div>
                            <div class={s.previewCardDesc}>
                              渐进式 JavaScript 框架，本模板的运行时基础，配合 TSX 渲染函数使用。
                            </div>
                            <div class={s.previewCardSite}>vuejs.org</div>
                          </div>
                        </PreviewCard.Popup>
                      </PreviewCard.Positioner>
                    </PreviewCard.Portal>
                  </PreviewCard.Root>

                  <PreviewCard.Root delay={120} closeDelay={240}>
                    <PreviewCard.Trigger {...{ href: 'https://base-ui.com', target: '_blank', rel: 'noreferrer' }}>
                      Base UI 文档
                    </PreviewCard.Trigger>
                    <PreviewCard.Portal>
                      <PreviewCard.Positioner>
                        <PreviewCard.Popup>
                          <div class={s.previewCard}>
                            <div class={s.previewCardTitle}>Base UI</div>
                            <div class={s.previewCardDesc}>
                              本转译层组件契约的蓝本；这里的 part 结构、键盘模型与 data-* 状态约定均与其对齐。
                            </div>
                            <div class={s.previewCardSite}>base-ui.com</div>
                          </div>
                        </PreviewCard.Popup>
                      </PreviewCard.Positioner>
                    </PreviewCard.Portal>
                  </PreviewCard.Root>
                </div>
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
