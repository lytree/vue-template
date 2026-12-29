import { computed, defineComponent, reactive, ref, watch, type PropType } from 'vue'
import { ChevronLeft, ChevronRight, Edit3, File, Folder, Plus, RefreshCw, Search, Tags, Trash2, X } from '@lucide/vue'
import { Dialog } from '../../../src/ui/components/Dialog'
import { GovernanceIconAction, GovernanceField, GovernanceSelect, GovernanceDataTable, GovernanceChips, GovernanceResult, type GovernanceScenario } from './governance-components'

export const governanceViews = ['manage-media-items','manage-media-review','media-cleanup','manage-tags']
type Media = {id:number; title:string; library:string; path:string; year:string; rating:string; overview:string; confidence:number; status:'已匹配'|'未匹配'|'待处理'; manual:boolean; tags:string[]; files:string[]; scrape?:Record<string,boolean>}
const seed:Media[] = [
 {id:1,title:'旅行记录',library:'旅行记录',path:'/本地存储/共享资料/旅行记录.mp4',year:'2026',rating:'8.2',overview:'围绕旅途的合成示例。',confidence:.92,status:'已匹配',manual:false,tags:['旅行','风景'],files:['旅行记录.mp4','旅行记录.srt'],scrape:{}},
 {id:2,title:'海岸步道',library:'照片集',path:'/本地存储/摄影作品/海岸步道.jpg',year:'2025',rating:'7.6',overview:'合成图像。',confidence:.64,status:'已匹配',manual:false,tags:['风景'],files:['海岸步道.jpg'],scrape:{}},
 {id:3,title:'城市剪影',library:'旅行记录',path:'/本地存储/共享资料/城市剪影.mp4',year:'2026',rating:'',overview:'合成视频。',confidence:0,status:'未匹配',manual:false,tags:['旅行','城市'],files:['城市剪影.mp4'],scrape:{}},
 {id:4,title:'森林小径',library:'照片集',path:'/本地存储/摄影作品/森林小径.jpg',year:'2026',rating:'6.8',overview:'低置信度示例。',confidence:.44,status:'已匹配',manual:false,tags:['风景','自然'],files:['森林小径.jpg'],scrape:{}},
 {id:5,title:'群山远景',library:'照片集',path:'/本地存储/摄影作品/群山远景.jpg',year:'',rating:'',overview:'尚待处理的合成记录。',confidence:0,status:'待处理',manual:false,tags:['自然'],files:['群山远景.jpg'],scrape:{}},
 {id:6,title:'海边日记',library:'旅行记录',path:'/本地存储/共享资料/海边日记.mp4',year:'2025',rating:'7.0',overview:'低置信度示例。',confidence:.71,status:'已匹配',manual:false,tags:['旅行'],files:['海边日记.mp4'],scrape:{}}
]
const titleFor:Record<string,string>={'manage-media-items':'媒体项目','manage-media-review':'媒体审核','media-cleanup':'清理','manage-tags':'标签'}
const libraries=['全部媒体库','旅行记录','照片集']
const statuses=['全部状态','已匹配','未匹配','待处理']
type ModalKind='correct'|'batch-edit'|'batch-tags'|'merge'|'confirm'|'files'
const icon=(I:any,label:string,run:()=>void,disabled=false)=>GovernanceIconAction({icon:I,label,run,disabled})
const button=(label:string,run:()=>void,disabled=false,primary=false)=><button type="button" class={primary?'ol-case-primary':''} onClick={run} disabled={disabled}>{label}</button>
const input=(label:string,model:string,change:(v:string)=>void,placeholder='')=>GovernanceField({label,model,change,placeholder})
const select=(label:string,model:string,options:string[],change:(v:string)=>void)=>GovernanceSelect({label,model,options,change})
const chips=(values:string[])=>GovernanceChips({values})
const listTags=(s:string)=>[...new Set(s.split(/[,，\n]/).map(x=>x.trim()).filter(Boolean))]
const emptyPatch=()=>({title:'',year:'',rating:'',overview:'',add:'',remove:''})

export function validateMetadata(form:{title:string;year:string;rating:string;overview:string},batch=false):string {
  if(!batch&&!form.title.trim())return '标题不能为空'
  if(form.year.trim()&&(!/^\d{4}$/.test(form.year.trim())||Number(form.year)<1800||Number(form.year)>2200))return '年份必须为 1800–2200 的整数'
  if(form.rating.trim()&&(!Number.isFinite(Number(form.rating))||Number(form.rating)<0||Number(form.rating)>10))return '评分必须在 0–10 之间'
  return batch&&![form.title,form.year,form.rating,form.overview].some(v=>v.trim())?'至少填写一个要修改的字段':''
}

export default defineComponent({
 name:'OpenListMediaGovernanceCase',
 props:{view:{type:String,required:true},navigate:{type:Function as PropType<(v:string)=>void>,required:true},notify:{type:Function as PropType<(v:string)=>void>,required:true}},
 setup(p){
  const rows=ref<Media[]>(structuredClone(seed)), tagNames=ref(['旅行','风景','城市','自然','课程'])
  const q=ref(''), library=ref(libraries[0]!), status=ref(statuses[0]!), scenario=ref('正常'), threshold=ref('75%'), page=ref(1), selected=ref<number[]>([]), tagsSelected=ref<string[]>([]), activeTag=ref(''), tagName=ref(''), mergeTarget=ref(''), fileItem=ref(0), error=ref('')
  const form=reactive(emptyPatch()), editIds=ref<number[]>([]), modal=ref<ModalKind|null>(null), modalTitle=ref(''), modalNote=ref(''), confirmAction=ref<()=>void>(()=>{})
  const cleanupLib=ref(libraries[0]!), cleanupTab=ref('孤立条目'), orphans=ref([{id:1,name:'旧素材',lib:'旅行记录',path:'/本地存储/共享资料/旧素材.mp4',missing:1},{id:2,name:'旧相册',lib:'照片集',path:'/本地存储/摄影作品/旧相册.jpg',missing:3}])
  const duplicates=ref([{id:11,title:'示例样片（保留）',path:'/本地存储/共享资料/样片.mp4',quality:'1080p · 12 min'},{id:12,title:'示例样片（副本）',path:'/本地存储/共享资料/样片-copy.mp4',quality:'720p · 12 min'}])
  const trashDir=reactive<Record<string,string>>({'旅行记录':'/本地存储/回收站','照片集':''}), trashInput=ref(''), trash=ref([{lib:'旅行记录',path:'/本地存储/回收站/旧样片.mp4',dest:'/本地存储/共享资料/旧样片.mp4'}])
  const operations=ref<{lib:string;title:string;path:string;state:string;restore?:typeof trash.value[number]}[]>([])
  const activeFileItem=computed(()=>rows.value.find(r=>r.id===fileItem.value))
  const filtered=computed(()=>rows.value.filter(r=>(library.value===libraries[0]||r.library===library.value)&&(status.value===statuses[0]||r.status===status.value)&&[r.title,r.path,...r.tags].join(' ').toLowerCase().includes(q.value.trim().toLowerCase())))
  const reviewRows=computed(()=>rows.value.filter(r=>r.status==='已匹配'&&r.confidence<Number.parseInt(threshold.value)/100&&!r.manual&&[r.title,r.path].join(' ').includes(q.value.trim())))
  const list=computed(()=>p.view==='manage-media-review'?reviewRows.value:filtered.value)
  const pageSize=4,pages=computed(()=>Math.max(1,Math.ceil(list.value.length/pageSize))),shown=computed(()=>list.value.slice((page.value-1)*pageSize,page.value*pageSize))
  const visibleTags=computed(()=>tagNames.value.filter(t=>t.toLowerCase().includes(q.value.trim().toLowerCase())))
  const inLib=(l:string)=>cleanupLib.value===libraries[0]||cleanupLib.value===l
  const visibleOrphans=computed(()=>orphans.value.filter(r=>inLib(r.lib)))
  const visibleDuplicates=computed(()=>inLib('旅行记录')?duplicates.value:[])
  const currentTrash=computed(()=>trash.value.filter(r=>r.lib===cleanupLib.value))
  watch([q,library,status,threshold],()=>{page.value=1;selected.value=[]})
  watch(pages,v=>{page.value=Math.min(v,page.value)})
  watch(()=>p.view,()=>{q.value='';library.value=libraries[0]!;status.value=statuses[0]!;scenario.value='正常';page.value=1;selected.value=[];tagsSelected.value=[];activeTag.value='';modal.value=null;error.value=''})
  watch(cleanupLib,v=>{trashInput.value=trashDir[v]||''})
  const setPage=(v:number)=>{page.value=v;selected.value=[]}
  const toggle=(id:number)=>selected.value=selected.value.includes(id)?selected.value.filter(i=>i!==id):[...selected.value,id]
  const allSelected=computed(()=>shown.value.length>0&&shown.value.every(r=>selected.value.includes(r.id)))
  const clear=()=>{modal.value=null;error.value=''}
  const open=(kind:ModalKind,title:string,note:string)=>{error.value='';modalTitle.value=title;modalNote.value=note;modal.value=kind}
  const ask=(title:string,note:string,action:()=>void)=>{confirmAction.value=action;open('confirm',title,note)}
  const correct=(row:Media)=>{editIds.value=[row.id];Object.assign(form,emptyPatch(),{title:row.title,year:row.year,rating:row.rating,overview:row.overview});open('correct','人工修正','手工修正字段在此案例中标为人工持有。不会调用真实刮削服务。')}
  const batch=(kind:'batch-edit'|'batch-tags')=>{editIds.value=[...selected.value];Object.assign(form,emptyPatch());open(kind,kind==='batch-edit'?'批量编辑字段':'批量标签','仅影响明确勾选的 '+editIds.value.length+' 个合成且可见条目；其他记录保持不变。')}
  const filePanel=(row:Media)=>{fileItem.value=row.id;open('files','媒体文件','文件清单为合成路径；不读取、移动或刮削真实媒体。')}
  const saveMeta=()=>{
   error.value=validateMetadata(form,modal.value==='batch-edit');if(error.value)return
   rows.value.forEach(r=>{if(!editIds.value.includes(r.id))return;(['title','year','rating','overview'] as const).forEach(k=>{if(modal.value==='correct'||form[k].trim())r[k]=form[k].trim()});r.manual=true})
   p.notify('已保存合成字段；人工字段不会被本示例覆盖');selected.value=[];clear()
  }
  const saveTags=()=>{
   const add=listTags(form.add),remove=listTags(form.remove)
   if(!add.length&&!remove.length){error.value='至少填写一个标签';return}
   if(add.some(t=>remove.includes(t))){error.value='同一标签不能同时添加和移除';return}
   tagNames.value=[...new Set([...tagNames.value,...add])]
   rows.value.forEach(r=>{if(editIds.value.includes(r.id))r.tags=[...new Set([...r.tags,...add])].filter(t=>!remove.includes(t))})
   p.notify('已更新所选合成条目的标签');selected.value=[];clear()
  }
  const addTag=()=>{const s=tagName.value.trim();if(!s){error.value='请输入标签名称';return}if(tagNames.value.includes(s)){error.value='标签已存在';return}tagNames.value.push(s);tagName.value='';error.value='';p.notify('已创建合成标签')}
  const removeTag=(tag:string)=>ask('删除标签？','仅移除全局合成标签及关联，媒体条目和原文件不变。',()=>{tagNames.value=tagNames.value.filter(t=>t!==tag);rows.value.forEach(r=>r.tags=r.tags.filter(t=>t!==tag));tagsSelected.value=tagsSelected.value.filter(t=>t!==tag);if(activeTag.value===tag)activeTag.value='';p.notify('标签已删除，条目保留')})
  const merge=()=>{mergeTarget.value=tagsSelected.value[0]||'';tagName.value='';open('merge','合并所选标签','合并仅迁移合成媒体的分类关联；同一条目不会重复关联目标标签。')}
  const saveMerge=()=>{
    const sources=[...tagsSelected.value], target=mergeTarget.value==='新建目标'?tagName.value.trim():mergeTarget.value
    if(!target){error.value='请输入目标标签名称';return}if(mergeTarget.value==='新建目标'&&tagNames.value.includes(target)){error.value='目标标签已存在，请选择现有标签';return}
    tagNames.value=[...new Set([...tagNames.value.filter(t=>!sources.includes(t)),target])]
    rows.value.forEach(r=>{if(r.tags.some(t=>sources.includes(t)))r.tags=[...new Set([...r.tags.filter(t=>!sources.includes(t)),target])]})
    tagsSelected.value=[];activeTag.value=target;clear();p.notify('合并完成；媒体文件不变')
  }
  const clearOrphans=(ids:number[])=>ask('清理孤立条目？','移除 '+ids.length+' 个缺失来源的合成索引记录，不会触碰原文件。',()=>{orphans.value=orphans.value.filter(r=>!ids.includes(r.id));p.notify('已清理合成索引记录')})
  const clearDuplicate=(ids:number[])=>ask('清理重复条目？','保留第一条记录，移除 '+ids.length+' 个合成重复索引记录。不会实际删除文件。',()=>{duplicates.value=duplicates.value.filter(r=>!ids.includes(r.id));p.notify('已清理合成重复记录')})
  const restore=(r:typeof trash.value[number])=>ask('恢复预览 → 确认执行','源：'+r.path+' → '+r.dest+'。此处仅模拟整理/恢复操作。',()=>{trash.value=trash.value.filter(t=>t.path!==r.path);operations.value.unshift({lib:r.lib,title:'恢复',path:r.dest,state:'已完成',restore:r});p.notify('已模拟恢复，可在整理记录撤销')})
  const head=()=> <header class="ol-case-heading"><div><p>系统管理 · 媒体治理 / 仅合成数据</p><h2>{titleFor[p.view]}</h2></div>{button('返回媒体库配置',()=>p.navigate('media-libraries'))}</header>
  const toolbar=(extra:any)=><div class="ol-case-toolbar ol-governance-toolbar"><label class="ol-case-search"><Search size={16}/><input aria-label="媒体治理搜索" placeholder="搜索当前记录" value={q.value} onInput={e=>q.value=(e.target as HTMLInputElement).value}/></label>{extra}<div class="ol-case-spacer"/>{icon(RefreshCw,'刷新媒体治理',()=>{scenario.value='正常';selected.value=[];p.notify('已刷新合成记录')})}{select('示例状态',scenario.value,['正常','加载中','空列表','请求失败'],v=>{scenario.value=v;selected.value=[]})}</div>
  const state=(n:number,render:()=>any)=>GovernanceResult({scenario:scenario.value as GovernanceScenario,count:n,query:q.value,content:render,reset:()=>{q.value='';library.value=libraries[0]!;status.value=statuses[0]!;scenario.value='正常'}})
  const table=(headers:string[],content:any)=>GovernanceDataTable({headers,rows:content})
  const pager=()=> <div class="ol-case-toolbar ol-governance-pager"><small>共 {list.value.length} 项 · 示例每页 {pageSize} 条</small><div class="ol-case-spacer"/>{icon(ChevronLeft,'上一页',()=>setPage(page.value-1),page.value<=1)}<span>{page.value} / {pages.value}</span>{icon(ChevronRight,'下一页',()=>setPage(page.value+1),page.value>=pages.value)}</div>
  const itemView=()=> <>{head()}{toolbar(<>{select('媒体库',library.value,libraries,v=>library.value=v)}{select('匹配状态',status.value,statuses,v=>status.value=v)}</>)}<div class="ol-case-toolbar"><label class="ol-governance-check"><input type="checkbox" aria-label="选择当页媒体" checked={allSelected.value} disabled={!shown.value.length||scenario.value!=='正常'} onChange={()=>selected.value=allSelected.value?[]:shown.value.map(r=>r.id)}/> 当页全选</label><small>已选 {selected.value.length} 条</small><div class="ol-case-spacer"/>{button('批量标签',()=>batch('batch-tags'),!selected.value.length)}{button('批量编辑',()=>batch('batch-edit'),!selected.value.length)}</div>{state(shown.value.length,()=>table(['','媒体条目 / 合成路径','状态','标签','操作'],shown.value.map(r=><tr key={r.id}><td><input type="checkbox" aria-label={'选择媒体 '+r.title} checked={selected.value.includes(r.id)} onChange={()=>toggle(r.id)}/></td><td><div class="ol-governance-title"><span class="ol-governance-cover"><File size={19}/></span><div><strong>{r.title}</strong><small>{r.library} · {r.path}</small></div></div></td><td><span class="ol-case-tag">{r.status}</span>{r.manual&&<small>人工持有</small>}</td><td>{chips(r.tags)}</td><td><div class="ol-governance-actions">{icon(Folder,'文件 '+r.title,()=>filePanel(r))}{icon(Edit3,'编辑 '+r.title,()=>correct(r))}</div></td></tr>)))}{scenario.value==='正常'&&pager()}</>
  const reviewView=()=> <>{head()}<div class="ol-case-panel"><strong>低置信度匹配 · 待人工修正</strong><small>只筛已匹配且置信度低于阈值的合成示例。修正过的条目不再进入待修正清单。</small></div>{toolbar(select('置信度阈值',threshold.value,['50%','70%','75%','85%','95%'],v=>threshold.value=v))}{state(shown.value.length,()=>table(['媒体条目 / 来源路径','年份','置信度','操作'],shown.value.map(r=><tr key={r.id}><td><div class="ol-governance-title"><span class="ol-governance-cover"><File size={19}/></span><div><strong>{r.title}</strong><small>{r.path}</small></div></div></td><td>{r.year||'—'}</td><td><div class="ol-governance-confidence"><progress value={r.confidence} max={1}/><small>{Math.round(r.confidence*100)}%</small></div></td><td>{icon(Edit3,'修正 '+r.title,()=>correct(r))}</td></tr>)))}{scenario.value==='正常'&&pager()}</>
  const tagsView=()=> <>{head()}{toolbar(null)}<div class="ol-case-toolbar ol-governance-toolbar">{input('新标签',tagName.value,v=>{tagName.value=v;error.value=''},'输入标签名称')}{icon(Plus,'创建标签',addTag,scenario.value!=='正常')}<div class="ol-case-spacer"/><small>已选 {tagsSelected.value.length} 个</small>{button('合并所选标签',merge,tagsSelected.value.length<2||scenario.value!=='正常',true)}</div>{!modal.value&&error.value&&<p class="ol-case-formerror" role="alert">{error.value}</p>}{state(visibleTags.value.length,()=>table(['','标签名称','关联条目数','操作'],visibleTags.value.map(t=><tr key={t}><td><input type="checkbox" aria-label={'选择标签 '+t} checked={tagsSelected.value.includes(t)} onChange={()=>tagsSelected.value=tagsSelected.value.includes(t)?tagsSelected.value.filter(x=>x!==t):[...tagsSelected.value,t]}/></td><td><button class={activeTag.value===t?'ol-case-active':''} onClick={()=>activeTag.value=t}><Tags size={15}/>{t}</button></td><td>{rows.value.filter(r=>r.tags.includes(t)).length}</td><td>{icon(Trash2,'删除标签 '+t,()=>removeTag(t))}</td></tr>)))}{activeTag.value&&scenario.value==='正常'&&<section class="ol-case-panel"><div class="ol-case-toolbar"><h3>{activeTag.value} · 关联条目</h3><div class="ol-case-spacer"/>{icon(X,'关闭标签详情',()=>activeTag.value='')}</div><div class="ol-governance-associated">{rows.value.filter(r=>r.tags.includes(activeTag.value)).map(r=><article key={r.id}><span class="ol-governance-cover"><File size={20}/></span><strong>{r.title}</strong><small>{r.library}</small></article>)}</div>{!rows.value.some(r=>r.tags.includes(activeTag.value))&&<small>暂无关联媒体</small>}</section>}</>
  const cleanupView=()=> <>{head()}<div class="ol-case-toolbar">{select('清理范围',cleanupLib.value,libraries,v=>cleanupLib.value=v)}{select('示例状态',scenario.value,['正常','加载中','空列表','请求失败'],v=>scenario.value=v)}<div class="ol-case-spacer"/>{icon(RefreshCw,'扫描合成记录',()=>{scenario.value='正常';p.notify('合成扫描完成，不读取磁盘')})}</div><div class="ol-case-metrics"><article><small>孤立条目</small><h2>{visibleOrphans.value.length}</h2></article><article><small>重复组</small><h2>{visibleDuplicates.value.length>1?1:0}</h2></article><article><small>回收站（单库）</small><h2>{cleanupLib.value===libraries[0]?'—':currentTrash.value.length}</h2></article><article><small>整理记录（单库）</small><h2>{cleanupLib.value===libraries[0]?'—':operations.value.filter(o=>o.lib===cleanupLib.value).length}</h2></article></div><div class="ol-case-toolbar">{['孤立条目','重复条目','回收站','整理记录'].map(t=><button key={t} class={cleanupTab.value===t?'ol-case-active':''} aria-pressed={cleanupTab.value===t} onClick={()=>cleanupTab.value=t}>{t}</button>)}</div>{state(1,()=>{
   if(cleanupTab.value==='孤立条目')return <><div class="ol-case-toolbar"><small>仅清理来源缺失的合成索引记录</small><div class="ol-case-spacer"/>{button('清理全部孤立条目',()=>clearOrphans(visibleOrphans.value.map(r=>r.id)),!visibleOrphans.value.length)}</div>{visibleOrphans.value.length?table(['条目 / 路径','媒体库','缺失文件','操作'],visibleOrphans.value.map(r=><tr key={r.id}><td><strong>{r.name}</strong><small class="ol-governance-path">{r.path}</small></td><td>{r.lib}</td><td>{r.missing}</td><td>{icon(Trash2,'清理 '+r.name,()=>clearOrphans([r.id]))}</td></tr>)):<div class="ol-case-status"><strong>无孤立条目</strong></div>}</>
   if(cleanupTab.value==='重复条目')return visibleDuplicates.value.length>1?<><div class="ol-case-toolbar"><strong>示例样片 · 同组 2 项</strong><div class="ol-case-spacer"/>{button('保留第一项，清理其余',()=>clearDuplicate(visibleDuplicates.value.slice(1).map(r=>r.id)))}</div>{table(['条目','文件路径','质量','操作'],visibleDuplicates.value.map((r,i)=><tr key={r.id}><td>{r.title}</td><td class="ol-governance-path">{r.path}</td><td>{r.quality}</td><td>{i===0?<span class="ol-case-tag">保留</span>:icon(Trash2,'清理重复 '+r.title,()=>clearDuplicate([r.id]))}</td></tr>))}</>:<div class="ol-case-status"><strong>无重复组</strong></div>
   if(cleanupLib.value===libraries[0])return <div class="ol-case-status"><strong>请选择单个媒体库</strong><small>回收站和整理记录必须按库展示。</small></div>
   if(cleanupTab.value==='回收站')return <section class="ol-case-panel"><div class="ol-case-toolbar ol-governance-toolbar">{input('回收站目录',trashInput.value,v=>trashInput.value=v,'/合成回收站')}{button('保存目录',()=>{if(trashInput.value&&!trashInput.value.startsWith('/')){error.value='请输入以 / 开头的合成路径';return}error.value='';trashDir[cleanupLib.value]=trashInput.value;p.notify('已保存合成目录')})}{button('清空回收站',()=>ask('清空示例回收站？','将移除当前库 '+currentTrash.value.length+' 条合成回收站记录；不执行实际删除。',()=>{trash.value=trash.value.filter(r=>r.lib!==cleanupLib.value);p.notify('已清空合成回收站')}),!trashDir[cleanupLib.value]||!currentTrash.value.length)}</div>{error.value&&<p class="ol-case-formerror" role="alert">{error.value}</p>}{!trashDir[cleanupLib.value]?<small>当前库未配置回收站目录。</small>:currentTrash.value.length?currentTrash.value.map(r=><div class="ol-case-toolbar" key={r.path}><File size={16}/><span class="ol-governance-path">{r.path}</span><div class="ol-case-spacer"/>{button('恢复预览',()=>restore(r))}</div>):<small>回收站暂无记录</small>}</section>
   const records=operations.value.filter(o=>o.lib===cleanupLib.value);return records.length?table(['操作','目标路径','状态','操作'],records.map(o=><tr key={o.path}><td>{o.title}</td><td class="ol-governance-path">{o.path}</td><td>{o.state}</td><td>{button('撤销',()=>ask('撤销整理操作？','仅恢复合成回收站记录。',()=>{if(o.restore&&!trash.value.some(r=>r.path===o.restore!.path))trash.value.push(o.restore);o.state='已撤销';p.notify('合成整理记录已撤销')}),o.state!=='已完成')}</td></tr>)):<div class="ol-case-status"><strong>暂无整理操作记录</strong></div>
  })}</>
  const modalFields=()=>modal.value==='correct'||modal.value==='batch-edit'?<div class="ol-case-formgrid">{input('标题',form.title,v=>form.title=v,'留空不修改（批量）')}{input('年份',form.year,v=>form.year=v,'1800–2200')}{input('评分',form.rating,v=>form.rating=v,'0–10')}<label class="ol-case-field ol-case-full"><span>简介</span><textarea aria-label="简介" rows={3} value={form.overview} onInput={e=>form.overview=(e.target as HTMLTextAreaElement).value}/></label></div>:modal.value==='batch-tags'?<>{input('添加标签',form.add,v=>form.add=v,'逗号分隔')}{input('移除标签',form.remove,v=>form.remove=v,'逗号分隔')}</>:modal.value==='merge'?<>{chips(tagsSelected.value)}{select('合并目标',mergeTarget.value,[...tagsSelected.value,'新建目标'],v=>mergeTarget.value=v)}{mergeTarget.value==='新建目标'&&input('目标名称',tagName.value,v=>tagName.value=v)}</>:modal.value==='files'?<div class="ol-case-panel">{activeFileItem.value?.files.map(f=><div key={f} class="ol-case-toolbar"><File size={16}/><span>{f}</span><div class="ol-case-spacer"/>{f.endsWith(".mp4")&&<label class="ol-case-toggle"><span>允许刮削</span><input type="checkbox" role="switch" aria-label={f+" 允许刮削"} checked={activeFileItem.value?.scrape?.[f]!==false} onChange={e=>{if(activeFileItem.value)activeFileItem.value.scrape={...activeFileItem.value.scrape,[f]:(e.target as HTMLInputElement).checked}}}/></label>}</div>)}<small>仅本地示例状态，无实际刮削结果。</small></div>:null
  const submit=()=>{if(modal.value==='correct'||modal.value==='batch-edit')saveMeta();else if(modal.value==='batch-tags')saveTags();else if(modal.value==='merge')saveMerge();else if(modal.value==='confirm'){confirmAction.value();clear()}else clear()}
  return ()=> <section class="ol-case-management ol-governance"><div key={p.view} class="ol-case-managerbody">{p.view==='manage-media-items'?itemView():p.view==='manage-media-review'?reviewView():p.view==='manage-tags'?tagsView():cleanupView()}</div><Dialog.Root open={modal.value!==null} onOpenChange={v=>{if(!v)clear()}}><Dialog.Backdrop/><Dialog.Popup class="ol-governance-dialog" size="lg"><Dialog.Title>{modalTitle.value}</Dialog.Title><Dialog.Description>{modalNote.value}</Dialog.Description>{modalFields()}{error.value&&<p class="ol-case-formerror" role="alert">{error.value}</p>}<footer class="ol-case-formfooter">{button('取消',clear)}{button(modal.value==='files'?'完成':modal.value==='confirm'?'确认':'保存',submit,false,true)}</footer></Dialog.Popup></Dialog.Root></section>
 }
})
