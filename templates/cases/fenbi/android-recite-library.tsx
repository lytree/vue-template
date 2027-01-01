import { computed, defineComponent, ref, type PropType } from 'vue'
import { ChevronRight, MoreHorizontal } from '@lucide/vue'
import { button, frame } from './workflows'
import type { Screen } from './catalog'
import './android-recite-library.css'

const choices=(label:string,items:string[],picked:string[],onPick:(v:string)=>void)=><div class="fb-arl-choice"><b>{label}</b><div role="group" aria-label={label}>{items.map(v=><button type="button" class={['fb-btn',picked.includes(v)&&'fb-primary']} aria-pressed={picked.includes(v)} onClick={()=>onPick(v)}>{v}</button>)}</div></div>
const field=(label:string,value:string,onInput:(v:string)=>void)=><label class="fb-arl-field">{label}<input type="search" class="fb-input" value={value} aria-label={label} onInput={e=>onInput((e.target as HTMLInputElement).value)}/></label>
type Entry={id:string;title:string;body:string;folder:string;tags:string[];read:boolean;flags:string[]}
type Space={id:string;title:string;archived:boolean;downloaded:boolean;entries:Entry[]}
const seed:Space[]=[
 {id:'s1',title:'资料分析速记',archived:false,downloaded:true,entries:[
  {id:'a',title:'增长率',body:'（现期量 − 基期量）÷ 基期量。',folder:'基础公式',tags:['基础','重点'],read:false,flags:['待复习']},
  {id:'b',title:'比重',body:'部分量 ÷ 总体量。',folder:'基础公式',tags:['基础'],read:true,flags:['收藏']},
  {id:'c',title:'平均数',body:'总体量 ÷ 总份数。',folder:'计算方法',tags:['重点'],read:false,flags:[]},
 ]},
 {id:'s2',title:'易混词语工作集',archived:false,downloaded:false,entries:[{id:'d',title:'精确与准确',body:'精确强调误差小，准确强调事实正确。',folder:'实词',tags:['重点'],read:false,flags:[]}]},
 {id:'s3',title:'已归档合成工作集',archived:true,downloaded:false,entries:[]}
]
const emptyFilters=()=>({query:'',folder:'全部',read:'全部',tags:[] as string[],flags:[] as string[]})
export const AndroidWorkspaceWorkflow=defineComponent({name:'FenbiAndroidWorkspaceWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true},navigate:{type:Function as PropType<(title:string)=>void>,required:true}},setup(props){
 const spaces=ref<Space[]>(structuredClone(seed)),archived=ref(false),offline=ref(false),spaceId=ref(''),entryId=ref(''),menuId=ref(''),answer=ref(false),dialog=ref<'filters'|'records'|''>(''),notice=ref(''),filters=ref(emptyFilters()),draft=ref(emptyFilters()),scope=ref<string[]>([]),filtersBySpace=ref<Record<string,ReturnType<typeof emptyFilters>>>({})
 const space=computed(()=>spaces.value.find(s=>s.id===spaceId.value)),entry=computed(()=>space.value?.entries.find(e=>e.id===entryId.value))
 const shown=computed(()=>spaces.value.filter(s=>s.archived===archived.value))
 const filtered=(f:ReturnType<typeof emptyFilters>)=>(space.value?.entries||[]).filter(e=>(!f.query||(e.title+e.body).includes(f.query))&&(f.folder==='全部'||e.folder===f.folder)&&(f.read==='全部'||e.read===(f.read==='已读'))&&f.tags.every(t=>e.tags.includes(t))&&f.flags.every(t=>e.flags.includes(t)))
 const matched=computed(()=>filtered(filters.value))
 function openSpace(id:string){const s=spaces.value.find(x=>x.id===id);if(!s)return;if(offline.value&&!s.downloaded){notice.value='本机没有此集合成离线副本';return}spaceId.value=id;entryId.value='';filters.value=filtersBySpace.value[id]||emptyFilters();notice.value='';menuId.value=''}
 function openEntry(id:string,ids?:string[]){const e=space.value?.entries.find(e=>e.id===id);if(!e)return;if(ids)scope.value=ids;entryId.value=id;e.read=true;answer.value=false}
 function home(){if(spaceId.value)filtersBySpace.value[spaceId.value]=filters.value;spaceId.value='';entryId.value='';notice.value='';menuId.value=''}
 function revise(s:Space,action:'download'|'remove'|'archive'){
  if(action==='remove'){s.downloaded=false;notice.value='已移除合成本机副本'}
  else if(offline.value){notice.value='请先联网刷新目录';return}
  else if(action==='download'){s.downloaded=true;notice.value='合成离线副本已更新'}
  else {s.archived=!s.archived;notice.value=s.archived?'已合成归档':'已取消合成归档'}
  menuId.value=''
 }
 function toggle(values:string[],v:string){return values.includes(v)?values.filter(x=>x!==v):[...values,v]}
 function openFilters(){draft.value={...filters.value,tags:[...filters.value.tags],flags:[...filters.value.flags]};dialog.value='filters'}
 function move(delta:number){const i=scope.value.indexOf(entryId.value)+delta;if(i>=0&&i<scope.value.length)openEntry(scope.value[i]!)}
 const homeView=()=> <div data-workspace-mode="catalog"><div class="fb-row"><h3>{archived.value?'归档列表':'工作集目录'}</h3>{button(archived.value?'总目录':'归档列表',()=>{archived.value=!archived.value;menuId.value=''})}</div>
  <p class="fb-muted">合成当前账号 · 工作集目录</p><div class="fb-actions">{button('实词对比辨析',()=>props.navigate('词语辨析'))}</div>
  {offline.value&&<p class="fb-muted">本机目录 · 下拉重试（合成）</p>}
  {shown.value.length?shown.value.map(s=><div class="fb-card fb-arl-card" key={s.id}><div class="fb-row"><button class="fb-arl-row" type="button" onClick={()=>openSpace(s.id)}><span><b>{s.title}</b><small>{s.entries.length?`已读 ${s.entries.filter(e=>e.read).length} / ${s.entries.length}`:'暂无条目'} · {s.downloaded?'已下载':'尚未下载'}</small></span><ChevronRight size={17}/></button><button class="fb-icon" aria-label={s.title+' 操作'} onClick={()=>menuId.value=menuId.value===s.id?'':s.id}><MoreHorizontal size={18}/></button></div>
    {menuId.value===s.id&&<div class="fb-actions">{button('学习记录',()=>{openSpace(s.id);if(spaceId.value===s.id)dialog.value='records'})}{button(s.downloaded?'更新离线副本':'下载供离线',()=>revise(s,'download'),false,offline.value)}{s.downloaded&&button('移除本机副本',()=>revise(s,'remove'))}{!offline.value&&button(s.archived?'取消归档':'归档',()=>revise(s,'archive'))}</div>}</div>):<p class="fb-card">当前没有匹配的工作集</p>}
  <label class="fb-arl-check"><input type="checkbox" aria-label="模拟本机目录" checked={offline.value} onChange={e=>{offline.value=(e.target as HTMLInputElement).checked;menuId.value=''}}/> 合成离线目录状态</label>
 </div>
 const listView=()=> <div data-workspace-mode="list"><div class="fb-row"><h3>{space.value?.title}</h3>{button('返回总目录',home)}</div><div class="fb-row"><span class="fb-muted">{matched.value.length} / {space.value?.entries.length||0} 条 · {offline.value?'本机':''}</span>{button('筛选条目',openFilters)}</div>
  {matched.value.length?matched.value.map(e=><button class="fb-card fb-arl-row" type="button" key={e.id} onClick={()=>openEntry(e.id,matched.value.map(x=>x.id))}><span><b>{e.title}</b><small>{e.folder} · {e.tags.join('、')}</small><small>{e.flags.join(' · ')}</small></span><span class="fb-tag">{e.read?'已读':'未读'}</span></button>):<p class="fb-card">没有匹配条目 {button('清除本集筛选',()=>filters.value=emptyFilters())}</p>}
 </div>
 const detail=()=> <div data-workspace-mode="detail"><div class="fb-row"><h3>{entry.value?.title}</h3>{button('返回条目列表',()=>entryId.value='')}</div><div class="fb-card"><p class="fb-muted">{entry.value?.folder} · {entry.value?.tags.join('、')}</p>
  {button(answer.value?'收起答案':'查看答案',()=>answer.value=!answer.value,true)}{answer.value&&<p data-entry-answer>{entry.value?.body}</p>}
  {choices('学习标记',['收藏','待复习','已掌握'],entry.value?.flags||[],v=>{if(entry.value)entry.value.flags=toggle(entry.value.flags,v)})}</div>
  <div class="fb-actions">{button('上一条',()=>move(-1),false,scope.value.indexOf(entryId.value)<=0)}<span>{scope.value.indexOf(entryId.value)+1} / {scope.value.length}</span>{button('下一条',()=>move(1),true,scope.value.indexOf(entryId.value)>=scope.value.length-1)}</div></div>
 return()=>frame(props.screen,<section class="fb-arl" data-android-recite="workspace">{!space.value?homeView():entry.value?detail():listView()}
  {dialog.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label={dialog.value==='filters'?'筛选条目':'学习记录'}>
    {dialog.value==='filters'?<><h3>筛选条目</h3>{field('搜索标题或正文',draft.value.query,v=>draft.value.query=v)}
    {choices('分类',['全部',...new Set(space.value?.entries.map(e=>e.folder)||[])],[draft.value.folder],v=>draft.value.folder=v)}
    {choices('标签',[...new Set(space.value?.entries.flatMap(e=>e.tags)||[])],draft.value.tags,v=>draft.value.tags=toggle(draft.value.tags,v))}
    {choices('阅读进度',['全部','已读','未读'],[draft.value.read],v=>draft.value.read=v)}
    {choices('学习标记',['收藏','待复习','已掌握'],draft.value.flags,v=>draft.value.flags=toggle(draft.value.flags,v))}
    <p>匹配 {filtered(draft.value).length} 条</p><div class="fb-actions">{button('取消',()=>dialog.value='')}{button('清除筛选',()=>{filters.value=emptyFilters();dialog.value=''})}{button('完成',()=>{filters.value=draft.value;dialog.value=''},true)}</div></>:<><h3>学习记录</h3>{(space.value?.entries||[]).filter(e=>e.read).map(e=><p>{e.title} · 已读</p>)}{button('关闭',()=>dialog.value='')}</>}</section></div>}
  {notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}<p class="fb-muted">合成 QA 型工作集。进入条目记作模拟已读；归档、下载与标记仅内存，服务方数据不操作。其他真实工作集类型、删除、分页及关联题目暂不以该示例代替。</p></section>,<span class="fb-label">本地合成工作集</span>)
}})

type Word={id:string;word:string;pinyin:string;meaning:string;category:string;tags:string[]}
const wordsSeed:Word[]=[
 {id:'w1',word:'按部就班',pinyin:'àn bù jiù bān',meaning:'按照一定次序和规矩办事。',category:'成语',tags:['行测','褒义']},
 {id:'w2',word:'不胫而走',pinyin:'bù jìng ér zǒu',meaning:'消息等迅速流传。',category:'成语',tags:['行测']},
 {id:'w3',word:'辨析',pinyin:'biàn xī',meaning:'辨别分析。',category:'实词',tags:['行测','基础']},
 {id:'w4',word:'告诫',pinyin:'gào jiè',meaning:'警告劝诫。',category:'实词',tags:['基础']},
]
const samples:Word[]=[{id:'w5',word:'融会贯通',pinyin:'róng huì guàn tōng',meaning:'各方面知识融汇理解。',category:'成语',tags:['基础']},{id:'w6',word:'周密',pinyin:'zhōu mì',meaning:'周到而细致。',category:'实词',tags:['褒义']}]
const letter=(w:Word)=>w.pinyin.normalize('NFD').charAt(0).toUpperCase()
export const AndroidWordWorkflow=defineComponent({name:'FenbiAndroidWordWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const local=ref<Word[]>(structuredClone(wordsSeed)),cloud=ref(false),query=ref(''),category=ref('全部'),tags=ref<string[]>([]),draftTags=ref<string[]>([]),selected=ref<string[]>([]),selectMode=ref(false),dialog=ref<'tags'|'delete'|'import'|'replace'|''>(''),pick=ref<string[]>([]),replace=ref(false),notice=ref('')
 const source=computed(()=>cloud.value?wordsSeed.slice(0,2):local.value)
 const candidates=computed(()=>source.value.filter(w=>category.value==='全部'||w.category===category.value))
 const available=computed(()=>[...new Set(candidates.value.flatMap(w=>w.tags))].sort())
 const shown=computed(()=>candidates.value.filter(w=>(!tags.value.length||w.tags.some(t=>tags.value.includes(t)))&&[w.word,w.pinyin,w.meaning,...w.tags].some(s=>s.toLowerCase().includes(query.value.trim().toLowerCase()))).sort((a,b)=>a.pinyin.localeCompare(b.pinyin)))
 const letters=computed(()=>[...new Set(shown.value.map(letter))])
 const toggle=(set:string[],v:string)=>set.includes(v)?set.filter(x=>x!==v):[...set,v]
 const selAll=()=>selected.value=selected.value.length===shown.value.length?[]:shown.value.map(w=>w.id)
 const reset=()=>{query.value='';category.value='全部';tags.value=[];selected.value=[];selectMode.value=false}
 function selectCategory(v:string){if(v!==category.value){category.value=v;tags.value=[];selectMode.value=false;selected.value=[]}}
 function openImport(){if(cloud.value)return;replace.value=false;pick.value=samples.map(w=>w.id);dialog.value='import'}
 function applyImport(){if(cloud.value||!pick.value.length)return;const rows=samples.filter(w=>pick.value.includes(w.id)).map(w=>({...w,tags:[...w.tags]}));local.value=replace.value?rows:[...local.value.filter(w=>!rows.some(r=>r.word===w.word)),...rows];dialog.value='';notice.value=replace.value?'已覆盖合成词库（不生成真实备份）':'已追加合成词条';reset()}
 return()=>frame(props.screen,<section data-android-recite="words" class="fb-arl"><div class="fb-card fb-arl-card">{choices('词库来源',['本机词库','云端只读'],[cloud.value?'云端只读':'本机词库'],v=>{cloud.value=v==='云端只读';dialog.value='';notice.value='';reset()})}{field('搜索词条',query.value,v=>{query.value=v;selected.value=[];selectMode.value=false})}
  {choices('分类',['全部','成语','实词'],[category.value],selectCategory)}
  <div class="fb-actions">{button(tags.value.length?`标签（${tags.value.length}）`:'标签',()=>{draftTags.value=[...tags.value];dialog.value='tags'},false,!available.value.length)}{tags.value.map(t=>button(t+' ×',()=>{tags.value=tags.value.filter(x=>x!==t);selected.value=[];selectMode.value=false}))}{button('清除筛选',reset)}</div>
 </div><div class="fb-row"><p class="fb-muted">共 {shown.value.length} 条</p>{!cloud.value&&<div class="fb-actions">{button(selectMode.value?'取消多选':'多选删除',()=>{selectMode.value=!selectMode.value;selected.value=[]})}{button('导入词库',openImport,true)}</div>}</div>
  {selectMode.value&&!cloud.value&&<div class="fb-actions"><b>已选 {selected.value.length}</b>{button('全选',selAll)}{button('删除',()=>dialog.value='delete',false,!selected.value.length)}</div>}
  <div class="fb-arl-wordlayout"><div>{shown.value.length?letters.value.map(l=><section key={l} id={'fb-word-'+l}><h3>{l}</h3><div class="fb-card fb-arl-card">{shown.value.filter(w=>letter(w)===l).map(w=><div class="fb-arl-row" key={w.id}>{selectMode.value&&!cloud.value&&<input type="checkbox" aria-label={'选择 '+w.word} checked={selected.value.includes(w.id)} onChange={()=>selected.value=toggle(selected.value,w.id)}/>}<span><b>{w.word}</b><small>{w.pinyin} · {w.category}</small><p>{w.meaning}</p><small>{w.tags.join(' · ')}</small></span></div>)}</div></section>):<p class="fb-card">没有匹配词条</p>}</div><nav aria-label="拼音索引">{letters.value.map(l=><a href={'#fb-word-'+l} onClick={e=>{e.preventDefault();document.getElementById('fb-word-'+l)?.scrollIntoView({block:'nearest'})}}>{l}</a>)}</nav></div>
  {dialog.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label={dialog.value==='tags'?'选择标签':dialog.value==='delete'?'删除选中词条':dialog.value==='replace'?'覆盖整个词库':'词库导入'}>
    {dialog.value==='tags'?<><h3>选择标签</h3>{choices('当前分类标签',available.value,draftTags.value,v=>draftTags.value=toggle(draftTags.value,v))}<div class="fb-actions">{button('取消',()=>dialog.value='')}{button('确定',()=>{tags.value=draftTags.value;selected.value=[];selectMode.value=false;dialog.value=''},true)}</div></>:dialog.value==='delete'?<><h3>删除 {selected.value.length} 个合成词条？</h3><div class="fb-actions">{button('取消',()=>dialog.value='')}{button('确认删除',()=>{local.value=local.value.filter(w=>!selected.value.includes(w.id));selected.value=[];selectMode.value=false;dialog.value='';notice.value='已移除合成词条'},true)}</div></>:dialog.value==='replace'?<><h3>覆盖整个词库？</h3><p>当前合成词库 {local.value.length} 条，本次勾选 {pick.value.length} 条，实际写入 {pick.value.length} 个不同词条；将保留 / 覆盖已有 {local.value.filter(w=>samples.some(r=>pick.value.includes(r.id)&&r.word===w.word)).length} 条，删除未被覆盖旧词 {local.value.filter(w=>!samples.some(r=>pick.value.includes(r.id)&&r.word===w.word)).length} 条。真实产品执行前创建完整安全备份，本原型只替换内存。</p><div class="fb-actions">{button('取消',()=>dialog.value='import')}{button('确认覆盖',applyImport,true)}</div></>:<><h3>词库导入 · 合成 Excel 示例</h3>{samples.map(w=><label class="fb-arl-check"><input type="checkbox" aria-label={'导入 '+w.word} checked={pick.value.includes(w.id)} onChange={()=>pick.value=toggle(pick.value,w.id)}/>{w.word} · {w.category}</label>)}<label class="fb-arl-check"><input type="checkbox" aria-label="覆盖全部词库" checked={replace.value} onChange={e=>{replace.value=(e.target as HTMLInputElement).checked;if(replace.value)pick.value=samples.map(x=>x.id)}}/>覆盖全部词库</label><div class="fb-actions">{button('取消',()=>dialog.value='')}{button('导入选中',()=>replace.value?dialog.value='replace':applyImport(),true,!pick.value.length)}</div></>}</section></div>}
  {notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}<p class="fb-muted">标签同组取并集，换分类清空标签；云端合成词库只读。本机编辑、导入仅内存示例，不读取文档、创建真实备份或修改正式词库。</p></section>,<span class="fb-label">成语 / 实词</span>)
}})
