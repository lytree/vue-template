/**
 * 端与平台样式方案测试：
 *  - 平台预设与 ThemeName、darkMode 正交（互不干扰）
 *  - setPlatform 同步 class、data-platform 属性与响应式状态
 *  - AntD v5 主题映射：组件度量用 AntD 规范，样式令牌用雾白/黑底淡紫苹果令牌
 */
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import {
  darkMode,
  getPlatform,
  platformClasses,
  platformOptions,
  setPlatform,
  setThemeSync,
  usePlatform,
  useTheme,
} from '@/styles/useTheme'
import {
  antdAppleDarkOverrides,
  antdAppleTheme,
  antdComponentMetrics,
  getAntdAppleTheme,
} from '@/styles/antdAppleTheme'

afterEach(() => {
  setPlatform('none')
  darkMode.value = false
  document.documentElement.className = ''
})

describe('setPlatform / getPlatform / usePlatform', () => {
  it('platformOptions 覆盖 none + 四个端方案', () => {
    expect(platformOptions.map((o) => o.name)).toEqual([
      'none',
      'apple-android',
      'apple-c',
      'apple-web',
      'apple-saas',
    ])
  })

  it('写入对应的 platform class 与 data-platform 属性', () => {
    const root = document.documentElement
    setPlatform('apple-android')
    expect(root.classList.contains('platform-apple-android')).toBe(true)
    expect(root.getAttribute('data-platform')).toBe('apple-android')
    expect(getPlatform()).toBe('apple-android')
  })

  it('切换平台时互斥清理旧 class', () => {
    const root = document.documentElement
    setPlatform('apple-c')
    setPlatform('antd-saas')
    for (const [key, cls] of Object.entries(platformClasses)) {
      expect(root.classList.contains(cls)).toBe(key === 'antd-saas')
    }
    expect(root.getAttribute('data-platform')).toBe('antd-saas')
  })

  it('设为 none 时移除全部平台 class 与属性', () => {
    const root = document.documentElement
    setPlatform('apple-web')
    setPlatform('none')
    for (const cls of Object.values(platformClasses)) {
      expect(root.classList.contains(cls)).toBe(false)
    }
    expect(root.hasAttribute('data-platform')).toBe(false)
    expect(getPlatform()).toBe('none')
  })

  it('不影响当前暗色状态与基础主题 class（正交组合）', () => {
    setThemeSync('mist')
    darkMode.value = true
    setPlatform('apple-c')
    const root = document.documentElement
    expect(root.classList.contains('theme-mist')).toBe(true)
    expect(root.classList.contains('dark')).toBe(true)
    expect(darkMode.value).toBe(true)

    // toggleTheme 在 apple 主题下同样只切明暗，不退出调色板
    setThemeSync('apple')
    return useTheme()
      .toggleTheme({ animate: false })
      .then(() => {
        expect(useTheme().themeName.value).toBe('apple')
      })
  })

  it('支持挂载到指定子树容器而不污染 <html>', () => {
    const box = document.createElement('div')
    setPlatform('antd-saas', box)
    expect(box.classList.contains('platform-antd-saas')).toBe(true)
    expect(box.getAttribute('data-platform')).toBe('antd-saas')
    expect(document.documentElement.classList.contains('platform-antd-saas')).toBe(false)
  })

  it('useTheme / usePlatform 的 platform 为响应式 computed，并同步标签文本', async () => {
    const { platform, setPlatform: applyViaHook } = usePlatform()
    useTheme().setPlatform('apple-web')
    await nextTick()
    expect(platform.value).toBe('apple-web')
    applyViaHook('apple-android')
    await nextTick()
    expect(platform.value).toBe('apple-android')
  })
})

describe('antdAppleTheme（AntD 组件规范 + 苹果雾白/黑底淡紫样式令牌）', () => {
  it('保留 AntD 控件尺寸与 4px 间距网格，不套用移动端 44px', () => {
    expect(antdAppleTheme.token.controlHeight).toBe(32)
    expect(antdAppleTheme.token.controlHeightSM).toBe(24)
    expect(antdAppleTheme.token.controlHeightLG).toBe(40)
    expect(antdAppleTheme.token.fontSize).toBe(14)
    expect(antdAppleTheme.token.margin).toBe(16)
    expect(antdComponentMetrics.paddingLG).toBe(24)
  })

  it('浅色样式令牌：雾白画布 #F6F5F8 + 雾紫主色 #7664A0', () => {
    expect(antdAppleTheme.token.colorBgLayout).toBe('#f6f5f8')
    expect(antdAppleTheme.token.colorPrimary).toBe('#7664a0')
    expect(antdAppleTheme.token.colorLink).toBe('#5b4a83')
    expect(antdAppleTheme.token.borderRadius).toBe(8)
    expect(antdAppleTheme.components.Table.headerBg).toBe('#f6f5f8')
  })

  it('深色覆盖：黑色暗底 #121212 + 淡紫强调色 #C0B2E5 且主按钮文字为深字', () => {
    expect(antdAppleDarkOverrides.token.colorBgLayout).toBe('#121212')
    expect(antdAppleDarkOverrides.token.colorBgContainer).toBe('#212121')
    expect(antdAppleDarkOverrides.token.colorPrimary).toBe('#c0b2e5')
    expect(antdAppleDarkOverrides.token.colorLink).toBe('#d0c4ed')
    expect(antdAppleDarkOverrides.components.Button.primaryColor).toBe('#23212b')
  })

  it('getAntdAppleTheme 正确合并浅色与深色 components（未覆盖项保留）', () => {
    const light = getAntdAppleTheme(false)
    expect(light.token.colorPrimary).toBe('#7664a0')
    const dark = getAntdAppleTheme(true)
    expect(dark.token.colorBgLayout).toBe('#121212')
    expect(dark.components).toHaveProperty(['Button', 'primaryColor'], '#23212b')
    expect(dark.components.Button.controlHeight).toBe(32)
    expect(dark.components.Input.controlHeight).toBe(32)
  })
})

describe('Apple HIG canon', () => {
  it('uses apple-saas for all new desktop consumers while legacy remains explicit', () => {
    setThemeSync('apple')
    setPlatform('apple-saas')
    expect(platformOptions.map(o=>o.name)).toContain('apple-saas')
    expect(platformOptions.map(o=>o.name)).not.toContain('antd-saas')
    expect(document.documentElement.classList.contains('platform-apple-saas')).toBe(true)
    expect(document.documentElement.classList.contains('theme-apple')).toBe(true)
    darkMode.value = true
    expect(document.documentElement.classList.contains('theme-apple')).toBe(true)
    setPlatform('apple-android')
    expect(document.documentElement.classList.contains('platform-apple-saas')).toBe(false)
    expect(darkMode.value).toBe(true)
  })
})