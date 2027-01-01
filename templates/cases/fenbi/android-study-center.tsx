import { computed, defineComponent, ref, type PropType } from 'vue'
import type { Screen } from './catalog'
import { button, frame } from './workflows'
import './android-study-center.css'
type ReviewMode='到期'|'薄弱'|'收藏'|'已掌握'|'不再复习'
const reviewModes:ReviewMode[]=['到期','薄弱','收藏','已掌握','不再复习']
const questions=[
 {id:1,title:'资料分析 · 增长率',mode:'到期',wrong:true,partial:false,favorite:false},
 {id:2,title:'言语理解 · 词义辨析',mode:'到期',wrong:false,partial:true,favorite:true},
 {id:3,title:'数量关系 · 比重',mode:'已掌握',wrong:false,partial:false,favorite:true},
 {id:4,title:'常识判断 · 统计单位',mode:'不再复习',wrong:false,partial:false,favorite:false},
]
const records=[
 {id:'r1',name:'合成资料专项',today:true,answered:10,graded:10,correct:8,pending:false},
 {id:'r2',name:'合成综合试卷',today:true,answered:2,graded:0,correct:0,pending:true},
 {id:'r3',name:'昨日合成言语卷',today:false,answered:6,graded:6,correct:3,pending:false},
 {id:'r4',name:'昨日合成主观卷',today:false,answered:1,graded:0,correct:0,pending:true},
]
export const AndroidStudyCenter=defineComponent({name:'FenbiAndroidStudyCenter',props:{screen:{type:Object as PropType<Screen>,required:true},partial:{type:Boolean,default:true},navigate:{type:Function as PropType<(title:string)=>void>,required:true},reviewSettings:{type:Function as PropType<()=>void>,required:true}},setup(props){
 const section=ref<'概览'|'复习'|'成绩'|'待评'>('概览'),mode=ref<ReviewMode>('到期'),paperFilter=ref('全部试卷'),filterDialog=ref(false),exportEnabled=ref(true),notice=ref('')
 const matching=(m:ReviewMode)=>questions.filter(q=>m==='薄弱'?(q.wrong||props.partial&&q.partial):m==='收藏'?q.favorite:q.mode===m)
 const today=computed(()=>records.filter(r=>r.today)),pending=computed(()=>records.filter(r=>r.pending)),filtered=computed(()=>today.value.filter(r=>paperFilter.value==='全部试卷'||r.name===paperFilter.value))
 const sum=(rows:typeof records,key:'answered'|'graded'|'correct')=>rows.reduce((n,r)=>n+r[key],0)
 const rate=computed(()=>sum(today.value,'graded')?Math.floor(sum(today.value,'correct')/sum(today.value,'graded')*100)+'%':'—')
 const choose=(m:ReviewMode)=>{mode.value=m;section.value='复习';notice.value=''}
 const startLabels:Partial<Record<ReviewMode,string>>={'到期':'开始到期复习','薄弱':'开始薄弱重练','收藏':'开始收藏重练'}
 const start=(label:string,ids:number[])=>{notice.value=`仅演示 ${label} · 当前 ${ids.length} 道合成题，不创建答题记录`}
 const cards=(rows:typeof records)=>rows.length?rows.map(r=><section class="fb-card fb-asc-card" key={r.id}><div class="fb-row"><b>{r.name}</b><span class="fb-tag">{r.today?'今日':'历史'} · {r.pending?'待评':'已完成'}</span></div><p>已答 {r.answered} · {r.graded?`判定 ${r.graded} · 正确 ${r.correct}`:'待人工确认'}</p><div class="fb-actions">{button(r.pending?'查看待评':'查看报告',()=>props.navigate(r.pending?'阅卷与评分':'成绩报告'))}</div></section>):<p class="fb-card">暂无对应记录</p>
 const quick=(label:string,value:number,fn:()=>void)=><button class="fb-card fb-asc-quick" onClick={fn}><strong>{value}</strong><span>{label}</span></button>
 const overview=()=> <section data-study-center-view="overview"><div class="fb-card fb-asc-card"><div class="fb-row"><h3>今日学习</h3><span class="fb-muted">累计 {records.length} 场 · {sum(records,'answered')} 题（合成）</span></div><div class="fb-stats"><div class="fb-tile"><small>今日已练</small><strong>{sum(today.value,'answered')}</strong></div><div class="fb-tile"><small>今日正确率</small><strong>{rate.value}</strong></div><div class="fb-tile"><small>连续学习</small><strong>2 天</strong></div></div><div class="fb-asc-quickgrid">{quick('待复习',matching('到期').length,()=>choose('到期'))}{quick('错题',matching('薄弱').length,()=>choose('薄弱'))}{quick('收藏',matching('收藏').length,()=>choose('收藏'))}{quick('待评',pending.value.length,()=>section.value='待评')}</div></div></section>
 const review=()=> <section data-study-center-view="review"><nav class="fb-segments" role="group" aria-label="复习档位">{reviewModes.map(m=><button class={['fb-btn',m===mode.value&&'fb-primary']} aria-pressed={mode.value===m} onClick={()=>choose(m)}>{m} {matching(m).length}</button>)}</nav>
  {matching(mode.value).length?matching(mode.value).map(q=><section class="fb-card fb-asc-card"><div class="fb-row"><b>{q.title}</b><span class="fb-tag">{mode.value}</span></div>{q.partial&&<small>合成部分正确</small>}{button('单题复习',()=>start('单题复习',[q.id]))}</section>):<p class="fb-card">没有匹配的复习题</p>}
  {startLabels[mode.value]&&button(startLabels[mode.value]+'（'+matching(mode.value).length+'）',()=>start(startLabels[mode.value]!,matching(mode.value).map(q=>q.id)),true,!matching(mode.value).length)}
  {mode.value==='薄弱'&&exportEnabled.value&&button('错题导出',()=>props.navigate('学习导出'))}
 </section>
 return()=>frame(props.screen,<section class="fb-asc" data-candidate="android-study-center"><div class="fb-actions">{button('学习记录',()=>props.navigate('历史记录'))}{section.value==='复习'&&button('复习偏好',props.reviewSettings)}{section.value==='成绩'&&button(paperFilter.value==='全部试卷'?'筛选':'筛选 · 已选',()=>filterDialog.value=true)}</div>
 <nav class="fb-segments" role="group" aria-label="学习中心分栏">{(['概览','复习','成绩','待评'] as const).map(s=><button class={['fb-btn',section.value===s&&'fb-primary']} aria-pressed={section.value===s} onClick={()=>{section.value=s;notice.value=''}}>{s==='待评'?`待评 ${pending.value.length}`:s}</button>)}</nav>
 {section.value==='概览'?overview():section.value==='复习'?review():section.value==='成绩'?<section data-study-center-view="records"><p class="fb-muted">仅展示今天开始的场次 · {paperFilter.value}</p>{cards(filtered.value)}</section>:<section data-study-center-view="pending"><p class="fb-muted">跨天待人工确认任务</p>{cards(pending.value)}</section>}
 {filterDialog.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label="筛选试卷"><h3>筛选今日试卷</h3>{['全部试卷',...today.value.map(r=>r.name)].map(name=>button(name,()=>{paperFilter.value=name;filterDialog.value=false},paperFilter.value===name))}{button('取消',()=>filterDialog.value=false)}</section></div>}
 {notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}<label class="fb-asc-check"><input type="checkbox" aria-label="合成导出能力" checked={exportEnabled.value} onChange={e=>exportEnabled.value=(e.target as HTMLInputElement).checked}/>合成学习导出能力</label>
 <p class="fb-muted">全部为合成学习记录；正确率只用已判定题，待评不计。不会新建考试、实际评分或导出。</p>
 </section>,<span class="fb-label">Android 学习中心</span>)
}})

type Template='redo'|'review'|'fold'
type Candidate={id:string;label:string;source:string;issue?:'missing'|'unavailable';fallback?:boolean;word?:boolean;meaning?:string}
const historical:Candidate[]=[
 {id:'1',label:'资料分析原卷第 3 题',source:'合成历史快照 v2'},
 {id:'2',label:'言语理解原卷第 8 题',source:'合成历史快照 v1'},
 {id:'3',label:'判断推理原卷第 12 题',source:'缺历史快照',issue:'missing',fallback:true},
 {id:'4',label:'已不可用的合成题次',source:'引用不可用',issue:'unavailable'},
]
const wordCandidates:Candidate[]=[{id:'w1',label:'精确',source:'词组版本 1 · 当前已确认成员',word:true,meaning:'细致而准确'},{id:'w2',label:'准确',source:'词组版本 1 · 当前已确认成员',word:true,meaning:'符合实际'}]
const templateNames:Record<Template,string>={redo:'错题重做卷',review:'错题复盘册',fold:'A4 对折默写纸'}
export const AndroidStudyExport=defineComponent({name:'FenbiAndroidStudyExport',props:{screen:{type:Object as PropType<Screen>,required:true}},setup(props){
 const template=ref<Template>('redo'),cap=ref<'enabled'|'limited'|'disabled'>('enabled'),selected=ref<string[]>([]),fallback=ref<string[]>([]),preflight=ref<'none'|'ready'|'failed'>('none'),frozen=ref<Candidate[]>([]),issues=ref<string[]>([]),job=ref<'none'|'queued'|'rendering'|'ready'|'cancelled'>('none'),dialog=ref<'fallback'|'cancel'|''>(''),candidate=ref(''),preview=ref(false),page=ref(1),notice=ref('')
 const source=computed(()=>template.value==='fold'?wordCandidates:historical)
 const current=computed(()=>source.value.filter(c=>selected.value.includes(c.id))),allowed=(t:Template)=>cap.value!=='disabled'&&(t!=='fold'||cap.value==='enabled')
 function invalidate(){preflight.value='none';frozen.value=[];issues.value=[];notice.value=''}
 function choose(t:Template){if(!allowed(t))return;if((template.value==='fold')!==(t==='fold')){selected.value=[];fallback.value=[]}template.value=t;invalidate()}
 function toggle(id:string){if(selected.value.includes(id)){selected.value=selected.value.filter(x=>x!==id);fallback.value=fallback.value.filter(x=>x!==id)}else selected.value.push(id);invalidate()}
 function precheck(){if(!current.value.length||!allowed(template.value))return;frozen.value=current.value.map(c=>({...c,source:c.issue==='missing'&&fallback.value.includes(c.id)?'明确指定当前合成版本（仅缺失时）':c.source}));issues.value=current.value.filter(c=>c.issue==='unavailable'||c.issue==='missing'&&!fallback.value.includes(c.id)).map(c=>c.label+'：'+(c.issue==='unavailable'?'记录、题目或权限不可用':'缺少历史题目快照'));preflight.value=issues.value.length?'failed':'ready'}
 function create(){if(preflight.value!=='ready'||!allowed(template.value))return;job.value='queued';page.value=1;preview.value=false}
 function reset(){job.value='none';preview.value=false;invalidate()}
 const selection=()=> <section data-android-export="selection">
 <div class="fb-card fb-asc-card"><h3>学习导出</h3><p>保留题目原作答快照；重做卷不含答案。默认不导出个人笔记。</p>{(Object.keys(templateNames) as Template[]).map(t=>button((template.value===t?'✓ ':'')+templateNames[t]+(!allowed(t)?'（不可用）':''),()=>choose(t),template.value===t,!allowed(t)))}
 {cap.value!=='enabled'&&<p class="fb-muted">{cap.value==='disabled'?'当前服务暂未开放学习导出，可保留选材。':'当前服务未开放对折默写纸模板。'}</p>}
 <label class="fb-asc-field">合成能力状态<select aria-label="合成导出服务能力" value={cap.value} onChange={e=>{cap.value=(e.target as HTMLSelectElement).value as typeof cap.value;invalidate()}}><option value="enabled">可用</option><option value="limited">仅重做/复盘</option><option value="disabled">服务未开放</option></select></label></div>
 <div class="fb-card fb-asc-card"><h3>已选 {current.value.length} 项</h3>{source.value.map(c=><div class="fb-asc-candidate"><label class="fb-asc-check"><input type="checkbox" aria-label={'选择 '+c.label} checked={selected.value.includes(c.id)} onChange={()=>toggle(c.id)}/>{c.label}</label><small>{fallback.value.includes(c.id)?'缺失时已明确选择当前题版本':c.source}</small>{selected.value.includes(c.id)&&c.fallback&&button(fallback.value.includes(c.id)?'取消使用当前版本':'确认当前版本作为缺失快照备选',()=>{if(fallback.value.includes(c.id)){fallback.value=fallback.value.filter(id=>id!==c.id);invalidate()}else{candidate.value=c.id;dialog.value='fallback'}})}</div>)}</div>
 <div class="fb-actions">{button('预检选材',precheck,true,!current.value.length||!allowed(template.value))}{button('生成 PDF',create,true,preflight.value!=='ready'||!allowed(template.value))}</div>
 {preflight.value!=='none'&&<div class="fb-card"><p role="status">{preflight.value==='ready'?`预检通过，共 ${current.value.length} 项`:'预检未通过'}</p>{issues.value.map(v=><p class="fb-bad">{v}</p>)}</div>}
 </section>
 const labels={none:'',queued:'等待排版',rendering:'正在排版',ready:'已生成',cancelled:'已取消'}
 const running=computed(()=>job.value==='queued'||job.value==='rendering')
 const jobView=()=> <section data-android-export={preview.value?'preview':'job'}><div class="fb-card fb-asc-card"><h3>{preview.value?`PDF 预览 · 第 ${page.value}/${frozen.value.length} 页`:labels[job.value]+(job.value==='ready'?`，共 ${frozen.value.length} 页`:'')}</h3>
 {preview.value?<><article class="fb-paper fb-asc-export-sample"><h3>{templateNames[template.value]}</h3><p>{frozen.value[page.value-1]?.label} · 合成排版</p><p class="fb-muted">{frozen.value[page.value-1]?.source}</p><div>{template.value==='fold'?frozen.value[page.value-1]?.meaning:template.value==='redo'?'答题留空区（无答案）':'原历史解析示意'}</div></article><div class="fb-actions">{button('上一页',()=>page.value--,false,page.value<=1)}{button('下一页',()=>page.value++,false,page.value>=frozen.value.length)}{button('返回作业',()=>preview.value=false)}</div></>:<>
 {running.value&&<div class="fb-actions">{button('刷新作业',()=>job.value=job.value==='queued'?'rendering':'ready')}{button('取消作业',()=>dialog.value='cancel')}</div>}
 {job.value==='ready'&&<div class="fb-actions">{button('预览 PDF',()=>preview.value=true,true)}{button('用系统应用打开／打印',()=>notice.value='合成预览：不打开系统应用')}{button('分享 PDF',()=>notice.value='合成预览：不分享文件')}</div>}
 {!running.value&&button('重新选材',reset)}</>}
 </div></section>
 return()=>frame(props.screen,<section class="fb-asc" data-candidate="android-study-export">{job.value==='none'?selection():jobView()}{notice.value&&<p class="fb-notice" role="status">{notice.value}</p>}
 {dialog.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label={dialog.value==='fallback'?'缺失快照备选':'取消当前导出作业'}><h3>{dialog.value==='fallback'?'原历史快照缺失时使用当前题目？':'取消当前导出作业？'}</h3><p>{dialog.value==='fallback'?'当前题面与历史作答可能不同；仅在缺失时替代。版本变更仍需重新预检。':'仅取消合成作业，不影响真实文件或选材。'}</p><div class="fb-actions">{button(dialog.value==='cancel'?'保留':'取消',()=>dialog.value='')}{button(dialog.value==='cancel'?'取消作业':'确认',()=>{if(dialog.value==='cancel')job.value='cancelled';else{fallback.value.push(candidate.value);invalidate()}dialog.value=''},true)}</div></section></div>}
 <p class="fb-muted">合成作业与排版；不查询真实快照、创建实际 PDF、上传或分享文件。实际轮询、幂等键及 owner 检查只由真实产品完成。</p></section>,<span class="fb-label">Android 学习导出</span>)
}})
