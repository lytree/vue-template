import { computed, defineComponent, ref, onBeforeUnmount, nextTick, watch, type PropType } from 'vue'
import { Upload, Pencil, FileText, List, RefreshCw, Search, X, ChevronLeft, ChevronRight, Monitor, Link, AlertCircle } from '@lucide/vue'
import { Dialog } from '../../../src/ui/components/Dialog'
import { button, frame, ic, empty } from './workflows'
import type { Screen } from './catalog'
import { lectureHref } from './lecture-model'
import './sync-workflows.css'
import { WholeA4Page } from './whole-paper-content'
import { wholePrintPages, wholePaperTitle } from './whole-paper-model'

const props = {screen:{type:Object as ()=>Screen,required:true as const}}
const stateLabels=['全部作业','待处理','执行中','失败 / 待核对','成功','已取消']
const shortcuts=[
 {name:'导入试卷',title:'文件导入与校对',scope:'试卷 / 文件',Icon:Upload},
 {name:'批改工作台',title:'人工批改',scope:'试卷 / 答卷',Icon:Pencil},
 {name:'作答记录',title:'历史答卷',scope:'答卷 / 题目',Icon:List},
]
const demoJobs=[
 {id:'local-1',name:'试卷导入校对',type:'导入',source:'本机会话',scope:'试卷 1 份',state:'成功',progress:100,detail:'本地合成文件解析完毕'},
 {id:'server-1',name:'AI 批改 · 示例任务',type:'批改',source:'服务端',scope:'2 / 4 题',state:'执行中',progress:50,detail:'合成持久任务，人工确认前不修改成绩'},
 {id:'server-2',name:'AI 批改 · 待核对',type:'批改',source:'服务端',scope:'1 / 3 题',state:'失败 / 待核对',progress:33,detail:'合成任务异常，不代表真实模型调用'},
 {id:'local-2',name:'完整性检查',type:'检查',source:'本机会话',scope:'20 题',state:'待处理',progress:0,detail:'仅本次演示会话'},
]
const taskTag=(label:string)=><span class={['fb-label','fb-task-tag',(label==='成功'||label==='已确认')&&'is-success',['待处理','失败 / 待核对','待批改','复核中'].includes(label)&&'is-warning']}>{label}</span>
export const TaskCenterCase=defineComponent({
 name:'FenbiTaskCenterCase',props:{...props,navigate:{type:Function as PropType<(s:string)=>void>,required:true}},
 setup(p){
  const jobs=ref(demoJobs.map(x=>({...x}))),source=ref('全部来源'),query=ref(''),filter=ref('全部作业'),focused=ref('server-1'),shortcut=ref<number|null>(null),failure=ref(false),confirmation=ref(false),notice=ref('')
  const scoped=computed(()=>jobs.value.filter(j=>source.value==='全部来源'||j.source===source.value))
  const visible=computed(()=>scoped.value.filter(j=>(filter.value==='全部作业'||j.state===filter.value)&&[j.name,j.detail,j.scope,j.source,j.type].join(' ').includes(query.value.trim())))
  const selected=computed(()=>jobs.value.find(j=>j.id===focused.value))
  const target=(kind:number)=>kind===1?'评分管理':kind===2?'答题记录与统计':'导入试卷'
  const openPanel=(kind:number)=>{shortcut.value=kind;notice.value=''}
  const workpanel=(kind:number)=><section class="fb-sync-panel">
   <div class="fb-task-subhead"><button class="fb-btn" onClick={()=>shortcut.value=null}><ChevronLeft size={16}/> 返回任务中心</button><strong>{shortcuts[kind]!.title}</strong>{button('打开完整工作台',()=>p.navigate(target(kind)),true)}</div>
   <div class="fb-task-workpanel">
    {kind===0&&<><div class="fb-task-drop"><Upload size={26}/><strong>拖入题包或点击选择文件</strong><span>支持 ZIP / JSON / Markdown · 合成校对示意，不读取本地文件</span></div>{['2026 国考行测真题包.zip · 120 题','资料分析月考补充卷.json · 40 题'].map(name=><div class="fb-listrow" key={name}><FileText size={18}/><span class="fb-listlabel"><b>{name}</b><small>合成文件结构校验，可进入导入预览校对</small></span></div>)}</>}
    {kind===1&&[['主观题 · 综合概括','待批改','12 分'],['主观题原稿 · 第 3 题','复核中','15 分'],['案例分析 · 第 2 题','已确认','10 分']].map(([title,tag,score])=><div class="fb-listrow" key={title}><Pencil size={18}/><span class="fb-listlabel"><b>{title}</b><small>满分 {score} · 显示评分细则与合成原稿证据</small></span>{taskTag(tag!)}</div>)}
    {kind===2&&[['2026 国考行测真题','86 分','正确率 82%'],['言语理解专项 · 第 11 套','78 分','正确率 76%'],['资料分析每日一练','92 分','正确率 90%']].map(([title,score,rate])=><div class="fb-listrow" key={title}><List size={18}/><span class="fb-listlabel"><b>{title}</b><small>仅统计有效作答及已评分记录；合成数据</small></span><strong>{score} · {rate}</strong></div>)}
   </div><p class="fb-muted">任务与编辑草稿分开；切换后可返回当前任务。合成操作，未提交实际数据。</p>
  </section>
  return()=><>{shortcut.value!==null?workpanel(shortcut.value):<section class="fb-task-workbench">
   <header class="fb-sync-catalog-head fb-task-catalog-header"><div><h3>任务中心</h3><p class="fb-muted">服务端作业可持续执行，本机会话作业不自动重放。</p></div></header>
   <div class="fb-task-shortcuts" aria-label="任务快捷入口">{shortcuts.map((s,i)=><button type="button" class={['fb-task-shortcut',i===0&&'is-primary']} aria-label={s.name} key={s.name} onClick={()=>openPanel(i)}><span class="fb-task-shortcut-icon"><s.Icon size={18}/></span><span><strong>{s.name}</strong><small>{s.title}</small></span><ChevronRight size={16} class="fb-task-shortcut-arrow"/></button>)}</div>
   <div class="fb-task-filterbar"><div class="fb-task-statuses" role="group" aria-label="任务状态">{stateLabels.map(x=><button type="button" class={['fb-task-chip',filter.value===x&&'is-active']} aria-pressed={filter.value===x} onClick={()=>filter.value=x}>{x} <small>{x==='全部作业'?scoped.value.length:scoped.value.filter(j=>j.state===x).length}</small></button>)}</div>
    <div class="fb-task-filtertools"><label class="fb-search"><Search size={15}/><input aria-label="搜索任务名称 / 范围 / 结果" placeholder="搜索任务名称 / 范围 / 结果" value={query.value} onInput={e=>query.value=(e.target as HTMLInputElement).value}/></label><select aria-label="任务来源" value={source.value} onChange={e=>source.value=(e.target as HTMLSelectElement).value}>{['全部来源','服务端','本机会话'].map(x=><option>{x}</option>)}</select>{ic(RefreshCw,'刷新任务',()=>{failure.value=false;notice.value='已刷新合成任务'})}{ic(AlertCircle,'模拟任务读取失败',()=>failure.value=true)}</div></div>
   {failure.value&&<p role="alert" class="fb-sync-warning">服务端任务暂未读取。{button('重试读取',()=>failure.value=false)}</p>}
   <div class="fb-sync-catalog fb-task-merged-body"><section class="fb-sync-panel"><div class="fb-sync-table" role="table" aria-label="任务目录">
    <div class="fb-sync-table-head" role="row"><span role="columnheader">任务</span><span role="columnheader">类型</span><span role="columnheader">内容 / 范围</span><span role="columnheader">状态</span><span role="columnheader">操作</span></div>
    {visible.value.map(j=><div class={['fb-sync-table-row',focused.value===j.id&&'fb-sync-selected']} role="row" key={j.id}><span role="cell"><b>{j.name}</b><small>{j.detail}</small></span><span role="cell">{j.source} · {j.type}</span><span role="cell">{j.scope}</span><span role="cell">{taskTag(j.state)} <small>{j.progress}%</small></span><span role="cell">{button('详情',()=>focused.value=j.id)}</span></div>)}
   </div>{!visible.value.length&&empty('暂无匹配任务。可以从上方导入试卷、进入批改工作台或检查和发布。')}</section>
   {selected.value&&<aside class="fb-sync-panel fb-task-inspector" aria-label="任务详情"><div class="fb-task-inspector-head"><b>任务详情</b>{ic(X,'关闭任务详情',()=>focused.value='')}</div><span class="fb-tag">{selected.value.source==='服务端'?'服务端持久任务':'本机会话'}</span><h3>{selected.value.name}</h3><p>{selected.value.state} · {selected.value.scope}</p><progress value={selected.value.progress} max={100} aria-label="任务执行进度"/><p class="fb-task-inspector-note">当前进度 {selected.value.progress}%</p><p class="fb-muted">{selected.value.detail}</p><div class="fb-actions">{button('继续处理',()=>openPanel(selected.value!.type==='批改'?1:selected.value!.type==='导入'?0:2),true)}</div>{selected.value.source==='服务端'&&<><p>AI 建议不等于人工最终成绩。</p>{selected.value.state==='执行中'?button('取消未开始题目',()=>confirmation.value=true):selected.value.state==='失败 / 待核对'?button('重试未成功',()=>{selected.value!.state='待处理';notice.value='仅模拟重试待处理状态'}):null}</>}</aside>}
   </div><footer class="fb-task-footer"><span>本机会话作业不自动重放；服务端作业可持续执行。</span><b>显示 {visible.value.length} / 共 {scoped.value.length} 项</b></footer>
  </section>}{notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}<Dialog.Root open={confirmation.value} onOpenChange={v=>confirmation.value=v}><Dialog.Backdrop/><Dialog.Popup size="sm"><Dialog.Title>取消尚未开始的题目？</Dialog.Title><Dialog.Description>已生成的结果不会撤销；本案例仅修改状态示例。</Dialog.Description><div class="fb-actions">{button('返回',()=>confirmation.value=false)}{button('确认取消',()=>{if(selected.value)selected.value.state='已取消';confirmation.value=false},true)}</div></Dialog.Popup></Dialog.Root></>
 }
})


const printModes=['学生版','练习解析版','教师版']
const modes=printModes
const printPageCount=wholePrintPages.length
export const ExportPreviewCase=defineComponent({name:'FenbiExportPreviewCase',props:{...props,paperTitle:{type:String,default:'资料分析 · 编辑示例卷'},paperId:{type:String,default:'editor-demo'}},setup(p){
 const native=p.screen.platform==='Android',open=ref(native),mode=ref(modes[0]!),phase=ref<'render'|'preview'|'download'|'ready'|'error'|'idle'>(native?'ready':'idle'),preview=ref(native),zoom=ref(1),page=ref(1),notice=ref(''),owner=ref('同一会话'),warnings=ref(false),fail=ref(false)
 let version=0,timer:ReturnType<typeof setTimeout>|undefined
 const invalidate=()=>{version++;if(timer)clearTimeout(timer);timer=undefined;phase.value='idle';preview.value=false;page.value=1;zoom.value=1}
 const request=(kind:'render'|'preview'|'download')=>{const generation=++version;phase.value=kind;notice.value='';timer=setTimeout(()=>{if(version!==generation||!open.value)return;if(fail.value){phase.value='error';return}phase.value='ready';if(kind==='preview')preview.value=true;if(kind==='download')notice.value='合成下载流程已就绪；没有真实 PDF 文件。';if(kind==='render'&&native)preview.value=true},200)}
 const reopen=()=>{invalidate();open.value=true;mode.value=modes[0]!;owner.value='同一会话';request('render')}
 const exportTrigger=ref<HTMLButtonElement|null>(null)
 const close=()=>{invalidate();open.value=false;void nextTick(()=>exportTrigger.value?.focus())}
 const busy=computed(()=>['render','preview','download'].includes(phase.value))
 const canRead=computed(()=>phase.value==='ready'&&owner.value==='同一会话')
 onBeforeUnmount(invalidate)
 const body=()=> <><div class="fb-segments" role="group" aria-label="答案模式">{modes.map(x=><button type="button" class={['fb-btn',mode.value===x&&'fb-primary']} aria-pressed={mode.value===x} disabled={busy.value} onClick={()=>{if(mode.value!==x){invalidate();mode.value=x;request('render')}}}>{x}</button>)}</div><p class="fb-muted">使用 Server 统一 Typst 排版；题目与作答记录保持不变。本案例只用合成页面。</p>{warnings.value&&<p class="fb-sync-warning" role="status">1 张图片未导入或不可访问，将显示占位提示；1 个公式排版失败，将显示原始 TeX。其余内容仍可导出。</p>}{phase.value==='error'&&<p role="alert" class="fb-sync-warning">排版或预览失败，可重试，不能复用旧会话结果。</p>}{owner.value!=='同一会话'&&<p role="alert" class="fb-sync-warning">登录或试卷已变化，请重新导出。</p>}{busy.value?<p role="status">{phase.value==='render'?'正在生成 PDF，请稍候…':phase.value==='preview'?'正在读取逐页预览…':'正在下载 PDF…'}</p>:canRead.value?<p role="status">PDF 已就绪 · {printPageCount} 页（12题合成样卷）</p>:null}{preview.value&&canRead.value&&<><div class="fb-row"><div class="fb-segments" role="group" aria-label="预览缩放">{[0.75,1,1.25].map(x=><button type="button" class={['fb-btn',zoom.value===x&&'fb-primary']} aria-pressed={zoom.value===x} onClick={()=>zoom.value=x}>{Math.round(x*100)}%</button>)}</div>{native&&<div class="fb-actions"><button class="fb-btn" aria-label="上一页" disabled={page.value===1} onClick={()=>page.value--}><ChevronLeft size={17}/></button><span>{page.value} / {printPageCount}</span><button class="fb-btn" aria-label="下一页" disabled={page.value===printPageCount} onClick={()=>page.value++}><ChevronRight size={17}/></button></div>}</div><div class="fb-sync-preview" style={{'--fb-print-zoom':String(zoom.value)}}>{(native?[page.value]:wholePrintPages.map(p=>p.number)).map(n=><WholeA4Page key={n} page={n} mode={mode.value} paperTitle={wholePaperTitle}/>)}</div></>}{notice.value&&<p role="status">{notice.value}</p>}<div class="fb-actions fb-sync-testcontrols">{button('模拟资源缺失',()=>warnings.value=!warnings.value)}{button(fail.value?'取消模拟失败':'模拟排版失败',()=>fail.value=!fail.value)}{button('模拟会话切换',()=>{invalidate();owner.value='已变化'})}</div></>
 const foot=()=> <div class="fb-actions fb-sync-footer">{button('关闭',close)}{!native&&<a class="fb-btn" href={lectureHref(p.paperId)} target="_blank" rel="noopener">制作 PPTX</a>}{(phase.value==='error'||owner.value!=='同一会话')&&button('重试',()=>{owner.value='同一会话';request('render')})}{!native&&button(preview.value?'刷新预览':'逐页预览',()=>request('preview'),false,!canRead.value||busy.value)}{button(native?'使用系统应用打开':'下载 PDF',()=>request('download'),true,!canRead.value||busy.value)}</div>
 return()=>frame(p.screen,<>{(!native||!open.value)&&<section class="fb-sync-panel"><h3>A4 打印 / PDF · {p.paperTitle}</h3><p>学生版、练习解析版、教师版，生成后可逐页预览和下载。已关闭窗口不会接受旧任务结果。</p><button ref={exportTrigger} type="button" class="fb-btn fb-primary" onClick={reopen}>打开导出</button></section>}{native&&open.value?<section class="fb-sync-panel"><h3>试卷打印预览 · {p.paperTitle}</h3>{body()}{foot()}</section>:!native&&<Dialog.Root open={open.value} onOpenChange={v=>v?reopen():close()}><Dialog.Backdrop/><Dialog.Popup size="lg" class="fb-sync-export"><Dialog.Title>A4 打印 / PDF · {p.paperTitle}</Dialog.Title><Dialog.Description>异步导出结果仅属于当前模拟试卷、答案模式和会话。</Dialog.Description>{body()}{foot()}</Dialog.Popup></Dialog.Root>}</>)
}})

type RecordSummary={total:number;answered:number;correct:number;partial:number;pendingAnswer?:number;pendingReview?:number}
type RecordAnswer={userAnswer:string;correct?:boolean;partial?:boolean;pending?:boolean;pendingReview?:boolean}
export function gradedResults(r:RecordSummary,answers?:RecordAnswer[]){
 if(answers){const graded=answers.filter(a=>a.userAnswer.trim()&&!a.pending&&!a.pendingReview);return {wrong:String(graded.filter(a=>!a.correct&&!a.partial).length),accuracy:graded.length?Math.round(graded.filter(a=>a.correct).length/graded.length*100)+'%':'—'}}
 if(r.pendingReview||r.pendingAnswer||!Number.isInteger(r.answered)||r.answered<r.correct+r.partial||r.answered>r.total)return {wrong:'—',accuracy:'—'}
 return {wrong:String(r.answered-r.correct-r.partial),accuracy:r.answered?Math.round(r.correct/r.answered*100)+'%':'—'}
}
const reportRows:RecordAnswer[]=[{userAnswer:'A',correct:false},{userAnswer:'B',correct:true},{userAnswer:'',correct:false},{userAnswer:'原稿',pendingReview:true},{userAnswer:'人工确认',partial:true}]
export const ReportCase=defineComponent({name:'FenbiReportCase',props:{...props,navigate:{type:Function as PropType<(s:string)=>void>,required:true}},setup(p){
 const mode=ref('逐题详情')
 const summary={total:5,answered:4,correct:1,partial:1,pendingReview:1}
 const results=computed(()=>gradedResults(summary,mode.value==='逐题详情'?reportRows:undefined))
 return()=>frame(p.screen,<><div class="fb-sync-panel"><div class="fb-row"><h3>综合练习 · 合成答卷</h3><span class="fb-tag">已交卷 · 含待评</span></div><div class="fb-segments">{['逐题详情','仅汇总'].map(x=><button class={['fb-btn',mode.value===x&&'fb-primary']} aria-pressed={mode.value===x} onClick={()=>mode.value=x}>{x}</button>)}</div><div class="fb-stats">{[['一共','5'],['答对','1'],['答错',results.value.wrong],['正确率',results.value.accuracy],['未答','1'],['待人工评阅','1']].map(([k,v])=><div class="fb-tile"><small>{k}</small><strong>{v}</strong></div>)}</div><p class="fb-muted">未答与待补答案/待人工评阅不计错题或正确率分母；仅汇总无法确认交集时显示“—”。部分得分不算全错。</p></div><section class="fb-sync-panel"><h3>考试情况 · 按题型</h3>{mode.value==='逐题详情'&&reportRows.map((a,i)=><div class="fb-row fb-subsection" key={i}><span>第 {i+1} 题</span><span class="fb-tag">{!a.userAnswer?'未答':a.pendingReview?'待人工评阅':a.partial?'部分得分':a.correct?'正确':'错误'}</span></div>)}{button('查看解析',()=>p.navigate(p.screen.platform==='Android'?'解析首页':p.screen.platform==='编辑后台'?'评分管理':'全卷解析'),true)}</section></>)
}})

export const RemoteAdminCase=defineComponent({name:'FenbiRemoteAdminCase',props,setup(p){
 const remote=ref(false),notice=ref(''),reachable=ref(true),running=ref(true),checking=ref(false),timer=ref<ReturnType<typeof setTimeout>>()
 const status=computed(()=>checking.value?'检测中':remote.value?(reachable.value?'已连接':'未连接'):(running.value?'运行中':'未启动'))
 const refresh=()=>{checking.value=true;if(timer.value)clearTimeout(timer.value);timer.value=setTimeout(()=>checking.value=false,200)}
 onBeforeUnmount(()=>{if(timer.value)clearTimeout(timer.value)})
 return()=>frame(p.screen,<><div class="fb-sync-panel"><div class="fb-row"><div><h3>服务概览</h3><span role="status" class="fb-tag">{status.value}</span><p class="fb-muted">{remote.value?'远程模式下由对方主机负责进程':'本地模拟服务状态'}</p></div><div class="fb-segments">{['本地','远程'].map(x=><button class={['fb-btn',(remote.value===(x==='远程'))&&'fb-primary']} aria-pressed={remote.value===(x==='远程')} onClick={()=>{remote.value=x==='远程';refresh()}}>{x}</button>)}</div></div><div class="fb-actions">{button('启动',()=>running.value=true,false,remote.value||running.value)}{button('停止',()=>running.value=false,false,remote.value||!running.value)}{button('重启',()=>refresh(),false,remote.value||!running.value)}{button('刷新',refresh)}{remote.value&&button('模拟连接'+(reachable.value?'失败':'恢复'),()=>{reachable.value=!reachable.value;refresh()})}{button('打开管理台',()=>notice.value='合成管理台入口，不访问主机',true,remote.value?!reachable.value:!running.value)}</div></div><div class="fb-admin-grid"><section class="fb-card"><h3><Monitor size={17}/> 服务端</h3><p>地址：{remote.value?'https://demo.invalid':'http://127.0.0.1:0000'}</p><p>模式：{remote.value?'远程':'本地'}</p><p>运行状态：{status.value}</p></section><section class="fb-card"><h3>渲染能力</h3><p>{remote.value&&!reachable.value?'— 未取得能力信息':'合成能力状态'}</p><p>公式 / 整卷导出</p></section><section class="fb-card"><h3>管理员凭据</h3><p>账号：demo</p><p>密码：••••••••</p></section></div><p class="fb-muted">合成地址；不启动/停止服务，不读取凭据或服务器。</p>{notice.value&&<p role="status">{notice.value}</p>}</>)
}})

export const GeometryCase=defineComponent({name:'FenbiGeometryHistoryCase',props,setup(p){
 const version=ref('冻结来源有效'),view=ref('主视图'),wire=ref(false)
 const valid=computed(()=>version.value==='冻结来源有效')
 return()=>frame(p.screen,<div class="fb-sync-panel"><div class="fb-row"><span class="fb-tag">历史复核 · {valid.value?'已验证绑定':'回退原题图'}</span>{button('复位',()=>{view.value='主视图';wire.value=false})}</div><label class="fb-row">来源状态<select aria-label="历史模型来源状态" value={version.value} onChange={e=>version.value=(e.target as HTMLSelectElement).value}>{['冻结来源有效','缺少来源版本','指纹不匹配','题号不一致'].map(x=><option>{x}</option>)}</select></label><div class="fb-card fb-geometry"><svg viewBox="0 0 280 200" role="img" aria-label={valid.value?'可信演示模型':'当前题干原图（合成）'}><g fill={wire.value||!valid.value?'none':'var(--fb-tint)'} stroke="var(--fb-primary)" stroke-width="2" stroke-linejoin="round">{valid.value&&view.value!=='主视图'?<rect x="75" y="45" width={view.value==='俯视图'?140:90} height="110"/>:<><path d="M58 64 143 28 225 67 141 105Z"/><path d="M58 64 141 105 141 170 58 128Z"/><path d="M141 105 225 67 225 133 141 170Z"/></>}</g></svg>{valid.value?<div class="fb-actions">{['主视图','俯视图','左视图'].map(x=>button(x,()=>view.value=x,view.value===x))}{button('线框',()=>wire.value=!wire.value,wire.value)}</div>:<p role="status">历史来源不可验证，仅显示当前题干可信图像，不加载旧模型或伪造快照。</p>}</div><p class="fb-muted">静态合成示例；不表示实际 mesh 验证或渲染通过。</p></div>)
}})

export const LoginCase=defineComponent({name:'FenbiLoginCase',props,setup(p){
 const server=ref('https://demo.invalid'),account=ref(''),password=ref(''),state=ref(''),offline=ref(false)
 return()=>frame(p.screen,<section class="fb-sync-panel fb-sync-login"><span class="fb-square"><Link size={22}/></span><h3>连接学习中心</h3><p class="fb-muted">本机学习记录与当前中心账号隔离；这里只模拟登录和离线状态。</p><form onSubmit={e=>{e.preventDefault();state.value=offline.value?'服务不可达 · 可继续本地学习':'合成登录表单通过，未连接真实中心';password.value=''}}><label>服务地址<input class="fb-input" aria-label="服务地址" value={server.value} onInput={e=>server.value=(e.target as HTMLInputElement).value} required/></label><label>账号<input class="fb-input" aria-label="账号" value={account.value} onInput={e=>account.value=(e.target as HTMLInputElement).value} required/></label><label>示例密码<input class="fb-input" aria-label="示例密码" type="password" value={password.value} onInput={e=>password.value=(e.target as HTMLInputElement).value} required autocomplete="off"/></label><button type="submit" class="fb-btn fb-primary">登录</button></form>{button(offline.value?'模拟服务恢复':'模拟离线',()=>offline.value=!offline.value)}{state.value&&<p role="status">{state.value}</p>}</section>)
}})

export const PaperConfigCase=defineComponent({name:'FenbiPaperConfigCase',props,setup(p){
 const configTrigger=ref<HTMLButtonElement|null>(null)
 const closeConfig=()=>{open.value=false;void nextTick(()=>configTrigger.value?.focus())}
 const open=ref(false),profile=ref('综合练习'),raw=ref('{"customKey":"保留"}'),error=ref(''),layout=ref('跟随 App 默认'),duration=ref('30'),score=ref('100'),sourceKind=ref('专项训练'),year=ref('2026'),region=ref(''),batch=ref(false),chars=ref('含标点'),countUnit=ref('chars'),settings=ref<string[]>([]),note=ref(''),target=ref('未选择'),moved=ref('')
 const lastValid=ref<Record<string,unknown>>({customKey:'保留'})
 const validate=(v:string)=>{raw.value=v;try{const x=JSON.parse(v);if(!x||typeof x!=='object'||Array.isArray(x))throw new Error();lastValid.value=x;error.value=''}catch{error.value='配置须为有效 JSON 对象；保留上一个有效值。'}}
 watch([layout,duration,score,chars,countUnit,settings,note],()=>{
  const patch={materialLayout:layout.value,charCount:chars.value==='含标点'?'including_punctuation':'excluding_punctuation',countUnit:countUnit.value,durationMin:Number(duration.value),totalScore:Number(score.value),hardMax:settings.value.includes('字数上限硬限制'),allowHandwriting:settings.value.includes('允许手写作答（App 端暂未开放）'),calculator:settings.value.includes('允许计算器'),scratch:settings.value.includes('允许草稿纸'),note:note.value}
  lastValid.value={...lastValid.value,...patch}
  if(!error.value)raw.value=JSON.stringify(lastValid.value,null,2)
 })
 return()=>frame(p.screen,<><button ref={configTrigger} class="fb-btn fb-primary" type="button" onClick={()=>open.value=true}>打开卷配置</button><Dialog.Root open={open.value} onOpenChange={v=>v?open.value=true:closeConfig()}><Dialog.Backdrop/><Dialog.Popup size="md" class="fb-sync-config"><Dialog.Title>卷配置</Dialog.Title><Dialog.Description>仅本工作表配置；不会改题目科目、考试记录或正式服务。未知配置键保留。</Dialog.Description><section class="fb-sync-panel"><h3>所属试卷分组</h3><label>目标试卷分组<select value={target.value} onChange={e=>target.value=(e.target as HTMLSelectElement).value}>{["未选择","合成组 A","合成组 B"].map(x=><option>{x}</option>)}</select></label>{button("模拟移动工作表",()=>moved.value="合成工作表已选择 "+target.value,false,target.value==="未选择")}{moved.value&&<p role="status">{moved.value}</p>}</section><section class="fb-sync-panel"><h3>来源信息</h3><label>卷种<select value={sourceKind.value} onChange={e=>sourceKind.value=(e.target as HTMLSelectElement).value}>{["专项训练","历年真题","模拟卷"].map(x=><option>{x}</option>)}</select></label><label>考试年份<input class="fb-input" value={year.value} onInput={e=>year.value=(e.target as HTMLInputElement).value}/></label><label>考试地区<input class="fb-input" value={region.value} onInput={e=>region.value=(e.target as HTMLInputElement).value}/></label><label class="fb-sync-check"><input type="checkbox" checked={batch.value} onChange={e=>batch.value=(e.target as HTMLInputElement).checked}/> 来源信息应用到本组合成卷</label></section><section class="fb-sync-panel"><h3>卷型及常用配置</h3><label>卷型<select value={profile.value} onChange={e=>profile.value=(e.target as HTMLSelectElement).value}>{['综合练习','行测','申论','语文','数学','英语'].map(x=><option>{x}</option>)}</select></label><label>材料布局<select value={layout.value} onChange={e=>layout.value=(e.target as HTMLSelectElement).value}>{['跟随 App 默认','随题内联','弹出材料','答题页就地分屏'].map(x=><option>{x}</option>)}</select></label><label>字数口径<select value={chars.value} onChange={e=>chars.value=(e.target as HTMLSelectElement).value}>{["含标点","不含标点"].map(x=><option>{x}</option>)}</select></label><label>计数单位<select value={countUnit.value} onChange={e=>countUnit.value=e.target.value}><option value="chars">按字（默认）</option><option value="words">按英文词（英语卷）</option></select></label><label>考试时长（分钟）<input class="fb-input" type="number" min="1" value={duration.value} onInput={e=>duration.value=(e.target as HTMLInputElement).value}/></label><label>卷面总分<input class="fb-input" type="number" min="1" value={score.value} onInput={e=>score.value=(e.target as HTMLInputElement).value}/></label>{["字数上限硬限制","允许手写作答（App 端暂未开放）","允许计算器","允许草稿纸"].map(x=><label class="fb-sync-check" key={x}><input type="checkbox" checked={settings.value.includes(x)} onChange={()=>settings.value=settings.value.includes(x)?settings.value.filter(k=>k!==x):[...settings.value,x]}/>{x}</label>)}<label>卷级说明<textarea class="fb-input" value={note.value} onInput={e=>note.value=e.target.value}/></label>{profile.value==="申论"&&<p class="fb-muted">独立草稿与发布快照，门控默认关闭；只预览配置状态。</p>}</section><section class="fb-sync-panel"><h3>高级 JSON</h3><textarea class="fb-input" aria-label="高级 JSON" rows={4} value={raw.value} onInput={e=>validate(e.target.value)}/>{error.value&&<><p role="alert">{error.value}</p><pre aria-label="上一个有效配置">{JSON.stringify(lastValid.value,null,2)}</pre></>}</section>{button('关闭卷配置',closeConfig,true)}</Dialog.Popup></Dialog.Root></>)
}})
