import { describe, it, expect, beforeEach } from 'vitest'
import { tokens } from '@mist/tokens'
import { accessibleAccent, contrast, initPreviewPreferences, previewPreferences, previewDark, setAccent, setAccentPreset, setPalette, setPreviewDark, setReducedMotion, resetPreviewPreferences, normalizeHex } from './preview-preferences'
describe('Apple HIG live palette and motion preferences',()=>{
  beforeEach(()=>{localStorage.clear();document.documentElement.removeAttribute('class');document.documentElement.removeAttribute('style');initPreviewPreferences(document.documentElement)})
  it('accepts valid hex and rejects incomplete values without losing last shade',()=>{
    expect(normalizeHex('#aabbcc')).toBe('#AABBCC')
    expect(normalizeHex('#123')).toBeNull()
    expect(setAccent('light','#FFEE00')).toBe(true)
    const previous=document.documentElement.style.getPropertyValue('--mist-primary')
    expect(setAccent('light','#12')).toBe(false)
    expect(document.documentElement.style.getPropertyValue('--mist-primary')).toBe(previous)
  })
  it('keeps derived button text, link and focus readable over both theme surfaces',()=>{
    for(const mode of ['light','dark'] as const)for(let r=0;r<=255;r+=51)for(let g=0;g<=255;g+=51)for(let b=0;b<=255;b+=51){
      const raw='#'+[r,g,b].map(x=>x.toString(16).padStart(2,'0')).join('')
      const p=accessibleAccent(raw,mode),base=tokens.apple[mode]
      for(const key of ['primary','hover','pressed'] as const)expect(contrast(p[key],p['on-primary'])).toBeGreaterThanOrEqual(4.5)
      for(const bg of [base.canvas,base.card,base.well,p.tint,p.highlight]){expect(contrast(p.link,bg)).toBeGreaterThanOrEqual(4.5);expect(contrast(p.focus,bg)).toBeGreaterThanOrEqual(3)}
      for(const fg of [base.text,base.muted,base.success,base.warning,base.danger,base.info])for(const bg of [p.tint,p.highlight])expect(contrast(fg,bg)).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('separately preserves light and dark color edits and synchronizes HSL/semantic aliases',()=>{
    setAccentPreset('#20764A','#9AD5AC')
    setAccent('light','#DE3030')
    const light=document.documentElement.style.getPropertyValue('--mist-primary')
    setPreviewDark(true)
    expect(previewDark.value).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.dataset.vxeUiTheme).toBe('dark')
    expect(document.documentElement.style.getPropertyValue('--mist-primary')).not.toBe(light)
    expect(document.documentElement.style.getPropertyValue('--primary')).toMatch(/%/)
    setPreviewDark(false)
    expect(document.documentElement.style.getPropertyValue('--mist-primary')).toBe(light)
    expect(previewPreferences.value.dark).toBe('#9AD5AC')
  })
  it('restores preset, custom color and reduced motion on reload and resets without polluting base palette',()=>{
    setAccent('light','#FF0000');setReducedMotion(true)
    const root=document.documentElement
    initPreviewPreferences(root)
    expect(previewPreferences.value.palette).toBe('custom')
    expect(root.classList.contains('hig-motion-off')).toBe(true)
    setPalette('mist')
    expect(root.classList.contains('theme-mist')).toBe(true)
    expect(root.style.getPropertyValue('--mist-primary')).toBe('')
    resetPreviewPreferences()
    expect(root.classList.contains('theme-apple')).toBe(true)
    expect(root.classList.contains('hig-motion-off')).toBe(false)
    expect(root.style.getPropertyValue('--primary')).toBe('')
  })
})
