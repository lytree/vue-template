import { onBeforeUnmount,ref,watch,type Ref } from 'vue'
/** Minimum working height and ratio are based on the measured scroll host, not screen pixels. */
export function canAutoSplit(width:number,height:number){
 return Number.isFinite(width)&&Number.isFinite(height)&&width>=760&&height>=420&&width/height<=3.2
}
export function useMaterialSplitEligibility(host:Ref<HTMLElement|null>){
 const allowed=ref(false)
 let observer:ResizeObserver|undefined
 const measure=()=>{const e=host.value;allowed.value=!!e&&canAutoSplit(e.clientWidth,e.clientHeight)}
 watch(host,e=>{
  observer?.disconnect()
  if(e&&typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(measure);observer.observe(e)}
  measure()
 },{flush:'post',immediate:true})
 if(typeof window!=='undefined')window.addEventListener('resize',measure)
 onBeforeUnmount(()=>{observer?.disconnect();if(typeof window!=='undefined')window.removeEventListener('resize',measure)})
 return allowed
}
