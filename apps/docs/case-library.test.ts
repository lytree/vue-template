import { describe, expect, it } from 'vitest'
import { parseCaseDoc } from './case-document'
import { caseEntries, caseHref, caseComponents, searchCases } from './case-library'
describe('product case directory',()=>{
  it('maps each real catalog entry exactly once and keeps unique links',()=>{
    expect(caseEntries.length).toBeGreaterThanOrEqual(151)
    expect(new Set(caseEntries.map(x=>x.product+':'+x.id)).size).toBe(caseEntries.length)
    expect(caseComponents.every(x=>caseEntries.some(s=>s.product===x.product&&s.id===x.view))).toBe(true)
    for(const e of caseEntries){
      const url=new URL(caseHref(e.product,e.id),'https://example.test/')
      expect(url.searchParams.get('view')).toBe(e.id)
      expect(url.hash).toBe('#case/'+e.product)
    }
  })
  it('opens whole-paper detail subviews only for the two Fenbi learning platforms without adding source IDs',()=>{
    const whole=caseComponents.filter(c=>'whole' in c&&c.whole)
    expect(whole.map(c=>c.view)).toEqual(['Android-2-2','Web-48-2'])
    for(const component of whole){
      const url=new URL(caseHref(component.product,component.view,'host',true),'https://example.test/')
      expect(url.searchParams.get('whole')).toBe('1')
      expect(url.searchParams.get('view')).toBe(component.view)
      expect(url.hash).toBe('#case/fenbi')
    }
    expect(new URL(caseHref('openlist','files','host',true),'https://example.test/').searchParams.has('whole')).toBe(false)
  })

  it('combines Chinese terms, identifiers, platform and category filters',()=>{
    expect(searchCases('媒体 审核','openlist').map(x=>x.id)).toContain('manage-media-review')
    expect(searchCases('QuestionReviewActivity','fenbi','Android').length).toBeGreaterThan(0)
    expect(searchCases('不存在的示例')).toEqual([])
    expect(searchCases('','openlist','资源库').every(x=>x.group==='资源库')).toBe(true)
    expect(searchCases('','fenbi','Android').every(x=>x.platform==='Android')).toBe(true)
  })
})
describe('case specification renderer',()=>{
 it('parses headings, component tables, bullets and fenced code without rendering raw HTML',()=>{
   const blocks=parseCaseDoc('# Title\n\n| A | B |\n|---|---|\n| field | state |\n\n- item\n\n```tsx\n<div/>\n```\n\n<script>ignored</script>')
   expect(blocks.map(b=>b.kind)).toEqual(['heading','table','bullets','code','paragraph'])
   expect(blocks[1]!.headers).toEqual(['A','B'])
   expect(blocks[1]!.rows).toEqual([['field','state']])
   expect(blocks[3]!.lines).toEqual(['<div/>'])
   expect(blocks[4]!.lines).toEqual(['<script>ignored</script>'])
 })
})
