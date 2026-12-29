import { defineComponent, ref, type PropType } from 'vue'
import { ArrowLeft, CalendarDays, Search, FolderOpen, FileUp, CheckSquare, Columns3, KeyRound, FileText, BookOpen, CircleUserRound, House, Settings, Sun, Moon, LayoutDashboard, List, Pencil, ChartNoAxesColumn, PanelLeftClose, PanelLeftOpen, Bell, Download, Users, ShieldCheck, ClipboardList } from '@lucide/vue'
import './platform-shells.css'
type LinkBuilder = (page:string)=>string
const demoHref: LinkBuilder = page => '#preview/'+page
const ThemeAction=defineComponent({setup(){const dark=ref(document.documentElement.classList.contains('dark'));return ()=> <button type="button" class="hig-icon-action" aria-label="切换明暗" title="切换明暗" onClick={()=>{dark.value=!dark.value;document.documentElement.classList.toggle('dark',dark.value);localStorage.setItem('mist-demo',dark.value?'dark':'light')}}>{dark.value?<Sun size={19}/>:<Moon size={19}/>}</button>}})
const androidTabs=[{key:'home',name:'今日',icon:House},{key:'hub',name:'工具',icon:BookOpen},{key:'profile',name:'我的',icon:CircleUserRound}]
export const AndroidShell=defineComponent({
  props:{page:{type:String,required:true},platform:{type:String as PropType<'Android'|'iOS'>,default:'Android'},hrefFor:{type:Function as PropType<LinkBuilder>,default:demoHref}},
  setup(props,{slots}){
    const title=()=>({home:'今日',hub:'功能中心',detail:'任务详情',profile:'个人中心',settings:'偏好设置',notifications:'通知中心',offline:'离线与下载',search:'全局搜索',calendar:'日历日程',login:'账号登录'} as Record<string,string>)[props.page]??'拾光'
    const parent=()=>props.page==='detail'?'home':props.page==='settings'||props.page==='notifications'?'profile':props.page==='offline'||props.page==='search'?'hub':props.page==='calendar'?'home':props.page==='login'?'profile':''
    return ()=> <div class={['hig-android-shell',props.platform==='iOS'&&'hig-ios-shell']} data-mobile-platform={props.platform}>
      <header class="hig-mobile-toolbar">
        {parent()?<a class="hig-icon-action" href={props.hrefFor('android/'+parent())} aria-label="返回"><ArrowLeft size={22}/></a>:<span class="hig-mobile-brand">拾光</span>}
        <strong>{title()}</strong><div class="hig-actions">
          {props.page==='profile'&&<a class="hig-icon-action" href={props.hrefFor('android/settings')} aria-label="偏好设置"><Settings size={20}/></a>}
          {props.page==='profile'&&<a class="hig-icon-action" href={props.hrefFor('android/notifications')} aria-label="通知中心"><Bell size={20}/></a>}
          {props.page==='hub'&&<a class="hig-icon-action" href={props.hrefFor('android/offline')} aria-label="离线与下载"><Download size={20}/></a>}
          {props.page==='home'&&<a class="hig-icon-action" href={props.hrefFor('android/calendar')} aria-label="日历日程"><CalendarDays size={20}/></a>}{props.page==='home'&&<a class="hig-icon-action" href={props.hrefFor('android/detail')} aria-label="任务详情"><BookOpen size={20}/></a>}{props.page==='hub'&&<a class="hig-icon-action" href={props.hrefFor('android/search')} aria-label="全局搜索"><Search size={20}/></a>}<ThemeAction/>
        </div>
      </header>
      <div class="hig-mobile-content">{slots.default?.()}</div>
      {!parent()&&<nav class="hig-mobile-tabs" aria-label="应用主导航">{androidTabs.map(t=><a key={t.key} href={props.hrefFor('android/'+t.key)} aria-current={props.page===t.key?'page':undefined}><t.icon size={22}/><span>{t.name}</span></a>)}</nav>}
    </div>
  }
})
const desktopPages=[{key:'dashboard',title:'工作台',icon:LayoutDashboard},{key:'table',title:'项目列表',icon:List},{key:'edit',title:'编辑表单',icon:Pencil},{key:'analytics',title:'分析',icon:ChartNoAxesColumn},{key:'members',title:'成员管理',icon:Users},{key:'audit',title:'操作日志',icon:ShieldCheck},{key:'jobs',title:'任务中心',icon:ClipboardList},{key:'resources',title:'资源管理',icon:FolderOpen},{key:'import',title:'批量导入',icon:FileUp},{key:'approvals',title:'审批中心',icon:CheckSquare},{key:'kanban',title:'项目看板',icon:Columns3},{key:'roles',title:'角色权限',icon:KeyRound},{key:'record',title:'详情与操作',icon:FileText},{key:'settings',title:'系统设置',icon:Settings}]
export const SaasShell=defineComponent({
  props:{page:{type:String,required:true},hrefFor:{type:Function as PropType<LinkBuilder>,default:demoHref}},
  setup(props,{slots}){const collapsed=ref(false);return ()=> <div class={['hig-desktop-shell',collapsed.value&&'hig-sidebar-collapsed']} data-apple-density="compact">
    <aside class="hig-desktop-sidebar"><div class="hig-sidebar-brand"><span class="hig-brand-mark">M</span><b>MIST Studio</b></div><small>工作空间</small>
      <nav aria-label="工作台导航">{desktopPages.map(t=><a key={t.key} href={props.hrefFor('saas/'+t.key)} aria-label={t.title} title={t.title} aria-current={props.page===t.key?'page':undefined}><t.icon size={18}/><span>{t.title}</span></a>)}</nav><div class="hig-sidebar-foot">本地模板 · 示例数据</div>
    </aside><div class="hig-desktop-main"><header class="hig-desktop-toolbar"><button type="button" class="hig-icon-action" aria-label="切换侧栏" aria-expanded={!collapsed.value} onClick={()=>collapsed.value=!collapsed.value}>{collapsed.value?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button><b>{desktopPages.find(t=>t.key===props.page)?.title||'工作台'}</b><span class="hig-toolbar-spacer"/><ThemeAction/></header><div class="hig-desktop-content">{slots.default?.()}</div></div>
  </div>}
})
