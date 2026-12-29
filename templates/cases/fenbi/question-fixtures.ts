export type Kind='single'|'multi'|'judge'|'fill'|'subjective'
export type Question={kind:Kind;stem:string;options?:string[];correct?:string[];label:string}
export const questionFixtures:Question[]=[
{kind:'single',label:'单选题',stem:'根据材料，二季度末社区服务网点较上期增加多少？',options:['2 万家','3 万家','4 万家','5 万家'],correct:['B']},
{kind:'multi',label:'多选题',stem:'根据表格，哪些分类的服务点数量有所增加？',options:['社区服务','预约服务','流动服务','其他服务'],correct:['A','C']},
{kind:'judge',label:'判断题',stem:'本期社区服务点较上期有所增加。',options:['正确','错误'],correct:['A']},
{kind:'fill',label:'填空题',stem:'两类服务点合计增加 ____ 万家。',correct:['5']},
{kind:'subjective',label:'主观题',stem:'根据材料，简述提高公共服务可及性的两条建议（限 200 字）。'}]
export const materialText='示例城市持续推进公共服务设施完善。二季度末，社区服务点从 10 万家增加到 13 万家，流动服务点从 4 万家增加到 6 万家；预约服务与其他服务数量保持不变。'

export const materialRows=[['服务分类','上期','本期'],['社区服务',10,13],['预约服务',5,5],['流动服务',4,6],['其他服务',2,2]]
