import { computed, defineComponent, onUnmounted, ref, type PropType } from 'vue'
import type { Screen } from './catalog'
import { button, frame } from './workflows'
import './admin-native-workflows.css'

type Config={mode:'local'|'remote';remoteUrl:string;port:string;serverPath:string;dataDir:string;database:'sqlite'|'postgres';host:string;pgPort:string;db:string;user:string;admin:string;interval:string;autoStart:boolean;autoRestart:boolean;autoLogin:boolean;startup:boolean;tray:boolean;minimized:boolean}
export const createAdminNativeDemo=()=>({saved:{mode:'local',remoteUrl:'',port:'8787',serverPath:'',dataDir:'',database:'sqlite',host:'127.0.0.1',pgPort:'5432',db:'demo-qbank',user:'demo',admin:'demo-admin',interval:'5',autoStart:false,autoRestart:true,autoLogin:false,startup:false,tray:true,minimized:false} as Config})
type AdminDemo=ReturnType<typeof createAdminNativeDemo>
const clone=<T,>(value:T):T=>JSON.parse(JSON.stringify(value))
const field=(label:string,value:string,change:(v:string)=>void,hint='',type='text',disabled=false)=><label class="fb-an-field"><span>{label}</span><input aria-label={label} type={type} disabled={disabled} value={value} placeholder={hint} onInput={e=>change((e.target as HTMLInputElement).value)}/>{hint&&<small>{hint}</small>}</label>
const select=(label:string,value:string,options:readonly (readonly [string,string])[],change:(v:string)=>void)=><label class="fb-an-field"><span>{label}</span><select aria-label={label} value={value} onChange={e=>change((e.target as HTMLSelectElement).value)}>{options.map(([val,name])=><option value={val}>{name}</option>)}</select></label>
const check=(label:string,value:boolean,change:(v:boolean)=>void)=><label class="fb-an-check"><input type="checkbox" checked={value} aria-label={label} onChange={e=>change((e.target as HTMLInputElement).checked)}/>{label}</label>
const heading=(eyebrow:string,title:string,desc:string)=><header class="fb-an-heading"><small>{eyebrow}</small><h2>{title}</h2><p>{desc}</p></header>
type Fixture={name:string;kind:string;problem:string;result:string}
const fixtures:Fixture[]=[
 {name:'示例资料卷.xlsx',kind:'题库文件',problem:'',result:'合成示例：试卷解析成功'},
 {name:'示例配图包.zip',kind:'试卷包',problem:'',result:'合成示例：试卷与配图通过'},
 {name:'示例图表.png',kind:'图片',problem:'',result:'合成示例：图片导入完成'},
 {name:'示例空文件.csv',kind:'题库文件',problem:'文件为空',result:''},
 {name:'示例系统备份.zip',kind:'系统备份包',problem:'请到设置导入系统备份',result:''},
 {name:'示例做题包.zip',kind:'做题包',problem:'请到批改页导入做题包',result:''},
]
type ImportRow=Fixture&{id:number;status:string;message:string;error:boolean;done:boolean}
export const NativeAdminImport=defineComponent({name:'FenbiNativeAdminImport',props:{screen:{type:Object as PropType<Screen>,required:true},demo:{type:Object as PropType<AdminDemo>,required:true}},setup(props){
 const rows=ref<ImportRow[]>([]),picked=ref<string[]>([]),paper=ref(''),dialog=ref(false),busy=ref(false),notice=ref(''),next=ref(0)
 let timer:ReturnType<typeof setTimeout>|undefined
 const pending=computed(()=>rows.value.filter(r=>r.status==='等待导入'))
 const mode=()=>props.demo.saved.mode==='local'?'本地 CLI · 导入完即退出':'HTTP · 合成远程模式'
 function add(){for(const f of fixtures.filter(f=>picked.value.includes(f.name))){if(pending.value.some(r=>r.name===f.name))continue;rows.value.push({...f,id:++next.value,status:f.problem?'校验失败':'等待导入',message:f.problem||'文件初检通过',error:!!f.problem,done:false})}dialog.value=false;picked.value=[]}
 function start(){const batch=pending.value.slice();if(busy.value||!batch.length)return;busy.value=true;const custom=batch.length===1?paper.value.trim():'';let pos=0
 const step=()=>{const r=batch[pos];if(!r){busy.value=false;notice.value='合成队列已结束，未读写真实文件';return}r.status='处理示例…';timer=setTimeout(()=>{r.status='完成';r.done=true;r.message=r.result+(custom?' · 新卷名：'+custom:'');pos++;step()},120)}
 step()}
 onUnmounted(()=>{if(timer!==undefined)clearTimeout(timer)})
 return()=>frame(props.screen,<div class="fb-an" data-native-admin="import">{heading('IMPORT','导入','选择文件后先检查类型和可读性。核对导入目标和队列后开始导入。')}
 <section class="fb-card fb-an-card"><h3>选择要导入的内容</h3>{field('新试卷名称（可选）',paper.value,v=>{if(!busy.value)paper.value=v},'留空用文件名','text',busy.value) }<div class="fb-actions">{button('选择文件',()=>dialog.value=true,false,busy.value)}{button('开始导入',start,true,busy.value||!pending.value.length)}{button('清空',()=>{rows.value=[];notice.value=''},false,busy.value)}</div><p class="fb-muted">{mode()}</p><p class="fb-muted">题库文件：xlsx / docx / csv / tsv / txt；试卷包及图片。系统备份包与做题包需各自入口。图片路径兼容包内、普通名称及绝对路径。本原型仅合成文件清单。</p>{busy.value&&<p role="status">正在处理合成队列，请稍候…</p>}</section>
 <section class="fb-card fb-an-card"><div class="fb-row"><h3>导入队列</h3><small>处理结果会实时显示在下面</small></div>{rows.value.length?rows.value.map(r=><div class="fb-an-import-row" key={r.id}><span><b>{r.name}</b><small>{r.kind} · {r.message}</small></span><span class={['fb-tag',r.error&&'fb-bad',r.done&&'fb-good']}>{r.status}</span></div>):<p class="fb-muted">还没有选择文件；点上方选择文件，可一次选择多个合成条目。</p>}</section>
 {notice.value&&<p class="fb-notice" role="status">{notice.value}</p>}
 {dialog.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label="选择合成文件"><h3>选择合成文件</h3>{fixtures.map(f=>check(f.name,picked.value.includes(f.name),v=>picked.value=v?[...picked.value,f.name]:picked.value.filter(x=>x!==f.name)))}<div class="fb-actions">{button('取消',()=>{dialog.value=false;picked.value=[]})}{button('添加到队列',add,true,!picked.value.length)}</div></section></div>}
 </div>,<span class="fb-label">Windows 管理 · 合成导入</span>)
}})
const validPort=(x:string)=>/^\d+$/.test(x.trim())&&Number(x)>=1&&Number(x)<=65535
export const NativeAdminSettings=defineComponent({name:'FenbiNativeAdminSettings',props:{screen:{type:Object as PropType<Screen>,required:true},demo:{type:Object as PropType<AdminDemo>,required:true}},setup(props){
 const draft=ref<Config>(clone(props.demo.saved)),notice=ref(''),dialog=ref<'backup'|'restore'|''>(''),demoPassword=ref(''),demoAdminPassword=ref('')
 const local=computed(()=>draft.value.mode==='local'),postgres=computed(()=>draft.value.database==='postgres'),dirty=computed(()=>JSON.stringify(draft.value)!==JSON.stringify(props.demo.saved))
 const set=<K extends keyof Config>(key:K,v:Config[K])=>{draft.value[key]=v;notice.value=''}
 const validateDb=()=>!postgres.value||!!draft.value.host.trim()&&!!draft.value.user.trim()&&!!draft.value.db.trim()&&validPort(draft.value.pgPort)
 function save(){if(!validPort(draft.value.port)){notice.value='端口不合法：1–65535';return}if(!/^\d+$/.test(draft.value.interval.trim())||Number(draft.value.interval)<2||Number(draft.value.interval)>120){notice.value='刷新间隔须为 2–120 秒';return}if(!local.value&&!draft.value.remoteUrl.trim()){notice.value='还差远程地址';return}if(local.value&&!validateDb()){notice.value='数据库设置无效';return}const previous=props.demo.saved;const changed=previous.port!==draft.value.port||previous.mode!==draft.value.mode||previous.dataDir!==draft.value.dataDir||previous.admin!==draft.value.admin||previous.database!==draft.value.database||previous.db!==draft.value.db||previous.host!==draft.value.host||previous.pgPort!==draft.value.pgPort||previous.user!==draft.value.user;const candidate=clone(draft.value);if(!local.value){candidate.database=previous.database;candidate.host=previous.host;candidate.pgPort=previous.pgPort;candidate.db=previous.db;candidate.user=previous.user}props.demo.saved=candidate;draft.value=clone(candidate);demoPassword.value='';demoAdminPassword.value='';notice.value=changed?'合成配置已保存；服务端重启后生效（未执行重启）':'合成配置已保存；刷新间隔等偏好立即生效'}
 function openBackup(kind:'backup'|'restore'){if(props.demo.saved.mode!=='local'){notice.value='请先保存本地托管模式';return}dialog.value=kind}
 function reload(){draft.value=clone(props.demo.saved);demoPassword.value='';demoAdminPassword.value='';notice.value='已重新读取合成保存配置'}
 const group=(name:string,body:any)=><section class="fb-card fb-an-card"><h3>{name}</h3>{body}</section>
 return()=>frame(props.screen,<div class="fb-an" data-native-admin="settings">{heading('SETTINGS','设置','改完点右下角保存才写盘；端口、数据目录、账号这类真实设置需重启生效。')}
 {group('连接方式',<>{select('模式',draft.value.mode,[['local','本地托管（由管理端拉起服务端）'],['remote','远程连接（连已有的服务端）']],v=>set('mode',v as Config['mode']))}{local.value?field('监听端口',draft.value.port,v=>set('port',v),'1–65535'):field('服务端地址',draft.value.remoteUrl,v=>set('remoteUrl',v),'http://127.0.0.1:0000 · 合成示例')}<p class="fb-muted">本地托管由管理端启停；远程连接只查看既有服务与配置。</p></>)}
 {group('服务进程',<>{field('服务端程序',draft.value.serverPath,v=>set('serverPath',v),'留空自动探测')}{button('探测',()=>notice.value='仅模拟探测：demo/QBank.Server.exe')}{field('数据目录',draft.value.dataDir,v=>set('dataDir',v),'留空使用合成 data/')}{button('打开',()=>notice.value='仅演示设置的数据目录')}{check('管理端启动时自动拉起服务端',draft.value.autoStart,v=>set('autoStart',v))}{check('服务端意外退出时自动重启',draft.value.autoRestart,v=>set('autoRestart',v))}</>)}
 {local.value&&group('系统备份与导入',<><p>按已保存配置备份所有账号、令牌、题库、记录和媒体；真实 ZIP 未加密。仅导入可信的系统备份包到新子目录，PostgreSQL 需独立空库。此处不读取或写入任何包。</p><div class="fb-actions">{button('全量备份',()=>openBackup('backup'),true)}{button('导入系统备份包',()=>openBackup('restore'))}</div></>)}
 {local.value&&group('本地服务数据库',<>{select('数据库类型',draft.value.database,[['sqlite','SQLite · 本地文件'],['postgres','PostgreSQL']],v=>set('database',v as Config['database']))}{postgres.value?<>{field('主机',draft.value.host,v=>set('host',v))}{field('数据库端口',draft.value.pgPort,v=>set('pgPort',v))}{field('数据库名',draft.value.db,v=>set('db',v))}{field('用户名',draft.value.user,v=>set('user',v))}{field('数据库密码（合成）',demoPassword.value,v=>demoPassword.value=v,'不录入真实密码','password')}{button('测试连接',()=>notice.value=validateDb()?'合成字段校验通过；未连接数据库':'数据库设置无效')}</>:<p class="fb-muted">使用数据目录中的 qbank.sqlite。</p>}<p class="fb-muted">切换不会迁移数据；保存后真实服务需重启再操作。</p></>)}
 {group('管理员账号',<>{field('管理员账号',draft.value.admin,v=>set('admin',v),'合成账号')}{field('口令（合成）',demoAdminPassword.value,v=>demoAdminPassword.value=v,'不录入真实口令','password')}{check('服务端就绪后自动登录',draft.value.autoLogin,v=>set('autoLogin',v))}</>)}
 {group('外观与行为',<>{field('刷新间隔（秒）',draft.value.interval,v=>set('interval',v),'2–120 秒')}{check('开机自启',draft.value.startup,v=>set('startup',v))}{check('关闭窗口时最小化到托盘',draft.value.tray,v=>set('tray',v))}{check('启动时直接进托盘',draft.value.minimized,v=>set('minimized',v))}</>)}
 <div class="fb-card fb-row"><span class="fb-muted">{dirty.value?'合成草稿未保存':'配置无未保存变化'}</span><div class="fb-actions">{button('重新读取',reload)}{button('定位设置文件',()=>notice.value='示例：demo/settings.json')}{button('保存',save,true)}</div></div>
 {notice.value&&<p class="fb-notice" role="status">{notice.value}</p>}
 {dialog.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label={dialog.value==='backup'?'全量备份':'导入系统备份包'}><h3>{dialog.value==='backup'?'全量备份':'导入系统备份包'}</h3><p>{dialog.value==='backup'?'真实备份使用已保存配置，切换数据库尚未重启时拒绝；ZIP 未加密。':'真实恢复写新目录，PG直接写独立空库；需先核对可信系统备份包。'}</p><p>原型不读取 ZIP，不写磁盘或数据库，不产生备份。</p><div class="fb-actions">{button('关闭',()=>dialog.value='')}</div></section></div>}
 <p class="fb-muted">合成配置只保留浏览器内存；不探测真实路径、不启停服务、不测试真实连接、不修改系统启动与托盘状态。</p></div>,<span class="fb-label">Windows 管理 · 设置</span>)
}})
export const NativeAdminAbout=defineComponent({name:'FenbiNativeAdminAbout',props:{screen:{type:Object as PropType<Screen>,required:true},demo:{type:Object as PropType<AdminDemo>,required:true}},setup(props){
 const notice=ref(''),diag=ref(false)
 const c=computed(()=>props.demo.saved),endpoint=computed(()=>c.value.mode==='remote'?c.value.remoteUrl||'未设置':'http://127.0.0.1:'+c.value.port+'（合成）')
 const rows=computed(()=>[['服务地址',endpoint.value],['服务端程序',c.value.serverPath||'demo/QBank.Server.exe'],['数据目录',c.value.dataDir||'demo/data/'],['设置文件','demo/settings.json']])
 return()=>frame(props.screen,<div class="fb-an" data-native-admin="about">{heading('ABOUT','关于','题库管理端：给中心服务端配一个能看、能启停、能改配置的桌面壳。')}
 <section class="fb-card fb-an-card"><h2>题库管理端</h2><span class="fb-tag">V1.X · 合成</span><p class="fb-muted">.NET / Windows · 运行环境示意</p><div class="fb-actions">{['项目主页','版本更新','MIT 许可'].map(a=>button(a,()=>notice.value=a+' · 真实入口外部浏览，此原型不打开链接'))}</div></section>
 <section class="fb-card fb-an-card"><h3>本机位置</h3><dl class="fb-an-kv">{rows.value.map(([k,v])=><div><dt>{k}</dt><dd>{v}</dd></div>)}</dl><div class="fb-actions">{button('设置目录',()=>notice.value='示例目录 demo/')}{button('文档',()=>notice.value='真实文档入口；原型不访问外部站点')}{button('复制诊断信息',()=>diag.value=true,true)}</div></section>
 <section class="fb-card fb-an-card"><h3>这个程序做什么</h3><p>· 托管中心服务端子进程：启停、重启。</p><p>· 汇总运行日志与服务健康、题库规模。</p><p>· 导入题库文件、试卷包与图片。</p><p>· 编排类操作仍使用 Web 管理台。</p></section>
 {notice.value&&<p class="fb-notice" role="status">{notice.value}</p>}
 {diag.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label="合成诊断预览"><h3>诊断信息 · 合成预览</h3><pre>QBank 管理端诊断信息<br/>版本：V1.X 合成<br/>运行时：示例<br/>连接方式：{c.value.mode==='local'?'本地托管':'远程连接'}<br/>{rows.value.map(([k,v])=><>{k}：{v}<br/></>)}服务端状态：未实际检测</pre><p class="fb-muted">不包含任何口令、令牌，不写入系统剪贴板。</p>{button('关闭',()=>diag.value=false)}</section></div>}
 </div>,<span class="fb-label">Windows 管理 · 关于</span>)
}})
