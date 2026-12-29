import { computed, defineComponent, ref, type PropType } from 'vue'
import { Activity, ArrowDownRight, ArrowUpRight, ChevronRight, ClipboardList, Settings, ShoppingCart, Timer, Users, Wallet, ListFilter, Search, SquarePen } from '@lucide/vue'
import './workbench.css'
export type WorkbenchDestination = 'table' | 'edit' | 'settings'
const metrics=[
 {label:'活跃用户',value:[12846,85623,327412],suffix:'人',trend:[12.4,8.2,15.1],icon:Users},
 {label:'订单数量',value:[3271,19242,78261],suffix:'笔',trend:[8.1,11.2,9.3],icon:ShoppingCart},
 {label:'成交额',value:[98420,581400,2365120],suffix:'元',trend:[-3.2,6.5,12.8],icon:Wallet},
 {label:'平均响应时间',value:[184,179,191],suffix:'ms',trend:[-6.7,-4.4,1.6],icon:Timer},
]
const periods=['今日','近 7 日','近 30 日']
const trendData=[[38,52,44,66,58,74,62,88,70,96,82,100],[46,55,42,71,64,81,93],[34,41,49,40,63,70,57,82,76,89,96,100]]
const activities=[
 {user:'林晚',action:'创建了订单',target:'#20240910-0042',time:'2 分钟前',kind:'订单'},
 {user:'周予安',action:'更新了商品',target:'在线教育套餐 Pro',time:'18 分钟前',kind:'编辑'},
 {user:'许知遥',action:'发布了报表',target:'经营月报',time:'1 小时前',kind:'编辑'},
 {user:'陈墨',action:'处理了退款',target:'客户订单 #8891',time:'3 小时前',kind:'订单'},
 {user:'系统',action:'完成了每日备份',target:'全量数据 2.4 GB',time:'6 小时前',kind:'系统'},
]
const shortcuts=[
 {key:'table' as const,title:'查询表格',desc:'筛选、分页、处理记录',icon:ClipboardList},
 {key:'edit' as const,title:'表单页',desc:'编辑与验证业务字段',icon:SquarePen},
 {key:'settings' as const,title:'系统设置',desc:'账户权限及偏好设置',icon:Settings},
]
export const WorkbenchView=defineComponent({
 props:{name:{type:String,default:'管理员'},hrefFor:{type:Function as PropType<(key:WorkbenchDestination)=>string>,default:(key:WorkbenchDestination)=>'#preview/saas/'+key},navigate:Function as PropType<(key:WorkbenchDestination)=>void>},
 setup(props){
  const period=ref(0), query=ref(''), filter=ref('全部')
  const rows=computed(()=>activities.filter(a=>(filter.value==='全部'||a.kind===filter.value)&&[a.user,a.action,a.target].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())))
  return()=> <main class="mist-workbench">
    <header class="wb-heading"><div><small>WORKSPACE / OVERVIEW</small><h1>你好，{props.name}</h1><p>查看概览、快速处理工作和最近动态。以下为示例数据。</p></div><div class="wb-segments" role="group" aria-label="统计时间范围">{periods.map((p,i)=><button key={p} aria-pressed={period.value===i} onClick={()=>period.value=i}>{p}</button>)}</div></header>
    <div class="wb-metrics">{metrics.map(m=><article class="wb-card wb-stat" key={m.label}><div class="wb-stat-title"><m.icon size={19}/>{m.label}</div><div class="wb-value">{m.value[period.value]!.toLocaleString('zh-CN')} <small>{m.suffix}</small></div><div class={['wb-trend',m.trend[period.value]!>=0?'up':'down']}>{m.trend[period.value]!>=0?<ArrowUpRight size={14}/>:<ArrowDownRight size={14}/>} {Math.abs(m.trend[period.value]!)}% <span>较上一周期</span></div></article>)}</div>
    <section class="wb-content">
      <article class="wb-card wb-overview"><div class="wb-card-head"><div><h2>快捷操作</h2><p>打开当前工作台已有功能</p></div></div><div class="wb-shortcuts">{shortcuts.map(s=><a key={s.key} href={props.hrefFor(s.key)} onClick={e=>{if(props.navigate&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();props.navigate(s.key)}}}><s.icon size={19}/><span><b>{s.title}</b><small>{s.desc}</small></span><ChevronRight size={15}/></a>)}</div>
      <div class="wb-card-head wb-trend-head"><div><h2>业务趋势</h2><p>{periods[period.value]} · 相对变化</p></div><span class="wb-label">合成样本</span></div>
      <div class="wb-chart" role="img" aria-label={periods[period.value]+'趋势：'+trendData[period.value]!.join('、')}>{trendData[period.value]!.map((v,i)=><div key={i} title={String(v)} style={{height:v+'%'}}/>)}</div><div class="wb-axis"><span>周期起点</span><span>周期末尾</span></div>
      </article>
      <article class="wb-card wb-events"><div class="wb-card-head"><div><h2>最近动态</h2><p>{rows.value.length} 条记录</p></div><ListFilter size={19}/></div><div class="wb-filter"><label><Search size={16}/><input type="search" aria-label="搜索动态" placeholder="搜索人员或操作" value={query.value} onInput={e=>query.value=(e.target as HTMLInputElement).value}/></label><select aria-label="动态类型" value={filter.value} onChange={e=>filter.value=(e.target as HTMLSelectElement).value}>{['全部','订单','编辑','系统'].map(k=><option value={k}>{k}</option>)}</select></div>
      {rows.value.length?<ul>{rows.value.map(a=><li key={a.target}><span class="wb-event-icon"><Activity size={15}/></span><div><b>{a.user}</b> {a.action}<strong>{a.target}</strong><small>{a.time}</small></div></li>)}</ul>:<div class="wb-empty" role="status"><Search size={25}/><p>没有匹配的动态</p><button onClick={()=>{query.value='';filter.value='全部'}}>清除筛选</button></div>}
      </article>
    </section>
    <p class="wb-note">示例工作台 · 时间范围与筛选仅改变本页样本，不访问业务后台。</p>
  </main>
 }
})
export default WorkbenchView
