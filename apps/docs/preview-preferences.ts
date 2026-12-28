import { computed, ref } from 'vue'
import { tokens } from '@mist/tokens'

export type Mode = 'light' | 'dark'
export type PaletteName = 'apple' | 'mist' | 'custom'
export type PreviewPreferences = { palette:PaletteName; light:string; dark:string; reduced:boolean }
const KEY='mist-hig-preview-v2'
const defaults:PreviewPreferences={palette:'apple',light:tokens.apple.light.primary,dark:tokens.apple.dark.primary,reduced:false}
export const previewPreferences=ref<PreviewPreferences>({...defaults})
export const previewDark=ref(false)
export const colorPresets=[
  {name:'系统蓝',light:'#0062CE',dark:'#8FC4FF'},
  {name:'淡紫',light:'#7664A0',dark:'#C0B2E5'},
  {name:'森林绿',light:'#20764A',dark:'#9AD5AC'},
  {name:'暖橙',light:'#A95014',dark:'#F3C687'},
  {name:'靛蓝',light:'#4746AE',dark:'#AAA8ED'},
] as const
export const normalizeHex=(s:string)=>/^#[a-f\d]{6}$/i.test(s.trim())?s.trim().toUpperCase():null
const channels=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
const toHex=(v:number[])=>'#'+v.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('').toUpperCase()
export function mix(a:string,b:string,f:number){const x=channels(a),y=channels(b);return toHex(x.map((c,i)=>c+(y[i]-c)*f))}
export function luminance(s:string){return channels(s).reduce((sum,c,i)=>{const n=c/255;return sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4)},0)}
export function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function tone(color:string,bgs:string[],target:string,min:number){for(let i=0;i<=100;i++){const c=mix(color,target,i/100);if(bgs.every(b=>contrast(c,b)>=min))return c}return target}
type AccentRoles=Record<'primary'|'hover'|'pressed'|'on-primary'|'link'|'focus'|'tint'|'highlight',string>
export function accessibleAccent(raw:string,mode:Mode):AccentRoles{
  const t=tokens.apple[mode],requested=normalizeHex(raw)||t.primary
  const target=mode==='dark'?'#FFFFFF':'#000000', bg=[t.canvas,t.card,t.well], ink=t['on-primary']
  const primary=tone(requested,[...bg,ink],target,4.5)
  const hover=tone(mix(primary,target,.08),[...bg,ink],target,4.5)
  const pressed=tone(mix(primary,mode==='dark'?'#000000':'#000000',.13),[...bg,ink],target,4.5)
  // Derive selected surfaces without compromising neutral/semantic text on them.
  const semantic=[t.text,t.muted,t.success,t.warning,t.danger,t.info]
  const safeTint=(strength:number)=>{for(let i=Math.round(strength*100);i>=0;i--){const c=mix(t.card,primary,i/100);if(semantic.every(f=>contrast(f,c)>=4.5))return c}return t.card}
  const tint=safeTint(.12),highlight=safeTint(.18)
  const link=tone(primary,[...bg,tint,highlight],target,4.5)
  const focus=tone(primary,[...bg,tint,highlight],target,3)
  return {primary,hover,pressed,'on-primary':ink,link,focus,tint,highlight}
}
function hsl(hex:string){let [r,g,b]=channels(hex).map(n=>n/255);const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min,l=(max+min)/2;let h=0,s=0;if(delta){s=delta/(1-Math.abs(2*l-1));h=60*(max===r?((g-b)/delta+6)%6:max===g?(b-r)/delta+2:(r-g)/delta+4)}return h.toFixed(2)+' '+(s*100).toFixed(2)+'% '+(l*100).toFixed(2)+'%'}
const roleVars:Record<string,keyof AccentRoles>={primary:'primary','primary-foreground':'on-primary',accent:'tint','accent-foreground':'link',ring:'focus','sidebar-primary':'primary','sidebar-primary-foreground':'on-primary','sidebar-accent':'tint','sidebar-accent-foreground':'link'}
const mistVars=['primary','hover','pressed','on-primary','link','focus','tint','highlight'] as const
let root:HTMLElement|null=null
let observer:MutationObserver|undefined
let onStorage:((e:StorageEvent)=>void)|undefined
function safeRead(){try{const data=JSON.parse(localStorage.getItem(KEY)||'null');if(!data||!['apple','mist','custom'].includes(data.palette))return {...defaults};return {palette:data.palette as PaletteName,light:normalizeHex(String(data.light))||defaults.light,dark:normalizeHex(String(data.dark))||defaults.dark,reduced:data.reduced===true}}catch{return {...defaults}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(previewPreferences.value))}catch{}}
export function applyPreviewPreferences(){
  if(!root)return
  const p=previewPreferences.value,mode=previewDark.value?'dark':'light'
  root.classList.toggle('theme-mist',p.palette==='mist');root.classList.toggle('theme-apple',p.palette!=='mist')
  root.classList.toggle('hig-motion-off',p.reduced)
  root.classList.toggle('dark',previewDark.value);root.setAttribute('data-vxe-ui-theme',mode)
  root.dataset.higPalette=p.palette
  for(const r of mistVars)root.style.removeProperty('--mist-'+r)
  for(const r of Object.keys(roleVars))root.style.removeProperty('--'+r)
  if(p.palette==='custom'){
    const roles=accessibleAccent(p[mode],mode)
    for(const [r,color] of Object.entries(roles))root.style.setProperty('--mist-'+r,color)
    for(const [r,role] of Object.entries(roleVars))root.style.setProperty('--'+r,hsl(roles[role]))
  }
}
export function initPreviewPreferences(el:HTMLElement,explicitMist=false){
  root=el;previewPreferences.value=safeRead();if(explicitMist)previewPreferences.value={...previewPreferences.value,palette:'mist'}
  previewDark.value=el.classList.contains('dark');applyPreviewPreferences()
  observer?.disconnect();observer=new MutationObserver(()=>{const next=el.classList.contains('dark');if(next!==previewDark.value){previewDark.value=next;applyPreviewPreferences()}});observer.observe(el,{attributes:true,attributeFilter:['class']})
  if(onStorage)window.removeEventListener('storage',onStorage)
  onStorage=e=>{if(e.key===KEY&&!explicitMist){previewPreferences.value=safeRead();applyPreviewPreferences()}else if(e.key==='mist-demo'){previewDark.value=e.newValue==='dark';applyPreviewPreferences()}};window.addEventListener('storage',onStorage)
}
export function setPreviewDark(value:boolean){previewDark.value=value;try{localStorage.setItem('mist-demo',value?'dark':'light')}catch{}applyPreviewPreferences()}
export function setPalette(palette:PaletteName){previewPreferences.value={...previewPreferences.value,palette};applyPreviewPreferences();save()}
export function setAccent(mode:Mode,value:string){const color=normalizeHex(value);if(!color)return false;previewPreferences.value={...previewPreferences.value,palette:'custom',[mode]:color};applyPreviewPreferences();save();return true}
export function setAccentPreset(light:string,dark:string){previewPreferences.value={...previewPreferences.value,palette:'custom',light,dark};applyPreviewPreferences();save()}
export function setReducedMotion(reduced:boolean){previewPreferences.value={...previewPreferences.value,reduced};applyPreviewPreferences();save()}
export function resetPreviewPreferences(){previewPreferences.value={...defaults};applyPreviewPreferences();save()}
export const currentMode=computed<Mode>(()=>previewDark.value?'dark':'light')
