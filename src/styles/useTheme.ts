/**
 * 主题切换的运行时 helper —— SCSS Modules 版
 *
 * 与 vanilla-extract 版本差异：
 *   • 没有「vanilla-extract 编译生成的 hash className」（如 themes.dark / themeTransitioning）
 *   • 整页动画的 className（themeFadePulse / themeSwitchBlur / ...）改由
 *     src/styles/animations.scss 提供（全局普通 CSS，keyframe + 简单 className）
 *   • 业务 TSX 只通过 `class="themeFadePulse"` / `class="themeSwitchBlur"` 使用
 *
 * 用法：
 *   import { setTheme, useTheme, themeOptions } from '@/styles/useTheme'
 *   const { theme, setTheme } = useTheme()
 *   <section class={theme}>当前主题子树</section>
 */
import { computed, ref, watch } from 'vue'
import { useDark } from '@vueuse/core'

export type ThemeName = 'light' | 'dark' | 'brand' | 'accent' | 'mist' | 'apple'

/** 端与平台样式方案预设（与 ThemeName、darkMode 正交，作用于 <html> 或任意子树） */
export type PlatformPreset = 'none' | 'apple-android' | 'apple-c' | 'apple-web' | 'apple-saas' | 'antd-saas'
export type ThemeAnimationName =
  | 'fade'
  | 'blur'
  | 'scale'
  | 'slide'
  | 'expand'
  | 'flash'
  | 'shimmer'
  | 'matrix'

/**
 * 主题 className（vanilla-extract 版的 `themes` 对象 → 改用常量字符串）。
 * 业务 TSX 通过 `<section class={theme}>` 即可拿到当前主题子树作用域。
 * ⚠️ 与 vanilla-extract 不同：这些不是 hash 编译产物，需要业务类名配合
 * （实际 CSS 在 src/styles/themes.scss 提供）。
 */
export const themes: Record<ThemeName, string> = {
  light: 'theme-light',
  dark: 'theme-dark',
  brand: 'theme-brand',
  accent: 'theme-accent',
  mist: 'theme-mist',
  apple: 'theme-apple',
}

/** 平台预设 className —— 实际样式在 src/styles/platforms.scss */
export const platformClasses: Record<Exclude<PlatformPreset, 'none'>, string> = {
  'apple-android': 'platform-apple-android',
  'apple-c': 'platform-apple-c',
  'apple-web': 'platform-apple-web',
  'apple-saas': 'platform-apple-saas',
  'antd-saas': 'platform-antd-saas',
}

/** 平台方案选项 —— 供业务层遍历生成切换入口 */
export const platformOptions: ReadonlyArray<{
  name: PlatformPreset
  label: string
  description: string
}> = [
  { name: 'none', label: '默认方案', description: '不叠加平台预设，使用当前 ThemeName 样式' },
  {
    name: 'apple-android',
    label: '安卓端 · Apple',
    description: 'Apple HIG 移动方案（Android 48dp 触控、17sp 正文、分组列表与底部导航）',
  },
  {
    name: 'apple-c',
    label: 'C 端 · Apple',
    description: '完整苹果 C 端方案（44px 控件、980px 阅读容器、18px 圆角）',
  },
  {
    name: 'apple-web',
    label: '官网 · Apple',
    description: '完整苹果官网方案（44px 毛玻璃导航、大标题紧字距、1024/1440 栅格、胶囊 CTA）',
  },
  {
    name: 'apple-saas',
    label: '后端 SaaS · Apple',
    description: 'macOS HIG 紧凑工作台（28/32/40px 控件、48px 工具栏、36px 列表）',
  },
]

/** 8 套整页动画 className —— 实际 keyframe 在 src/styles/animations.scss */
export const themeAnimations: Record<ThemeAnimationName, string> = {
  fade: 'theme-fade-pulse',
  blur: 'theme-switch-blur',
  scale: 'theme-switch-scale',
  slide: 'theme-switch-slide',
  expand: 'theme-switch-expand',
  flash: 'theme-flash',
  shimmer: 'theme-shimmer',
  matrix: 'theme-color-matrix',
}

/** 主题过渡启用标记（setTheme 调用瞬间挂在 <html> 上） */
export const themeTransitioning = 'theme-transitioning'

/** 整页闪烁（triggerThemeFlash 调用瞬间挂在 body 上） */
export const themeFlash = 'theme-flash'

/** 主题选项列表 —— 业务层遍历得到所有可选主题 */
export const themeOptions: ReadonlyArray<{
  name: ThemeName
  label: string
  description: string
}> = [
  { name: 'light', label: '亮色', description: '默认亮色调色板，适合日常使用' },
  { name: 'dark', label: '暗色', description: '暗色调色板，适合夜间或低光环境' },
  { name: 'brand', label: '品牌', description: '渐变紫色，适合营销页面' },
  { name: 'accent', label: '强调', description: '紫红色，适合演示或内嵌卡片' },
  { name: 'mist', label: 'MIST 雾白紫', description: 'Fenbi × MIST 2.0 调色板，支持浅/深/跟随系统与 consumer/saas 密度' },
  { name: 'apple', label: 'Apple 标准', description: 'Apple HIG 中性色表面与可读系统蓝示例，支持深浅主题' },
]

const currentTheme = ref<ThemeName>('light')
const currentPlatform = ref<PlatformPreset>('none')
const THEME_TRANSITION_MS = 350

/**
 * 全局唯一的暗色真源（VueUse useDark）。
 *
 * • storageKey 沿用原 app store 的 key（存 'dark' / 'light' 字符串，
 *   格式一致，旧用户的持久化偏好无缝迁移）；
 * • useDark 在模块加载时就读取存储并把 `.dark` 类挂到 <html>，
 *   替代了原 app store 的 immediate watch；
 * • brand / accent 是子树主题，不含暗色语义：切到它们 = 强制亮色。
 */
export const darkMode = useDark({
  storageKey: 'vue-antd-template:theme',
  valueDark: 'dark',
  valueLight: '',
})

/** `.dark` 类与 vxe-table 的 data-vxe-ui-theme 标记都跟随 darkMode 同步。
 * useDark 自己的 watch 是异步 flush 的，这里用 sync flush 保证 setThemeSync
 * 返回时 DOM 已经是最新状态（旧实现是手动 classList，行为保持同步语义）。 */
watch(
  darkMode,
  (dark) => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.classList.toggle('dark', dark)
    if (dark) root.setAttribute('data-vxe-ui-theme', 'dark')
    else root.removeAttribute('data-vxe-ui-theme')
  },
  { flush: 'sync', immediate: true },
)

export interface SetThemeOptions {
  animate?: boolean
  duration?: number
  easing?: string
  viewTransition?: boolean
  animation?: ThemeAnimationName | false
  bodyClass?: string
  originX?: number
  originY?: number
}

export function setTheme(name: ThemeName, opts: SetThemeOptions = {}): Promise<ThemeName> {
  const {
    animate = true,
    duration = THEME_TRANSITION_MS,
    easing = 'cubic-bezier(0.4, 0, 0.2, 1)',
    viewTransition = false,
    animation = 'fade',
    bodyClass,
    originX,
    originY,
  } = opts
  currentTheme.value = name
  if (typeof document === 'undefined') return Promise.resolve(name)

  const root = document.documentElement
  const body = document.body

  const apply = () => {
    if (animate) {
      if (duration !== THEME_TRANSITION_MS || easing !== 'cubic-bezier(0.4, 0, 0.2, 1)') {
        root.style.setProperty('--theme-transition-duration', `${duration}ms`)
        root.style.setProperty('--theme-transition-easing', easing)
      }
      root.classList.add(themeTransitioning)

      if (body) {
        const animClass = bodyClass ?? (animation && themeAnimations[animation])
        if (animClass) {
          body.classList.add(animClass)
          const maxAnimMs = Math.max(duration, getAnimMaxDuration(animation))
          window.setTimeout(() => body.classList.remove(animClass), maxAnimMs + 50)
        }

        if (originX !== undefined && originY !== undefined) {
          root.style.setProperty('--theme-ripple-x', `${originX}px`)
          root.style.setProperty('--theme-ripple-y', `${originY}px`)
        }
      }

      window.setTimeout(() => {
        root.classList.remove(themeTransitioning)
        root.style.removeProperty('--theme-transition-duration')
        root.style.removeProperty('--theme-transition-easing')
        if (originX !== undefined) root.style.removeProperty('--theme-ripple-x')
        if (originY !== undefined) root.style.removeProperty('--theme-ripple-y')
        resolveThemeTransition(name)
      }, duration + 50)
    } else {
      root.classList.remove(themeTransitioning)
      resolveThemeTransition(name)
    }

    applyThemeClass(root, name)
  }

  return new Promise<ThemeName>((resolve) => {
    pendingResolve = resolve

    if (
      viewTransition &&
      typeof (document as { startViewTransition?: unknown }).startViewTransition === 'function'
    ) {
      ;(document as Document & {
        startViewTransition?: (cb: () => void) => unknown
      }).startViewTransition?.(apply)
      return
    }

    apply()
  })
}

export function setThemeSync(name: ThemeName): void {
  currentTheme.value = name
  if (typeof document === 'undefined') return
  applyThemeClass(document.documentElement, name)
}

let pendingResolve: ((value: ThemeName) => void) | null = null
function resolveThemeTransition(name: ThemeName): void {
  if (pendingResolve) {
    pendingResolve(name)
    pendingResolve = null
  }
}

function getAnimMaxDuration(name: ThemeAnimationName | false): number {
  if (!name) return 0
  const map: Record<ThemeAnimationName, number> = {
    fade: 200,
    blur: 400,
    scale: 350,
    slide: 400,
    expand: 600,
    flash: 200,
    shimmer: 700,
    matrix: 500,
  }
  return map[name]
}

function applyThemeClass(root: HTMLElement, name: ThemeName): void {
  root.classList.remove(...Object.values(themes))
  if (name !== 'light') root.classList.add(themes[name])
  // Light/dark are the Apple standard palette in the template; keep named brand palettes opt-in.
  if (name === 'light' || name === 'dark') root.classList.add(themes.apple)
  // 暗色态交给 useDark 统一管理：写 ref 后类与 data-vxe-ui-theme 属性
  // 由其内部 watch 自动落到 <html>。
  // brand / accent 不含暗色语义 → 强制亮色；
  // mist 自带浅/深两套令牌 → 保留当前 darkMode，由顶栏日月按钮或跟随系统决定。
  if (name === 'light' || name === 'dark') darkMode.value = name === 'dark'
  else if (name === 'brand' || name === 'accent') darkMode.value = false
  // mist / apple 自带浅（雾白）与深（黑底淡紫）两套令牌，保留当前 darkMode
  // 显式对齐 DOM（防止外部清空 className 而 ref 未变时 watch 不触发）
  root.classList.toggle('dark', darkMode.value)
}

export function triggerThemeFlash(durationMs = 200): void {
  if (typeof document === 'undefined') return
  const body = document.body
  if (!body) return
  body.classList.add(themeFlash)
  window.setTimeout(() => body.classList.remove(themeFlash), durationMs)
}

export function beginThemeTransition(opts: { duration?: number } = {}): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const { duration = THEME_TRANSITION_MS } = opts
  root.style.setProperty('--theme-transition-duration', `${duration}ms`)
  root.classList.add(themeTransitioning)
  window.setTimeout(() => {
    root.classList.remove(themeTransitioning)
    root.style.removeProperty('--theme-transition-duration')
  }, duration + 50)
}

export function getTheme(): ThemeName {
  return currentTheme.value
}

/**
 * 设置端/平台样式方案（默认作用于 <html>，也可传入子树根元素实现局部隔离）。
 * 只切换 .platform-* 类、data-platform 属性与响应式 currentPlatform，
 * 不修改 darkMode（明暗由平台预设自带令牌响应 `.dark`）。
 */
export function setPlatform(preset: PlatformPreset, target?: HTMLElement | null): void {
  currentPlatform.value = preset
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el) return
  el.classList.remove(...Object.values(platformClasses))
  if (preset === 'none') {
    el.removeAttribute('data-platform')
  } else {
    el.classList.add(platformClasses[preset])
    el.setAttribute('data-platform', preset)
  }
}

export function getPlatform(): PlatformPreset {
  return currentPlatform.value
}

export function usePlatform(target?: HTMLElement | null) {
  const platform = computed(() => currentPlatform.value)
  return {
    platform,
    setPlatform: (preset: PlatformPreset) => setPlatform(preset, target),
  }
}

export function useTheme() {
  const themeName = computed(() => currentTheme.value)
  const theme = computed(() => themes[currentTheme.value])
  const isDark = computed(() => darkMode.value)
  const platform = computed(() => currentPlatform.value)
  const isTransitioning = ref(false)
  return {
    themeName,
    theme,
    isDark,
    platform,
    isTransitioning: computed(() => isTransitioning.value),
    setPlatform,
    setTheme: async (name: ThemeName, opts?: SetThemeOptions) => {
      isTransitioning.value = true
      try {
        return await setTheme(name, opts)
      } finally {
        isTransitioning.value = false
      }
    },
    toggleTheme: async (opts?: SetThemeOptions) => {
      isTransitioning.value = true
      try {
        // mist / apple 自带明暗两套令牌：切明暗只翻 darkMode，保留调色板
        if (currentTheme.value === 'mist' || currentTheme.value === 'apple') {
          darkMode.value = !darkMode.value
          applyThemeClass(document.documentElement, currentTheme.value)
          return currentTheme.value
        }
        return await setTheme(isDark.value ? 'light' : 'dark', opts)
      } finally {
        isTransitioning.value = false
      }
    },
  }
}

export function initTheme(initial: ThemeName = 'light'): void {
  setTheme(initial)
}
