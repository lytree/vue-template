import { computed, defineComponent, h, ref } from 'vue'
import { Alert, Avatar, Badge, Button, Checkbox, Dialog, Empty, Input, Progress, Segmented, SkeletonItem, Slider, Switch, Tag, toast } from '@/ui'
import { ArrowLeft, Bell, BookOpen, ChevronRight, CircleUserRound, Folder, Home, Plus, Search, Settings, SlidersHorizontal } from '@lucide/vue'
import './native-components.css'

type Platform='Web'|'Android'|'iOS'
type State='正常'|'加载'|'空状态'|'错误'|'离线'
const items=[{name:'学习资料',description:'3 个文件',icon:Folder},{name:'阅读记录',description:'12 条记录',icon:BookOpen},{name:'个人设置',description:'本地偏好',icon:Settings}]
export default defineComponent({
  name:'NativeComponentGallery',
  setup(){
    const platform=ref<Platform>('Web'),tab=ref('浏览'),search=ref(''),category=ref('全部'),reminder=ref(true),selected=ref<string[]>([]),volume=ref(55),state=ref<State>('正常'),detail=ref(''),open=ref(false),note=ref('')
    const filtered=computed(()=>items.filter(i=>i.name.includes(search.value)&&(category.value==='全部'||(category.value==='学习'&&i.name!=='个人设置')||(category.value==='个人'&&i.name==='个人设置'))))
    const mobile=computed(()=>platform.value!=='Web')

    const nav=[{label:'浏览',icon:Home},{label:'收藏',icon:BookOpen},{label:'我的',icon:CircleUserRound}]
    function select(name:string){selected.value=selected.value.includes(name)?selected.value.filter(x=>x!==name):[...selected.value,name]}
    function status(s:State){state.value=s;note.value=''}
    function details(name:string){detail.value=name;open.value=true}
    const Device=defineComponent({name:"NativeGalleryDevice",props:{platformValue:{type:String,required:true}},setup(props){const platform=computed(()=>props.platformValue);const mobile=computed(()=>platform.value!=="Web");const preset=computed(()=>platform.value==="Android"?"platform-apple-android":platform.value==="iOS"?"platform-apple-c":"platform-apple-saas");return ()=> (
      <div class={['nc-device',mobile.value&&'nc-mobile',preset.value]} data-platform-preview={platform.value}>
        <header class="nc-appbar"><Button aria-label="返回示例首页" variant="text" onClick={()=>{tab.value='浏览';note.value='已返回浏览'}}><ArrowLeft size={20}/></Button><strong>{platform.value==='Web'?'MIST Studio':platform.value==='Android'?'MIST Android':'MIST iOS'}</strong><div><Button aria-label="通知" variant="text" onClick={()=>toast.info('只有示例通知')}><Bell size={19}/></Button><Button aria-label="设置偏好" variant="text" onClick={()=>tab.value='我的'}><Settings size={19}/></Button></div></header>
        <nav style={{display:mobile.value?"none":"flex"}} class="nc-webnav" aria-label="桌面导航">{nav.map(n=><button key={n.label} aria-current={tab.value===n.label?'page':undefined} onClick={()=>tab.value=n.label}><n.icon size={17}/>{n.label}</button>)}</nav>
        <div role="region" aria-label="组件展示" class="nc-body">
          <div class="nc-title"><span><small>组件设计 · {platform.value}</small><h2>{tab.value==='我的'?'个人设置':tab.value==='收藏'?'收藏与筛选':'浏览组件'}</h2></span><Badge count={selected.value.length}><Avatar.Root size="md"><Avatar.Fallback>M</Avatar.Fallback></Avatar.Root></Badge></div>
          <section class="nc-card"><h3>01 · 操作按钮与状态</h3><div class="nc-controls"><Button tone="primary" variant="solid" onClick={()=>toast.success('示例操作完成')}><Plus size={16}/>主要操作</Button><Button variant="outline" onClick={()=>note.value='次要操作已执行'}>次要操作</Button><Button disabled>禁用</Button><Tag tone="success">完成</Tag><Tag tone="warning">等待</Tag></div>{note.value&&<p role="status">{note.value}</p>}</section>
          <section class="nc-card"><h3>02 · 输入、搜索与分段筛选</h3><div class="nc-search"><Search size={18}/><Input aria-label="组件搜索" {...{placeholder:"搜索项目"}} clearable modelValue={search.value} {...{'onUpdate:modelValue':(v:string)=>search.value=v}} /></div>
            <Segmented block value={category.value} options={['全部','学习','个人']} onChange={v=>category.value=String(v)}/><div class="nc-list">
            {filtered.value.length?filtered.value.map(i=><div class="nc-row" key={i.name}><i><i.icon size={19}/></i><button class="nc-list-detail hig-feedback" onClick={()=>details(i.name)}><strong>{i.name}</strong><small>{i.description}</small></button><Checkbox aria-label={'选择 '+i.name} checked={selected.value.includes(i.name)} onCheckedChange={()=>select(i.name)}/><ChevronRight size={16}/></div>):<Empty description="没有匹配项目"><Button onClick={()=>{search.value='';category.value='全部'}}>清除筛选</Button></Empty>}</div></section>
          <section class="nc-card"><h3>03 · 开关、滑块与进度</h3><label class="nc-row"><span><strong>每日提醒</strong><small>仅演示本地状态</small></span><Switch aria-label="每日提醒" checked={reminder.value} onCheckedChange={(v:boolean)=>reminder.value=v}/></label><div class="nc-row"><span><strong>显示强度</strong><small>{volume.value}%</small></span><div class="nc-slider"><Slider value={volume.value} {...{'onUpdate:value':(v:number|number[])=>volume.value=Number(v)}}/></div></div><Progress percent={volume.value}/></section>
          <section class="nc-card"><h3>04 · 反馈、空态与异常</h3><div class="nc-controls">{(['正常','加载','空状态','错误','离线'] as const).map(s=><Button key={s} variant={state.value===s?'solid':'outline'} tone={state.value===s?'primary':'neutral'} aria-pressed={state.value===s} onClick={()=>status(s)}>{s}</Button>)}</div>
          {state.value==='正常'?<Alert tone="success" title="数据已就绪" description="状态文字与图标同时表达。"/>:state.value==='加载'?<div role="status" class="nc-load"><span>正在加载</span><SkeletonItem width="60%"/><SkeletonItem width="85%"/></div>:state.value==='空状态'?<Empty description="暂无示例记录"><Button onClick={()=>status('正常')}>加载示例</Button></Empty>:state.value==='错误'?<div class="nc-retry"><Alert tone="error" title="读取失败" description="保留界面与用户输入，允许重试。"/><Button onClick={()=>status('正常')}>重试</Button></div>:<Alert tone="warning" title="离线 · 显示缓存" description="不提交真实业务，重新连接后再更新。"/>}</section>
          <section class="nc-card"><h3>05 · 弹层与操作完成</h3><div class="nc-controls"><Button onClick={()=>details('示例详情')}><SlidersHorizontal size={16}/>打开详情</Button><Button onClick={()=>toast.success('已保存示例偏好')}>显示反馈</Button></div></section>
        </div>
        <nav style={{display:mobile.value?"flex":"none"}} class="nc-tabbar" aria-label="移动端底部导航">{nav.map(n=><button key={n.label} aria-current={tab.value===n.label?'page':undefined} onClick={()=>tab.value=n.label}><n.icon size={21}/><span>{n.label}</span></button>)}</nav>
      </div>
    )}})
    return () => h('section',{class:'nc-root'},[
      h('header',{class:'nc-intro'},[
        h('div',{},[h('small','APPLE HIG · CROSS PLATFORM COMPONENTS'),h('h1','三端组件实验室'),h('p','同一套语义、三种平台交互。实际 Web 组件驱动演示；Android 与 iOS 原生交接代码独立提供，不模拟系统状态栏。')]),
        h('div',{class:'nc-platforms',role:'group','aria-label':'组件平台'},(['Web','Android','iOS'] as Platform[]).map(p=>h('button',{key:p,class:'hig-feedback','aria-pressed':p===platform.value,onClick:()=>platform.value=p},p)))
      ]),
      h('div',{class:'nc-layout'},[
        h('aside',{class:'nc-spec'},[
          h('h2',platform.value+' 规格'),
          h('div',[h('small','触控／控件目标'),h('strong',platform.value==='Android'?'48 dp':platform.value==='iOS'?'44 pt':'32–40 px')]),
          h('div',[h('small','导航'),h('strong',platform.value==='Web'?'侧栏与顶部工具条':'顶部导航＋底部标签')]),
          h('div',[h('small','通用反馈'),h('strong','120 / 200 / 260 ms')]),
          h('p','Web 使用项目 UI 组件与第三方桥接；原生 Android 遵循系统返回、TalkBack；iOS 使用 SwiftUI、Dynamic Type 与 VoiceOver。组件选择相同语义，但各平台保留真实系统交互。'),
          h('a',{href:'#components'},'Web 组件 API'),h('a',{href:'#components/third-party'},'第三方组件适配'),h('a',{href:'#components/android'},'Android / iOS 组件功能目录')
        ]),
        h(Device,{key:platform.value,platformValue:platform.value})
      ]),
      h(Dialog.Root,{open:open.value,onOpenChange:(v:boolean)=>open.value=v},{default:()=>h(Dialog.Portal,null,{default:()=>[
        h(Dialog.Backdrop),
        h(Dialog.Popup,{class:['nc-detail',mobile.value?'nc-detail-mobile':'']},{default:()=>[
          h(Dialog.Title,null,()=>detail.value),h(Dialog.Description,null,()=> '此处仅呈现组件交互，不打开真实资料或写入设置。'),
          h('div',{class:'nc-controls'},[h(Button,{onClick:()=>open.value=false},()=> '取消'),h(Button,{tone:'primary',variant:'solid',onClick:()=>{open.value=false;toast.success('已确认示例详情')}},()=> '完成')])
        ]})
      ]})})
    ])
  }
})