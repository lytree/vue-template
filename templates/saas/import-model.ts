export type ImportRow={id:string;name:string;role:string;valid:boolean;issue:string}
export function parseImportCsv(source:string):ImportRow[]{
 if(source.length>200000)throw new Error('示例文件最大 200 KB')
 const records:string[][]=[];let row:string[]=[],cell='',quoted=false
 const push=()=>{row.push(cell.trim());cell=''}
 for(let i=0;i<source.length;i++){
  const ch=source[i]
  if(ch==='"'){if(quoted&&source[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
  else if(ch===','&&!quoted)push()
  else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&source[i+1]==='\n')i++;push();if(row.some(Boolean))records.push(row);row=[]}
  else cell+=ch
 }
 if(quoted)throw new Error('存在未闭合的引号')
 push();if(row.some(Boolean))records.push(row)
 if(records[0]?.[0]?.replace(/^\uFEFF/,'')!=='编号'||records[0]?.[1]!=='名称'||records[0]?.[2]!=='角色')throw new Error('CSV 表头应为：编号,名称,角色')
 if(records.length>201)throw new Error('示例最多检查 200 条记录')
 const ids=new Set<string>()
 return records.slice(1).map(r=>{const [id='',name='',role='']=r;let issue='';if(r.length!==3)issue='字段数量不正确';else if(!id||!name)issue='编号和名称不能为空';else if(ids.has(id))issue='编号重复';else if(!['管理员','编辑','查看者'].includes(role))issue='角色不受支持';if(id)ids.add(id);return{id,name,role,valid:!issue,issue}})
}
export const sampleImportCsv='编号,名称,角色\nM-101,林夏,编辑\nM-102,陈海,查看者\nM-103,方舟,编辑'
