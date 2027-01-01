export const subjects=[
 {name:'申论',text:['社区将闲置库房改成夜校，首月报名人数翻了一番。','部分居民下班晚，建议延长开放时间。'],tasks:['概括主要变化','分析报名增长原因','提出改善建议','大作文 · 城市的夜晚','应用文 · 拟写夜校通知'],refs:['盘活库房，报名增长。','满足学习需求。','增设晚间场次。','结合居民需求论述公共空间。','说明对象、时间与报名方式。']},
 {name:'语文',text:['雨停了，巷口仍有一盏灯。','守灯人说，末班车还在路上。','古诗文 · 明月松间照，清泉石上流。'],tasks:['现代文 · 灯为何还亮着？','现代文 · 灯的象征意义','古诗文 · 赏析动静','默写 · 明月松间照，____','作文 · 等待'],refs:['等待末班车。','关怀晚归的人。','以泉流衬月夜之静。','清泉石上流','围绕等待展开叙事。']},
 {name:'数学',text:['已知 x + 2 = 5，求 x。','证明任意两个连续整数之和为奇数。','一段丝带长 36 厘米，平均分成三段，每段多长？'],tasks:['计算','证明','数值填空'],refs:['两边同减 2，得到 x = 3。','设整数为 n 和 n+1，和为 2n+1。','12']},
 {name:'英语',text:['The library opens at nine. May reads there every day.'],tasks:['完形填空','阅读 · When does the library open?','语法填空 · May ____ (read) daily.','翻译 · The library opens at nine.','英语作文 · My library','旧题填空 · She ____ a book.'],refs:['opens / reads','At nine.','reads','图书馆九点开门。','Describe a visit.','reads']}
]
export const options=[['open','opens','opening'],['reads','read','reading']]
export function accepts(value:string,key:string,unit=false){
 const clean=(x:string)=>x.trim().toLowerCase()
 return clean(value)===clean(key)||(unit&&clean(key)==='12 cm'&&/^12(?:\s*cm)?$/.test(clean(value)))
}
export type Receipt='已拍摄'|'上传中'|'已收件'|'回执延迟'|'上传失败'|'超时未收件'
export function deadline(state:Receipt):Receipt{return state==='已收件'||state==='回执延迟'?state:'超时未收件'}
