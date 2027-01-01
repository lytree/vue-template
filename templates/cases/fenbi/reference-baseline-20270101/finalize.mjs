import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const [out,...dirs]=process.argv.slice(2)
assert(out&&dirs.length>=3,'usage: finalize.mjs OUT RAW RETRIES RELATED [MORE_RELATED...]')
assert(!fs.existsSync(out),'refuse existing output')
const sha=x=>createHash('sha256').update(x).digest('hex')
const labels=['raw','stability-retry','related-first','related-stability','submit-viewport-light','submit-viewport-dark']
const sources=dirs.map((dir,i)=>({dir,label:labels[i]||'related-'+i,manifest:JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'))}))
const frozen='1f679ee7cb341f01c2d5de4627ea0929aa590443',tree='52ca57668a46576e29667639b91af642dc718140'
const inv=JSON.parse(fs.readFileSync(path.join(dirs[0],'inventory.json'),'utf8'))
assert.equal(inv.total,109);assert.equal(inv.exact,109);assert.equal(sources[0].manifest.captures.length,218)
assert.equal(new Set(sources[0].manifest.captures.map(x=>x.id+'|'+x.theme)).size,218)
fs.mkdirSync(out,{recursive:true})
const copy=(src,dst)=>{fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(src,dst)}
copy(path.join(dirs[0],'inventory.json'),path.join(out,'inventory.json'))
copy(path.join(dirs[0],'build-files.json'),path.join(out,'build-files.json'))
const byKey=new Map(),alternate=new Map(),attempts=[]
for(const {dir,label,manifest} of sources){
 assert.equal(manifest.baseline,frozen);assert.equal(manifest.tree,tree)
 copy(path.join(dir,'manifest.json'),path.join(out,label,'manifest.json'))
 for(const item of manifest.captures){
  const rel=item.file.replaceAll('\\','/');assert(!path.isAbsolute(rel)&&!rel.split('/').includes('..')&&rel.endsWith('.png'))
  const file=path.join(dir,rel),b=fs.readFileSync(file)
  assert.equal(sha(b),item.sha256);assert.equal(b.readUInt32BE(16),item.width);assert.equal(b.readUInt32BE(20),item.height)
  const archiveFile=label+'/'+rel;copy(file,path.join(out,archiveFile))
  const capture={...item,archiveFile,attempt:label}
  const key=item.id+'|'+item.theme
  const target=label.startsWith('raw')||label==='stability-retry'?byKey:alternate
  const previous=target.get(key)
  // Latest stable evidence supersedes earlier diagnostic; unstable retry never erases stable evidence.
  if(!previous||item.stable||!previous.stable)target.set(key,capture)
 }
 attempts.push({label,port:manifest.port,captures:manifest.captures.length,failures:manifest.failures,jsErrors:manifest.errors,externalRequests:manifest.externalRequests})
}
const duplicates=new Map()
for(const c of byKey.values()){
 if(!c.fixtureHash)continue;const k=c.theme+'|'+c.platform+'|'+c.fixtureHash;const list=duplicates.get(k)||[];list.push(c.id);duplicates.set(k,list)
}
const compact=c=>({archiveFile:c.archiveFile,attempt:c.attempt,actualRoute:c.actualRoute,classification:c.classification,sha256:c.sha256,width:c.width,height:c.height,clip:c.clip,viewport:c.viewport||c.state?.viewport,theme:c.theme,fixtureHash:c.fixtureHash||null,stable:c.stable,deviceClasses:c.deviceClasses||null,proof:c.proof||null,action:c.action||null,strictAccepted:false})
const rowList=[]
for(const entry of inv.inventory){
 const themes={}
 for(const theme of ['light','dark']){
  const key=entry.id+'|'+theme,c=byKey.get(key);assert(c,'raw inventory missing '+key)
  const replay=alternate.get(key),dupe=duplicates.get(theme+'|'+c.platform+'|'+c.fixtureHash)||[]
  const useAlternate=!!replay?.stable
  const selected=useAlternate?replay:c
  const duplicateStateIds=dupe.length>1?dupe:[]
  let readiness='diagnostic';const reasons=[]
  if(useAlternate){readiness='proposed-alternate';reasons.push('明确真实替代入口和行为，原目录截图不替换/不重命名')}
  else {
   if(!c.stable)reasons.push('有限重采仍不稳定')
   if(duplicateStateIds.length)reasons.push('同端同主题去标题状态指纹重复')
   if(!['specific','specific-state-action'].includes(c.classification))reasons.push(c.note)
   if(!reasons.length)readiness='reference-candidate'
  }
  themes[theme]={readiness,reasons,duplicateStateIds,rawDirectoryCapture:compact(c),selected:compact(selected),related:replay?compact(replay):null}
 }
 const states=Object.values(themes).map(x=>x.readiness)
 const pairStatus=states.every(x=>x==='reference-candidate')?'reference-pair-ready':states.every(x=>x==='proposed-alternate')?'proposed-alternate-pair':'diagnostic-only'
 rowList.push({id:entry.id,platform:entry.platform,title:entry.catalog?.title,source:entry.catalog?.source,oldReferenceSize:entry.oldReferenceSize,plannedClassification:entry.classification,pairStatus,themes,strictAccepted:false})
}
const counts={}
for(const row of rowList)counts[row.pairStatus]=(counts[row.pairStatus]||0)+1
const effective={};let duplicateViews=0
for(const r of rowList){if(Object.values(r.themes).some(x=>x.duplicateStateIds.length))duplicateViews++;for(const t of Object.values(r.themes))effective[t.readiness]=(effective[t.readiness]||0)+1}
const summary={baseline:frozen,tree,oldCsvSha256:inv.oldSourceCsvSha256,originalIds:109,rawSources:218,attemptPngs:sources.reduce((n,s)=>n+s.manifest.captures.length,0),duplicateViews,counts,effective,attempts,strictAccepted:0,rows:rowList}
fs.writeFileSync(path.join(out,'baseline-index.json'),JSON.stringify(summary,null,2))
console.log(JSON.stringify({counts,effective,duplicateViews,attemptPngs:summary.attemptPngs,diagnosticIds:rowList.filter(r=>r.pairStatus==='diagnostic-only').map(r=>r.id),proposedAlternateIds:rowList.filter(r=>r.pairStatus==='proposed-alternate-pair').map(r=>r.id)}))
