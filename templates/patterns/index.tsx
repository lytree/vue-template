import { computed, defineComponent, nextTick, onBeforeUnmount, ref } from 'vue'
import { Alert, AlertDialog, Button, Empty, Input, Progress, SkeletonItem, Tag } from '@/ui'
import { CheckCircle, FileText, Folder, RefreshCw, WifiOff, Shield, Search, Trash2, Clock } from '@lucide/vue'
import './patterns.css'

type ListState='ready'|'empty'|'loading'|'error'|'offline'|'forbidden'
type FormState='editing'|'invalid'|'saving'|'conflict'|'saved'
type TaskState='idle'|'running'|'paused'|'failed'|'done'|'cancelled'
const exampleRows=[
  {id:1,name:'课程笔记.pdf',kind:'文档',size:'2.4 MB'},
  {id:2,name:'练习资料',kind:'文件夹',size:'—'},
  {id:3,name:'复习记录',kind:'学习记录',size:'48 KB'}
]
const states:{id:ListState;label:string}[]=[{id:'ready',label:'正常'},{id:'loading',label:'加载'},{id:'empty',label:'空列表'},{id:'error',label:'失败'},{id:'offline',label:'离线'},{id:'forbidden',label:'无权限'}]
const patterns=[
  {id:'browse',label:'列表与检索',desc:'加载 / 空状态 / 筛选 / 离线缓存 / 无权限'},
  {id:'edit',label:'表单与同步冲突',desc:'校验 / 保存 / 版本冲突 / 保留本地草稿'},
  {id:'confirm',label:'确认与撤销',desc:'范围预告 / 明确取消 / 有限撤销'},
  {id:'task',label:'任务进度',desc:'等待 / 暂停 / 失败重试 / 完成'},
] as const

export default defineComponent({
  name:'AppleHigInteractionPatterns',
  setup(){
    const pattern=ref<typeof patterns[number]['id']>('browse'), narrow=ref(false)
    const state=ref<ListState>('ready'), keyword=ref(''), rows=ref(exampleRows.slice()), listOutput=ref('')
    const formState=ref<FormState>('editing'), original=ref('资料分析 · 第一组'), draft=ref(original.value)
    const remote=ref('资料分析 · 已在另一端更新'), revision=ref(1), basedOn=ref(1)
    const modal=ref(false), selected=ref([1,3]), deleted=ref<typeof exampleRows>([]), confirmationOutput=ref('')
    const task=ref<TaskState>('idle'), percent=ref(0), attempt=ref(0), failOnce=ref(true)
    const visible=computed(()=>state.value==='empty'?[]:exampleRows.filter(x=>x.name.includes(keyword.value)))
    const dirty=computed(()=>draft.value!==original.value)
    const timers=new Set<ReturnType<typeof setTimeout>>()
    function later(fn:()=>void,ms:number){const id=setTimeout(()=>{timers.delete(id);fn()},ms);timers.add(id)}
    function resetTimers(){for(const t of timers)clearTimeout(t);timers.clear()}
    let listVersion=0, formVersion=0, taskVersion=0
    onBeforeUnmount(resetTimers)
    function changeList(s:ListState){++listVersion;state.value=s;listOutput.value='';keyword.value=''}
    function load(){const v=++listVersion;state.value='loading';listOutput.value='';later(()=>{if(v!==listVersion)return;state.value='ready';listOutput.value='已重新获取 3 项示例记录'},450)}
    function switchPattern(id:typeof pattern.value){resetTimers();++listVersion;++formVersion;++taskVersion;pattern.value=id;modal.value=false;if(state.value==='loading')state.value='ready';if(formState.value==='saving')formState.value='editing';if(task.value==='running')task.value='paused'}
    function save(){if(!draft.value.trim()){formState.value='invalid';nextTick(()=>document.querySelector<HTMLInputElement>('#pattern-title')?.focus());return}
      const v=++formVersion;formState.value='saving';later(()=>{if(v!==formVersion)return;if(basedOn.value!==revision.value){formState.value='conflict';return}original.value=draft.value.trim();draft.value=original.value;revision.value++;basedOn.value=revision.value;formState.value='saved'},450)}
    function syncRemote(){++formVersion;revision.value++;remote.value='资料分析 · 另一端版本 '+revision.value;formState.value='conflict'}
    function acceptRemote(){original.value=remote.value;draft.value=remote.value;basedOn.value=revision.value;formState.value='editing'}
    function keepDraft(){original.value=remote.value;basedOn.value=revision.value;formState.value='editing'}
    function remove(){const ids=new Set(selected.value);deleted.value=rows.value.filter(x=>ids.has(x.id));rows.value=rows.value.filter(x=>!ids.has(x.id));selected.value=[];modal.value=false;confirmationOutput.value='已移除 '+deleted.value.length+' 项；可撤销'}
    function undo(){rows.value=[...rows.value,...deleted.value].sort((a,b)=>a.id-b.id);deleted.value=[];confirmationOutput.value='已恢复原有记录'}
    function advance(v:number){later(()=>{if(v!==taskVersion||task.value!=='running')return;percent.value=Math.min(100,percent.value+20);if(failOnce.value&&percent.value>=60){failOnce.value=false;task.value='failed';return}if(percent.value===100){task.value='done';return}advance(v)},500)}
    function begin(){if(task.value==='idle'||task.value==='cancelled'||task.value==='done'){percent.value=0;failOnce.value=true}attempt.value++;task.value='running';advance(++taskVersion)}
    function pause(){task.value='paused';++taskVersion}
    function cancel(){task.value='cancelled';++taskVersion;percent.value=0}
    function section(title:string,caption:string,Icon:any){return <header class="hp-heading"><span class="hp-heading-icon"><Icon size={22}/></span><div><h2>{title}</h2><p>{caption}</p></div></header>}
    function browse(){return <>
      {section('资源与学习记录','同一表面明确区分加载、筛选与真实空列表。',Folder)}
      <div class="hp-controls" aria-label="模拟列表状态">{states.map(s=><Button key={s.id} variant={state.value===s.id?'solid':'outline'} tone={state.value===s.id?'primary':'neutral'} aria-pressed={state.value===s.id} onClick={()=>changeList(s.id)}>{s.label}</Button>)}</div>
      <div class="hp-panel" aria-busy={state.value==='loading'}>
        <div class="hp-search"><Input aria-label="查找示例记录" {...{placeholder:"搜索名称"}} clearable modelValue={keyword.value} {...{'onUpdate:modelValue':(v:string)=>keyword.value=v}} disabled={['loading','error','forbidden'].includes(state.value)}/><Button aria-label="刷新列表" onClick={load} disabled={state.value==='forbidden'||state.value==='loading'}><RefreshCw size={16}/></Button></div>
        {state.value==='offline'&&<Alert tone="warning" title="离线 · 显示上次缓存" description="缓存内容可读；新增、删除和同步操作暂不可用。"/>}
        {state.value==='loading'?<div class="hp-loading" role="status"><span class="hp-sr">正在加载列表</span>{[1,2,3].map(i=><div key={i}><SkeletonItem variant="rect" width={40} height={40}/><div><SkeletonItem width="45%"/><SkeletonItem width="70%"/></div></div>)}</div>
        :state.value==='error'?<div class="hp-inset"><Alert tone="error" title="无法获取列表" description="保留当前页面，避免把失败误认为没有数据。"/><Button tone="primary" onClick={load}>重试</Button></div>
        :state.value==='forbidden'?<div class="hp-inset"><Shield size={32}/><strong>当前角色没有访问权限</strong><p>不展示记录名称、数量或内容。</p><Button onClick={()=>changeList('ready')}>返回演示目录</Button></div>
        :!visible.value.length?<Empty description={keyword.value?'没有符合条件的记录':'目录还没有记录'}><Button onClick={()=>keyword.value?keyword.value='':load()}>{keyword.value?'清除筛选':'加载演示记录'}</Button></Empty>
        :<ul aria-label="示例记录列表" class="hp-records">{visible.value.map(row=><li key={row.id}><span class="hp-item-icon">{row.kind==='文件夹'?<Folder size={19}/>:<FileText size={19}/>}</span><span><strong>{row.name}</strong><small>{row.kind} · {row.size}</small></span><span class="hp-muted">{state.value==='offline'?'缓存':'可查看'}</span></li>)}</ul>}
        {listOutput.value&&<p role="status" class="hp-caption">{listOutput.value}</p>}
      </div><p class="hp-note">适用于 OpenList 资源与媒体列表、Fenbi 套卷和复习列表。加载占位保持布局；空状态才提供新增或清除筛选。</p>
    </>}
    function edit(){return <>
      {section('编辑题库或资源配置','保存失败和版本冲突时，原始输入不能丢失。',FileText)}
      <div class="hp-panel hp-form">
        <div class="hp-row"><strong>基本信息</strong><Tag tone="info">{dirty.value?'有未保存修改':'无未保存修改'}</Tag></div>
        <label for="pattern-title">名称（必填）</label><Input {...{id:"pattern-title"}} modelValue={draft.value} tone={formState.value==='invalid'?'error':'default'} aria-describedby="pattern-form-help" disabled={formState.value==='saving'||formState.value==='conflict'} {...{'onUpdate:modelValue':(v:string)=>{draft.value=v;formState.value='editing'}}}/>
        <small id="pattern-form-help" class={formState.value==='invalid'?'hp-error':'hp-muted'}>{formState.value==='invalid'?'请输入名称，不能留空。':'示例版本 '+basedOn.value+'；名称仅在此演示中保存。'}</small>
        <div class="hp-controls"><Button tone="primary" variant="solid" loading={formState.value==='saving'} disabled={formState.value==='conflict'} onClick={save}>保存</Button><Button disabled={formState.value==='saving'||formState.value==='conflict'} onClick={()=>{draft.value=original.value;formState.value='editing'}}>恢复原始值</Button><Button disabled={formState.value==='conflict'} onClick={syncRemote}>模拟另一端修改</Button></div>
        {formState.value==='saved'&&<Alert tone="success" title="示例已保存" description={'版本 '+revision.value+'；输入与已保存值一致。'}/>}
        {formState.value==='conflict'&&<div class="hp-conflict"><Alert tone="warning" title="检测到版本冲突" description="本地草稿不会被覆盖。明确选择保留哪一份后再保存。"/><div class="hp-compare"><div><small>我的草稿</small><p>{draft.value||'（空）'}</p></div><div><small>另一端版本 {revision.value}</small><p>{remote.value}</p></div></div><div class="hp-controls"><Button onClick={acceptRemote}>使用另一端版本</Button><Button variant="solid" tone="primary" onClick={keepDraft}>保留草稿并重新核对</Button></div></div>}
      </div><p class="hp-note">严格计时原稿等冻结业务必须由服务端再核验；此示例仅展示冲突反馈，不替代真实授权和版本机制。</p>
    </>}
    function confirm(){return <>
      {section('批量移除示例记录','操作范围清晰，取消无副作用，可逆操作提供撤销。',Trash2)}
      <div class="hp-panel"><div class="hp-row"><strong>选择记录</strong><small>已选 {selected.value.length} 项</small></div>
      <ul class="hp-records">{rows.value.map(row=><li key={row.id}><input type="checkbox" aria-label={'选择 '+row.name} checked={selected.value.includes(row.id)} onChange={()=>selected.value=selected.value.includes(row.id)?selected.value.filter(x=>x!==row.id):[...selected.value,row.id]}/><span><strong>{row.name}</strong><small>{row.kind}</small></span></li>)}</ul>
      {!rows.value.length&&<Empty description="示例列表为空"/>}
      <div class="hp-controls"><AlertDialog.Root open={modal.value} onOpenChange={(open:boolean)=>modal.value=open}><AlertDialog.Trigger as={Button} disabled={!selected.value.length}>移除选中记录</AlertDialog.Trigger><AlertDialog.Portal><AlertDialog.Backdrop/><AlertDialog.Popup class="hp-dialog"><AlertDialog.Title>移除 {selected.value.length} 项示例记录？</AlertDialog.Title><AlertDialog.Description>只移除当前演示列表中的记录，不删除实际文件或题库。</AlertDialog.Description><ul>{rows.value.filter(x=>selected.value.includes(x.id)).map(row=><li key={row.id}>{row.name}</li>)}</ul><div class="hp-controls hp-end"><Button onClick={()=>modal.value=false}>取消</Button><Button variant="solid" tone="danger" onClick={remove}>确认移除</Button></div></AlertDialog.Popup></AlertDialog.Portal></AlertDialog.Root>
      <Button disabled={!deleted.value.length} onClick={undo}>撤销移除</Button></div>
      {confirmationOutput.value&&<Alert tone="success" title={confirmationOutput.value}/>}</div>
      <p class="hp-note">文件关联与真实文件删除不是同一行为；不可恢复的操作应使用真实破坏性标签并明确对象、影响。</p>
    </>}
    function job(){const labels:Record<TaskState,string>={idle:'等待开始',running:'处理中',paused:'已暂停',failed:'任务中断',done:'已完成',cancelled:'已取消'};return <>
      {section('导出与后台任务','进度、失败原因与恢复步骤在同一位置。',Clock)}
      <div class="hp-panel hp-job"><div class="hp-row"><strong>生成示例导出文件</strong><Tag tone={task.value==='failed'?'danger':task.value==='done'?'success':'info'}>{labels[task.value]}</Tag></div><Progress percent={percent.value} status={task.value==='done'?'success':task.value==='failed'?'exception':'normal'}/><p role="status">已处理 {percent.value/20} / 5 项 · 尝试 {attempt.value} 次</p>
      {task.value==='failed'&&<Alert tone="error" title="本次任务已暂停在第 3 项" description="示例网络中断。已完成的部分保留，重试从 60% 继续。"/>}
      {task.value==='done'&&<Alert tone="success" title="示例任务完成" description="没有生成真实文件，也没有提交服务器。"/>}
      <div class="hp-controls">{['idle','cancelled','done','paused','failed'].includes(task.value)&&<Button tone="primary" variant="solid" onClick={begin}>{task.value==='failed'?'重试剩余项目':task.value==='paused'?'继续':task.value==='done'?'重新运行':'开始示例任务'}</Button>}{task.value==='running'&&<Button onClick={pause}>暂停</Button>}<Button disabled={['idle','done','cancelled'].includes(task.value)} onClick={cancel}>取消任务</Button></div>
      </div><p class="hp-note">适用于 OpenList 上传/索引任务、Fenbi 导出/同步任务。失败显示原因；完成状态不是仅凭进度达到 100% 推断。</p>
    </>}
    return ()=><section class="hp-root">
      <div class="hp-intro"><div><small>APPLE HIG · PRODUCT PATTERNS</small><h1>产品交互状态</h1><p>四组可操作的业务状态样板，复用统一组件与语义色；所有内容仅在浏览器本次会话内演示。</p></div><div class="hp-controls"><Button variant={!narrow.value?'solid':'outline'} aria-pressed={!narrow.value} onClick={()=>narrow.value=false}>桌面布局</Button><Button variant={narrow.value?'solid':'outline'} aria-pressed={narrow.value} onClick={()=>narrow.value=true}>移动布局</Button></div></div>
      <div class="hp-layout"><nav aria-label="交互模式" class="hp-nav">{patterns.map(p=><button type="button" key={p.id} aria-current={pattern.value===p.id?'page':undefined} onClick={()=>switchPattern(p.id)}><strong>{p.label}</strong><small>{p.desc}</small></button>)}</nav>
      <div class={['hp-stage',narrow.value&&'hp-narrow']} data-pattern={pattern.value}>{pattern.value==='browse'?browse():pattern.value==='edit'?edit():pattern.value==='confirm'?confirm():job()}</div></div>
      <footer class="hp-legend"><span><WifiOff size={16}/> 离线与无权限明确区分</span><span><CheckCircle size={16}/> 已确认状态使用文字和图标</span><span><Search size={16}/> 搜索结果与真实空数据分离</span></footer>
    </section>
  }
})
