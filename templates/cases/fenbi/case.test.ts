import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Fenbi from './index'
import { platforms, screens } from './catalog'
describe('Fenbi Apple HIG product case',()=>{
  it('maintains complete, uniquely keyed, source-mapped design catalog',()=>{
    expect(screens).toHaveLength(112)
    expect(new Set(screens.map(s=>s.id)).size).toBe(screens.length)
    expect(new Set(screens.map(s=>s.platform))).toEqual(new Set(platforms))
    expect(new Set(screens.map(s=>s.layout)).size).toBe(15)
    expect(screens.every(s=>s.source&&s.items.length&&s.title)).toBe(true)
  })
  it('renders all five platform design groups without contacting services',async()=>{
    const w=mount(Fenbi)
    for(const p of platforms){
      await w.findAll('.fb-platforms button').find(x=>x.text()===p)!.trigger('click')
      const buttons=w.findAll('.fb-index .fb-navitem')
      expect(buttons.map(x=>x.text().trim()),p).toEqual(screens.filter(x=>x.platform===p).map(x=>x.title))
      for (const b of buttons) {
        await b.trigger('click')
        expect(w.get('.fb-content').text().length).toBeGreaterThan(10)
      }
    }
    w.unmount()
  })

  it('changes question direction without remounting material and keeps rapid navigation state',async()=>{
    const w=mount(Fenbi)
    await w.findAll('.fb-index .fb-navitem').find(x=>x.text()==='材料左右分屏')!.trigger('click')
    const mat=w.get('.fb-material').element
    expect(w.get('.fb-question-motion').attributes('data-motion-direction')).toBe('none')
    await w.get('[aria-label="下一题"]').trigger('click')
    expect(w.get('.fb-question-motion').attributes('data-motion-direction')).toBe('next')
    await w.get('[aria-label="上一题"]').trigger('click')
    expect(w.get('.fb-question-motion').attributes('data-motion-direction')).toBe('previous')
    await w.get('[aria-label="下一题"]').trigger('click')
    await w.get('[aria-label="下一题"]').trigger('click')
    await w.get('[aria-label="上一题"]').trigger('click')
    expect(w.get('.fb-foot').text()).toContain('2 / 20')
    expect(w.get('.fb-material').element).toBe(mat)
    expect(w.findAll('.fb-question-motion')).toHaveLength(1)
    w.unmount()
  })
})
