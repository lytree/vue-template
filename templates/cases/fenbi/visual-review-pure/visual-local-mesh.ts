/** G6 bounded static mesh import: original local bytes only. No external resources or executable glTF extensions. */
export type MeshPoint=[number,number,number]
export type MeshTriangle=[number,number,number]
export type LocalMesh={vertices:MeshPoint[];triangles:MeshTriangle[]}
export type MeshPreview={mesh:LocalMesh|null;code:string}
export const maxMeshBytes=1024*1024
const maxVertices=4096,maxTriangles=8192
const reject=(code:string):MeshPreview=>({mesh:null,code})
const obj=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const strict=(x:unknown,required:string[],optional:string[]=[]):x is Record<string,unknown>=>
 obj(x)&&required.every(k=>Object.prototype.hasOwnProperty.call(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k))
const int=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max
const coord=(n:number)=>Number.isFinite(n)&&Math.abs(n)<=1000
/** Strict normalized geometry candidate; refuses unknown/executable fields, never publishes or uploads. */
export function validateLocalMesh(value:unknown):MeshPreview{
 if(!strict(value,['vertices','triangles'])||!Array.isArray(value.vertices)||!Array.isArray(value.triangles)||
    value.vertices.length>maxVertices||value.triangles.length>maxTriangles||
    !value.vertices.every(v=>Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='number'&&coord(n)))||
    !value.triangles.every(t=>Array.isArray(t)&&t.length===3&&t.every(n=>int(n,0,value.vertices instanceof Array?value.vertices.length-1:-1))))return reject('CANDIDATE_FIELDS')
 return validate((value.vertices as MeshPoint[]).map(v=>[...v]),(value.triangles as MeshTriangle[]).map(t=>[...t]))
}
function validate(vertices:MeshPoint[],triangles:MeshTriangle[]):MeshPreview{
 if(vertices.length<3||vertices.length>maxVertices||triangles.length<1||triangles.length>maxTriangles||vertices.some(v=>v.length!==3||!v.every(coord)))return reject('GEOMETRY_LIMIT')
 const seen=new Set<string>()
 for(const t of triangles){
  if(t.length!==3||!t.every(i=>int(i,0,vertices.length-1))||new Set(t).size!==3)return reject('INDEX')
  const k=[...t].sort((a,b)=>a-b).join(',');if(seen.has(k))return reject('DUPLICATE_FACE');seen.add(k)
  const [a,b,c]=t.map(i=>vertices[i]!) as [MeshPoint,MeshPoint,MeshPoint]
  const u=b.map((v,i)=>v-a[i]!) as MeshPoint,v=c.map((n,i)=>n-a[i]!) as MeshPoint
  const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  if(cross.every(n=>Math.abs(n)<1e-12))return reject('DEGENERATE_FACE')
 }
 return {mesh:{vertices,triangles},code:'OK'}
}
