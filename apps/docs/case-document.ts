/** Small document renderer for the repository-authored case specifications.
 * Deliberately no HTML / URL execution. Only structural Markdown used by the specs.
 */
export type DocBlock = {kind:'heading'|'paragraph'|'bullets'|'code'|'table'; lines:string[];level?:number;headers?:string[];rows?:string[][]}
const cells=(line:string)=>line.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim())
const tableDivider=(line:string)=>/^\s*\|?[\s:|-]+\|?\s*$/.test(line)&&line.includes('---')
export function parseCaseDoc(raw:string):DocBlock[]{
 const lines=raw.replace(/\r/g,'').split('\n'),blocks:DocBlock[]=[]
 for(let i=0;i<lines.length;){
  const ln=lines[i]!.trim()
  if(!ln){i++;continue}
  if(ln.startsWith('```')){let end=i+1;while(end<lines.length&&!lines[end]!.trim().startsWith('```'))end++;blocks.push({kind:'code',lines:lines.slice(i+1,end)});i=Math.min(end+1,lines.length);continue}
  const head=ln.match(/^(#{1,6})\s+(.+)$/)
  if(head){blocks.push({kind:'heading',level:head[1]!.length,lines:[head[2]!]});i++;continue}
  if(ln.includes('|')&&i+1<lines.length&&tableDivider(lines[i+1]!)){
    const headers=cells(ln),rows:string[][]=[];i+=2
    while(i<lines.length&&lines[i]!.trim().startsWith('|')){rows.push(cells(lines[i]!));i++}
    blocks.push({kind:'table',lines:[],headers,rows});continue
  }
  if(/^[-*]\s/.test(ln)){const bullets:string[]=[];while(i<lines.length&&/^[-*]\s/.test(lines[i]!.trim())){bullets.push(lines[i]!.trim().slice(2));i++}blocks.push({kind:'bullets',lines:bullets});continue}
  const para=[ln];i++
  while(i<lines.length&&lines[i]!.trim()&&!/^(#{1,6}\s|[-*]\s|```|\|)/.test(lines[i]!.trim())){para.push(lines[i]!.trim());i++}
  blocks.push({kind:'paragraph',lines:para})
 }
 return blocks
}
