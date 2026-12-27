/**
 * 主题切换动画演示页 —— 对应 README §4.2 完整动画示例
 *
 * 该页面作为组件示例（components 分组）下的「主题动画」子页面：
 * /components/theme
 *
 * 演示要点：
 *   1. setTheme 的 8 种动画预设（fade / blur / scale / slide / expand / flash / shimmer / matrix）
 *   2. Material You 圆形扩散（带 originX/Y）
 *   3. Sun/Moon 切换按钮（themeIconRotate 旋转动画）
 *   4. beginThemeTransition（不切主题只触发过渡）
 *   5. 浏览器原生 view-transition（Chrome 111+）
 *   6. 立即切换（animate: false）
 *
 * 样式采用项目的兼容垫片 `u.xxx` —— 14 个业务文件都用这个形式，
 * 演示页保持一致性。
 */
import { computed, defineComponent } from 'vue'
import { Moon, Sun } from '@lucide/vue'
import { Button, Space, Tag } from '@/ui'
import PageContainer from '@/components/PageContainer'
import {
  useTheme,
  beginThemeTransition,
  setTheme as setThemeImpl,
  platformOptions,
  type ThemeAnimationName,
} from '@/styles/useTheme'
import * as u from '@/styles/utility'
import { cx } from '@/styles/compose'
import type { ThemeName } from '@/styles/useTheme'

/** 8 套预设动画的清单（用于渲染网格按钮） */
const ANIMATIONS: ReadonlyArray<{
  name: ThemeAnimationName
  label: string
  description: string
  className: string
}> = [
  { name: 'fade', label: 'Fade', description: 'body 轻量淡入（默认）', className: '' },
  { name: 'blur', label: 'Blur', description: '整页模糊 → 清晰', className: u.themeSwitchBlur },
  { name: 'scale', label: 'Scale', description: '整页轻微缩放 + overshoot', className: u.themeSwitchScale },
  { name: 'slide', label: 'Slide', description: '整页从下滑入', className: u.themeSwitchSlide },
  { name: 'expand', label: 'Expand', description: 'Material You 圆形扩散', className: u.themeSwitchExpand },
  { name: 'flash', label: 'Flash', description: '全屏半透明闪烁', className: u.themeFlash },
  { name: 'shimmer', label: 'Shimmer', description: '整页金色光带扫过', className: u.themeShimmer },
  { name: 'matrix', label: 'ColorMatrix', description: 'hue-rotate 色调偏移', className: u.themeColorMatrix },
]

export default defineComponent({
  name: 'ThemeAnimationDemo',
  setup() {
    const { theme, themeName, isDark, isTransitioning, setTheme, toggleTheme, platform, setPlatform } = useTheme()

    /** 触发指定的整页动画（同时切换到 brand 主题） */
    async function triggerAnim(name: ThemeAnimationName) {
      await setTheme('brand', { animation: name })
    }

    /** Material You 圆形扩散 —— 用按钮点击位置 */
    async function triggerExpandFromButton(e: MouseEvent, next: ThemeName) {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
      await setTheme(next, {
        animation: 'expand',
        originX: rect.left + rect.width / 2,
        originY: rect.top + rect.height / 2,
      })
    }

    /** Sun/Moon 切换按钮（带图标旋转） */
    const showMoon = computed(() => isDark.value)

    return () => (
      <PageContainer
        title="主题切换动画演示"
        subtitle="setTheme 的 8 种动画预设 —— 与 README §4.2 一一对应"
      >
        {{
          default: () => (
            <>
              {/* 当前状态条 */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <div class={cx(u.flex, u.itemsCenter, u.justifyBetween)}>
                  <div class={cx(u.flex, u.itemsCenter, u.gap4)}>
                    <span class={u.fontSemibold}>当前主题：</span>
                    <Tag tone="primary" size="lg">
                      {themeName.value}
                    </Tag>
                    <Tag tone={isDark.value ? 'info' : 'warning'} size="lg">
                      {isDark.value ? '暗色模式' : '亮色模式'}
                    </Tag>
                    {isTransitioning.value && (
                      <Tag tone="success" size="lg">
                        切换中…
                      </Tag>
                    )}
                  </div>
                  <div class={cx(u.flex, u.itemsCenter, u.gap3)}>
                    <span class={cx(u.textSm, u.textTextTertiary)}>
                      主题 className:{' '}
                      <code class={u.fontMono}>
                        {theme.value.slice(0, 24)}…
                      </code>
                    </span>
                  </div>
                </div>
              </section>

              {/* 1. 默认切换 */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  1. 默认切换（fadePulse 200ms）
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  toggleTheme —— body 加 themeFadePulse，主题感知属性走 350ms 过渡。
                </p>
                <Space>
                  <Button
                    variant="solid"
                    tone="primary"
                    disabled={isTransitioning.value}
                    onClick={() => toggleTheme()}
                  >
                    切换（带默认 fadePulse 动画）
                  </Button>
                </Space>
              </section>

              {/* 2. Material You 圆形扩散（带点击位置） */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  2. Material You 圆形扩散（带点击位置）
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  animation: 'expand' + originX/Y —— 圆形从按钮中心扩散到 150% 覆盖整页（600ms）。
                </p>
                <Space>
                  <Button
                    variant="outline"
                    tone="primary"
                    disabled={isTransitioning.value}
                    onClick={(e: MouseEvent) => triggerExpandFromButton(e, 'dark')}
                  >
                    点击我切到暗色（圆形展开）
                  </Button>
                  <Button
                    variant="outline"
                    tone="warning"
                    disabled={isTransitioning.value}
                    onClick={(e: MouseEvent) => triggerExpandFromButton(e, 'light')}
                  >
                    点击我切到亮色（圆形展开）
                  </Button>
                </Space>
              </section>

              {/* 3. 模糊 / 缩放 / 滑动切换 */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  3. 模糊 / 缩放 / 滑动切换（无 originX）
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  切换到 brand / accent / light 主题时叠加不同的整页动画。
                </p>
                <Space wrap>
                  <Button
                    variant="outline"
                    tone="success"
                    disabled={isTransitioning.value}
                    onClick={() => setTheme('brand', { animation: 'blur' })}
                  >
                    brand + blur
                  </Button>
                  <Button
                    variant="outline"
                    tone="danger"
                    disabled={isTransitioning.value}
                    onClick={() => setTheme('accent', { animation: 'scale' })}
                  >
                    accent + scale
                  </Button>
                  <Button
                    variant="outline"
                    tone="primary"
                    disabled={isTransitioning.value}
                    onClick={() => setTheme('mist', { animation: 'fade' })}
                  >
                    MIST 雾白紫（浅/深随日月切换）
                  </Button>
                  <Button
                    variant="outline"
                    tone="primary"
                    disabled={isTransitioning.value}
                    onClick={() => setTheme('apple', { animation: 'fade' })}
                  >
                    Apple 雾白紫（浅雾白 / 深黑底淡紫）
                  </Button>
                  <Button
                    variant="outline"
                    disabled={isTransitioning.value}
                    onClick={() => setTheme('light', { animation: 'slide' })}
                  >
                    light + slide
                  </Button>
                </Space>
              </section>

              {/* 4. iOS 风 shimmer 高光（适合 brand/accent） */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  4. iOS 风 shimmer 高光（700ms）
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  整页一道白光扫过 —— 适合营销页面 / 品牌主题切换。
                </p>
                <Space>
                  <Button
                    variant="solid"
                    tone="primary"
                    disabled={isTransitioning.value}
                    onClick={() => setTheme('brand', { animation: 'shimmer' })}
                  >
                    切到 brand（iOS shimmer）
                  </Button>
                  <Button
                    variant="outline"
                    tone="warning"
                    disabled={isTransitioning.value}
                    onClick={() => setTheme('accent', { animation: 'shimmer' })}
                  >
                    切到 accent（iOS shimmer）
                  </Button>
                </Space>
              </section>

              {/* 5. Sun/Moon 切换按钮（图标转一圈） */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  5. Sun/Moon 切换按钮（图标旋转动画）
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  themeIconRotate 让图标在主题切换瞬间转一圈；themeIconAppear 用于双图标切换。
                </p>
                <Space size="lg" align="center">
                  <button
                    type="button"
                    class={cx(
                      u.flex,
                      u.itemsCenter,
                      u.justifyCenter,
                      u.gap2,
                      u.p3,
                      u.rounded,
                      u.borderPrimary,
                      u.themeIconRotate,
                    )}
                    disabled={isTransitioning.value}
                    onClick={() => toggleTheme()}
                  >
                    {showMoon.value ? (
                      <>
                        <Moon size={18} />
                        <span>暗色模式</span>
                      </>
                    ) : (
                      <>
                        <Sun size={18} />
                        <span>亮色模式</span>
                      </>
                    )}
                  </button>
                  <span class={cx(u.textSm, u.textTextTertiary)}>
                    点击切换时图标会 500ms 转一圈
                  </span>
                </Space>
              </section>

              {/* 6. 路由切换时触发主题过渡 */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  6. beginThemeTransition —— 不切主题，只触发过渡
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  适合路由切换 / 弹窗打开等场景：让所有主题感知属性统一走 200ms 平滑过渡。
                </p>
                <Space>
                  <Button
                    variant="outline"
                    disabled={isTransitioning.value}
                    onClick={() => beginThemeTransition({ duration: 200 })}
                  >
                    触发 200ms 主题过渡
                  </Button>
                  <Button
                    variant="outline"
                    tone="info"
                    disabled={isTransitioning.value}
                    onClick={() => beginThemeTransition({ duration: 500 })}
                  >
                    触发 500ms 主题过渡
                  </Button>
                </Space>
              </section>

              {/* 7. 浏览器原生 view-transition（Chrome 111+） */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  7. 浏览器原生 view-transition（Chrome 111+）
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  document.startViewTransition —— 浏览器原生整页快照淡入淡出。
                  <br />
                  <span class={u.textXs}>
                    需要在 main.tsx 给 &lt;html&gt; 加 view-transition-name: root。
                  </span>
                </p>
                <Space>
                  <Button
                    variant="solid"
                    tone="primary"
                    disabled={isTransitioning.value}
                    onClick={() => {
                      if (typeof (document as { startViewTransition?: unknown }).startViewTransition === 'function') {
                        ;(document as Document & { startViewTransition?: (cb: () => void) => unknown })
                          .startViewTransition?.(() => {
                            // 同步切主题（不让 startViewTransition 拍两次快照）
                            setThemeImpl('dark')
                          })
                      } else {
                        // 浏览器不支持时回退到普通 setTheme
                        setThemeImpl('dark')
                      }
                    }}
                  >
                    浏览器原生 view-transition
                  </Button>
                </Space>
              </section>

              {/* 8. 立即切换（关闭动画） */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  8. 立即切换（关闭动画）
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  animate: false —— 不挂 themeTransitioning，颜色瞬间切换。用于 SSR / 测试 / 用户偏好立即切换。
                </p>
                <Space>
                  <Button
                    variant="outline"
                    tone="danger"
                    onClick={() => {
                      setThemeImpl('dark')
                    }}
                  >
                    立即切到 dark（不动画）
                  </Button>
                  <Button
                    variant="outline"
                    tone="success"
                    onClick={() => {
                      setThemeImpl('light')
                    }}
                  >
                    立即切到 light（不动画）
                  </Button>
                </Space>
              </section>

              {/* 9. 全网格：8 种动画预设一览 */}
              <section class={cx(u.appCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  9. 8 种动画预设一览 —— 切到 brand 主题试每一个
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  每个按钮触发对应整页动画 + 切到 brand 主题。
                </p>
                <div class={cx(u.grid, u.gridCols4, u.gap4)}>
                  {ANIMATIONS.map((anim) => (
                    <button
                      key={anim.name}
                      type="button"
                      disabled={isTransitioning.value}
                      onClick={() => triggerAnim(anim.name)}
                      class={cx(
                        u.p4,
                        u.rounded,
                        u.borderPrimary,
                        u.cursorPointer,
                        u.transitionColors,
                        u.transitionColors,
                        u.bgPrimary85,
                        u.textWhite,
                        anim.className,
                      )}
                    >
                      <div class={u.fontBold}>{anim.label}</div>
                      <div class={cx(u.textSm, u.textWhite, u.mt1)}>{anim.description}</div>
                    </button>
                  ))}
                </div>
              </section>

              {/* 10. 主题感知组件演示 —— 验证 shadcn/ui 令牌过渡绑定 */}
              <section class={cx(u.themeCard, u.p5, u.mb3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  10. 主题感知组件 —— shadcn/ui 令牌也走过渡
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  <code class={u.fontMono}>themeCard</code> /{' '}
                  <code class={u.fontMono}>themePrimaryBtn</code> 引用 themeContract vars。
                  切换主题时背景 / 边框 / 文字颜色都跟着平滑过渡。
                </p>
                <div class={cx(u.flex, u.gap4, u.flexWrap)}>
                  <button type="button" class={u.themePrimaryBtn}>
                    themePrimaryBtn
                  </button>
                  <span
                    class={cx(
                      u.overlay({ tone: 'primary', size: 'sm', padding: 'sm' }),
                      u.textWhite,
                    )}
                  >
                    overlay: primary tone
                  </span>
                  <span
                    class={cx(
                      u.themeCard,
                      u.inlineFlex,
                      u.gap2,
                      u.itemsCenter,
                      u.textSm,
                    )}
                  >
                    <span>themeCard 内部：</span>
                    <span class={u.fontBold}>主题感知文字</span>
                  </span>
                </div>
              </section>

              {/* 平台样式方案：安卓 / C 端 / 官网完整 Apple；后端 SaaS 用 AntD 组件规范 + 苹果令牌 */}
              <section class={cx(u.appCard, u.p5, u.mt3)}>
                <h3 class={cx(u.fontSemibold, u.textBase, u.mb1)}>
                  平台样式方案切换（安卓端 / C 端 / 官网 / 后端 SaaS）
                </h3>
                <p class={cx(u.textSm, u.textTextTertiary, u.mb3)}>
                  完整方案见根目录 STYLE-SYSTEM.md。亮色为雾白（#F6F5F8），深色为黑色暗底（#121212）+ 淡紫强调色（#C0B2E5）。
                  平台预设直接改变下方按钮高度与圆角（后端 32px/8px vs 移动/C端 44px/16px）。局部隔离可在子树使用 class：{u.platformAppleC} / {u.platformAntdSaas}。
                </p>
                <Space wrap class={u.mb3}>
                  {platformOptions.map((opt) => (
                    <Button
                      key={opt.name}
                      variant={platform.value === opt.name ? 'solid' : 'outline'}
                      tone={platform.value === opt.name ? 'primary' : 'neutral'}
                      onClick={() => setPlatform(opt.name)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </Space>
                <div class={cx(u.flexCol, u.gap3)}>
                  <div class={u.textSm}>
                    当前平台：
                    <Tag>{platformOptions.find((o) => o.name === platform.value)?.label ?? '默认方案'}</Tag>
                    <span class={u.textTextSecondary}>
                      {platformOptions.find((o) => o.name === platform.value)?.description}
                    </span>
                  </div>
                  <Space wrap align="center">
                    <Button size="sm">小按钮（sm）</Button>
                    <Button>标准按钮（默认）</Button>
                    <Button size="lg">大按钮（lg）</Button>
                    <Button variant="outline" class="apple-pill">
                      胶囊 CTA（.apple-pill）
                    </Button>
                  </Space>
                </div>
              </section>
            </>
          ),
        }}
      </PageContainer>
    )
  },
})
