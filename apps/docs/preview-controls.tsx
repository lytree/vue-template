import { computed, defineComponent, ref, watch } from 'vue'
import { Palette, MoveHorizontal, Moon, Sun, Check, RefreshCw } from '@lucide/vue'
import { Button, Dialog } from '@mist/ui'
import { tokens } from '@mist/tokens'
import { accessibleAccent, colorPresets, contrast, currentMode, normalizeHex, previewDark, previewPreferences, resetPreviewPreferences, setAccent, setAccentPreset, setPalette, setPreviewDark, setReducedMotion, type Mode } from './preview-preferences'
import './preview-controls.css'

export const PreviewControls=defineComponent({
  name:'AppleHigPreviewControls',
  setup(){
    const open=ref(false), editMode=ref<Mode>(currentMode.value), motionStep=ref(0), direction=ref('hig-slide-next')
    const input=ref(''), invalid=ref(false)
    const selected=()=>previewPreferences.value.palette==='custom'?previewPreferences.value[editMode.value]:(previewPreferences.value.palette==='mist'?tokens[editMode.value].primary:tokens.apple[editMode.value].primary)
    watch([editMode,previewPreferences],()=>{input.value=selected();invalid.value=false},{immediate:true})
    const sample=computed(()=>{
      const p=previewPreferences.value,base=p.palette==='mist'?tokens[editMode.value]:tokens.apple[editMode.value]
      return p.palette==='custom'?{...base,...accessibleAccent(p[editMode.value],editMode.value)}:base
    })
    function updateHex(v:string){input.value=v;const hex=normalizeHex(v);invalid.value=!hex;if(hex)setAccent(editMode.value,hex)}
    const editedAdjusted=computed(()=>sample.value.primary.toUpperCase()!==input.value.toUpperCase())
    const systemReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
    return ()=><Dialog.Root open={open.value} onOpenChange={(v:boolean)=>{open.value=v;if(v)editMode.value=currentMode.value}}>
      <Dialog.Trigger as="button" class="hig-studio-trigger hig-feedback" {...{type:"button",title:"配色与动效","aria-label":"配色与动效"}}><Palette size={17}/><span class="hig-studio-trigger-label">配色与动效</span></Dialog.Trigger>
      <Dialog.Portal><Dialog.Backdrop/><Dialog.Popup size="lg" class="hig-studio-dialog">
        <Dialog.Title>配色与动效</Dialog.Title><Dialog.Description>即时应用于预览。浅色和深色的强调色独立保存；不改变正式业务设置。</Dialog.Description>
        <section class="hig-studio-section">
          <h3>基础色板</h3><div class="hig-studio-options">{([{key:'apple',label:'Apple HIG'},{key:'mist',label:'MIST 淡紫'},{key:'custom',label:'自定义'}] as const).map(p=><button key={p.key} class="hig-studio-option hig-feedback" aria-pressed={previewPreferences.value.palette===p.key} onClick={()=>setPalette(p.key)}>{p.label}{previewPreferences.value.palette===p.key&&<Check size={16}/>}</button>)}</div>
          <h3>快速强调色</h3><div class="hig-studio-presets">{colorPresets.map(p=><button key={p.name} class="hig-studio-swatch hig-feedback" title={p.name} aria-label={'强调色 '+p.name} onClick={()=>setAccentPreset(p.light,p.dark)}><i style={{background:editMode.value==='dark'?p.dark:p.light}}/><span>{p.name}</span></button>)}</div>
          <div class="hig-studio-editbar"><h3>精确色值</h3><div class="hig-studio-modes">{(['light','dark'] as const).map(m=><button key={m} aria-pressed={editMode.value===m} onClick={()=>{editMode.value=m;setPreviewDark(m==='dark')}}>{m==='light'?<Sun size={15}/>:<Moon size={15}/>} {m==='light'?'浅色':'深色'}</button>)}</div></div>
          <div class="hig-studio-colorrow"><label for="hig-color-picker">选色</label><input id="hig-color-picker" type="color" value={normalizeHex(input.value)||selected()} onInput={(e)=>updateHex((e.target as HTMLInputElement).value)}/><label for="hig-color-hex">HEX</label><input id="hig-color-hex" type="text" maxlength={7} value={input.value} onInput={(e)=>updateHex((e.target as HTMLInputElement).value)} aria-invalid={invalid.value?'true':'false'} aria-describedby="hig-color-hint" /></div>
          <p id="hig-color-hint" role="status" class={invalid.value?'hig-studio-error':'hig-studio-muted'}>{invalid.value?'请输入 #RRGGBB，保留最近有效颜色。':editedAdjusted.value?'为保证可读性，自动调整为 '+sample.value.primary:'当前生效 '+sample.value.primary} · 按钮文字对比 {contrast(sample.value.primary,sample.value['on-primary']).toFixed(2)}:1</p>
          <div class="hig-studio-sample" style={{background:sample.value.canvas,color:sample.value.text}}><div style={{background:sample.value.card,borderColor:sample.value.border}}><b>示例卡片</b><small style={{color:sample.value.muted}}>中性表面和辅助文字</small><div class="hig-studio-sample-row"><span style={{background:sample.value.primary,color:sample.value['on-primary']}}>主要操作</span><span style={{background:sample.value.tint,color:sample.value.link}}>选中状态</span><span style={{color:sample.value.success}}>完成</span><span style={{color:sample.value.danger}}>错误</span></div></div></div>
        </section>
        <section class="hig-studio-section"><h3>动效</h3><label class="hig-studio-toggle"><input type="checkbox" checked={previewPreferences.value.reduced} onChange={(e)=>setReducedMotion((e.target as HTMLInputElement).checked)}/><span><b>减少动画</b><small>{systemReduced()?'系统已启用减少动画；保持系统偏好。':'开启后所有预览立即显示，尊重系统减少动画偏好。'}</small></span></label>
          <div class="hig-studio-motion"><span key={motionStep.value} class={direction.value}><MoveHorizontal size={20}/> 第 {motionStep.value+1} 个内容视图</span></div>
          <div class="hig-studio-options"><Button onClick={()=>{direction.value='hig-slide-previous';motionStep.value++}}>模拟上一项</Button><Button onClick={()=>{direction.value='hig-slide-next';motionStep.value++}}>模拟下一项</Button></div>
        </section>
        <div class="hig-studio-footer"><Button onClick={()=>{resetPreviewPreferences();editMode.value=currentMode.value}}><RefreshCw size={15}/> 恢复默认</Button><Button tone="primary" variant="solid" onClick={()=>open.value=false}>完成</Button></div>
      </Dialog.Popup></Dialog.Portal>
    </Dialog.Root>
  }
})
export const StudioThemeToggle=defineComponent({props:{label:{type:String,default:'切换明暗预览'}},setup(props){return ()=> <button type="button" class="hig-studio-trigger hig-feedback" aria-label={props.label} title={props.label} onClick={()=>setPreviewDark(!previewDark.value)}>{previewDark.value?<Sun size={18}/>:<Moon size={18}/>}</button>}})
