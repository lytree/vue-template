import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Fenbi from './index'
import { platforms, screens } from './catalog'
describe('Fenbi Apple HIG product case',()=>{
  it('maintains complete, uniquely keyed, source-mapped design catalog',()=>{
    expect(screens).toHaveLength(109)
    expect(new Set(screens.map(s=>s.id)).size).toBe(screens.length)
    expect(new Set(screens.map(s=>s.platform))).toEqual(new Set(platforms))
    expect(new Set(screens.map(s=>s.layout)).size).toBe(14)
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
    expect(w.get('.fb-foot').text()).toContain('2 / 5')
    expect(w.get('.fb-material').element).toBe(mat)
    expect(w.findAll('.fb-question-motion')).toHaveLength(1)
    w.unmount()
  })
  it('uses circle-only states and accessible option semantics in both learning design cases',async()=>{
    const w=mount(Fenbi)
    for(const p of ['Android','学习 Web / 桌面']){
      await w.findAll('.fb-platforms button').find(x=>x.text()===p)!.trigger('click')
      await w.findAll('.fb-index .fb-navitem').find(x=>x.text()==='材料左右分屏')!.trigger('click')
      const option=w.findAll('.fb-option')[3]!
      await option.trigger('click')
      expect(option.get('.fb-abc').classes()).toContain('fb-picked')
      expect(option.attributes('aria-pressed')).toBe('true')
      await w.findAll('.fb-index .fb-navitem').find(x=>x.text()===(p==='Android'?'解析首页':'全卷解析'))!.trigger('click')
      expect(w.find('.fb-option.fb-selected').exists()).toBe(false)
      expect(w.find('.fb-abc.fb-correct').exists()).toBe(true)
      expect(w.find('.fb-abc.fb-wrong').exists()).toBe(true)
      expect(w.find('.fb-abc.fb-correct').element.parentElement?.getAttribute('aria-label')).toContain('正确答案')
    }
    w.unmount()
  })

  it('syncs Android bottom navigation order, active state, multi-select square badges and judge glyphs',async()=>{
    const w=mount(Fenbi)
    const labels=()=>w.findAll('.fb-bottom button').map(b=>b.text())
    expect(labels()).toEqual(['学习中心','练习','专项训练','设置'])
    expect(w.get('.fb-bottom button.fb-bottom-active').text()).toBe('练习')
    await w.findAll('.fb-bottom button').find(b=>b.text()==='专项训练')!.trigger('click')
    expect(w.get('.fb-bottom button.fb-bottom-active').text()).toBe('专项训练')
    expect(w.find('.fb-index .fb-navitem.fb-active').text()).toBe('训练列表')

    await w.findAll('.fb-index .fb-navitem').find(x=>x.text()==='多选题')!.trigger('click')
    expect(w.get('.fb-abc.fb-multi').text()).toBe('A')
    expect(w.get('.fb-abc').classes()).not.toContain('fb-tf')
    await w.findAll('.fb-index .fb-navitem').find(x=>x.text()==='判断题')!.trigger('click')
    expect(w.get('.fb-abc.fb-tf').text()).toBe('✓')
    w.unmount()
  })

  it('renders TaskCenter unified catalog with shortcuts, right inspector and workbench panels',async()=>{
    const w=mount(Fenbi)
    await w.findAll('.fb-platforms button').find(x=>x.text()==='编辑后台')!.trigger('click')
    await w.findAll('.fb-index .fb-navitem').find(x=>x.text()==='任务中心与版本')!.trigger('click')
    const shortcuts=w.findAll('.fb-task-shortcut')
    expect(shortcuts.map(x=>x.text()).join(' ')).toMatch(/导入试卷.*批改工作台.*作答记录/)
    expect(w.get('.fb-task-inspector').text()).toContain('任务详情')
    await w.get('[aria-label="关闭任务详情"]').trigger('click')
    expect(w.find('.fb-task-inspector').exists()).toBe(false)
    await shortcuts[0]!.trigger('click')
    expect(w.get('.fb-task-subhead').text()).toContain('文件导入与校对')
    expect(w.get('.fb-task-workpanel').text()).toContain('拖入题包')
    await w.findAll('button').find(b=>b.text().trim()==='返回任务中心')!.trigger('click')
    expect(w.get('.fb-task-workbench').text()).toContain('本机会话作业不自动重放')
    w.unmount()
  })
})
