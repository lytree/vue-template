import { defineComponent, type PropType } from 'vue'
import { ArrowLeft, Clock, Pause, Play, Settings, Download, FileCheck, CheckCircle2 } from '@lucide/vue'
import { fullExamTitle, formatElapsed } from './full-exam-model'
import './android-full-exam.css'

/** Android-only immersive app chrome; question and answer state is shared with the Web exam. */
export const AndroidFullExamHeader=defineComponent({
 name:'FenbiAndroidFullExamHeader',
 props:{
  elapsed:{type:Number,required:true},paused:Boolean,submitted:Boolean,answered:{type:Number,required:true},total:{type:Number,required:true},
  onBack:{type:Function as PropType<()=>void>,required:true},onPause:{type:Function as PropType<()=>void>,required:true},
  onSettings:{type:Function as PropType<()=>void>,required:true},onDownload:{type:Function as PropType<()=>void>,required:true},
  onSubmit:{type:Function as PropType<()=>void>,required:true}
 },
 setup(p){
  const action=(Icon:any,label:string,fn:()=>void,primary=false)=><button type="button" class={['fb-android-exam-action',primary&&'is-accent']} aria-label={label} title={label} onClick={fn}><Icon size={20}/><span>{label}</span></button>
  return()=> <header class="fb-full-exam-top fb-android-exam-top" data-android-exam-toolbar>
   <div class="fb-android-exam-nav">
    <button type="button" class="fb-android-exam-icon" aria-label="返回试卷详情" title="返回试卷详情" onClick={p.onBack}><ArrowLeft size={22}/></button>
    <div class="fb-android-exam-title"><small>{p.submitted?'整卷解析':'整卷作答'}</small><h2>{fullExamTitle}</h2></div>
    <div class="fb-android-exam-actions">{action(Settings,'设置',p.onSettings)}{action(Download,'下载',p.onDownload)}{!p.submitted?action(FileCheck,'交卷',p.onSubmit,true):<span class="fb-android-exam-done"><CheckCircle2 size={18}/>已交卷</span>}</div>
   </div>
   <div class="fb-android-exam-meta">
    <div class="fb-android-exam-time"><Clock size={19}/><b aria-label="演示已用时间">{formatElapsed(p.elapsed)}</b>{!p.submitted&&<button type="button" class="fb-android-exam-icon" aria-label={p.paused?'继续计时':'暂停计时'} title={p.paused?'继续计时':'暂停计时'} aria-pressed={p.paused} onClick={p.onPause}>{p.paused?<Play size={18}/>:<Pause size={18}/>}</button>}</div>
    <div class="fb-android-exam-progress"><progress aria-label="整卷作答进度" max={p.total} value={p.answered}/><span>{p.answered}/{p.total}</span></div>
   </div>
  </header>
 }
})