import { createApp, h, ref, shallowRef, type Component } from 'vue'
import { ArrowLeft } from '@lucide/vue'
import { ToastProvider } from '@mist/ui'
import '@mist/tokens/theme.css'
import '@mist/ui/style.css'
import { selection } from './catalog'
import { AndroidShell, SaasShell } from '../../templates/platform-shells'
import { PreviewControls, StudioThemeToggle } from './preview-controls'
import { initPreviewPreferences } from './preview-preferences'

async function start(){
  const [route,...rest]=location.hash.slice(1).split('/')
  const lecture=route==='lecture'&&['fenbi','play'].includes(rest[0]),preview=route==='preview', caseId=route==='case'&&['openlist','fenbi'].includes(rest[0])?rest[0]:''
  const page=shallowRef(selection(rest.join('/'))),html=document.documentElement
  const params=new URLSearchParams(location.search), studioPreview=preview&&params.has('studio')
  const mobilePlatform=ref<'Android'|'iOS'>((params.get('mobile')==='ios'||!params.has('mobile')&&rest[0]==='ios')?'iOS':'Android')
  const isMobile=()=>page.value.id.startsWith('android/')
  const applyPreset=(candidate=page.value)=>{const preset=candidate.id.startsWith('android/')&&mobilePlatform.value==='iOS'?'apple-c':candidate.preset;for(const cls of [...html.classList])if(cls.startsWith('platform-'))html.classList.remove(cls);html.classList.add('platform-'+preset);html.dataset.platform=preset;html.dataset.template=candidate.id;if(candidate.id.startsWith('saas/'))html.dataset.appleDensity='compact';else delete html.dataset.appleDensity}
  const changeMobile=(next:'Android'|'iOS')=>{mobilePlatform.value=next;const url=new URL(location.href);url.searchParams.set('mobile',next==='iOS'?'ios':'android');history.replaceState(history.state,'',url);applyPreset()}
  html.classList.toggle('dark',(localStorage.getItem('mist-demo')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark')
  initPreviewPreferences(html,(preview||!!caseId)&&params.get('palette')==='mist')
  const pages=import.meta.glob<{default:Component}>('../../templates/{android,consumer,website,saas}/*.tsx')
  const cases=import.meta.glob<{default:Component}>('../../templates/cases/*/index.tsx')
  const Root=shallowRef<Component>();let serial=0
  async function loadPreview(){
    const candidate=selection(location.hash.slice(1).split('/').slice(1).join('/')),version=++serial
    const selected=(await pages['../../templates/'+candidate.id+'.tsx']()).default
    if(version!==serial)return
    applyPreset(candidate)
    page.value=candidate;Root.value=selected;window.scrollTo(0,0)
  }
  if(lecture){Root.value=(await import('../../templates/cases/fenbi/lecture-studio')).default;document.title=rest[0]==='play'?'Fenbi · 独立放映':'Fenbi · 独立讲解工作台'}
  else if(preview){await loadPreview();window.addEventListener('hashchange',()=>void loadPreview())}
  else if(caseId&&cases['../../templates/cases/'+caseId+'/index.tsx']){
    html.classList.add('platform-apple-saas');html.dataset.platform='apple-saas'
    Root.value=(await cases['../../templates/cases/'+caseId+'/index.tsx']()).default
    document.title=(caseId==='fenbi'?'Fenbi':'OpenList.Net')+' · Apple HIG 设计案例'
  }else Root.value=(await import('./site')).default
  const app=createApp({render:()=>{
    if(!Root.value)return null
    const content=()=>preview?<div class="hig-content-enter" key={page.value.id}>{h(Root.value!,{key:page.value.id})}</div>:h(Root.value!,{key:page.value.id})
    const shell=!preview?null:isMobile()?AndroidShell:page.value.group==='SaaS'?SaasShell:null
    const previewBar=()=> <div class="case-preview-bar" style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'6px 12px',gap:'6px',borderBottom:'1px solid var(--mist-border)',background:'var(--mist-card)',color:'var(--mist-text)',fontSize:'12px'}}><a href={caseId?'./#cases':'./#templates/'+(isMobile()&&mobilePlatform.value==='iOS'?page.value.id.replace(/^android\//,'ios/'):page.value.id)} style={{display:'inline-flex',alignItems:'center',gap:'6px',color:'var(--mist-link)',whiteSpace:'nowrap'}}><ArrowLeft size={16}/>{caseId?'案例库':'模板库'}</a><span>Apple HIG · 模拟数据</span><div class="hig-studio-actions">{preview&&isMobile()&&<select aria-label="移动预览平台" class="hig-preview-mobile-select" value={mobilePlatform.value} onChange={e=>changeMobile((e.target as HTMLSelectElement).value as 'Android'|'iOS')}><option>Android</option><option>iOS</option></select>}<PreviewControls/><StudioThemeToggle label={caseId?'切换案例明暗主题':'切换明暗预览'}/></div></div>
    return <ToastProvider>{(caseId||studioPreview)&&previewBar()}{shell?h(shell,{page:page.value.id.split('/')[1],...(isMobile()?{platform:mobilePlatform.value}:{})},{default:content}):content()}</ToastProvider>
  }})
  if(!lecture&&(!preview||page.value.group==='SaaS')){const {default:table}=await import('./table');app.use(table)}
  app.mount('#app')
}
void start()
