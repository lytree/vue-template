import type { Kind } from './question-fixtures'
export interface WholeQuestion {
 id:string; number:number; kind:Kind; label:string; stem:string; options?:string[]; correct?:string[]; explanation:string; materialId?:string; formula?:string; diagram?:boolean; wordLimit?:number
}
export interface WholeSection {id:string;title:string;description:string;questions:WholeQuestion[]}
export interface WholeMaterial {id:string;title:string;paragraphs:string[];table?:readonly (readonly (string|number)[])[];diagram?:boolean;formula?:string}
const materialA:WholeMaterial={id:'data',title:'材料一 · 城市公共服务统计',paragraphs:[
 '合成示例城市通过社区服务、预约服务、流动服务和其他服务完善公共服务体系。二季度末，社区服务点从上期 10 万家增加到 13 万家；流动服务点从 4 万家增长到 6 万家。预约服务和其他服务分别维持 5 万家和 2 万家。',
 '服务机构按口径汇总，所有数据仅用于本套设计样卷：同一分类合计使用万家为单位，不将占比和增长量混用。居民反馈与线下窗口记录均只作为材料阅读情境，不能据此推断真实地区、平台统计或办事效率。',
 '进一步比较时，先确定基期数量与本期数量，再区分增长率、增长量和贡献比例。所有数字均取下面的合成表格；图形采用相同口径。'
 ],table:[['服务分类','上期（万家）','本期（万家）'],['社区服务',10,13],['预约服务',5,5],['流动服务',4,6],['其他服务',2,2]],diagram:true,formula:'增长率 = (本期量 − 上期量) ÷ 上期量 × 100%'}
const materialB:WholeMaterial={id:'essay',title:'材料二 · 社区服务改善方案',paragraphs:[
 '某示例社区近年新增综合服务点，但部分居民依然反映，办理事项需要在多个窗口之间重复提交材料。服务点的开放时间与居民工作时间并不完全匹配，一些老年居民不熟悉线上预约流程，偏远区域也存在流动服务到达频次不足的问题。',
 '社区决定把居民需求、线下窗口办理记录以及流动服务预约情况纳入统一台账。工作人员拟建立统一受理清单，设置周末错峰窗口，并通过社区志愿者协助预约不便的居民。对频次不足区域，计划以月度需求核对为依据调整流动服务路线。',
 '在模拟方案讨论中，应把问题概括与对策建议区分开。建议需要对应材料中的具体问题，既说明做什么，也说明如何形成持续反馈。本文为原创合成练习材料，不来自真实试卷。'
 ]}
export const wholeMaterials:WholeMaterial[]=[materialA,materialB]
const make=(number:number,kind:Kind,stem:string,options:string[]|undefined,correct:string[]|undefined,explanation:string,extra:Partial<WholeQuestion>={}):WholeQuestion=>({id:'whole-q'+number,number,kind,label:({single:'单选题',multi:'多选题',judge:'判断题',fill:'填空题',subjective:'主观题'})[kind],stem,options,correct,explanation,...extra})
export const wholeSections:WholeSection[]=[
 {id:'foundation',title:'第一部分 · 基础综合',description:'独立题目 · 单项选择、多项选择、判断及填空',questions:[
  make(1,'single','若一个小组每天完成 8 项服务，连续工作 3 天共完成多少项？',['18','20','24','26'],['C'],'8 × 3 = 24。'),
  make(2,'multi','以下哪些表达符合“明确回应居民需求”的含义？',['记录具体需求','忽略少数意见','反馈办理结果','仅重复原有流程'],['A','C'],'需求记录与反馈结果均形成回应闭环。'),
  make(3,'judge','某项工作从 20 件增加至 30 件，其增长率为 50%。',['正确','错误'],['A'],'增长率 = (30 − 20) ÷ 20 = 50%。'),
  make(4,'fill','若 4 个服务点各配置 5 名人员，共配置 ____ 名。',undefined,['20'],'4 × 5 = 20。')
 ]},
 {id:'materials',title:'第二部分 · 资料与数量分析',description:'材料一 · 图表、公式与多小题共享材料',questions:[
  make(5,'single','根据材料一，社区服务网点较上期增加多少？',['2 万家','3 万家','4 万家','5 万家'],['B'],'由 10 增至 13，增长量为 3 万家。',{materialId:'data'}),
  make(6,'multi','哪些分类的服务点数量有所增加？',['社区服务','预约服务','流动服务','其他服务'],['A','C'],'只有社区服务与流动服务数量增加。',{materialId:'data'}),
  make(7,'judge','二季度所有分类服务点数量合计为 26 万家。',['正确','错误'],['A'],'13 + 5 + 6 + 2 = 26。',{materialId:'data'}),
  make(8,'fill','增长的两类服务点合计增加 ____ 万家。',undefined,['5'],'(13 − 10) + (6 − 4) = 5。',{materialId:'data',formula:'Δ = (13 − 10) + (6 − 4)'}),
  make(9,'single','图示中，哪一分类本期数量仍与上期一致？',['社区服务','流动服务','预约服务','两类增长均不同'],['C'],'预约服务保持 5 万家。',{materialId:'data',diagram:true})
 ]},
 {id:'writing',title:'第三部分 · 材料阅读与综合作答',description:'材料二 · 客观理解与主观表达统一卷面',questions:[
  make(10,'single','材料二中，针对开放时间不匹配拟采取哪一项措施？',['取消所有线下服务','设置周末错峰窗口','缩减流动服务','仅接受线上预约'],['B'],'材料明确提出设置周末错峰窗口。',{materialId:'essay'}),
  make(11,'subjective','根据材料二，归纳示例社区公共服务面临的两类问题（不超过 150 字）。',undefined,undefined,'人工评阅参考：关注材料列举的重复提交、开放时间、预约障碍和流动服务覆盖；不自动给分。',{materialId:'essay',wordLimit:150}),
  make(12,'subjective','结合材料二，提出两项可操作的改善措施，并简述如何持续核对成效（不超过 250 字）。',undefined,undefined,'人工评阅参考：措施与具体问题对应、表述可执行、具有反馈机制；仅示例要点，最终由人工确认。',{materialId:'essay',wordLimit:250})
 ]}
]
export const wholeQuestions=wholeSections.flatMap(x=>x.questions)
export const wholePaperTitle='公共服务能力 · 综合整套示例卷'
export const wholePrintPages=[
 {number:1,sectionId:'foundation',numbers:[1,2,3,4],materials:[] as string[]},
 {number:2,sectionId:'materials',numbers:[5,6,7],materials:['data']},
 {number:3,sectionId:'materials',numbers:[8,9],materials:[] as string[],continuation:'第 8–9 题引用第 2 页材料一。'},
 {number:4,sectionId:'writing',numbers:[10,11,12],materials:['essay']}
]
export const answerLetters=['A','B','C','D']
export const wholeMaterialById=(id?:string)=>wholeMaterials.find(x=>x.id===id)
export const wholeSectionFor=(number:number)=>wholeSections.find(s=>s.questions.some(q=>q.number===number))
export const answerStatus=(q:WholeQuestion,answer:string|undefined)=>{
 const raw=answer?.trim()||''
 if(!raw)return 'unanswered' as const
 if(q.kind==='subjective')return 'pending' as const
 const actual=q.kind==='multi'?[...new Set(raw.split(''))].sort().join(''):raw
 const expected=q.correct?.join('')||''
 return actual===expected?'correct' as const:'wrong' as const
}
export function summarizeWhole(answers:Record<number,string>){
 const statuses=wholeQuestions.map(q=>answerStatus(q,answers[q.number]))
 const count=(s:string)=>statuses.filter(x=>x===s).length
 const correct=count('correct'),wrong=count('wrong'),pending=count('pending'),unanswered=count('unanswered')
 return {total:wholeQuestions.length,answered:wholeQuestions.length-unanswered,correct,wrong,pending,unanswered,graded:correct+wrong,accuracy:correct+wrong?Math.round(100*correct/(correct+wrong))+'%':'—'}
}
export const submittedFixture:Record<number,string>={1:'C',2:'A',3:'A',4:'20',5:'B',6:'AC',8:'4',9:'C',10:'A',11:'主要问题是重复提交材料与预约障碍。',12:'设置错峰窗口，建立月度反馈及流动服务需求核对。'}
