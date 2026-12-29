import type {ComponentDoc} from './component-docs'
export type IntegrationDoc=ComponentDoc&{component:string;entry:string;props:string;events:string}
const entry=(id:string,title:string,component:string,description:string,packageEntry:string,props:string,events:string,example:string):IntegrationDoc=>({group:'third-party',slug:id,title,component,description,entry:packageEntry,props,events,code:example})
export const integrationDocs=[
 entry('date-picker','VxeDatePicker · 单日期','VxeDatePicker','可清空日期、原生日历弹层、格式化和禁用。','vxe-pc-ui/es/date-picker','modelValue, type, valueFormat, labelFormat, clearable, disabled, popupConfig','update:modelValue, change','<VxeDatePicker modelValue={date.value} onUpdate:modelValue={v=>date.value=v} type="date" valueFormat="yyyy-MM-dd" clearable popupConfig={{transfer:true}}/>'),
 entry('date-range-picker','VxeDateRangePicker · 日期范围','VxeDateRangePicker','单字段起止日期、范围选择及清空。','vxe-pc-ui/es/date-range-picker','modelValue, type, valueFormat, clearable, popupConfig','update:modelValue, change','<VxeDateRangePicker modelValue={range.value} onUpdate:modelValue={v=>range.value=v} type="date" valueFormat="yyyy-MM-dd" clearable popupConfig={{transfer:true}}/>'),
 entry('number-input','VxeNumberInput · 数字输入','VxeNumberInput','整数、上下界、步长、禁用及增减操作。','vxe-pc-ui/es/number-input','modelValue, type, min, max, step, controls, disabled','update:modelValue, change','<VxeNumberInput modelValue={quantity.value} onUpdate:modelValue={v=>quantity.value=v} type="integer" min={1} max={50} step={1} controls/>'),
 entry('select','VxeSelect · 搜索单选','VxeSelect','搜索过滤、清空及单选下拉。','vxe-pc-ui/es/select','modelValue, options, filterable, clearable, disabled, popupConfig','update:modelValue, change','<VxeSelect modelValue={value.value} onUpdate:modelValue={v=>value.value=v} options={options} filterable clearable popupConfig={{transfer:true}}/>'),
 entry('multi-select','VxeSelect · 搜索多选','VxeSelect','多个选择项、标签移除、过滤与清空。','vxe-pc-ui/es/select','modelValue, options, multiple, filterable, clearable, popupConfig','update:modelValue, change','<VxeSelect modelValue={values.value} onUpdate:modelValue={v=>values.value=v} options={options} multiple filterable clearable popupConfig={{transfer:true}}/>'),
 entry('cascader','VxeCascader · 级联选择','VxeCascader','父子层级选项、路径选择和搜索。','vxe-pc-ui/es/cascader','modelValue, options, clearable, filterable, popupConfig','update:modelValue, change','<VxeCascader modelValue={path.value} onUpdate:modelValue={v=>path.value=v} options={options} clearable filterable popupConfig={{transfer:true}}/>'),
 entry('tree','VxeTree · 树与复选节点','VxeTree','目录树展开收起、复选与半选。','vxe-pc-ui/es/tree','data, keyField, titleField, childrenField, showCheckbox, expandAll, checkNodeKeys','checkbox-change','<VxeTree data={nodes} keyField="id" titleField="title" childrenField="children" showCheckbox expandAll checkNodeKeys={checks.value} onCheckbox-change={e=>checks.value=e.value}/>'),
 entry('color-picker','VxeColorPicker · 颜色选择','VxeColorPicker','选择色相、透明度、输入 HEX 与局部预览。','vxe-pc-ui/es/color-picker','modelValue, showAlpha, clearable, popupConfig','update:modelValue, change','<VxeColorPicker modelValue={color.value} onUpdate:modelValue={v=>color.value=v} showAlpha clearable popupConfig={{transfer:true}}/>'),
 entry('grid','VxeGrid · 数据表格','VxeGrid','官方表格列、排序筛选、单元格编辑和键盘导航，不再自建 Table。','vxe-table','columns, data, loading, rowConfig, editConfig, keyboardConfig','原生 VXE Grid 事件与具名插槽','<VxeGrid columns={columns} data={rows} rowConfig={{keyField:"id"}} editConfig={{trigger:"click",mode:"cell"}} keyboardConfig={{isTab:true,isEnter:true,isEdit:true}}/>'),
]
export const integrationDocFor=(slug:string)=>integrationDocs.find(d=>d.slug===slug)
export const normalizeComponentHash=(hash:string,platform:'android'|'ios'='android')=>{
 if(hash==='#integrations'||hash.startsWith('#integrations/'))return '#components/third-party'+hash.slice('#integrations'.length)
 if(hash==='#native'||hash==='#native/')return '#components/lab'
 if(hash==='#native/mobile'||hash.startsWith('#native/mobile/'))return '#components/'+platform+hash.slice('#native/mobile'.length)
 return hash
}
