import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Fenbi from './index'
import { MixedWorkflow } from './workflows'
import { screens } from './catalog'

const byTitle = (title: string) => screens.find(x => x.title === title)!

describe('Fenbi 答题卡与交卷样式同步', () => {
  it('renders Android answer sheet as circular cells with separate current ring and full-width submit', async () => {
    const w = mount(Fenbi)
    await w.findAll('.fb-index .fb-navitem').find(x => x.text() === '答题卡')!.trigger('click')
    expect(w.find('.fb-dialog-example').exists()).toBe(false)
    const current = w.get('.fb-sheet-cell.is-current')
    expect(current.classes()).toContain('is-blank')
    expect(current.classes()).not.toContain('is-answered')
    expect(current.attributes('aria-current')).toBe('step')
    expect(w.get('.fb-sheet-stats').text()).toContain('标记 1 项')
    expect(w.findAll('.fb-sheet-legend span')).toHaveLength(5)
    await w.get('.fb-sheet-submit').trigger('click')
    expect(w.get('.fb-submit-dialog').text()).toContain('确认交卷')
    expect(w.get('.fb-submit-summary').text()).toContain('已标记复查 1 题：3')
    expect(w.get('.fb-submit-summary').text()).toContain('未作答题号：')
    await w.get('[data-submit-confirm]').trigger('click')
    expect(w.get('.fb-ans-submitted').text()).toContain('已交卷')
    w.unmount()
  })

  it('renders Web answer card status filters, outline-only current state and blank-count confirm', async () => {
    const w = mount(Fenbi)
    await w.findAll('.fb-platforms button').find(x => x.text() === '学习 Web / 桌面')!.trigger('click')
    await w.findAll('.fb-index .fb-navitem').find(x => x.text() === '答题卡与交卷')!.trigger('click')
    expect(w.find('.fb-dialog-example').exists()).toBe(false)
    expect(w.findAll('.fb-sheet-quick button')).toHaveLength(5)
    expect(w.get('.fb-sheet-cell.is-current').classes()).toContain('is-blank')
    await w.get('[aria-label="未答 2 题"]').trigger('click')
    expect(w.findAll('.fb-sheet-cell')).toHaveLength(2)
    await w.get('[aria-label="全部 5 题"]').trigger('click')
    await w.get('.fb-sheet-submit-inline').trigger('click')
    expect(w.get('.fb-submit-dialog').text()).toContain('还有 2 题未作答')
    expect(w.find('.fb-submit-summary').exists()).toBe(false)
    await w.findAll('button').find(b => b.text().trim() === '取消')!.trigger('click')
    expect(w.find('.fb-submit-dialog').exists()).toBe(false)
    w.unmount()
  })

  it('submits Web MixedWorkflow directly without confirmation when all questions are answered', async () => {
    const w = mount(MixedWorkflow, { props: { screen: byTitle('普通作答') } })
    await w.findAll('.fb-option')[1]!.trigger('click')
    await w.get('[aria-label="下一题"]').trigger('click')
    await w.findAll('.fb-option')[0]!.trigger('click')
    await w.get('[aria-label="下一题"]').trigger('click')
    await w.findAll('.fb-option')[0]!.trigger('click')
    await w.get('[aria-label="下一题"]').trigger('click')
    await w.get('[aria-label="填空答案"]').setValue('5')
    await w.get('[aria-label="下一题"]').trigger('click')
    await w.get('[aria-label="主观题答案"]').setValue('全部作答完成')
    expect(w.find('[aria-label="下一题"]').exists()).toBe(false)
    await w.findAll('button').find(b => b.text() === '交卷')!.trigger('click')
    expect(w.find('.fb-submit-dialog').exists()).toBe(false)
    expect(w.get('.fb-stats').text()).toContain('5/5')
    w.unmount()
  })
})
