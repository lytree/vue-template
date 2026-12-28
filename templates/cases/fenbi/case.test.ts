import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Fenbi from './index'
import { platforms, screens } from './catalog'
describe('Fenbi Apple HIG product case',()=>{
  it('maintains complete, uniquely keyed, source-mapped design catalog',()=>{
    expect(screens).toHaveLength(111)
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
})
