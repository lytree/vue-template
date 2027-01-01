import { computed, defineComponent, ref, type PropType } from 'vue'
import { ChevronRight, Star } from '@lucide/vue'
import type { Screen } from './catalog'
import { button, frame } from './workflows'
import './android-study-directory.css'

type SearchHit={id:number;stem:string;paper:string;knowledge:string;type:string;difficulty:string;answer:boolean;analysis:boolean;favorite:boolean;material:string;analysisText:string;options:string;source:string}
const hits:SearchHit[]=[
 {id:1,stem:'计算公共服务增长率。',paper:'资料专项 · 示例一',knowledge:'增长率',type:'单选',difficulty:'中',answer:true,analysis:true,favorite:true,material:'某城市公共服务统计',analysisText:'比较两期数据',options:'增长率公式',source:'合成来源一'},
 {id:2,stem:'填写公共服务基期量。',paper:'资料专项 · 示例二',knowledge:'基期',type:'填空',difficulty:'易',answer:false,analysis:true,favorite:false,material:'公共服务统计数据',analysisText:'已知现期及增长率',options:'',source:'合成来源二'},
 {id:3,stem:'判断抽样方法是否正确。',paper:'常识专项 · 示例三',knowledge:'统计口径',type:'判断',difficulty:'难',answer:true,analysis:false,favorite:false,material:'',analysisText:'',options:'正确 / 错误',source:'合成来源三'},
 {id:4,stem:'概括公共服务流程变化。',paper:'综合专项 · 示例四',knowledge:'概括',type:'主观',difficulty:'难',answer:false,analysis:false,favorite:false,material:'公共服务流程',analysisText:'',options:'',source:'合成来源四'},
]
const chips=(label:string,values:string[],selected:string,change:(v:string)=>void)=><div class="fb-asd-filter"><b>{label}</b><div role="group" aria-label={label}>{values.map(v=><button key={v} type="button" aria-pressed={v===selected} class={['fb-btn',v===selected&&'fb-primary']} onClick={()=>change(v)}>{v}</button>)}</div></div>

export const AndroidSearchWorkflow=defineComponent({name:'FenbiAndroidSearchWorkflow',props:{screen:{type:Object as PropType<Screen>,required:true},defaultPractice:{type:Boolean,default:false}},setup(props){
 const query=ref(''),type=ref('全部'),difficulty=ref('全部'),missing=ref('全部'),selected=ref<number[]>(hits.map(h=>h.id)),dialog=ref(false),practice=ref(false),count=ref(''),unanswered=ref(false),notice=ref('')
 const result=computed(()=>hits.filter(h=>(type.value==='全部'||h.type===type.value)&&(difficulty.value==='全部'||h.difficulty===difficulty.value)&&(missing.value==='全部'||missing.value==='缺答案'&&h.type!=='主观'&&!h.answer||missing.value==='缺解析'&&!h.analysis)&&[h.stem,h.material,h.analysisText,h.options,h.knowledge,h.source].some(s=>s.toLowerCase().includes(query.value.trim().toLowerCase()))).sort((a,b)=>b.id-a.id))
 const active=computed(()=>result.value.filter(h=>selected.value.includes(h.id)))
 function refresh(){selected.value=result.value.map(h=>h.id);notice.value=''}
 function toggle(id:number){selected.value=selected.value.includes(id)?selected.value.filter(x=>x!==id):[...selected.value,id]}
 function open(){if(!active.value.length)return;count.value='';practice.value=props.defaultPractice;unanswered.value=false;dialog.value=true;notice.value=''}
 const all=()=>selected.value.length===result.value.length&&result.value.length>0
 return()=>frame(props.screen,<section class="fb-asd" data-android-study="search">
   <div class="fb-card fb-asd-box"><input type="search" class="fb-input" aria-label="题目检索关键词" placeholder="搜索题干、材料、解析、知识点" value={query.value} onInput={e=>{query.value=(e.target as HTMLInputElement).value;refresh()}}/>
    {chips('题型',['全部','单选','多选','判断','填空','主观'],type.value,v=>{type.value=v;refresh()})}
    {chips('难度',['全部','易','中','难'],difficulty.value,v=>{difficulty.value=v;refresh()})}
    {chips('完整性',['全部','缺答案','缺解析'],missing.value,v=>{missing.value=v;refresh()})}</div>
   <div class="fb-row"><span class="fb-muted">{result.value.length} 个合成检索结果 · 已选 {active.value.length}</span>{button(all()?'取消全选':'全选',()=>selected.value=all()?[]:result.value.map(h=>h.id),false,!result.value.length)}</div>
   {result.value.length?<div class="fb-card fb-asd-box">{result.value.map(h=><label class="fb-asd-hit" key={h.id}><input type="checkbox" aria-label={'选择题目 '+h.id} checked={selected.value.includes(h.id)} onChange={()=>toggle(h.id)}/><span><b>{h.stem}</b><small>{h.paper} · {h.knowledge}</small><small>{h.type} · {h.difficulty}{!h.answer&&h.type!=='主观'?' · 缺答案':''}{!h.analysis?' · 缺解析':''}</small></span>{h.favorite&&<Star size={17} aria-label="已收藏"/>}</label>)}</div>:<p class="fb-card fb-muted">没有符合条件的题目。</p>}
   <div class="fb-actions">{button(`开始考试（${active.value.length} 题）`,open,true,!active.value.length)}</div>
   {dialog.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label="检索勾选开考"><h3>检索勾选 · {active.value.length} 题</h3>
     {chips('作答方式',['考试模式','练习模式'],practice.value?'练习模式':'考试模式',v=>practice.value=v==='练习模式')}
     <div class="fb-asd-field">题数<div class="fb-asd-count">{button('−',()=>count.value=String(Math.max(0,Number(count.value||0)-1)))}<input type="number" min="0" step="1" class="fb-input" aria-label="开考题数" value={count.value} onInput={e=>count.value=(e.target as HTMLInputElement).value}/>{button('＋',()=>count.value=String(Math.min(active.value.length,(Number(count.value)||active.value.length)+1)))}</div><small>留空或 0 表示全部；最多 {active.value.length} 题</small></div>
     <p class="fb-muted">顺序按当前试卷配置；开考弹窗不单独改题序。</p>
     <label class="fb-asd-hit"><input type="checkbox" checked={unanswered.value} onChange={e=>unanswered.value=(e.target as HTMLInputElement).checked}/> 只做未答题</label>
     <div class="fb-actions">{button('取消',()=>dialog.value=false)}{button('确认示例',()=>{dialog.value=false;notice.value=`仅合成开考设置：${Math.min(active.value.length,Number(count.value)||active.value.length)} 题，${practice.value?'练习模式':'考试模式'}，按原配置${unanswered.value?'，只做未答题':''}`},true,!!count.value&&(!Number.isInteger(Number(count.value))||Number(count.value)<0))}</div></section></div>}
   {notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}
   <p class="fb-muted">真实原生检索最多 200 题，按题 ID 去重，返回一份卷位置（当前 SQL 取最小 paper_id）。原型仅查询 4 个合成题，开考确认不创建正式记录。</p>
 </section>,<span class="fb-label">全库检索</span>)
}})

type TrainingState='online'|'cache'|'signedout'|'disabled'|'denied'|'offline'|'empty'
const trainingModes:readonly [TrainingState,string][]=[['online','已连接'],['cache','本机目录'],['signedout','未登录'],['disabled','服务未启用'],['denied','无访问权限'],['offline','离线无缓存'],['empty','暂无工作集']]
const workspaces=[{id:'1',name:'资料分析速记',count:3},{id:'2',name:'易混词语工作集',count:2}]
const messages:Record<TrainingState,string>={online:'',cache:'正在使用本机目录',signedout:'登录服务器后查看背诵工作集',disabled:'服务端未启用背诵工作集',denied:'无访问权限，请重新登录',offline:'无法同步，请检查网络后重新进入',empty:'暂无背诵工作集'}
export const AndroidTrainingDirectory=defineComponent({name:'FenbiAndroidTrainingDirectory',props:{screen:{type:Object as PropType<Screen>,required:true},navigate:{type:Function as PropType<(title:string)=>void>,required:true}},setup(props){
 const state=ref<TrainingState>('online'),contrast=ref(true),workspace=ref('')
 const listed=computed(()=>state.value==='online'||state.value==='cache'?workspaces:[])
 const row=(title:string,desc:string,run:()=>void)=><button type="button" class="fb-asd-nav" onClick={run}><span><b>{title}</b><small>{desc}</small></span><ChevronRight size={17}/></button>
 function change(v:TrainingState){state.value=v;workspace.value=''}
 return()=>frame(props.screen,<section class="fb-asd" data-android-study="training">
   <div class="fb-card fb-asd-box"><h3>专项训练</h3>{row('速算训练','专项计算练习',()=>props.navigate('速算训练'))}{contrast.value&&row('实词对比辨析','对照学习、遮挡自评、确认选词与易混历史',()=>props.navigate('词语辨析'))}</div>
   <div class="fb-card fb-asd-box"><div class="fb-row"><h3>背诵工作集</h3>{button('工作集目录',()=>props.navigate('背诵工作集'))}</div>
    {listed.value.map(w=>row(w.name,`${w.count} 条内容`,()=>workspace.value=w.id))}
    {messages[state.value]&&<p class="fb-muted" role="status">{messages[state.value]}</p>}
    {workspace.value&&listed.value.some(w=>w.id===workspace.value)&&<div class="fb-card" data-workspace-preview={workspace.value}><h3>{listed.value.find(w=>w.id===workspace.value)?.name}</h3><p>合成工作集入口</p>{button('查看工作集原型',()=>props.navigate('背诵工作集'),true)}</div>}
   </div>
   <div class="fb-card fb-asd-box"><h3>目录状态预览</h3><label class="fb-asd-field">合成服务状态<select aria-label="合成服务状态" value={state.value} onChange={e=>change((e.target as HTMLSelectElement).value as TrainingState)}>{trainingModes.map(([v,label])=><option value={v}>{label}</option>)}</select></label>
   <label class="fb-asd-hit"><input type="checkbox" aria-label="辨析能力可用" checked={contrast.value} onChange={e=>contrast.value=(e.target as HTMLInputElement).checked}/> 辨析能力可用</label><p class="fb-muted">仅模拟来源门控及缓存目录。服务拒绝时不显示工作集；不连接或查询服务器。</p></div>
 </section>,<span class="fb-label">本机专项训练</span>)
}})
