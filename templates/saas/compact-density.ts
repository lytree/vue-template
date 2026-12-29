import { onMounted, onUnmounted, ref } from 'vue'
// VXE's explicit supported RowConfig.height is necessary because its default size classes
// use their own measured row height. Keep touch targets larger independently of desktop density.
export function useCompactRowHeight(){
 const query=typeof window==='undefined'?null:window.matchMedia('(max-width: 760px), (pointer: coarse)')
 const height=ref(query?.matches?44:32)
 const update=()=>height.value=query?.matches?44:32
 onMounted(()=>{update();query?.addEventListener('change',update)})
 onUnmounted(()=>query?.removeEventListener('change',update))
 return height
}
