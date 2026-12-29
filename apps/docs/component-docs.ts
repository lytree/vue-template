export type ComponentDoc = {group:string;title:string;slug:string;description:string;code:string}
export const thirdPartyCovered=new Set(['Select','Combobox','NumberField','Tree','Table','TableColumn','TablePager','VxeTable','VxeGrid'])
export function componentDocs(groups:Record<string,string>):ComponentDoc[]{
 const docs:ComponentDoc[]=[]
 for(const [group,source] of Object.entries(groups)){
  for(const match of source.matchAll(/<DemoBlock\s+title="([^"]+)"/g)){
   const title=match[1]!,start=match.index!,end=source.indexOf('</DemoBlock>',start)
   if(end<0)continue
   const code=source.slice(start,end+'</DemoBlock>'.length)
   const description=code.match(/\bdesc="([^"]*)"/)?.[1]||'独立交互示例与接入方式。'
   docs.push({group,title,slug:encodeURIComponent(title),description,code})
  }
 }
 return docs
}
export function docExports(doc:ComponentDoc,names:string[]):string[]{
 const allowed=names.filter(n=>/^[A-Z]/.test(n)&&!thirdPartyCovered.has(n))
 const tokens=new Set(doc.title.match(/[A-Z][\w]*/g)||[])
 const named=allowed.filter(n=>tokens.has(n))
 if(named.length)return named
 const seen=new Set(Array.from(doc.code.matchAll(/<([A-Z][\w]*)[.\s/>]/g),m=>m[1]!))
 return allowed.filter(n=>seen.has(n)&&n!=='Button').slice(0,5)
}
export const componentDocHref=(d:ComponentDoc)=>'#components/'+d.group+'/'+d.slug
