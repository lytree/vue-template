import {defineComponent,reactive,ref,onBeforeUnmount,type PropType} from 'vue'
import {Cloud,HardDrive,Monitor,Smartphone} from '@lucide/vue'
import {Dialog} from '../../../src/ui/components/Dialog'
import {button,frame} from './workflows'
import type {Screen} from './catalog'

type Backup={id:number,source:number,ids:number[],kind:string,target?:number}
const sequence=(length:number)=>Array.from({length},(_,i)=>i+1)
const clientDemo=(name:string,platform:string,ids:number[])=>({name,platform,ids,get count(){return this.ids.length}})
export function createSyncDemo(){
 return reactive({
  clients:[clientDemo('随身平板','Android',sequence(32)),clientDemo('书房电脑','Web',[...sequence(16),33,34])],
  deleted:[25],
  backups:[{id:2,source:0,ids:sequence(30),kind:'手动备份'},{id:1,source:1,ids:sequence(16),kind:'手动备份'}] as Backup[],
  signed:[true,true],wifi:true,cached:true,paused:true,queue:'待同步',records:'2 条作答待同步',library:'尚未全量同步'
 })
}
const flows=['速算场次','旧计划存档','控时模板','控时结果','实词辨析']
const Recovery=defineComponent({
 emits:['close','resume'],
 setup(_, {emit}){
  const consent=ref(false),blocked=ref(false),step=ref(0),report=ref('')
  const reset=()=>{step.value=0;report.value=''}
  return ()=><Dialog.Root open onOpenChange={v=>{if(!v)emit('close')}}><Dialog.Backdrop/>
   <Dialog.Popup class="fb-sync-config fb-recovery" size="md">
    <Dialog.Title>学习同步受控恢复</Dialog.Title>
    <Dialog.Description>仅核对当前账号的五类学习流。保留旧队列与历史，不自动重放。文件操作均为模拟。</Dialog.Description>
    <label class="fb-sync-check"><input type="checkbox" checked={consent.value} onChange={()=>{consent.value=!consent.value;reset()}}/>允许只读检查并独立备份本机旧学习数据</label>
    <label class="fb-sync-check"><input type="checkbox" checked={blocked.value} onChange={()=>{blocked.value=!blocked.value;reset()}}/>模拟存在未确认请求</label>
    {button('检查恢复代际和待发',()=>{reset();step.value=1},false,!consent.value)}
    {step.value>0&&<section class="fb-sync-panel">
     <h3>旧代际 07 → 当前代际 08</h3>
     <p>固定请求 {blocked.value?1:0} · 控时日志 0 · 旧库 0 · 页面待确认 0</p>
     <table class="fb-table"><thead><tr><th>学习流</th><th>当前头</th><th>已核对变更</th></tr></thead>
      <tbody>{flows.map((name,i)=><tr key={name}><td>{name}</td><td>{12+i}</td><td>{step.value>=4?12+i:'尚未预览'}</td></tr>)}</tbody></table>
     {blocked.value&&<p role="alert">速算场次缺少回执，保留原请求供人工核对，不能解除暂停。</p>}
     <div class="fb-actions">
      {button('下载独立保护备份',()=>{step.value=2;report.value='模拟保护文件已生成，请回选同一文件。'})}
      {button('回选同一保护文件',()=>{step.value=3;report.value='完整性已核对，写入仍暂停。'},false,step.value<2)}
      {button('模拟文件不匹配',()=>{step.value=2;report.value='校验失败，请回选原保护文件。'},false,step.value<2)}
      {button('从 0 预览五类学习流',()=>{step.value=4;report.value='已核对全部变更，请确认仅认可当前中心版本。'},false,blocked.value||step.value<3)}
     </div>
     <p role="status">{report.value}</p>
    </section>}
    <div class="fb-actions">{button('取消／保持暂停',()=>emit('close'))}
     {step.value===5?button('确认仅认可当前中心版本',()=>emit('resume'),true):button('明确确认并解除写入暂停',()=>step.value=5,true,blocked.value||step.value!==4)}
    </div>
   </Dialog.Popup></Dialog.Root>
 }
})

export const LearningSync=defineComponent({
 props:{screen:{type:Object as PropType<Screen>,required:true},demo:{type:Object as PropType<ReturnType<typeof createSyncDemo>>,required:true},serverFirst:Boolean,navigate:Function as PropType<(title:string)=>void>},
 setup(p){
  const d=p.demo,android=p.screen.platform==='Android',client=android?0:1,device=d.clients[client]
  const server=ref(p.serverFirst),url=ref('https://demo.invalid'),name=ref(device.name),versions=ref(false),recovery=ref(false)
  const busy=ref(''),status=ref(''),failure=ref(false),source=ref(''),target=ref('')
  const prompt=ref<{title:string,body:string,action:string,run:()=>void}>()
  const ask=(title:string,body:string,action:string,run:()=>void)=>{prompt.value={title,body,action,run}}
  let timer:ReturnType<typeof setTimeout>
  onBeforeUnmount(()=>clearTimeout(timer))
  function run(label:string,task:()=>string){
   if(busy.value)return
   busy.value=label;status.value=''
   timer=setTimeout(()=>{status.value=task();busy.value=''},550)
  }
  const save=(kind:string,ids=device.ids,from=client,to?:number)=>{
   d.backups.unshift({id:d.backups[0].id+1,kind,ids:[...ids],source:from,target:to})
  }
  const describe=(b:Backup)=>'V'+b.id+' · '+d.clients[b.source].name+' · '+b.ids.length+' 条 · '+b.kind
  const manager=()=>{
   const chosen=d.backups.find(b=>String(b.id)===source.value)
   return <section class="fb-sync-panel">
    <div class="fb-row"><h3>学习端与备份迁移</h3>{button('刷新学习端',()=>run('正在刷新',()=>'已刷新当前账号的学习端和备份'))}</div>
    {d.clients.map(c=><div class="fb-listrow"><span class="fb-square">{c.platform==='Android'?<Smartphone/>:<Monitor/>}</span><span class="fb-listlabel"><b>{c.name}</b><small>{c.platform} · 已归属 {c.count} 条</small></span></div>)}
    <p>仅生成定向副本。目标端需确认恢复，原备份和源端记录保留。</p>
    <label>源备份<select value={source.value} onChange={e=>{source.value=e.target.value;target.value=''}}><option value="">选择原始备份</option>
     {d.backups.filter(b=>b.target===undefined&&b.ids.length>0).map(b=><option value={b.id}>{describe(b)}</option>)}</select></label>
    <label>目标学习端<select value={target.value} onChange={e=>target.value=e.target.value}><option value="">选择目标端</option>
     {d.clients.map((c,i)=>i!==chosen?.source&&<option value={i}>{c.name}</option>)}</select></label>
    {button('生成定向迁移备份',()=>{if(chosen)ask('分配迁移备份','将 '+chosen.ids.length+' 条记录分配给「'+d.clients[Number(target.value)].name+'」？源端及原备份保留。','确认分配',()=>{
     save('待恢复迁移备份',chosen.ids,chosen.source,Number(target.value));status.value='已分配迁移备份，请在目标端的备份版本中确认恢复。';target.value=''
    })},true,!chosen||!target.value)}
    {d.backups.filter(b=>b.target!==undefined).map(b=><p>{describe(b)} → {d.clients[b.target!].name}</p>)}
   </section>
  }
  const account=()=><section class="fb-sync-panel"><h3>服务器</h3>
   <label>服务地址<input class="fb-input" disabled={d.signed[client]} value={url.value} onInput={e=>url.value=e.target.value}/></label>
   {!d.signed[client]&&android&&button('自动发现局域网服务器',()=>run('正在查找',()=>{url.value='https://lan.demo.invalid';return '已填入模拟服务器地址'}))}
   {d.signed[client]?<>
    <label>学习端名称（账号内唯一）<input class="fb-input" maxlength={64} value={name.value} onInput={e=>name.value=e.target.value}/></label>
    <div class="fb-actions">{button('退出登录',()=>{d.signed[client]=false;versions.value=false;status.value='已退出模拟账号'})}
     {button('保存名称',()=>{if(d.clients.some((c,i)=>i!==client&&c.name===name.value.trim())){status.value='该学习端名称已被使用';return}
      device.name=name.value.trim();status.value='学习端名称已保存'},true,!name.value.trim())}</div>
   </>:button('登录示例账号',()=>{d.signed[client]=true;status.value='已登录示例账号'},true,!url.value.trim())}
  </section>
  const backup=()=><section class="fb-sync-panel"><h3>学习记录备份</h3>
   <p>{device.name} · {android?'本机':'当前服务'} {device.count} 条记录</p>
   <div class="fb-actions">
    {button(android?'备份本机学习记录到服务器':'备份全部学习记录到服务器',()=>ask('新建学习记录备份',android?'模拟上传本机记录、答案、题目快照和笔迹，保留历史版本。':'模拟备份当前账号全部学习记录，保留历史版本。','上传',()=>{
     save('手动备份');versions.value=true;status.value='已备份 '+device.count+' 条'
    }))}
    {button(versions.value?'收起版本':android?'查看与恢复学习记录备份':'备份版本',()=>versions.value=!versions.value)}
   </div>
   {versions.value&&<><label><input type="checkbox" checked={failure.value} onChange={()=>failure.value=!failure.value}/>模拟校验失败</label>
    {d.backups.filter(b=>b.target===undefined||b.target===client).map(b=><div class="fb-row" key={b.id}>{describe(b)}
     {!android&&button('下载 V'+b.id,()=>status.value='已模拟下载 V'+b.id+'，未写入文件')}
     {button('恢复 V'+b.id,()=>ask('恢复版本 V'+b.id,android?'先自动备份本机记录，再替换本机全部记录和笔迹，停止旧记录待同步操作。其他设备不受影响。':'先自动备份，再补入当前服务缺失的记录。已有记录和删除标记保留。','备份并恢复',()=>run('正在校验备份',()=>{
      if(failure.value)return '备份校验失败，本机记录未改变'
      save('恢复前自动备份')
      const missing=b.ids.filter(id=>!device.ids.includes(id)&&!d.deleted.includes(id))
      device.ids=android?[...b.ids]:[...device.ids,...missing]
      if(android)d.records='原记录待同步操作已停止'
      else return '已补入 '+missing.length+' 条，保留已有记录与删除标记，自动备份 V'+d.backups[0].id
      return '已恢复 '+device.count+' 条，自动备份 V'+d.backups[0].id
     })))}</div>)}</>}
  </section>
  const library=()=><><fieldset disabled={!d.signed[client]}>
   <section class="fb-sync-panel"><h3>题库内容</h3>
    <p>浏览目录不会下载正文。全量同步会逐卷下载正文、公式与配图。</p>
    {button('全量同步题库（下载全部正文）',()=>run('正在下载 17 份试卷',()=>{d.cached=true;return d.library='全量同步完成 · 9 组 / 17 卷'}),true)}
    <p>{d.library}</p>
    {button('立即同步作答记录',()=>run('正在同步作答记录',()=>d.records=d.records==='2 条作答待同步'?'同步完成 · 上行 2 条，拉取 1 条':'已同步 · 暂无新记录'))}
    <p>{d.signed[client]?d.records:'登录后自动同步作答记录'}</p>
   </section>{backup()}</fieldset>
   <section class="fb-sync-panel"><h3>离线资源</h3>
    <label><input type="checkbox" role="switch" checked={d.wifi} onChange={()=>d.wifi=!d.wifi}/>仅 Wi-Fi 预取配图</label>
    <p>公式始终预取。{d.wifi?'配图仅在 Wi-Fi 下下载。':'允许移动网络预取配图。'}</p>
    <div class="fb-row">{d.cached?'公式与配图 · 12.6 MB':'当前没有离线缓存'}
     {button('清理离线缓存',()=>ask('清理离线缓存','仅清理模拟公式与配图。题库、记录及笔迹保留。','清理',()=>{d.cached=false;status.value='离线缓存已清理'}),false,!d.cached)}</div>
   </section></>
  const web=()=><>{account()}{d.signed[client]&&<>
   <section class="fb-sync-panel"><h3>离线补传</h3>
    <p>成绩、答案与复习事件保存在本机，联网后自动补传。</p>
    <div class="fb-row"><label>演示状态<select value={d.queue} onChange={e=>{d.queue=e.target.value;status.value=''}}>
     {['待同步','同步失败','待确认',''].map(v=><option value={v}>{v||'已同步'}</option>)}</select></label>
     {d.queue&&button('1 项'+d.queue,()=>run('正在补传',()=>{
      if(d.queue==='待确认')return '1 项有服务端冲突，请打开成绩报告确认'
      d.queue='';return '已补传 1 项'
     }),true)}{d.queue==='待确认'&&p.navigate&&button('打开成绩报告',()=>p.navigate?.('成绩报告'))}</div>
   </section>
   <section class="fb-sync-panel"><h3>学习同步</h3>
    <p>{d.paused?'服务代际变化，学习流写入已暂停。':'已解除写入暂停，旧队列保持原状。'}</p>
    {d.paused?button('受控恢复',()=>recovery.value=true,true):button('模拟代际变化',()=>d.paused=true)}
   </section>{backup()}</>}</>
  return ()=>frame(p.screen,<div class="fb-learning-sync">
   <div class="fb-hero"><span class="fb-square">{android?<HardDrive/>:<Cloud/>}</span>
    <div class="fb-listlabel"><b>{p.screen.layout==='list'?'学习端管理':d.signed[client]?device.name+' · 已登录':'未登录'}</b>
     <p>合成数据 · 不访问真实账号、文件或服务</p></div></div>
   <div role="status">{busy.value||status.value}</div>
   <fieldset disabled={!!busy.value}>{android?<><div class="fb-segments">{button('题库与同步',()=>server.value=false,!server.value)}{button('服务器',()=>server.value=true,server.value)}</div>
    {server.value?account():library()}</>:p.screen.layout==='list'?manager():web()}</fieldset>
   {recovery.value&&<Recovery onClose={()=>recovery.value=false} onResume={()=>{d.paused=false;recovery.value=false}}/>}
   {prompt.value&&<Dialog.Root open onOpenChange={v=>{if(!v)prompt.value=undefined}}><Dialog.Backdrop/><Dialog.Popup class="fb-sync-config fb-recovery" size="sm">
    <Dialog.Title>{prompt.value.title}</Dialog.Title><Dialog.Description>{prompt.value.body}</Dialog.Description>
    <div class="fb-actions">{button('取消',()=>prompt.value=undefined)}{button(prompt.value.action,()=>{prompt.value?.run();prompt.value=undefined},true)}</div>
   </Dialog.Popup></Dialog.Root>}
  </div>)
 }
})
