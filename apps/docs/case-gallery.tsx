import { computed, defineComponent, h, ref } from 'vue'
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Folder, Search } from '@lucide/vue'
import { Input } from './bridge'
import { caseComponents, caseEntries, caseHref, productNames, searchCases, type CaseProduct, type CaseEntry } from './case-library'
import './case-library.css'
import { parseCaseDoc } from './case-document'

function inlineDocument(text:string){
 return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part,i)=>part.startsWith('`')&&part.endsWith('`')?h('code',{key:i},part.slice(1,-1)):part.startsWith('**')&&part.endsWith('**')?h('strong',{key:i},part.slice(2,-2)):part)
}
const DocumentText=defineComponent({name:'CaseDocumentText',props:{raw:{type:String,required:true}},setup(p){
 const blocks=computed(()=>parseCaseDoc(p.raw))
 return ()=> <div class="pc-markdown">{blocks.value.map((b,i)=>b.kind==='heading'?h('h'+Math.min(5,(b.level||1)+2),{key:i},inlineDocument(b.lines[0]||'')):b.kind==='code'?<pre key={i}>{b.lines.join('\n')}</pre>:b.kind==='table'?<div key={i} class="pc-document-table" tabindex={0} aria-label="组件接口表格"><table><thead><tr>{b.headers?.map((x,j)=><th key={j} scope="col">{inlineDocument(x)}</th>)}</tr></thead><tbody>{b.rows?.map((r,j)=><tr key={j}>{r.map((x,k)=><td key={k}>{inlineDocument(x)}</td>)}</tr>)}</tbody></table></div>:b.kind==='bullets'?<ul key={i}>{b.lines.map((x,j)=><li key={j}>{inlineDocument(x)}</li>)}</ul>:<p key={i}>{inlineDocument(b.lines.join(' '))}</p>)}</div>
}})
const docs = import.meta.glob<string>('../../templates/cases/*/*.md',{query:'?raw',import:'default',eager:true})
const products = ['openlist','fenbi'] as const
const PAGE_SIZE = 16
const documentRules = {
 openlist: [
  ['业务边界','资源库处理路径、文件及权限；媒体库处理关联、检索、详情与播放。只共享设计令牌和通用组件。'],
  ['布局','资源列表采用紧凑行高、固定图标操作；媒体墙采用自适应列数，管理后台表格与表单保留分区。'],
  ['状态','正常、加载、空、错误、筛选无结果、选中、确认和取消。媒体自然结束停留当前项。'],
  ['组件入口','文件浏览与预览 index.tsx、管理业务组件 management.tsx；详见下列项目文档。'],
 ],
 fenbi: [
  ['业务边界','分别展示 Android 布局、学习 Web / 桌面、编辑后台、讲解工具及 Windows 管理端。合成数据，无真实答题、模型或评分。'],
  ['布局','Android 保留底部导航，横屏材料固定、题目独立滚动；Web 学习界面保持阅读宽度；后台使用紧凑表格与编辑面板。'],
  ['状态','未答、选中、正确、错误、未判定、严格计时冻结与原稿只读；解析只突出答案字母，避免深色整行刺眼。'],
  ['组件入口','目录 catalog.ts，统一题型作答、编辑与讲解工作流 workflows.tsx；详见下列项目文档。'],
 ]
} as const
export default defineComponent({name:'ProjectCaseGallery',setup(){
 const product=ref<CaseProduct|'all'>('all'), scope=ref('all'), query=ref(''), page=ref(1)
 const documentId=ref(''); const tab=ref<'screens'|'components'|'docs'>('screens'), palette=ref<'host'|'mist'>('host')
 const matches=computed(()=>searchCases(query.value,product.value,scope.value))
 const scopes=computed(()=>Array.from(new Set(caseEntries.filter(x=>product.value==='all'||x.product===product.value).flatMap(x=>[x.platform,x.group]))))
 const pages=computed(()=>Math.max(1,Math.ceil(matches.value.length/PAGE_SIZE)))
 const current=computed(()=>matches.value.slice((page.value-1)*PAGE_SIZE,page.value*PAGE_SIZE))
 const pickProduct=(p:CaseProduct|'all',s='all')=>{product.value=p;scope.value=s;page.value=1;tab.value='screens'}
 const setQuery=(q:string)=>{query.value=q;page.value=1}
 const reset=()=>{query.value='';pickProduct('all')}
 const title=(p:CaseProduct)=>productNames[p]
 const jump=(p:CaseProduct,s?:string)=>caseHref(p,s,palette.value)
 const documentEntry=computed(()=>caseEntries.find(r=>r.product+':'+r.id===documentId.value && (product.value==='all'||r.product===product.value)))
 const openDocument=(entry:CaseEntry)=>{documentId.value=entry.product+':'+entry.id;product.value=entry.product;scope.value='all';tab.value='docs'}
 const visibleProducts=()=>products.filter(p=>product.value==='all'||product.value===p)
 return ()=> <section class="project-gallery">
  <h1>Apple HIG 项目案例</h1>
  <p class="case-intro">真实功能结构，独立可操作的设计样例。按产品、平台与业务模块查找界面，也可查看复用组件和界面规范。所有数据均为合成示例，不连接正式服务。</p>
  <div class="pc-overview">{products.map(p=>{
    const rows=caseEntries.filter(x=>x.product===p)
    const chips=Array.from(new Set(rows.map(x=>p==='openlist'?x.group:x.platform)))
    const Icon=p==='openlist'?Folder:BookOpen
    return <article key={p} class="pc-card"><div class="pc-cardhead"><span class="pc-producticon">{h(Icon,{size:25})}</span><div><h2>{title(p)}</h2><small>{rows.length} 个功能视图 · {chips.length} 个{p==='openlist'?'业务模块':'平台'}</small></div></div>
      <p>{p==='openlist'?'资源库、媒体库和系统管理，保持独立业务入口。':'从作答与解析到编辑、讲解、桌面管理。'}</p>
      <div class="pc-scopes">{chips.map(s=><button key={s} class="pc-chip" aria-pressed={product.value===p&&scope.value===s&&tab.value==='screens'} onClick={()=>{query.value='';pickProduct(p,s)}}>{s}</button>)}</div>
      <div class="buttons"><a href={caseHref(p)} class="doc-btn filled" target="_blank" rel="noopener">打开 Apple HIG 案例 <ArrowUpRight size={16}/></a><a class="doc-btn" href={caseHref(p,undefined,'mist')} target="_blank" rel="noopener">MIST 配色</a>{p==='fenbi'&&<a class="doc-btn" href="?tool=lecture#lecture/fenbi" target="_blank" rel="noopener">独立讲解生成 <ArrowUpRight size={16}/></a>}</div>
    </article>
  })}</div>
  <div class="pc-index">
   <div class="pc-tabbar"><div class="pc-tabs" role="group" aria-label="案例内容">
    {([['screens','界面索引'],['components','组件映射'],['docs','界面文档']] as const).map(([id,name])=><button key={id} aria-pressed={tab.value===id} onClick={()=>{tab.value=id}}>{name}</button>)}
   </div><span class="pc-sub">{caseEntries.length} 个视图 · 共享配色与动效</span></div>
   <div class="pc-filters">
    {tab.value==='screens'?h(Input,{class:'pc-search',modelValue:query.value,'onUpdate:modelValue':setQuery,clearable:true,placeholder:'搜索界面、功能或源码','aria-label':'搜索全部设计案例'},{prefix:()=>h(Search,{size:16})}):<span class="pc-sub">{tab.value==='components'?'业务组件与组合模式':'布局、交互及状态规范'}</span>}
    <select aria-label="筛选产品" value={product.value} onChange={e=>{product.value=(e.target as HTMLSelectElement).value as CaseProduct|'all';scope.value='all';page.value=1}}><option value="all">全部产品</option>{products.map(p=><option key={p} value={p}>{title(p)}</option>)}</select>
    {tab.value==='screens'?<select aria-label="筛选平台或模块" value={scope.value} onChange={e=>{scope.value=(e.target as HTMLSelectElement).value;page.value=1}}><option value="all">全部平台 / 模块</option>{scopes.value.map(s=><option key={s}>{s}</option>)}</select>:<span/>}
   </div>
   {tab.value==='screens'?<div key="screens"><div class="pc-paging"><span role="status" aria-live="polite">找到 {matches.value.length} 个界面</span><label>预览配色 <select aria-label="案例链接配色" value={palette.value} onChange={e=>palette.value=(e.target as HTMLSelectElement).value as 'host'|'mist'}><option value="host">Apple / 当前自定义</option><option value="mist">MIST 雾白紫</option></select></label></div>
    {current.value.length?current.value.map(row=><div key={row.product+':'+row.id} class="pc-row">
    <a class="pc-row-main" href={jump(row.product,row.id)} target="_blank" rel="noopener" aria-label={'打开 '+title(row.product)+' '+row.platform+' '+row.title}>
      <span><strong>{row.title}</strong><small class="pc-sub">{title(row.product)} · {row.platform} · {row.group}</small><small class="pc-sub">{row.product==='fenbi'?row.source:'功能路由：'+row.id}</small></span><ArrowUpRight class="pc-mobile-arrow" size={16}/></a><span class="pc-plat">{row.platform}</span><span class="pc-group pc-sub">{row.group}</span><button class="pc-doc-icon" title="界面说明" aria-label={'界面说明 '+row.title} onClick={()=>openDocument(row)}><BookOpen size={17}/></button></div>):<div class="pc-empty"><Search size={26}/><b>没有匹配的设计界面</b><span class="pc-sub">尝试功能名称或源码名，或清除筛选。</span><button class="doc-btn" onClick={reset}>清除筛选</button></div>}
    <div class="pc-paging"><span>{matches.value.length?((page.value-1)*PAGE_SIZE+1)+'–'+Math.min(page.value*PAGE_SIZE,matches.value.length):'0'} / {matches.value.length}</span><div class="buttons"><button class="doc-btn" aria-label="上一页案例" disabled={page.value===1} onClick={()=>page.value--}><ChevronLeft size={17}/></button><span>{page.value} / {pages.value}</span><button class="doc-btn" aria-label="下一页案例" disabled={page.value>=pages.value} onClick={()=>page.value++}><ChevronRight size={17}/></button></div></div>
   </div>:tab.value==='components'?<div key="components" class="pc-component-grid">{caseComponents.filter(c=>product.value==='all'||c.product===product.value).map(c=><article key={c.title} class="pc-component"><small class="pc-sub">{title(c.product)} · {c.kind}</small><h3>{c.title}</h3><p>{c.summary}</p><code>{c.source}</code><p><b>交互：</b>{c.interaction}</p><p><b>布局：</b>{c.layout}</p><a href={'whole' in c&&c.whole?caseHref(c.product,c.view,palette.value,true):jump(c.product,c.view)} target="_blank" rel="noopener">打开组件所属界面 <ArrowUpRight size={15}/></a></article>)}</div>:<div key="docs" class="pc-document">
     <article class="pc-screen-spec"><h3>单个界面说明</h3><label class="pc-screen-select">选择界面<select aria-label="选择界面文档" value={documentEntry.value?documentId.value:''} onChange={e=>documentId.value=(e.target as HTMLSelectElement).value}><option value="">请选择界面</option>{visibleProducts().map(p=><optgroup label={title(p)}>{caseEntries.filter(s=>s.product===p).map(s=><option key={s.id} value={p+':'+s.id}>{s.platform} · {s.title}</option>)}</optgroup>)}</select></label>
     {documentEntry.value&&<><h3>{documentEntry.value.title}</h3><dl><dt>范围</dt><dd>{title(documentEntry.value.product)} · {documentEntry.value.platform} · {documentEntry.value.group}</dd><dt>界面入口</dt><dd><a href={jump(documentEntry.value.product,documentEntry.value.id)} target="_blank" rel="noopener">打开对应界面 <ArrowUpRight size={13}/></a></dd><dt>源码映射</dt><dd>{documentEntry.value.source}</dd><dt>功能映射</dt><dd>{documentEntry.value.keywords.join(' · ')}</dd><dt>边界</dt><dd>本界面是独立设计示例，所有读写仅限本地合成数据。共享颜色、动效与触控规范见下方，不代表真实后端功能已实现。</dd></dl></>}
     </article>
     <article><h3>共用 Apple HIG 规范</h3><dl><dt>颜色</dt><dd>使用语义令牌与可选产品强调色；深浅主题不硬编码。正文对比度至少 4.5:1，焦点指示与非文字控件至少 3:1。</dd><dt>尺寸</dt><dd>桌面管理工具紧凑，移动 Web 44px、Android 48dp；触控和键盘焦点均保留。</dd><dt>动效</dt><dd>反馈 120ms、内容切换 200ms、面板 260ms；系统或预览减少动态效果可禁用装饰动效。</dd><dt>业务</dt><dd>所有案例仅有合成数据；实际生产端 API、权限、持久化与设备验收需另行实现。</dd></dl></article>
     {visibleProducts().map(p=><article key={p}><h3>{title(p)} · 界面实施规范</h3><dl>{documentRules[p].map(([label,value])=><><dt key={label}>{label}</dt><dd>{value}</dd></>)}</dl>{Object.entries(docs).filter(([path])=>path.includes('/'+p+'/')).map(([path,raw])=><details key={path}><summary><BookOpen size={15}/>{path.split('/').pop()} · 完整文档</summary><DocumentText raw={raw}/></details>)}</article>)}
   </div>}
  </div>
 </section>
}})
