import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import OpenList from './index'

describe('OpenList Apple HIG design case (synthetic fixtures)',()=>{
  it('renders every route design view from the case directory',async()=>{
    const w=mount(OpenList)
    const labels=w.findAll('.ol-case-catalog nav button').map(b=>b.text())
    expect(labels.length).toBe(42)
    for(const label of labels){
      const button=w.findAll('.ol-case-catalog nav button').find(b=>b.text()===label)!
      await button.trigger('click')
      expect(w.find('.ol-case-main').text().length).toBeGreaterThan(10)
      expect(button.attributes('aria-current')).toBe('page')
    }
    w.unmount()
  })
  it('associates and reverses a selected media file without deleting its source',async()=>{
    const w=mount(OpenList)
    await w.get('input[aria-label="选择 山间晨雾.jpg"]').setValue(true)
    await w.get('button[aria-label="设置到媒体库"]').trigger('click')
    expect(w.get('[role=dialog]').text()).toContain('不复制或移动源文件')
    await w.get('[role=dialog] footer button.ol-case-primary').trigger('click')
    expect(w.findAll('tr').find(r=>r.text().includes('山间晨雾.jpg'))?.text()).toContain('已关联')
    await w.findAll('.ol-case-catalog nav button').find(b=>b.text()==='媒体墙')!.trigger('click')
    expect(w.find('.ol-case-content').text()).toContain('山间晨雾')
    await w.findAll('.ol-case-catalog nav button').find(b=>b.text()==='文件列表 / 网格 / 图墙')!.trigger('click')
    await w.get('input[aria-label="选择 山间晨雾.jpg"]').setValue(true)
    await w.get('button[aria-label="设置到媒体库"]').trigger('click')
    expect(w.get('[role=dialog]').text()).toContain('取消媒体关联')
    await w.get('[role=dialog] footer button.ol-case-primary').trigger('click')
    const row=w.findAll('tr').find(r=>r.text().includes('山间晨雾.jpg'))
    expect(row).toBeTruthy()
    expect(row?.text()).not.toContain('已关联')
    w.unmount()
  })
  it('ends media playback without switching and preserves same toolbar controls across previews',async()=>{
    const w=mount(OpenList)
    await w.findAll('.ol-case-catalog nav button').find(b=>b.text()==='沉浸播放')!.trigger('click')
    const before=w.find('.ol-case-stage .ol-case-toolbar strong').text()
    await w.get('button[aria-label="模拟自然结束"]').trigger('click')
    expect(w.find('.ol-case-stage .ol-case-toolbar strong').text()).toBe(before)
    expect(w.find('[role=status]').text()).toContain('不自动联播')
    await w.findAll('.ol-case-catalog nav button').find(b=>b.text()==='文件预览')!.trigger('click')
    const buttons=()=>w.findAll('.ol-case-content > .ol-case-toolbar')[0]!.findAll('button').map(b=>b.attributes('aria-label'))
    const a=buttons()
    await w.findAll('.ol-case-content > .ol-case-toolbar button').find(b=>b.text()==='视频')!.trigger('click')
    expect(buttons()).toEqual(a)
    w.unmount()
  })
})
