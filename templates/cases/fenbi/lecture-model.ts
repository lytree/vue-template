import { questionFixtures, materialText, materialRows, type Question } from './question-fixtures'
export type LectureLayout='split'|'question'|'material'|'board'
export type AnswerMode='manual'|'always'|'hidden'
export type LectureStyle={theme:'light'|'dark'|'mist';ratio:'16:9'|'4:3';font:number;layout:LectureLayout;answer:AnswerMode;footer:boolean;ink:string;inkWidth:number}
export const defaultStyle:LectureStyle={theme:'light',ratio:'16:9',font:100,layout:'split',answer:'manual',footer:true,ink:'#B42336',inkWidth:4}
export type LectureQuestion={id:string;kind:Question['kind'];label:string;stem:string;options:string[];answer:string;note:string}
export type LectureSource={id:string;name:string;declaredCount:number;material:string;table:string[][];questions:LectureQuestion[];origin:'fixture'|'editor'}
export type LectureSlide={id:string;sourceId:string|null;kind:'material'|'question'|'manual';title:string;body:string;options:string[];answer:string;notes:string;material:string;table:string[][];layout:LectureLayout|'inherit';answerMode:AnswerMode|'inherit';font:number|null}
export type LectureDraft={version:1;paperId:string;name:string;declaredCount:number;sourceCount:number;style:LectureStyle;slides:LectureSlide[];updatedAt:number}
const defaultFixtureNotes=['定位社区服务行，用 13 − 10 得 3 万家。','逐行比较本期与上期；社区服务、流动服务增加。','社区服务从 10 万家增至 13 万家，示例判断正确。','(13 − 10) + (6 − 4) = 5 万家。','根据材料组织措施、依据与表达；需人工确认参考评分点。']
export function sourceFromPaper(p:{id:string;title:string;total:number;questionType:string}):LectureSource{
 const questions=questionFixtures.map((q,i)=>({id:'q'+(i+1),kind:q.kind,label:q.label,stem:q.stem,options:[...(q.options||[])],answer:q.correct?.join('、')||'人工评阅 · 参考要点待配置',note:defaultFixtureNotes[i]!}))
 return {id:p.id,name:p.title,declaredCount:p.total,origin:'fixture',material:materialText,table:materialRows.map(r=>r.map(String)),questions:questions.filter(q=>p.questionType==='主观题'?q.kind==='subjective':p.questionType==='客观题'?q.kind!=='subjective':true)}
}
export function generateLecture(source:LectureSource,style:LectureStyle=defaultStyle):LectureDraft{
 if(!source.questions.length)throw new Error('试卷没有可生成的题目')
 const slides:LectureSlide[]=[]
 if(source.material.trim()||source.table.length)slides.push({id:'material',sourceId:null,kind:'material',title:'共享材料',body:source.material,options:[],answer:'',notes:'先带领学生阅读、标记关键信息；再进入题目。',material:'',table:source.table.map(r=>[...r]),layout:'material',answerMode:'hidden',font:null})
 for(const q of source.questions)slides.push({id:'question-'+q.id,sourceId:q.id,kind:'question',title:q.label,body:q.stem,options:[...q.options],answer:q.answer,notes:q.note,material:source.material,table:source.table.map(r=>[...r]),layout:'inherit',answerMode:'inherit',font:null})
 return {version:1,paperId:source.id,name:source.name,declaredCount:source.declaredCount,sourceCount:source.questions.length,style:{...style},slides,updatedAt:0}
}
export function addManualSlide(draft:LectureDraft,after:number,kind:'manual'|'board'='manual'):LectureSlide{
 const existing=new Set(draft.slides.map(s=>s.id));let serial=1;while(existing.has('manual-'+serial))serial++
 const s:LectureSlide={id:'manual-'+serial,sourceId:null,kind:'manual',title:kind==='board'?'白板':'讲解补充',body:'',options:[],answer:'',notes:'',material:'',table:[],layout:kind==='board'?'board':'question',answerMode:'hidden',font:null}
 draft.slides.splice(Math.min(draft.slides.length,Math.max(0,after+1)),0,s);return s
}
export function moveSlide(draft:LectureDraft,id:string,direction:number):boolean{
 const i=draft.slides.findIndex(s=>s.id===id),j=i+direction
 if(i<0||j<0||j>=draft.slides.length)return false
 ;[draft.slides[i],draft.slides[j]]=[draft.slides[j]!,draft.slides[i]!];return true
}
export function effectiveSlide(draft:LectureDraft,slide:LectureSlide){return {...draft.style,layout:slide.layout==='inherit'?draft.style.layout:slide.layout,answer:slide.answerMode==='inherit'?draft.style.answer:slide.answerMode,font:slide.font??draft.style.font}}
export const lectureHref=(id?:string,play=false,source=false)=>'?'+new URLSearchParams({tool:'lecture',...(id?{paper:id}:{}),...(source?{source:'editor'}:{})}).toString()+'#lecture/'+(play?'play':'fenbi')
const key=(id:string)=>'fenbi-lecture-draft-v1:'+id
const sourceKey=(id:string)=>'fenbi-lecture-source-v1:'+id
const snapshotKey=(id:string)=>'fenbi-lecture-play-v1:'+id
export function writeLectureSource(source:LectureSource,storage:Storage=localStorage){try{storage.setItem(sourceKey(source.id),JSON.stringify(source));return true}catch{return false}}
export function readLectureSource(id:string,storage:Storage=localStorage):LectureSource|null{
 try{const x=JSON.parse(storage.getItem(sourceKey(id))||'null');if(!x||x.id!==id||typeof x.name!=='string'||!Array.isArray(x.questions)||x.questions.length<1||x.questions.length>500||!Array.isArray(x.table)||typeof x.material!=='string'||!within(x.declaredCount,0,10000)||!['fixture','editor'].includes(x.origin)||!isString(x.name)||!isString(x.material)||x.table.length>40||!x.table.every((r:unknown)=>Array.isArray(r)&&r.length<=12&&r.every(isString))||!x.questions.every((q:any)=>q&&[q.id,q.label,q.stem,q.answer,q.note].every(isString)&&['single','multi','judge','fill','subjective'].includes(q.kind)&&Array.isArray(q.options)&&q.options.length<=12&&q.options.every(isString))||new Set(x.questions.map((q:any)=>q.id)).size!==x.questions.length)return null;return x as LectureSource}catch{return null}
}
const isString=(x:unknown):x is string=>typeof x==='string'&&x.length<=16000
const isHex=(x:unknown)=>typeof x==='string'&&/^#[A-Fa-f0-9]{6}$/.test(x)
const layouts=['split','question','material','board']
const answers=['manual','always','hidden']
const within=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
export function validateDraft(raw:unknown,id?:string):raw is LectureDraft{
 if(!raw||typeof raw!=='object')return false
 const x=raw as LectureDraft,s=x.style
 if(x.version!==1||!isString(x.paperId)||id!==undefined&&x.paperId!==id||!isString(x.name)||!within(x.declaredCount,0,10000)||!within(x.sourceCount,0,500)||!s||!['light','dark','mist'].includes(s.theme)||!['16:9','4:3'].includes(s.ratio)||!within(s.font,75,150)||!layouts.includes(s.layout)||!answers.includes(s.answer)||typeof s.footer!=='boolean'||!isHex(s.ink)||!within(s.inkWidth,2,14)||!Array.isArray(x.slides)||x.slides.length<1||x.slides.length>500)return false
 return x.slides.every(r=>!!r&&typeof r==='object')&&new Set(x.slides.map(r=>r.id)).size===x.slides.length&&x.slides.every(r=>!!r&&isString(r.id)&&['material','question','manual'].includes(r.kind)&&(r.sourceId===null||isString(r.sourceId))&&[r.title,r.body,r.answer,r.notes,r.material].every(isString)&&Array.isArray(r.options)&&r.options.length<=12&&r.options.every(isString)&&Array.isArray(r.table)&&r.table.length<=40&&r.table.every(row=>Array.isArray(row)&&row.length<=12&&row.every(isString))&&['inherit',...layouts].includes(r.layout)&&['inherit',...answers].includes(r.answerMode)&&(r.font===null||within(r.font,75,150)))
}
export function readLecture(id:string,storage:Storage=localStorage):LectureDraft|null{try{const x=JSON.parse(storage.getItem(key(id))||'null');return validateDraft(x,id)?x:null}catch{return null}}
export function saveLecture(draft:LectureDraft,storage:Storage=localStorage):boolean{if(!validateDraft(draft))return false;try{storage.setItem(key(draft.paperId),JSON.stringify({...draft,updatedAt:Date.now()}));return true}catch{return false}}
export function savePresentation(draft:LectureDraft,slideId:string,storage:Storage=localStorage):boolean{if(!validateDraft(draft)||!draft.slides.some(s=>s.id===slideId))return false;try{storage.setItem(snapshotKey(draft.paperId),JSON.stringify({draft,slideId}));return true}catch{return false}}
export function readPresentation(id:string,storage:Storage=localStorage):{draft:LectureDraft;slideId:string}|null{try{const x=JSON.parse(storage.getItem(snapshotKey(id))||'null');return x&&validateDraft(x.draft,id)&&x.draft.slides.some((s:LectureSlide)=>s.id===x.slideId)?x:null}catch{return null}}
