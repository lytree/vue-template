/**
 * 平台方案与组件演示页（/components/platform）冒烟测试
 */
import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import PlatformDemo from '@/views/components/platform'
import { getPlatform, setPlatform } from '@/styles/useTheme'

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  setPlatform('none')
  document.body.innerHTML = ''
})

describe('平台方案与组件演示页', () => {
  it('渲染四个平台按钮与默认方案按钮，点击后切换全局预设', async () => {
    setPlatform('none')
    wrapper = mount(PlatformDemo, {
      attachTo: document.body,
      global: {
        stubs: {
          // PageContainer 仅做标题排版，替换为插槽容器避免布局/路由依赖
          PageContainer: defineComponent({
            setup(_, { slots }) {
              return () => h('div', [slots.title?.(), slots.default?.()])
            },
          }),
        },
      },
    })
    await flushPromises()

    const buttons = wrapper.findAll('button')
    const antdBtn = buttons.find((b) => b.text() === '后端 SaaS · AntD + 苹果令牌')
    expect(antdBtn).toBeTruthy()

    await antdBtn!.trigger('click')
    expect(getPlatform()).toBe('antd-saas')
    expect(document.documentElement.classList.contains('platform-antd-saas')).toBe(true)
    expect(document.documentElement.getAttribute('data-platform')).toBe('antd-saas')

    const resetBtn = buttons.find((b) => b.text() === '默认方案')
    await resetBtn!.trigger('click')
    expect(getPlatform()).toBe('none')
    expect(document.documentElement.classList.contains('platform-antd-saas')).toBe(false)
  })
})
