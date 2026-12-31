/** Preserve original order and split only contiguous questions that share an explicit material ID. */
export interface MaterialRun<T> { key:string; materialId?:string; questions:T[] }
export function materialRuns<T extends {id:string;materialId?:string}>(questions:readonly T[]):MaterialRun<T>[] {
 const runs:MaterialRun<T>[]=[]
 for(const q of questions){
  const last=runs.at(-1)
  if(q.materialId&&last?.materialId===q.materialId){last.questions.push(q);continue}
  runs.push({key:q.id,materialId:q.materialId,questions:[q]})
 }
 return runs
}
