import { computed, defineComponent, ref } from 'vue'
import { VxeGrid } from 'vxe-table'
import 'vxe-pc-ui/es/ui'
import { VxeDatePicker } from 'vxe-pc-ui/es/date-picker'
import { VxeDateRangePicker } from 'vxe-pc-ui/es/date-range-picker'
import { VxeSelect } from 'vxe-pc-ui/es/select'
import { VxeNumberInput } from 'vxe-pc-ui/es/number-input'
import { VxeTree } from 'vxe-pc-ui/es/tree'
import { VxeCascader } from 'vxe-pc-ui/es/cascader'
import { VxeColorPicker } from 'vxe-pc-ui/es/color-picker'
import 'vxe-pc-ui/lib/style.css'
import 'vxe-table/lib/style.css'
import '../../src/ui/styles/vxe-theme.scss'
import './style.css'

type RecordItem={id:number;name:string;status:string;hours:number;due:string}
const data:RecordItem[]=[
 {id:1,name:'课程资料整理',status:'进行中',hours:8,due:'2026-12-29'},
 {id:2,name:'组件验收',status:'完成',hours:12,due:'2026-12-30'},
 {id:3,name:'示例界面优化',status:'待办',hours:3,due:'2027-01-02'},
 {id:4,name:'文档校对',status:'进行中',hours:5,due:'2027-01-05'},
]
const statuses=[{label:'待办',value:'待办'},{label:'进行中',value:'进行中'},{label:'完成',value:'完成'}]
const nodes=[{id:'files',title:'资源库',children:[{id:'docs',title:'课程资料'},{id:'media',title:'合成媒体'}]},{id:'learn',title:'学习端',children:[{id:'exam',title:'试卷'},{id:'review',title:'复习'}]}]
const cascades=[{label:'产品',value:'product',children:[{label:'Web',value:'web'},{label:'Android',value:'android'}]},{label:'管理',value:'admin',children:[{label:'资源库',value:'files'},{label:'任务',value:'tasks'}]}]
const popupConfig={transfer:true}
const columns=[{type:'seq' as const,title:'#',width:58},{field:'name',title:'任务名称',minWidth:180,sortable:true},{field:'status',title:'状态',width:145,filters:statuses.map(x=>({label:x.label,value:x.value}))},{field:'hours',title:'工时',width:120,sortable:true,editRender:{name:'input',props:{type:'number',min:0,max:99}}},{field:'due',title:'截止日期',minWidth:155,editRender:{name:'input',props:{type:'date'}}}]
const field=(name:string,hint:string,content:any)=><div class="mt-integration-field"><label>{name}</label>{content}<small>{hint}</small></div>
export default defineComponent({
 name:'MISTThirdPartyIntegrations',
 props:{only:{type:String,default:''},embedded:Boolean,demoTitle:String},
 setup(props){
  const show=(...ids:string[])=>!props.only||ids.includes(props.only)
  const date=ref<string|number|Date|null>('2026-12-29')
  const range=ref<any>(['2026-12-28','2027-01-05'])
  const select=ref<any>('进行中'),multi=ref<any>(['待办','进行中'])
  const quantity=ref<string|number|null>(8)
  const path=ref<any>(null),color=ref<string|null>('#728ba4'),checks=ref<(string|number|null)[]>([]),tree=ref(structuredClone(nodes))
  const rows=ref(structuredClone(data))
  const query=ref(''),saved=ref(''),busy=ref(false)
  const visible= computed(()=>rows.value.filter(r=>r.name.includes(query.value)))
  const summary=computed(()=>rows.value.reduce((a,r)=>a+Number(r.hours),0))
  const reset=()=>{date.value='2026-12-29';range.value=['2026-12-28','2027-01-05'];select.value='进行中';multi.value=['待办','进行中'];quantity.value=8;path.value=null;color.value='#728ba4';checks.value=[];tree.value=structuredClone(nodes);rows.value=structuredClone(data);query.value='';saved.value='已恢复合成样例'}
  return ()=> <section class="mt-integrations" data-integration-demo={props.only||undefined} data-demo-title={props.demoTitle||undefined} aria-label="第三方组件设计适配">
   {!props.embedded&&<header class="mt-integration-heading"><div><small>组件接入 · VXE PC UI 4.21.28 / VXE Table 4.24.16</small><h1>第三方组件设计适配</h1><p>使用真实组件及同一套 Apple HIG / MIST 语义变量，不另造日期、表格和树控件。所有输入仅在此设计案例内生效。</p></div><button class="mt-integration-action" onClick={reset}>恢复示例</button></header>}
   {show('date-picker','date-range-picker','number-input')&&<section class="mt-integration-panel"><div class="mt-integration-heading"><div><h2>日期与数值控件</h2><p>弹层、选中、聚焦、禁用及可编辑的共同样式。</p></div><span class="mt-integration-chip">实际 VXE</span></div>
   <div class="mt-integration-form">
    {show('date-picker')&&field('单日期','可清空、键盘输入与日历选择',<VxeDatePicker className="mt-vxe-date" name="case-date" modelValue={date.value} onUpdate:modelValue={v=>date.value=v} type="date" valueFormat="yyyy-MM-dd" labelFormat="yyyy-MM-dd" clearable popupConfig={popupConfig}/>)}
    {show('date-range-picker')&&field('日期范围','开始和结束日期保持一个字段',<VxeDateRangePicker className="mt-vxe-range" modelValue={range.value} onUpdate:modelValue={v=>range.value=v} type="date" valueFormat="yyyy-MM-dd" clearable popupConfig={popupConfig}/>)}
    {show('number-input')&&field('数字输入','1–50；增减步长 1',<VxeNumberInput className="mt-vxe-number" modelValue={quantity.value} onUpdate:modelValue={v=>quantity.value=v} type="integer" min={1} max={50} step={1} controls/>)}
    {show('date-picker','number-input')&&field('禁用 / 只读','无法通过键盘修改',<div class="mt-integration-pair">{show('date-picker')&&<VxeDatePicker modelValue="2026-12-29" disabled type="date"/>}{show('number-input')&&<VxeNumberInput modelValue={6} disabled controls/>}</div>)}
   </div><div class="mt-integration-result" role="status">{show('date-picker')&&<span>日期：{String(date.value||'未选择')}</span>}{show('date-range-picker')&&<span>范围：{Array.isArray(range.value)?range.value.join(' → '):String(range.value||'未选择')}</span>}{show('number-input')&&<span>数量：{String(quantity.value??'未填写')}</span>}</div>
   </section>}
   {show('select','multi-select','cascader')&&<section class="mt-integration-panel"><div class="mt-integration-heading"><div><h2>选择器</h2><p>支持过滤、多选及层级选择，实际弹层 transfer 到 body。</p></div><span class="mt-integration-chip">键盘交互</span></div>
   <div class="mt-integration-form">
    {show('select')&&field('状态（可搜索）','单选 / 清空',<VxeSelect className="mt-vxe-select" modelValue={select.value} onUpdate:modelValue={v=>select.value=v} options={statuses} placeholder="请选择状态" filterable clearable popupConfig={popupConfig}/>)}
    {show('multi-select')&&field('状态（多选）','标签与移除按钮',<VxeSelect className="mt-vxe-multi" modelValue={multi.value} onUpdate:modelValue={v=>multi.value=v} options={statuses} multiple filterable clearable popupConfig={popupConfig}/>)}
    {show('cascader')&&field('级联选择','产品与管理的合成层级',<VxeCascader className="mt-vxe-cascader" modelValue={path.value} onUpdate:modelValue={v=>path.value=v} options={cascades} clearable filterable popupConfig={popupConfig} placeholder="选择模块"/>)}
    {show('select')&&field('禁用状态','禁用选择器',<VxeSelect modelValue="完成" options={statuses} disabled/>)}
   </div><div class="mt-integration-result" role="status">{show('select')&&<span>状态：{String(select.value||'未选择')}</span>}{show('multi-select')&&<span>多选：{Array.isArray(multi.value)?multi.value.join(' / '):String(multi.value||'未选择')}</span>}{show('cascader')&&<span>模块：{Array.isArray(path.value)?path.value.join(' / '):String(path.value||'未选择')}</span>}</div>
   </section>}
   {show('tree','color-picker')&&<section class="mt-integration-grid">
    {show('tree')&&<article class="mt-integration-panel"><div class="mt-integration-heading"><div><h2>树与复选节点</h2><p>父子结构、展开收起、复选及半选。</p></div></div><VxeTree data={tree.value} keyField="id" titleField="title" childrenField="children" showCheckbox expandAll checkNodeKeys={checks.value} onCheckbox-change={(e:{value:(string|number|null)[]})=>checks.value=e.value} nodeConfig={{isHover:true}}/><div class="mt-integration-result" role="status">已选 {checks.value.length} 个节点：{checks.value.join(' / ')||'无'}</div></article>}
    {show('color-picker')&&<article class="mt-integration-panel"><div class="mt-integration-heading"><div><h2>颜色选择器</h2><p>示例颜色仅用于局部预览，不改变全站主题。</p></div></div>{field('自选颜色','选择饱和度、色相或输入 HEX',<VxeColorPicker className="mt-vxe-color" modelValue={color.value} onUpdate:modelValue={v=>color.value=v} showAlpha clearable popupConfig={popupConfig}/>)}<div class="mt-integration-color-sample" style={{background:color.value||'var(--mist-well)'}} role="img" aria-label="本地颜色预览"/><div class="mt-integration-result">颜色：{String(color.value||'未选择')}</div></article>}
   </section>}
   {show('grid')&&<section class="mt-integration-panel"><div class="mt-integration-heading"><div><h2>可编辑与筛选表格</h2><p>真实 VXE Table：排序、状态过滤、数量与日期单元格编辑、键盘切换。</p></div><button class="mt-integration-action" onClick={()=>{saved.value='合成修改已保存；总工时 '+summary.value}}>保存示例</button></div>
   <div class="mt-integration-tools"><label>搜索任务 <input aria-label="搜索任务" placeholder="输入任务名" value={query.value} onInput={e=>query.value=(e.target as HTMLInputElement).value}/></label><span>共 {visible.value.length} 项 · 工时 {summary.value}</span><label><input type="checkbox" checked={busy.value} onChange={e=>busy.value=(e.target as HTMLInputElement).checked}/> 加载状态</label></div>
   <div class="mt-integration-table"><VxeGrid columns={columns} data={visible.value} loading={busy.value} border="inner" round stripe showOverflow height={270} rowConfig={{keyField:"id"}} editConfig={{trigger:"click",mode:"cell"}} keyboardConfig={{isTab:true,isEnter:true,isEdit:true}}/></div>
   <div class="mt-integration-result" role="status">{saved.value||'点击工时或截止日期单元格进入编辑；状态列可使用筛选菜单。'}</div>
   </section>}
   {props.embedded&&<button class="mt-integration-action" onClick={reset}>恢复示例</button>}
   <footer class="mt-integration-footer">本页全部为本地合成记录。未连接任何业务后端；VXE 组件不改变全站主题设置。</footer>
  </section>
 }
})
