import { defineComponent } from 'vue'
import { Switch } from '@/ui'
import PageContainer from '@/components/PageContainer'
import { useAppStore } from '@/stores'
import * as u from '@/styles/utility'
import s from './index.module.scss'

const TOKENS = [
  { name: '--background', value: 'hsl(var(--background))', note: '页面底色' },
  { name: '--foreground', value: 'hsl(var(--foreground))', note: '主文本' },
  { name: '--primary', value: 'hsl(var(--primary))', note: '主色 / 主按钮' },
  { name: '--primary-foreground', value: 'hsl(var(--primary-foreground))', note: '主色上的文字' },
  { name: '--secondary', value: 'hsl(var(--secondary))', note: '次级背景' },
  { name: '--muted-foreground', value: 'hsl(var(--muted-foreground))', note: '次要文本' },
  { name: '--accent', value: 'hsl(var(--accent))', note: 'hover / 选中态' },
  { name: '--destructive', value: 'hsl(var(--destructive))', note: '危险操作' },
  { name: '--border', value: 'hsl(var(--border))', note: '描边' },
  { name: '--input', value: 'hsl(var(--input))', note: '输入框描边' },
  { name: '--ring', value: 'hsl(var(--ring))', note: '焦点环' },
  { name: '--radius', value: '0.5rem', note: '圆角基准' },
]

const STACK = [
  { label: '框架', value: 'Vue 3.6（Composition API）' },
  { label: '语言', value: 'TypeScript + TSX（无 .vue 单文件组件）' },
  { label: '构建', value: 'Vite 8 + vue-jsx（Oxc 编译器，虚拟 DOM 模式）' },
  { label: 'UI 组件', value: 'Base UI 契约转译层（自建 TSX）+ vxe-table' },
  { label: '样式', value: 'shadcn/ui 令牌 + SCSS Modules（无 Tailwind）' },
  { label: '图标', value: 'Lucide（shadcn/ui 默认图标集）' },
  { label: '状态', value: 'Pinia 4（Setup Store）' },
  { label: '路由', value: 'Vue Router 5' },
]

export default defineComponent({
  name: 'SettingsPage',
  setup() {
    const appStore = useAppStore()

    return () => (
      <PageContainer title="系统设置" subtitle="外观偏好与当前模板的设计令牌速览。">
        {{
          default: () => (
            <div class={u.stackCol}>
              {/* 外观 */}
              <div class={`${u.appCard} ${u.p5}`}>
                <h3 class={`${u.textBase} ${u.fontSemibold}`}>外观</h3>
                <div class={`${u.mt4} ${u.divideY}`}>
                  <div class={s.settingRow}>
                    <div>
                      <div class={u.textBase}>暗色模式</div>
                      <div class={`${u.mt0_5} ${u.textSm} ${u.textTextTertiary}`}>
                        在 &lt;html&gt; 上切换 .dark，shadcn 原始令牌会整体切换
                      </div>
                    </div>
                    <Switch
                      checked={appStore.dark}
                      onCheckedChange={() => appStore.toggleDark()}
                    />
                  </div>

                  <div class={s.settingRow}>
                    <div>
                      <div class={u.textBase}>收起侧边栏</div>
                      <div class={`${u.mt0_5} ${u.textSm} ${u.textTextTertiary}`}>
                        仅保留图标，便于在窄屏下浏览
                      </div>
                    </div>
                    <Switch
                      checked={appStore.collapsed}
                      onCheckedChange={(checked) => appStore.setCollapsed(checked)}
                    />
                  </div>
                </div>
              </div>

              {/* 令牌 */}
              <div class={`${u.appCard} ${u.p5}`}>
                <h3 class={`${u.textBase} ${u.fontSemibold}`}>设计令牌</h3>
                <p class={`${u.mt1} ${u.textSm} ${u.textTextTertiary}`}>
                  定义在 src/styles/tokens.scss 的 :root 中（shadcn/ui 标准 HSL 令牌），
                  组件统一通过 --ui-* 语义变量消费。
                </p>
                <div
                  class={`${u.mt4} ${u.grid} ${u.gridCols1} ${u.gap3} ${u.smGridCols2} ${u.xlGridCols4}`}
                >
                  {TOKENS.map((token) => (
                    <div
                      key={token.name}
                      class={`${u.rounded} ${u.border} ${u.borderSecondary} ${u.p3}`}
                    >
                      <div class={s.swatchBlock} style={{ background: token.value }} />
                      <div class={`${u.mt2} ${u.fontMono} ${u.textSm}`}>{token.name}</div>
                      <div class={`${u.mt0_5} ${u.textSm} ${u.textTextTertiary}`}>
                        {token.note}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 技术栈 */}
              <div class={`${u.appCard} ${u.p5}`}>
                <h3 class={`${u.textBase} ${u.fontSemibold}`}>技术栈</h3>
                <dl
                  class={`${u.mt4} ${u.grid} ${u.gridCols1} ${u.gapX8} ${u.gapY3} ${u.smGridCols2}`}
                >
                  {STACK.map((item) => (
                    <div
                      key={item.label}
                      class={`${u.flex} ${u.gap3} ${u.borderB} ${u.pb3}`}
                    >
                      <dt class={`${u.w20} ${u.shrink0} ${u.textSm} ${u.textTextTertiary}`}>
                        {item.label}
                      </dt>
                      <dd class={u.textSm}>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          ),
        }}
      </PageContainer>
    )
  },
})
