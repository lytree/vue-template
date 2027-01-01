import { computed, defineComponent, ref, type PropType } from 'vue'
import { ChevronRight } from '@lucide/vue'
import type { Screen } from './catalog'
import { button, frame } from './workflows'
import './android-settings-workflow.css'

const favorites = [
  { id: 'f1', stem: '判断公共服务统计口径。', knowledge: '资料分析 · 统计口径' },
  { id: 'f2', stem: '根据基期量计算增长率。', knowledge: '资料分析 · 增长率' },
]
export const createAndroidSettingsDemo = () => ({
  font: '中' as '小' | '中' | '大',
  night: typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  multi: true,
  practice: false,
  partial: true,
  practicePage: 'exam' as 'exam' | 'review',
  favorites: favorites.map(f => ({ ...f })),
  rebuilds: 0,
})
type SettingsDemo = ReturnType<typeof createAndroidSettingsDemo>

export const AndroidSettingsWorkflow = defineComponent({
  name: 'FenbiAndroidSettingsWorkflow',
  props: {
    screen: { type: Object as PropType<Screen>, required: true },
    demo: { type: Object as PropType<SettingsDemo>, required: true },
    navigate: { type: Function as PropType<(title:string)=>void>, required: true },
  },
  setup(props) {
    const notice = ref(''), dialog = ref<'font'|'clear'|'rebuild'|''>(''), query = ref('')
    const filtered = computed(() => props.demo.favorites.filter(f => (f.stem + f.knowledge).includes(query.value.trim())))
    const row = (label:string, summary:string, run:()=>void) =>
      <button type="button" class="fb-as-row" onClick={run}><span><b>{label}</b><small>{summary}</small></span><ChevronRight size={17}/></button>
    const flip = (label:string, summary:string, on:boolean, run:()=>void) =>
      <div class="fb-as-row fb-as-switchrow"><span><b>{label}</b><small>{summary}</small></span><button type="button" role="switch" aria-label={label} aria-checked={on} class={['fb-as-switch', on && 'on']} onClick={run}><span aria-hidden="true"/></button></div>
    const group = (title:string, children:any) => <section class="fb-as-group"><h3>{title}</h3><div class="fb-card fb-as-card">{children}</div></section>
    const openPractice = (mode:'exam'|'review') => { props.demo.practicePage = mode; props.navigate('练习设置') }
    const summary = () => `字号 ${props.demo.font} · ${props.demo.night?'夜间':'日间'} · ${props.demo.multi?'多题浏览':'单题浏览'}`
    const defaultMode = () => props.demo.practice ? '练习模式 · 正计时' : '考试模式 · 倒计时'
    function home() {
      return <section data-android-settings="home" class="fb-as"><p class="fb-muted">设置首页仅显示状态摘要；具体表单在各自二级页。</p>
        {group('账号与题库', <>{row('账号与服务器','未登录 · 填写地址后登录',()=>props.navigate('服务与同步'))}{row('题库与同步','全量同步题库、作答记录与离线配图',()=>props.navigate('服务与同步'))}</>)}
        {group('数据',row('数据与备份','合成本地备份 1 份 · 云端未登录',()=>props.navigate('数据与备份')))}
        {group('偏好', <>{row('外观与阅读',summary(),()=>props.navigate('外观设置'))}{row('刷题与考试',defaultMode(),()=>openPractice('exam'))}{row('复习偏好','复习偏好、收藏题与复习状态',()=>openPractice('review'))}</>)}
        {group('更多', <>{row('AI 设置','未配置接口 · 合成状态',()=>{notice.value='配置状态示意，不填写密钥或调用外部服务'})}{row('关于','版本 V1.X · 合成示例',()=>props.navigate('任务与关于'))}</>)}
        <p class="fb-muted">题库内容在 Web / 服务端编辑；手机端负责离线作答、背诵与记录复盘。</p>
      </section>
    }
    function appearance() {
      return <section data-android-settings="appearance" class="fb-as">
        {group('阅读显示', <>{row('字号',`当前：${props.demo.font}`,()=>dialog.value='font')}
          {flip('夜间模式','整个应用使用深色背景',props.demo.night,()=>{props.demo.night=!props.demo.night;notice.value='合成夜间偏好已更新；模板全局主题仍由上方明暗预览控制。'})}
          {flip('多题连续浏览','关闭后一题一页；平板默认关闭',props.demo.multi,()=>{props.demo.multi=!props.demo.multi;notice.value=props.demo.multi?'答题页将连续显示多题':'答题页改为一题一页'})}</>)}
        <p class="fb-muted">产品夜间模式立即生效；字号和多题浏览在下次进入答题页时生效。原型只修改本次浏览器合成偏好。</p>
        <div class="fb-card fb-as-reading" data-night={String(props.demo.night)} data-font={props.demo.font}><b>阅读预览 · {props.demo.font}字号</b><p>计算公共服务增长率。</p><span class="fb-tag">{props.demo.multi?'多题连续浏览':'一题一页'}</span></div>
      </section>
    }
    function review() {
      return <section data-android-settings="review" class="fb-as">
        {group('收藏题', <><div class="fb-as-favbar"><b>共 {props.demo.favorites.length} 题</b><input type="search" aria-label="搜索收藏题" value={query.value} placeholder="搜索题干 / 知识点" onInput={e=>query.value=(e.target as HTMLInputElement).value}/></div>
          {filtered.value.length?filtered.value.map(f=><div key={f.id} class="fb-as-row fb-as-favorite"><span><b>{f.stem}</b><small>{f.knowledge}</small></span>{button('取消收藏',()=>{props.demo.favorites=props.demo.favorites.filter(x=>x.id!==f.id);notice.value='已取消合成收藏'})}</div>):<p class="fb-muted fb-as-empty">{props.demo.favorites.length?'没有匹配的收藏题。':'还没有收藏题目。'}</p>}
          {props.demo.favorites.length>0&&button('清空全部收藏',()=>dialog.value='clear')}</>)}
        {group('复习偏好',flip('薄弱题包含部分正确','关闭后只把答错的题算作薄弱题',props.demo.partial,()=>{props.demo.partial=!props.demo.partial;notice.value=props.demo.partial?'薄弱题将包含部分正确':'薄弱题只保留答错'}))}
        {group('数据',<div class="fb-as-row fb-as-switchrow"><span><b>重建复习状态</b><small>按本机复习事件重新计算到期、薄弱与已掌握；不会删除作答记录。</small></span>{button('立即重建',()=>dialog.value='rebuild')}</div>)}
      </section>
    }
    function practice() {
      return <section data-android-settings="practice" class="fb-as"><div class="fb-segments">{button('刷题与考试',()=>{props.demo.practicePage='exam';notice.value=''},props.demo.practicePage==='exam')}{button('复习设置',()=>{props.demo.practicePage='review';notice.value=''},props.demo.practicePage==='review')}</div>
        {props.demo.practicePage==='exam'?<>{group('作答方式',flip('默认练习模式','开启后，开考弹窗默认选择练习模式，关闭后默认选择考试模式。',props.demo.practice,()=>{props.demo.practice=!props.demo.practice;notice.value=props.demo.practice?'默认选择练习模式':'默认选择考试模式'}))}<p class="fb-muted">练习模式正计时，考试模式限时倒计时。两种模式均在交卷后统一判分并显示解析。</p><div class="fb-card"><b>下次开考默认值</b><p>{defaultMode()}</p></div></>:review()}
      </section>
    }
    const confirm=()=>{
      if(dialog.value==='clear'){props.demo.favorites=[];query.value='';notice.value='已清空合成收藏'}
      if(dialog.value==='rebuild'){props.demo.rebuilds++;notice.value='已重建合成复习状态；作答记录与收藏保持不变'}
      dialog.value=''
    }
    return () => frame(props.screen,<>{props.screen.id==='Android-38-5'?home():props.screen.id==='Android-39-6'?appearance():practice()}
        {notice.value&&<p role="status" class="fb-notice">{notice.value}</p>}
        {dialog.value&&<div class="fb-modalback"><section class="fb-modal" role="dialog" aria-label={dialog.value==='font'?'答题页字号':dialog.value==='clear'?'清空全部收藏':'重建复习状态'}>
          {dialog.value==='font'?<><h3>答题页字号</h3><p>当前：{props.demo.font}</p><div class="fb-as-font-options">{(['小','中','大'] as const).map(f=>button(f,()=>{props.demo.font=f;dialog.value='';notice.value='字号已更新，进入答题页生效'},props.demo.font===f))}</div></>:<><h3>{dialog.value==='clear'?'清空全部收藏？':'重建复习状态？'}</h3><p>{dialog.value==='clear'?`仅移除合成示例中全部 ${props.demo.favorites.length} 道收藏题。`:'只重算合成复习投影，不删除收藏及作答记录。'}</p></>}
          <div class="fb-actions">{button('取消',()=>dialog.value='')}{dialog.value!=='font'&&button('确认',confirm,true)}</div></section></div>}
        <p class="fb-muted">合成设置案例 · 不读取原生偏好、数据库、账号或 API Key。</p></>,
        props.screen.id==='Android-38-5'?<span class="fb-label">一级设置</span>:button('返回设置',()=>props.navigate('设置')))
  },
})
