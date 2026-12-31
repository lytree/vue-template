import {mount} from '@vue/test-utils'
import {it,expect} from 'vitest'
import {resolveScreen} from './catalog'
import {SubjectStudio} from './subject-studio'
import {accepts,deadline} from './subject-data'
function open(i:number){
 const w=mount(SubjectStudio,{props:{screen:resolveScreen('subject-web-'+i)}})
 const press=(t:string)=>w.findAll('button').find(b=>b.text()===t||b.attributes('aria-label')===t)!.trigger('click')
 return {w,press}
}
it('keeps evidence private through confirmation',async()=>{
 const {w,press}=open(1)
 await w.get('textarea').setValue('夜')
 await press('确认本题')
 expect(w.find('mark').exists()).toBe(false)
 expect(w.text()).not.toContain('等待末班车')
 await press('交卷预览');await press('确认整卷交卷')
 expect(w.get('mark').text()).toContain('末班车')
 expect(w.text()).not.toContain('关怀晚归')
})
it('freezes receipts at expiry',async()=>{
 const {w,press}=open(2)
 await w.findAll('select')[1]!.setValue('考试')
 await press('拍摄模拟照片');await press('上传');await press('模拟已收件')
 await press('拍摄模拟照片');await press('上传');await press('模拟截止')
 expect(w.text()).toContain('超时未收件')
 expect(w.text()).toContain('已收件')
 expect(w.find('textarea').exists()).toBe(false)
 expect(deadline('回执延迟')).toBe('回执延迟')
})
it('allows cloze revisions after batch confirmation',async()=>{
 const {w,press}=open(3)
 await w.get('.ss-grid select').setValue('open');await press('批量确认')
 await w.get('.ss-grid select').setValue('opens')
 expect(w.text()).not.toContain('答对')
 await press('交卷预览');await press('确认整卷交卷')
 expect(w.text()).toContain('答对 1 / 2')
})
it('distinguishes punctuation and optional units',()=>{
 expect(accepts("IT'S","it's")).toBe(true)
 expect(accepts("its","it's")).toBe(false)
 for(const s of ['12','12 cm'])expect(accepts(s,'12 cm',true)).toBe(true)
})
it('retries failed uploads and reconciles a delayed receipt without reopening',async()=>{
 const {w,press}=open(2)
 await press('拍摄模拟照片');await press('上传');await press('模拟上传失败')
 await press('重传');await press('模拟回执延迟')
 await press('拍摄模拟照片');await press('下移');expect(w.text().indexOf('已拍摄')).toBeLessThan(w.text().indexOf('回执延迟'))
 await press('交卷预览');await press('确认整卷交卷')
 expect(w.text()).toContain('回执延迟')
 await press('未查到收件')
 expect(w.text().match(/超时未收件/g)).toHaveLength(2)
 expect(w.find('textarea').exists()).toBe(false)
})
it('shows edits in the actual cloze passage and prevents duplicate options',async()=>{
 const w=mount(SubjectStudio,{props:{screen:resolveScreen('subject-editor-3')}})
 const option=w.findAll('textarea')[1]!
 await option.setValue('closed')
 expect(w.get('.ss-grid select').text()).toContain('closed')
 await option.setValue('opens')
 expect(w.get('[role=alert]').text()).toContain('不可重复')
 expect(w.findAll('button').find(b=>b.text()==='交卷预览')!.attributes('disabled')).toBeDefined()
})
it('keeps drafts per prompt and out of the preview',async()=>{
 const {w,press}=open(0)
 await w.findAll('textarea')[1]!.setValue('私人草稿')
 await press('下一题')
 expect(w.findAll('textarea')[1]!.element.value).toBe('')
 await press('上一题')
 expect(w.findAll('textarea')[1]!.element.value).toBe('私人草稿')
 await press('交卷预览')
 expect(w.text()).not.toContain('私人草稿')
})