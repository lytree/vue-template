import { wholeQuestions, type WholeQuestion, type WholeSection } from './whole-paper-model'

// The 130-card stress fixture uses original arithmetic/logic placeholders, not referenced exam data.
export const fullExamTitle='综合能力 · 130 题整卷设计样卷'
const chapters=[['基础综合',20],['阅读理解',35],['数量关系',15],['判断推理',40],['资料分析与综合表达',20]] as const
export const fullExamSections: WholeSection[]=chapters.map(([name,count],group)=>{
 const offset=chapters.slice(0,group).reduce((n,c)=>n+c[1],0)
 return {id:'full-'+group,title:name,description:'根据题目要求选择或填写；全部为原创合成布局样题。',questions:Array.from({length:count},(_,i):WholeQuestion=>{
  const number=offset+i+1
  if(group===0&&i<4||group===4&&i<8){const source=wholeQuestions[group===0?i:4+i]!;return {...source,id:'full-q'+number,number}}
  const a=number+7,b=group+3,c=a*b
  const correctIndex=number%4, options=[c+1,c+2,c+3,c+4].map(String);options[correctIndex]=String(c)
  return {id:'full-q'+number,number,kind:'single',label:'单选题',stem:`合成练习：某服务小组每天处理 ${a} 项事项，连续工作 ${b} 天，合计处理多少项？`,options,correct:['ABCD'[correctIndex]!],explanation:`${a} × ${b} = ${c}。`}
 })}
})
export const fullExamQuestions=fullExamSections.flatMap(s=>s.questions)
export function formatElapsed(seconds:number){return Math.floor(seconds/60).toString().padStart(2,'0')+':'+(seconds%60).toString().padStart(2,'0')}
