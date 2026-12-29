import { defineComponent, h, defineAsyncComponent, ref, computed, provide, onUnmounted, type Component } from 'vue'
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
import ProjectCaseGallery from './case-gallery'
import { componentDocs, docExports, componentDocHref, type ComponentDoc } from './component-docs'
import './component-docs.css'
import { integrationDocs, integrationDocFor, normalizeComponentHash } from './integration-docs'
import integrationSource from '../../templates/integrations/index.tsx?raw'
import { mobileFunctions } from '../../templates/native-components/mobile-catalog'

const examples = import.meta.glob<{ default: Component }>('../../src/views/components/*.tsx')
const views = Object.fromEntries(
  Object.keys(demos).map((id) => [
    id,
    defineAsyncComponent(examples['../../src/views/components/' + id + '.tsx']),
  ]),
)
const samples = import.meta.glob<string>(
  ['../../templates/*.{tsx,ts,css,svg}', '../../templates/{android,consumer,website,saas}/*.{tsx,ts,css,svg}', '../../src/views/components/*.tsx'],
  { query: '?raw', import: 'default', eager: true },
)
const deps = (id: string) => {
  const visited=new Set<string>()
  const add=(path:string)=>{
    if(visited.has(path)||!samples[path])return
    visited.add(path)
    const base=path.split('/').slice(0,-1)
    for(const m of samples[path].matchAll(/(?:from\s*|import\s*|url\(\s*)['"]([^'"]+)['"]/g)){
      const target=m[1]!;if(!target.startsWith('.'))continue
      const parts=[...base];for(const part of target.split('/')){if(part==='..')parts.pop();else if(part!=='.'&&part)parts.push(part)}
      const resolved=parts.join('/'),found=[resolved,resolved+'.tsx',resolved+'.ts',resolved+'.css',resolved+'.svg'].find(p=>samples[p])
      if(found)add(found)
    }
  }
  add('../../templates/'+id+'.tsx')
  if(id.startsWith('android/')||id.startsWith('saas/'))add('../../templates/platform-shells.tsx')
  return [...visited]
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
        ['templates', '页面模板', '4 个 Apple HIG 平台 · ' + pages.length + ' 个可复用页面', LayoutGrid],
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
    const mobilePlatform=ref(location.hash.startsWith('#templates/ios/')||localStorage.getItem('mist-template-mobile')==='ios'?'ios':'android')
    const query = ref('')
    const palette = ref(localStorage.getItem('mist-palette') === 'mist' ? 'mist' : 'host')
    return () => {
      const page = selection(location.hash.split('/').slice(1).join('/'))
      const files = deps(page.id)
      const mobileTemplate=page.id.startsWith('android/')
      const url = '?palette=' + palette.value + (mobileTemplate?'&mobile='+mobilePlatform.value:'') + '#preview/' + page.id
      return (
        <section>
          <div class="template-heading"><div><h1>页面模板</h1><p>{pages.length} 个可复用界面 · 独立预览、源码与明暗主题</p></div><a class="doc-btn" href="#templates/saas/dashboard">当前工作台 <ArrowUpRight size={16}/></a></div>
          <div class="doc-layout">
            <aside class="rail"><label class="template-search">筛选模板<input type="search" aria-label="搜索界面模板" placeholder="输入名称或平台" value={query.value} onInput={e=>query.value=(e.target as HTMLInputElement).value}/></label>
              {groups.map((g) => (
                <div>
                  <strong>{g.name}</strong>
                  {pages
                    .filter((p) => p.group === g.name && (!query.value.trim() || (p.name+' '+p.group+' '+p.id).toLowerCase().includes(query.value.trim().toLowerCase())))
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
                <b>{page.group} · {page.name}{page.id.startsWith('saas/')&&<small class="template-compact-badge">紧凑模式</small>}</b>
                {mobileTemplate&&<select class="doc-btn" aria-label="移动端预览平台" value={mobilePlatform.value} onChange={e=>{mobilePlatform.value=(e.target as HTMLSelectElement).value;localStorage.setItem('mist-template-mobile',mobilePlatform.value)}}><option value="android">Android</option><option value="ios">iOS</option></select>}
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
                  style={{ maxWidth: mobile.value || mobileTemplate ? '390px' : '100%' }}
                />
              </div>
              <h2>复用这个页面</h2>
              <p>
                按以下路径复制文件，保留相对目录。按接入指南配置 Vue TSX、Lucide 与 MIST，在 html 上设置
                platform-{mobileTemplate&&mobilePlatform.value==='ios'?'apple-c':page.preset}，需要雾白紫示例时再加 theme-mist。可将页面内的示例数据换成接口返回值。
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
 setup(){
  const sourceMap=Object.fromEntries(Object.keys(demos).map(id=>[id,samples['../../src/views/components/'+id+'.tsx']||'']))
  const docs=[...componentDocs(sourceMap),...integrationDocs], names=Object.keys(ui)
  const allGroups={...demos,'third-party':'第三方 VXE'} as Record<string,string>
  const parts=location.hash.split('/'),group=parts[1]&&Object.hasOwn(allGroups,parts[1])?parts[1]:''
  const doc=docs.find(d=>d.group===group&&d.slug===parts[2])
  const query=ref('')
  const shown=computed(()=>docs.filter(d=>!query.value.trim()||[d.title,d.description,d.group].join(' ').toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())))
  const onlyTitle=ref<string|null>(doc?.title||null);provide('mist-doc-demo-title',onlyTitle)
  const integration=doc?.group==='third-party'?integrationDocFor(doc.slug):undefined
  const View=group&&group!=='third-party'?views[group]:null
  const exports=doc&&!integration?docExports(doc,names):[]
  const api=(name:string)=>{
    const item=(ui as Record<string,any>)[name]
    const entries=item?.props||item?.setup?[[name,item] as const]:Object.entries(item||{}).filter(([,p]:any)=>p&&(p.props||p.setup))
    const file=componentSource(name)
    return <section class="cd-api" key={name}><h3>{name} · 接口</h3>{entries.length?entries.map(([part,value]:any)=><div class="cd-api-part" key={part}><b>{part}</b><dl><dt>属性</dt><dd>{Object.keys(value.props||{}).join(' · ')||'无显式声明'}</dd><dt>事件</dt><dd>{(Array.isArray(value.emits)?value.emits:Object.keys(value.emits||{})).join(' · ')||'见回调属性与原生事件'}</dd></dl></div>):<p>见实际组件的调用示例与类型定义。</p>}{file&&<details><summary>查看 {file[0].split('/').pop()} 实现</summary><Clip code={file[1]}/></details>}</section>
  }
  const card=(d:ComponentDoc)=><a class="cd-card" href={componentDocHref(d)} key={d.group+':'+d.title}><small>{allGroups[d.group]}</small><strong>{d.title}<ArrowUpRight size={16}/></strong><p>{d.description}</p></a>
  return ()=> <section class="component-docs">
   <h2 class="cl-section-title">Web · 组件目录</h2>
   <p>基础组件与第三方组件统一分类浏览；每个组件提供独立介绍、真实示例及接入说明。</p>
   <div class="cd-layout">
    <aside class="cd-rail"><label class="cd-search"><span>组件检索</span><input type="search" aria-label="搜索组件介绍" placeholder="组件名称、用途" value={query.value} onInput={e=>query.value=(e.target as HTMLInputElement).value}/></label><a class={['cd-group-link',!group&&'chosen']} href="#components">全部组件 · {docs.length}</a>{Object.entries(allGroups).map(([key,label])=><div key={key}><a href={'#components/'+key} class={['cd-group-link',group===key&&!doc&&'chosen']}>{label} · {docs.filter(d=>d.group===key).length}</a>{shown.value.filter(d=>d.group===key).map(d=><a class={['cd-rail-item',doc?.title===d.title&&doc.group===d.group&&'chosen']} key={d.title} href={componentDocHref(d)}>{d.title}</a>)}</div>)}{!shown.value.length&&<p class="cd-muted">没有匹配组件。</p>}</aside>
    <article class="cd-content">
      {doc?<><div class="cd-intro"><small>{allGroups[doc.group]} · 组件介绍</small><h2>{doc.title}</h2><p>{doc.description}</p></div><section class="cd-example"><h3>实际交互示例</h3>{integration?<Integrations only={integration.slug} demoTitle={integration.title} embedded/>:<div class="demo cd-isolated">{View&&h(View)}</div>}</section><section class="cd-example"><h3>接入代码</h3><p class="cd-muted">以下是该组件专属使用片段，完整状态与依赖定义见源文件。</p>{integration?<Clip code={'import { '+integration.component+' } from "'+integration.entry+'"\nimport "vxe-pc-ui/lib/style.css"\nimport "vxe-table/lib/style.css"\nimport "@mist/ui/table.css"'}/>:exports.length>0&&<Clip code={'import { '+exports.join(', ')+' } from "@mist/ui"'} />}<Clip code={doc.code}/></section>{integration?<section class="cd-api"><h3>{integration.component} · 接入接口</h3><p>真实 VXE 官方组件，样式继承统一 Apple HIG 语义色；以下为示例使用的属性与事件。</p><dl><dt>属性</dt><dd>{integration.props}</dd><dt>事件</dt><dd>{integration.events}</dd></dl><a href="https://vxeui.com/" target="_blank" rel="noopener">官方 VXE 文档</a></section>:exports.length?exports.map(api):<section class="cd-api"><h3>原生 / 组合接口</h3><p>直接使用示例中的原生属性和组合行为，不额外建立重复组件 API。</p></section>}<details class="cd-api"><summary>完整示例源码（状态与依赖）</summary><Clip code={integration?integrationSource:sourceMap[doc.group]||''}/></details><div class="cd-actions"><a class="doc-btn" href={'#components/'+doc.group}>返回分类总览</a><a class="doc-btn" href="#components">查看全部组件</a></div></>:<><div class="cd-intro"><small>组件文档</small><h2>{group?allGroups[group]:'全部组件介绍'}</h2><p>选择一个组件进入独立介绍页；点击分类可继续查看原有完整交互示例。</p></div><div class="cd-grid">{shown.value.filter(d=>!group||d.group===group).map(card)}</div>{group==='third-party'&&<details open class="cd-category-demo"><summary>VXE 全部交互示例</summary><Integrations embedded/></details>}{group&&View&&<details open class="cd-category-demo"><summary>本分类所有可操作示例</summary><div class="demo">{h(View)}</div></details>}{shown.value.length===0&&<p>没有匹配的组件介绍。</p>}</>}
    </article>
   </div>
  </section>
 }
})
const Integrations = defineAsyncComponent(()=>import('../../templates/integrations/index'))
const NativeComponents = defineAsyncComponent(()=>import('../../templates/native-components/index'))
const MobileFunctions = defineAsyncComponent(()=>import('../../templates/native-components/mobile-functions'))
const ComponentLibrary=defineComponent({setup(){
  const parts=location.hash.slice(1).split('/'),section=parts[1]||'',slug=['android','ios'].includes(section)?parts[2]:''
  const active=section==='android'?'android':section==='ios'?'ios':section==='lab'?'lab':'web'
  const tabs=[{key:'web',label:'Web',count:componentDocs(Object.fromEntries(Object.keys(demos).map(id=>[id,samples['../../src/views/components/'+id+'.tsx']||'']))).length+integrationDocs.length,href:'#components'},{key:'android',label:'Android',count:mobileFunctions.length,href:'#components/android'+(slug?'/'+slug:'')},{key:'ios',label:'iOS',count:mobileFunctions.length,href:'#components/ios'+(slug?'/'+slug:'')},{key:'lab',label:'跨端实验室',count:0,href:'#components/lab'}]
  return()=> <section class="cl-root" data-component-platform={active}><header class="cl-header"><div><small>APPLE HIG · COMPONENT LIBRARY</small><h1>组件库</h1><p>Web、Android、iOS 统一组件目录；第三方 VXE 控件归入 Web 分类，独立介绍与交互示例。</p></div><nav class="cl-platforms" aria-label="组件平台">{tabs.map(t=><a class="cl-platform-link" href={t.href} aria-current={active===t.key?'page':undefined}><b>{t.label}</b>{t.count>0&&<span>{t.count}</span>}</a>)}</nav></header>{active==='android'||active==='ios'?<MobileFunctions/>:active==='lab'?<NativeComponents/>:<Components/>}</section>
}})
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
    const canonicalHash=()=>{const next=normalizeComponentHash(location.hash,sessionStorage.getItem('mist-native-platform')==='iOS'?'ios':'android');if(next!==location.hash)history.replaceState(history.state,'',next);return next}
    const hash = ref(canonicalHash())
    const dark = previewDark
    const update = () => {
      hash.value = canonicalHash()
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
              <ComponentLibrary />
            ) : id === 'brand' ? (
              foundation()
            ) : id === 'cases' ? (
              <ProjectCaseGallery />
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
