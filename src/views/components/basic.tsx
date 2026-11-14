import { defineComponent, h, ref } from 'vue'
import {
  Button,
  ButtonGroup,
  CollapseTransition,
  Divider,
  ScrollArea,
  Space,
  Text,
} from '@/ui'
import { Pencil, Plus, Search, Star, Trash } from '@lucide/vue'

import PageContainer from '@/components/PageContainer'
import DemoBlock from '@/components/DemoBlock'
import * as u from '@/styles/utility'
import s from './basic.module.scss'

export default defineComponent({
  name: 'ComponentsBasicPage',
  setup() {
    const collapseOpen = ref(true)

    return () => (
      <PageContainer
        title="基础组件"
        subtitle="按钮、图标、排版、布局容器等基础件在 TSX 中的调用方式。布尔属性可直接写裸属性（等价于 ={true}）。"
      >
        {{
          default: () => (
            <div class={u.stackCol}>
              <DemoBlock
                title="Button"
                desc="variant 控制形态，tone 控制语义色，size 控制尺寸。"
              >
                <Button>默认</Button>
                <Button variant="solid" tone="primary">
                  主要
                </Button>
                <Button variant="solid" tone="success">
                  成功
                </Button>
                <Button variant="solid" tone="warning">
                  警告
                </Button>
                <Button variant="solid" tone="danger">
                  危险
                </Button>
                <Button variant="solid" tone="info">
                  信息
                </Button>
                <Button variant="outline">朴素</Button>
                <Button shape="round">圆角</Button>
                <Button loading>加载中</Button>
                <Button disabled>禁用</Button>
                <Button variant="link" tone="primary">
                  链接按钮
                </Button>
                <Button variant="text">文字按钮</Button>
                <Button variant="solid" tone="primary" size="lg">
                  大号
                </Button>
                <Button variant="solid" tone="primary" size="sm">
                  小号
                </Button>
              </DemoBlock>

              <DemoBlock title="ButtonGroup" desc="把一组按钮合并为整体，去掉相邻圆角。">
                <ButtonGroup>
                  <Button variant="solid" tone="primary">
                    上一页
                  </Button>
                  <Button variant="solid" tone="primary">
                    下一页
                  </Button>
                </ButtonGroup>
                <ButtonGroup>
                  <Button variant="outline">左</Button>
                  <Button variant="outline">中</Button>
                  <Button variant="outline">右</Button>
                </ButtonGroup>
              </DemoBlock>

              <DemoBlock
                title="图标"
                desc="图标来自 @lucide/vue，通过 size / color 调整，也可用 class 走设计令牌。"
              >
                <Search size={16} />
                <Pencil size={24} />
                <Star size={24} color="#1677ff" />
                <Trash size={24} class={u.textError} />
              </DemoBlock>

              <DemoBlock
                title="图标 · 动态渲染"
                desc="图标变量统一用 h(icon, props) 渲染，避免在 JSX 里直接写 <Icon /> 带来的类型问题。"
              >
                {[Plus, Search, Star].map((icon, index) =>
                  h(icon, { key: index, size: 22, class: u.textPrimary }),
                )}
              </DemoBlock>

              <DemoBlock title="链接" desc="用 Text 的 as 属性渲染为超链接，可叠加语义色。">
                <Text
                  as="a"
                  {...{ href: 'https://lucide.dev', target: '_blank' }}
                  class={s.link}
                >
                  默认链接
                </Text>
                <Text as="a" class={`${s.link} ${u.textPrimary}`}>
                  主要链接
                </Text>
                <Text as="a" type="success" class={s.link}>
                  成功链接
                </Text>
                <Text as="a" type="warning" class={s.link}>
                  警告链接
                </Text>
                <Text as="a" type="danger" class={s.link}>
                  危险链接
                </Text>
                <Text as="a" type="disabled" class={s.link}>
                  禁用链接
                </Text>
                <Text as="a" class={s.link}>
                  <Pencil size={14} class={s.linkIcon} />
                  带图标
                </Text>
              </DemoBlock>

              <DemoBlock
                title="Text"
                desc="带语义色与字号的文本，type / size 控制视觉，ellipsis 控制单行省略。"
              >
                <Text>默认文本</Text>
                <Text class={u.textPrimary}>主要</Text>
                <Text type="success">成功</Text>
                <Text type="warning">警告</Text>
                <Text type="danger">危险</Text>
                <Text type="secondary">信息</Text>
                <Text size="lg">大号</Text>
                <Text size="sm">小号</Text>
                <Text as="strong" class={u.fontSemibold}>
                  加粗
                </Text>
                <Text ellipsis={{ tooltip: true }} style={{ width: '150px' }}>
                  这段超长文本会被截断并显示省略号
                </Text>
              </DemoBlock>

              <DemoBlock
                title="栅格布局"
                desc="用 CSS Grid 实现的 24 栅格，gutter 由 gap 控制。"
                block
              >
                <div class={s.gridRow}>
                  <div class={s.col24}>
                    <div class={s.cellDemo}>span=24</div>
                  </div>
                </div>
                <div class={`${s.gridRow} ${u.mt3}`}>
                  <div class={s.col12}>
                    <div class={s.cellDemo}>span=12</div>
                  </div>
                  <div class={s.col12}>
                    <div class={s.cellDemo}>span=12</div>
                  </div>
                </div>
                <div class={`${s.gridRow} ${u.mt3}`}>
                  <div class={s.col6}>
                    <div class={s.cellDemo}>6</div>
                  </div>
                  <div class={s.col6}>
                    <div class={s.cellDemo}>6</div>
                  </div>
                  <div class={s.col6}>
                    <div class={s.cellDemo}>6</div>
                  </div>
                  <div class={s.col6}>
                    <div class={s.cellDemo}>6</div>
                  </div>
                </div>
              </DemoBlock>

              <DemoBlock
                title="布局容器"
                desc="Header / Aside / Main / Footer 的上中下 + 左右布局，用原生 div + SCSS 实现。"
                block
              >
                <div class={s.containerBox}>
                  <div class={s.containerHeader}>Header</div>
                  <div class={s.containerMiddle}>
                    <div class={s.containerAside}>Aside</div>
                    <div class={s.containerMain}>Main</div>
                  </div>
                  <div class={s.containerFooter}>Footer</div>
                </div>
              </DemoBlock>

              <DemoBlock title="Space" desc="统一控制子元素间距，支持水平 / 垂直与自动换行。">
                <Space size={16} wrap>
                  <Button variant="outline">按钮 A</Button>
                  <Button variant="outline">按钮 B</Button>
                  <Button variant="outline">按钮 C</Button>
                </Space>
                <Space direction="vertical" size={8} align="start">
                  <div class={s.cellDemo40}>垂直 1</div>
                  <div class={s.cellDemo40}>垂直 2</div>
                </Space>
              </DemoBlock>

              <DemoBlock title="Divider" desc="水平 / 垂直分割线，水平模式可带文字内容。" block>
                <div class={s.dividerRow}>
                  <span>左侧</span>
                  <Divider orientation="vertical" />
                  <span>中间</span>
                  <Divider orientation="vertical" />
                  <span>右侧</span>
                </div>
                <Divider class={u.importantMy5} position="left">
                  分组标题
                </Divider>
                <Divider class={u.importantMy5}>居中标题</Divider>
              </DemoBlock>

              <DemoBlock
                title="Splitter"
                desc="可拖动分栏的简化实现：左侧面板用 CSS resize 调整宽度。"
                block
              >
                <div class={s.splitterBox}>
                  <div class={s.splitterPanelA}>面板 A</div>
                  <div class={s.splitterPanelB}>面板 B</div>
                </div>
              </DemoBlock>

              <DemoBlock
                title="ScrollArea"
                desc="自定义滚动条容器；用 CSS 高度限定可视区域。"
                block
              >
                <ScrollArea class={`${u.wFull} ${u.maxW3xl} ${s.scrollBox}`}>
                  <div class={s.scrollList}>
                    {Array.from({ length: 16 }, (_, index) => (
                      <div key={index} class={s.scrollItem}>
                        列表项 {index + 1}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </DemoBlock>

              <DemoBlock
                title="Affix"
                desc="把元素固定在滚动容器顶部，用 CSS position: sticky 实现。"
                block
              >
                <div class={s.affixContainer}>
                  <div class={s.affixBar}>固定在容器顶部（position: sticky）</div>
                  <div class={s.affixList}>
                    {Array.from({ length: 12 }, (_, index) => (
                      <div key={index} class={s.affixListItem}>
                        滚动内容 {index + 1}
                      </div>
                    ))}
                  </div>
                </div>
              </DemoBlock>

              <DemoBlock
                title="CollapseTransition"
                desc="折叠过渡容器：基于 height 做展开 / 收起动画，直接包裹需要过渡的元素，常用于手风琴、可折叠面板。"
                block
              >
                <div class={s.collapseWrap}>
                  <Button onClick={() => (collapseOpen.value = !collapseOpen.value)}>
                    {collapseOpen.value ? '收起' : '展开'}
                  </Button>
                  <CollapseTransition show={collapseOpen.value}>
                    <div class={s.collapsePanel}>
                      这段内容由 CollapseTransition 包裹 —— 展开与收起都带有平滑的 height
                      过渡动画，无需手写 transition CSS。
                    </div>
                  </CollapseTransition>
                </div>
              </DemoBlock>
            </div>
          ),
        }}
      </PageContainer>
    )
  },
})
