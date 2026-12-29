import { describe,it,expect } from 'vitest'
import { mount,type VueWrapper } from '@vue/test-utils'
import Studio,{LectureStage,LecturePlayer} from './lecture-studio'
import { EditorWorkflow } from './workflows'
import { screens } from './catalog'
import { addManualSlide, defaultStyle, effectiveSlide, generateLecture, lectureHref, moveSlide, readLecture, readLectureSource, readPresentation, saveLecture, savePresentation, sourceFromPaper, validateDraft } from './lecture-model'
const source=()=>sourceFromPaper({id:'lecture-demo',title:'混合题型 · 完整演示卷',total:5,questionType:'混合题型'})
const btn=(w:VueWrapper,label:string)=>w.findAll('button').find(x=>x.text()===label)!
describe('standalone lecture generation',()=>{
 it('generates all supplied exact question pages in order and never mutates the source',()=>{
  const s=source(),before=JSON.stringify(s),d=generateLecture(s)
  expect(d.sourceCount).toBe(5);expect(d.slides).toHaveLength(6)
  expect(d.slides[0]!.kind).toBe('material')
  expect(d.slides.slice(1).map(x=>x.sourceId)).toEqual(s.questions.map(x=>x.id))
  expect(d.slides.slice(1).map(x=>x.body)).toEqual(s.questions.map(x=>x.stem))
  expect(d.slides[1]!.answer).toBe('B')
  d.slides[1]!.body='人工调整';d.slides[1]!.table[0]![0]='改变'
  expect(JSON.stringify(s)).toBe(before)
  const subject=sourceFromPaper({id:'e1',title:'综合分析',total:3,questionType:'主观题'})
  expect(generateLecture(subject).slides).toHaveLength(2)
  expect(generateLecture(subject).declaredCount).toBe(3)
  expect(generateLecture(subject).sourceCount).toBe(1)
 })
 it('inherits global options, supports per-slide override and stable reordering',()=>{
   const d=generateLecture(source(),{...defaultStyle,theme:'dark',font:120})
   const s=d.slides[1]!
   expect(effectiveSlide(d,s).font).toBe(120)
   s.font=95;s.layout='question';s.answerMode='always'
   expect(effectiveSlide(d,s)).toMatchObject({font:95,layout:'question',answer:'always',theme:'dark'})
   const id=s.id;expect(moveSlide(d,id,1)).toBe(true)
   const m=addManualSlide(d,2,'board');expect(m.layout).toBe('board')
   expect(d.slides[3]!.id).toBe(m.id)
   expect(new Set(d.slides.map(x=>x.id)).size).toBe(d.slides.length)
   expect(moveSlide(d,d.slides[0]!.id,-1)).toBe(false)
 })
 it('stores independent per-paper configurations and immutable play snapshots, rejects malformed data',()=>{
   localStorage.clear()
   const d=generateLecture(source());d.slides[1]!.title='人工修改'
   expect(saveLecture(d)).toBe(true)
   expect(readLecture(d.paperId)?.slides[1]!.title).toBe('人工修改')
   expect(savePresentation(d,d.slides[1]!.id)).toBe(true)
   d.slides[1]!.title='后续修改'
   expect(saveLecture(d)).toBe(true)
   expect(readPresentation(d.paperId)?.draft.slides[1]!.title).toBe('人工修改')
   expect(readLecture('other')).toBeNull()
   expect(validateDraft({...d,style:{...d.style,font:999}})).toBe(false)
   expect(saveLecture({...d,slides:[]})).toBe(false)
   expect(lectureHref('x',true)).toContain('#lecture/play')
   expect(lectureHref('x')).toContain('paper=x')
 })
 it('shows immediate manual configuration in editor, saves, reloads and does not show notes on stage',async()=>{
   localStorage.clear()
   const old=location.href;window.history.replaceState(null,'','?tool=lecture#lecture/fenbi')
   try{
    const w=mount(Studio,{attachTo:document.body})
    expect(w.findAll('.lc-slide-row')).toHaveLength(6)
    await w.findAll('.lc-slide-row')[1]!.trigger('click')
    await w.get('[aria-label="当前页标题"]').setValue('独立讲解标题')
    await w.get('[aria-label="快速编辑讲师备注"]').setValue('仅教师可见')
    await w.get('select[aria-label="当前页版式"]').setValue('question')
    await w.get('select[aria-label="当前页答案显示"]').setValue('always')
    expect(w.get('.lc-stage').attributes('data-layout')).toBe('question')
    expect(w.get('.lc-stage').text()).toContain('独立讲解标题')
    expect(w.get('.lc-stage').text()).toContain('答案 / 参考要点')
    expect(w.get('.lc-stage').text()).not.toContain('仅教师可见')
    await btn(w,'整卷配置').trigger('click')
    await w.get('[aria-label="画布主题"]').setValue('dark')
    expect(w.get('.lc-stage').attributes('data-theme')).toBe('dark')
    await btn(w,'保存草稿').trigger('click')
    expect(readLecture('lecture-demo')?.slides[1]!.title).toBe('独立讲解标题')
    w.unmount()
    const r=mount(Studio)
    expect(r.findAll('.lc-slide-row')).toHaveLength(6)
    await r.findAll('.lc-slide-row')[1]!.trigger('click')
    expect(r.get('.lc-stage').text()).toContain('独立讲解标题')
    expect(r.get('.lc-stage').attributes('data-theme')).toBe('dark')
    r.unmount()
   }finally{window.history.replaceState(null,'',old);localStorage.clear()}
 })
 it('uses a saved snapshot in player, reveals answer without showing private notes',async()=>{
   const d=generateLecture(source());d.slides[1]!.notes='讲师私有提示'
   const w=mount(LecturePlayer,{props:{draft:d,start:d.slides[1]!.id}})
   expect(w.get('.lc-stage').text()).not.toContain('答案 / 参考要点')
   await w.get('[aria-label="揭示 / 隐藏答案"]').trigger('click')
   expect(w.get('.lc-slide-answer').text()).toContain('B')
   expect(w.get('.lc-stage').text()).not.toContain('讲师私有提示')
   await w.get('[aria-label="下一页"]').trigger('click')
   expect(w.get('.lc-stage h2').text()).toBe('多选题')
   expect(w.find('.lc-slide-answer').exists()).toBe(false)
   w.unmount()
 })
 it('creates a source snapshot from the current editor draft without mutating original data',async()=>{
   localStorage.clear()
   try{
    const w=mount(EditorWorkflow,{props:{screen:screens.find(s=>s.title==='试卷编辑工作台')!,paperId:'editor-test',paperTitle:'测试试卷',paperTotal:5}})
    await w.findAll('textarea')[0]!.setValue('人工编辑源题干')
    const link=w.findAll('a').find(x=>x.text()==='生成讲解课件')!;link.element.addEventListener('click',e=>e.preventDefault());await link.trigger('click')
    const s=readLectureSource('editor-test')
    expect(s?.questions[0]?.stem).toBe('人工编辑源题干')
    expect(s?.name).toBe('测试试卷')
    expect(s?.origin).toBe('editor')
    expect(link.attributes('href')).toContain('source=editor')
    expect(source().questions[0]!.stem).not.toBe('人工编辑源题干')
    w.unmount()
   }finally{localStorage.clear()}
 })
 it('Stage respects slide-specific answer policy even when requested reveal is true',()=>{
   const d=generateLecture(source()),s=d.slides[1]!;s.answerMode='hidden'
   const w=mount(LectureStage,{props:{draft:d,slide:s,revealed:true}})
   expect(w.find('.lc-slide-answer').exists()).toBe(false)
   w.unmount()
 })
})
