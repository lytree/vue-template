import { defineComponent, h, defineAsyncComponent, ref, onUnmounted, type Component } from 'vue'
import {
  ArrowRight,
  ArrowUpRight,
  Copy,
  Check,
  ExternalLink,
  Layers,
  Shapes,
  Palette,
  LayoutGrid,
} from '@lucide/vue'
import { tokens } from '@mist/tokens'
import * as ui from './bridge'
import { demos, groups, links, pages, selection } from './catalog'
import { basic, table } from './guide'
import '@/styles/utility.scss'
import './site.css'
import { PreviewControls, StudioThemeToggle } from './preview-controls'
import { previewDark } from './preview-preferences'

const examples = import.meta.glob<{ default: Component }>('../../src/views/components/*.tsx')
const views = Object.fromEntries(
  Object.keys(demos).map((id) => [
    id,
    defineAsyncComponent(examples['../../src/views/components/' + id + '.tsx']),
  ]),
)
const samples = import.meta.glob<string>(
  ['../../templates/*.{tsx,css,svg}', '../../templates/{android,consumer,website,saas}/*.{tsx,css,svg}', '../../src/views/components/*.tsx'],
  { query: '?raw', import: 'default', eager: true },
)
const deps = (id: string) => {
  const path = '../../templates/' + id + '.tsx'
  return [
    path,
    ...['consumer/stories', 'saas/metrics', 'shared']
      .filter(
        (file) =>
          samples[path].includes("'./" + file.split('/').pop() + "'") ||
          (file === 'shared' && samples[path].includes("'../shared'")),
      )
      .map((file) => '../../templates/' + file + '.tsx'),
    '../../templates/shared.css',
    '../../templates/hills.svg',
    ...(id.startsWith('android/') || id.startsWith('saas/') ? ['../../templates/platform-shells.tsx','../../templates/platform-shells.css'] : []),
  ]
}
const files = import.meta.glob<string>('../../src/ui/components/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
})
function componentSource(name: string) {
  return Object.entries(files).find(
    ([, code]) =>
      code.includes('export const ' + name + ' =') || code.includes('export function ' + name + '('),
  )
}
const Clip = defineComponent({
  props: { code: { type: String, required: true } },
  setup(props) {
    const message = ref('复制')
    return () => (
      <div class="code">
        <button
          class="doc-btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(props.code)
              message.value = '已复制'
            } catch {
              message.value = '请手动选取'
            }
            setTimeout(() => (message.value = '复制'), 1700)
          }}
        >
          <Copy size={15} />
          {message.value}
        </button>
        <pre>{props.code}</pre>
      </div>
    )
  },
})

const home = () => (
  <div>
    <section class="hero">
      <div>
        <div class="eyebrow">
          <i /> MIST　/　APPLE HIG
        </div>
        <h1>MIST 设计系统</h1>
        <p>
          一套 Apple HIG 设计语言，色彩由每个产品自主定义。
          <br />
          为移动端、Web、官网与管理后台而设计。
        </p>
        <div class="buttons">
          <a class="doc-btn filled" href="#guide">
            快速开始 <ArrowRight size={17} />
          </a>
          <a class="doc-btn" href="#cases">项目案例</a>
          <a class="doc-btn" href="#components">
            浏览组件
          </a>
        </div>
      </div>
      <div class="sculpt" aria-hidden="true" />
    </section>
    <div class="section-title">
      <h2>探索设计系统</h2>
      <span>从视觉规范到产品页面</span>
    </div>
    <div class="doors">
      {[
        ['brand', '设计基础', '色彩、排版、间距与动效', Palette],
        ['components', '组件库', 'Vue TSX 组件与交互示例', Shapes],
        ['templates', '页面模板', '4 个 Apple HIG 平台 · 19 个可复用页面', LayoutGrid],
      ].map(([to, label, desc, Icon]) => (
        <a href={'#' + to} class="door">
          <div class={'art ' + to}>
            {to === 'brand' ? (
              <div class="fan">
                {['var(--mist-primary)', 'var(--mist-link)', 'var(--mist-highlight)', 'var(--mist-tint)', 'var(--mist-card)'].map((color, i) => (
                  <i style={{ background: color, transform: 'rotate(' + (i * 17 - 34) + 'deg)' }} />
                ))}
              </div>
            ) : to === 'components' ? (
              <div class="widgets">
                <span>
                  <Check size={16} /> 完成
                </span>
                <i />
                <b />
                <u>Aa</u>
              </div>
            ) : (
              <div class="browser">
                <div>● ● ●</div>
                <aside />
                <span />
                <i />
                <i />
                <i />
              </div>
            )}
          </div>
          <div class="door-text">
            <ArrowUpRight class="jump" size={20} />
            <strong>
              <Icon size={20} /> {label}
            </strong>
            <p>{desc}</p>
          </div>
        </a>
      ))}
    </div>
  </div>
)

const foundation = () => (
  <section>
    <h1>设计基础</h1>
    <p>Apple HIG 语义色可读示例；左侧浅色、右侧深色。产品可覆盖品牌色，MIST 雾白紫可选。</p>
    <div class="swatches">
      {Object.entries(tokens.apple.light).map(([key, value]) => (
        <article>
          <div>
            <i style={{ background: value }} />
            <i style={{ background: tokens.apple.dark[key as keyof typeof tokens.apple.dark] }} />
          </div>
          <strong>{key}</strong>
          <small>
            {value}　{tokens.apple.dark[key as keyof typeof tokens.apple.dark]}
          </small>
        </article>
      ))}
    </div>
    <h2>粉笔 App · 用色参考</h2>
    <p>
      以下是 <a href="https://apps.apple.com/cn/app/id584660358">App Store</a> 图标与宣传图的 JPEG
      取样近似值，未获官方标准色确认。
    </p>
    <div class="swatches">
      {[
        ['图标蓝', '#2671FF', '#1B7CFF'],
        ['主操作', '#0165FF', '#3084FF'],
        ['内容背景', '#DFF1FF', '#F5FAFE'],
        ['分类图标', '#34B87F', '#4D77E7'],
      ].map(([name, a, b]) => (
        <article>
          <div>
            <i style={{ background: a }} />
            <i style={{ background: b }} />
          </div>
          <strong>{name}</strong>
          <small>
            {a}　{b}
          </small>
        </article>
      ))}
    </div>
    <h2>字体与尺度</h2>
    <div class="paper">
      {[34, 22, 17, 13].map((n, i) => (
        <p style={{ fontSize: n / 16 + 'rem', color: 'var(--mist-text)' }}>
          {['展示标题', '区块标题', '正文内容', '说明文字'][i]}　Mist 0123 · {n}
        </p>
      ))}
      <p>
        间距以 4 为单位。移动 Web 44px、Android 48dp、官网 40–44px、macOS 后台 28–40px。
      </p>
      <p>反馈 150ms，面板 300ms。开启减少动态效果时跳过装饰动画。仅导航和工具区可使用半透明材质。</p>
    </div>
  </section>
)

const Templates = defineComponent({
  setup() {
    const mobile = ref(false)
    const palette = ref(localStorage.getItem('mist-palette') === 'mist' ? 'mist' : 'host')
    return () => {
      const page = selection(location.hash.split('/').slice(1).join('/'))
      const files = deps(page.id)
      const url = '?palette=' + palette.value + '#preview/' + page.id
      return (
        <section>
          <h1>页面模板</h1>
          <div class="doc-layout">
            <aside class="rail">
              {groups.map((g) => (
                <div>
                  <strong>{g.name}</strong>
                  {pages
                    .filter((p) => p.group === g.name)
                    .map((p) => (
                      <a href={'#templates/' + p.id} class={{ chosen: p.id === page.id }}>
                        {p.name}
                      </a>
                    ))}
                </div>
              ))}
            </aside>
            <article class="content">
              <div class="tools">
                <b>
                  {page.group} · {page.name}
                </b>
                <select
                  class="doc-btn"
                  aria-label="模板配色"
                  value={palette.value}
                  onChange={(event) => {
                    palette.value = (event.target as HTMLSelectElement).value
                    localStorage.setItem('mist-palette', palette.value)
                  }}
                >
                  <option value="host">Apple 标准示例</option>
                  <option value="mist">MIST 雾白紫（可选）</option>
                </select>
                <button class="doc-btn" onClick={() => (mobile.value = !mobile.value)}>
                  {mobile.value ? '默认宽度' : '窄屏预览'}
                </button>
                <a class="doc-btn" href={url.replace("#","&studio=1#")} target="_blank" rel="noopener">
                  独立打开 <ExternalLink size={15} />
                </a>
              </div>
              <div class="frame">
                <iframe
                  title={page.name}
                  src={url}
                  key={url}
                  style={{ maxWidth: mobile.value || page.group === 'Android' ? '390px' : '100%' }}
                />
              </div>
              <h2>复用这个页面</h2>
              <p>
                按以下路径复制文件，保留相对目录。按接入指南配置 Vue TSX、Lucide 与 MIST，在 html 上设置
                platform-{page.preset}，需要雾白紫示例时再加 theme-mist。可将页面内的示例数据换成接口返回值。
                {page.id === 'saas/table' ? '需要额外注册表格插件。' : ''}
              </p>
              {files.map((path) => (
                <details>
                  <summary>{path.slice(6)}</summary>
                  <Clip code={samples[path]} />
                </details>
              ))}
            </article>
          </div>
        </section>
      )
    }
  },
})

const Components = defineComponent({
  setup() {
    const entries = Object.entries(ui).filter(([name]) => /^[A-Z]/.test(name))
    const pick = ref('Button')
    return () => {
      const id = location.hash.split('/')[1] || 'basic'
      const View = views[id] || views.basic
      const source = samples['../../src/views/components/' + id + '.tsx']
      const item = entries.find(([key]) => key === pick.value)?.[1] as Record<string, any>
      const file = componentSource(pick.value)
      const parts =
        item?.props || item?.setup ? [[pick.value, item] as const] : Object.entries(item || {})
      return (
        <section>
          <h1>组件库</h1>
          <div class="doc-layout">
            <aside class="rail">
              <div>
                {Object.entries(demos).map(([key, name]) => (
                  <a class={{ chosen: key === id }} href={'#components/' + key}>
                    {name}
                  </a>
                ))}
              </div>
            </aside>
            <article class="content">
              <details class="paper">
                <summary>组件接口索引 · {entries.length} 项</summary>
                <select
                  aria-label="组件接口"
                  value={pick.value}
                  onChange={(e) => (pick.value = (e.target as HTMLSelectElement).value)}
                >
                  {entries.map(([name]) => (
                    <option>{name}</option>
                  ))}
                </select>
                {parts.map(([name, part]) => (
                  <div>
                    <h3>{name}</h3>
                    <p>属性　{Object.keys(part.props || {}).join(' · ') || '无显式声明'}</p>
                    <p>
                      事件　
                      {(Array.isArray(part.emits) ? part.emits : Object.keys(part.emits || {})).join(
                        ' · ',
                      ) || '见回调属性与原生事件'}
                    </p>
                  </div>
                ))}
                {file && (
                  <>
                    <p>
                      文件　{file[0].split('/').pop()}　·　文件中声明的插槽　
                      {[...new Set(Array.from(file[1].matchAll(/slots\.(\w+)/g), (m) => m[1]))].join(
                        ' · ',
                      ) || '无'}
                    </p>
                    <details>
                      <summary>查看组件实现</summary>
                      <Clip code={file[1]} />
                    </details>
                  </>
                )}
                <p>
                  插槽与组合方式见下方 TSX 示例。键盘操作时检查焦点是否可见，关闭弹层后应返回触发控件。
                </p>
              </details>
              {source && (
                <details>
                  <summary>查看本组 TSX 源码（含模板内的布局依赖）</summary>
                  <Clip code={source} />
                </details>
              )}
              <div class="demo">{h(View)}</div>
            </article>
          </div>
        </section>
      )
    }
  },
})

const projectCases = () => (
  <section class="guide">
    <h1>Apple HIG 项目案例</h1>
    <p>按真实项目的入口与业务布局重新设计。案例数据均为模拟，保留各自业务边界；不连接正式服务。</p>
    <div class="case-cards">
      {[
        ['openlist', 'OpenList.Net', '资源库、媒体库、文件与播放预览、系统管理'],
        ['fenbi', 'Fenbi', 'Android 原生布局、学习 Web、题库编辑、讲解、桌面管理'],
      ].map(([id, title, desc]) => <article class="paper case-card">
        <LayoutGrid size={28} />
        <h2>{title}</h2><p>{desc}</p>
        <div class="buttons">
          <a class="doc-btn filled" href={'?palette=host#case/'+id} target="_blank" rel="noopener">打开 Apple HIG 案例 <ArrowUpRight size={16}/></a>
          <a class="doc-btn" href={'?palette=mist#case/'+id} target="_blank" rel="noopener">可选 MIST 配色</a>
        </div>
      </article>)}
    </div>
  </section>
)
const Patterns = defineAsyncComponent(()=>import('../../templates/patterns/index'))
const Integrations = defineAsyncComponent(()=>import('../../templates/integrations/index'))
const NativeComponents = defineAsyncComponent(()=>import('../../templates/native-components/index'))
const guide = () => (
  <section class="guide">
    <h1>接入指南</h1>
    <h2>01　安装本地包</h2>
    <p>
      使用 Vue 3.6.0-rc.19 和 pnpm。仓库根目录执行以下命令，将两个 tgz
      文件复制到目标项目。当前包仅供内部使用。
    </p>
    <Clip
      code={
        'pnpm install --frozen-lockfile\npnpm run build:ui\npnpm --dir packages/tokens pack\npnpm --dir packages/ui pack'
      }
    />
    <h2>02　加载主题和组件</h2>
    <p>
      示例使用 Vue 的 h 函数。复制 TSX 模板时还需要 vue-jsx 和 @lucide/vue，编译选项见
      apps/docs/vite.config.ts。
    </p>
    <Clip code={basic} />
    <h2>03　按需启用表格</h2>
    <p>查询列表需安装 vxe-table@4.24.16、vxe-pc-ui@4.21.28，保持主题桥接样式在引擎样式之后。</p>
    <Clip code={table} />
    <h2>04　Android 设计映射</h2>
    <p>
      从 @mist/tokens/android.json 的 apple 读取语义角色与 Android dp/sp；构建产物还包含原生日夜 resources 和 Compose 令牌。尊重系统字号、返回手势、安全区与减少动效设置。
    </p>
    <Clip code={JSON.stringify(tokens.android, null, 2)} />
  </section>
)

export default defineComponent({
  setup() {
    const hash = ref(location.hash)
    const dark = previewDark
    const update = () => {
      hash.value = location.hash
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', update)
    onUnmounted(() => window.removeEventListener('hashchange', update))

    return () => {
      const id = hash.value.slice(1).split('/')[0] || 'home'
      return (
        <div class="site">
          <header class="top">
            <div class="wrap">
              <a href="#home" class="logo">
                <Layers size={28} strokeWidth={2.5} /> MIST
              </a>
              <nav>
                {Object.entries(links).map(([key, name]) => (
                  <a href={'#' + key} aria-current={id === key ? 'page' : undefined}>
                    {name}
                  </a>
                ))}
              </nav>
              <div class="hig-studio-actions"><PreviewControls/><StudioThemeToggle/></div>
            </div>
          </header>
          <main class="wrap hig-content-enter" key={hash.value}>
            {id === 'templates' ? (
              <Templates key={String(dark.value)} />
            ) : id === 'components' ? (
              <Components />
            ) : id === 'brand' ? (
              foundation()
            ) : id === 'cases' ? (
              projectCases()
            ) : id === 'patterns' ? (
              <Patterns />
            ) : id === 'integrations' ? (
              <Integrations />
            ) : id === 'native' ? (
              <NativeComponents />
            ) : id === 'guide' ? (
              guide()
            ) : (
              home()
            )}
          </main>
          <footer class="wrap">
            MIST Design System <span>Vue TSX · Apple HIG</span>
          </footer>
        </div>
      )
    }
  },
})
