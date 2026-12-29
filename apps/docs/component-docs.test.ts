import { describe,it,expect } from 'vitest'
import { componentDocs, docExports, componentDocHref, thirdPartyCovered } from './component-docs'
const sources=import.meta.glob<string>('../../src/views/components/{basic,form,data,navigation,feedback}.tsx',{query:'?raw',import:'default',eager:true})
const grouped=Object.fromEntries(Object.entries(sources).map(([path,raw])=>[path.split('/').at(-1)!.replace('.tsx',''),raw]))
describe('individual component introduction catalog',()=>{
 it('identifies one documentation entry per actual example, with unique deep links and code',()=>{
   const entries=componentDocs(grouped)
   expect(entries.length).toBeGreaterThan(45)
   expect(new Set(entries.map(componentDocHref)).size).toBe(entries.length)
   expect(entries.every(d=>d.code.includes('<DemoBlock')&&d.description.length>0)).toBe(true)
   expect(entries.some(d=>d.title==='Tooltip')).toBe(true)
   expect(entries.some(d=>d.title==='Input')).toBe(true)
   expect(entries.some(d=>d.title==='Table'||d.title==='Tree'||d.title==='NumberField'||d.title.includes('取色器'))).toBe(false)
 })
 it('maps public API only to component family and excludes third-party equivalents',()=>{
   const d=componentDocs(grouped).find(d=>d.title==='Input')!
   expect(docExports(d,['Input','Button','Table','Select','NumberField'])).toContain('Input')
   expect(docExports(d,['Input','Table','Select']).some(x=>thirdPartyCovered.has(x))).toBe(false)
   expect(componentDocHref(d)).toBe('#components/form/Input')
 })
})
