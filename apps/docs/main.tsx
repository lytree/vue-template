import { createApp, h, shallowRef, ref, type Component } from 'vue'
import { Moon, Sun, ArrowLeft } from '@lucide/vue'
import { ToastProvider } from '@mist/ui'
import '@mist/tokens/theme.css'
import '@mist/ui/style.css'
import { selection } from './catalog'
import { AndroidShell, SaasShell } from '../../templates/platform-shells'
async function start(){
 const [route,...rest]=location.hash.slice(1).split('/')
 const preview=route==='preview', caseId=route==='case'&&['openlist','fenbi'].includes(rest[0])?rest[0]:'', page=shallowRef(selection(rest.join('/'))), html=document.documentElement
 html.classList.toggle('dark',(localStorage.getItem('mist-demo')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark')
 const mist=(preview||!!caseId)&&new URLSearchParams(location.search).get('palette')==='mist'
 html.classList.toggle('theme-mist',mist);html.classList.toggle('theme-apple',!mist)
 const pages=import.meta.glob<{default:Component}>('../../templates/*/*.tsx')
 const cases=import.meta.glob<{default:Component}>('../../templates/cases/*/index.tsx')
 const Root=shallowRef<Component>();let serial=0
 async function loadPreview(){const candidate=selection(location.hash.slice(1).split('/').slice(1).join('/')),version=++serial
   const selected=(await pages['../../templates/'+candidate.id+'.tsx']()).default
   if(version!==serial)return
   for(const cls of [...html.classList])if(cls.startsWith('platform-'))html.classList.remove(cls)
   html.classList.add('platform-'+candidate.preset);html.dataset.platform=candidate.preset
   page.value=candidate;Root.value=selected;window.scrollTo(0,0)
 }
 if(preview){await loadPreview();window.addEventListener('hashchange',()=>void loadPreview())}else if(caseId&&cases['../../templates/cases/'+caseId+'/index.tsx']){html.classList.add('platform-apple-saas');html.dataset.platform='apple-saas';Root.value=(await cases['../../templates/cases/'+caseId+'/index.tsx']()).default;document.title=(caseId==='fenbi'?'Fenbi':'OpenList.Net')+' · Apple HIG 设计案例'}else Root.value=(await import('./site')).default
 const caseDark=ref(html.classList.contains('dark'))
 const toggleCaseTheme=()=>{caseDark.value=!caseDark.value;html.classList.toggle('dark',caseDark.value);localStorage.setItem('mist-demo',caseDark.value?'dark':'light')}
 const app=createApp({render:()=>{if(!Root.value)return null
   const content=()=>h(Root.value!,{key:page.value.id})
   const shell=!preview?null:page.value.group==='Android'?AndroidShell:page.value.group==='SaaS'?SaasShell:null
   return <ToastProvider>{caseId?<><div class='case-preview-bar' style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'6px 16px',borderBottom:'1px solid var(--mist-border)',background:'var(--mist-card)',color:'var(--mist-text)',fontSize:'12px'}}><a href='./#cases' style={{display:'inline-flex',alignItems:'center',gap:'6px',color:'var(--mist-link)'}}><ArrowLeft size={16}/>案例库</a><span>Apple HIG · 模拟数据</span><button aria-label='切换案例明暗主题' title='切换案例明暗主题' onClick={toggleCaseTheme} style={{minHeight:'32px',minWidth:'40px',background:'var(--mist-well)',color:'var(--mist-text)',borderRadius:'8px',border:'0',display:'grid',placeItems:'center'}}>{caseDark.value?<Sun size={16}/>:<Moon size={16}/>}</button></div>{content()}</>:shell?h(shell,{page:page.value.id.split('/')[1]},{default:content}):content()}</ToastProvider>
 }})
 if(!preview||page.value.group==='SaaS'){const {default:table}=await import('./table');app.use(table)}
 app.mount('#app')
}
void start()
