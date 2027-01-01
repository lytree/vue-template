export type Point = {x:number;y:number}
export type Crop = {x:number;y:number;w:number;h:number}
export type Stroke = readonly Point[]
export type ImageReviewState = {
  crop:Crop; turns:number; mirrorX:boolean; mirrorY:boolean;
  overlay:number; opacity:number; offsetX:number; offsetY:number; marks:readonly Stroke[]
}
export const initialImageReview = ():ImageReviewState => ({
  crop:{x:0,y:0,w:1,h:1}, turns:0, mirrorX:false, mirrorY:false,
  overlay:-1,opacity:0.45,offsetX:0,offsetY:0,marks:[],
})
const clamp = (n:number) => Math.max(0,Math.min(1,n))
const rotate = (p:Point,t:number):Point => {
  switch((t%4+4)%4){case 1:return {x:1-p.y,y:p.x};case 2:return {x:1-p.x,y:1-p.y};case 3:return {x:p.y,y:1-p.x};default:return p}
}
export function project(p:Point,s:ImageReviewState):Point {
  const c=s.crop, x=(p.x-c.x)/c.w,y=(p.y-c.y)/c.h
  return rotate({x:s.mirrorX?1-x:x,y:s.mirrorY?1-y:y},s.turns)
}
export function unproject(p:Point,s:ImageReviewState):Point {
  const q=rotate(p,-s.turns),c=s.crop
  return {x:c.x+(s.mirrorX?1-q.x:q.x)*c.w,y:c.y+(s.mirrorY?1-q.y:q.y)*c.h}
}
export function cropBetween(a:Point,b:Point,s:ImageReviewState):Crop|null {
  const p=unproject(a,s),q=unproject(b,s)
  const x=clamp(Math.min(p.x,q.x)),y=clamp(Math.min(p.y,q.y))
  const w=clamp(Math.max(p.x,q.x))-x,h=clamp(Math.max(p.y,q.y))-y
  return w>=0.025&&h>=0.025?{x,y,w,h}:null
}
export class ReviewHistory {
  private past:ImageReviewState[]=[]
  private future:ImageReviewState[]=[]
  state=initialImageReview()
  get canUndo(){return this.past.length>0}
  get canRedo(){return this.future.length>0}
  change(next:ImageReviewState){this.past.push(this.state);if(this.past.length>40)this.past.shift();this.future=[];this.state=next}
  undo(){const p=this.past.pop();if(p){this.future.push(this.state);this.state=p}}
  redo(){const p=this.future.pop();if(p){this.past.push(this.state);this.state=p}}
}
