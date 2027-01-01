import {describe,expect,it} from 'vitest'
import {mount,type VueWrapper} from '@vue/test-utils'
import {AndroidReviewWorkflow} from './android-review-workflow'
import Fenbi from './index'
import {screens} from './catalog'
const screen=(id:string)=>screens.find(s=>s.id===id)!
const click=async(w:VueWrapper,label:string)=>{const b=w.findAll('button').find(b=>b.text().trim()===label);expect(b,label).toBeTruthy();await b!.trigger('click')}
const positions=(w:VueWrapper)=>w.findAll('[data-original-position]').map(x=>x.attributes('data-original-position'))
describe('Android frozen review variants retain true native subset and material layout',()=>{
 it('all multi renders shared material once and all original statuses; wrong scope excludes blank/pending and retains original numbers',async()=>{
  const all=mount(AndroidReviewWorkflow,{props:{screen:screen('Android-14-14')}});expect(all.get('[data-review-scope=all]').attributes('data-android-review-mode')).toBe('multi');expect(positions(all)).toEqual(['1','2','3','4','5']);expect(all.findAll('[data-review-material]')).toHaveLength(1);expect(all.text()).toContain('未作答');expect(all.text()).toContain('待人工评分');expect(all.find('button.fb-option').exists()).toBe(false);all.unmount()
  const wrong=mount(AndroidReviewWorkflow,{props:{screen:screen('Android-16-16')}});expect(positions(wrong)).toEqual(['1','2','4']);expect(wrong.get('.fb-ar-context').text()).toContain('原卷第 1 题 / 5');await wrong.get('[aria-label="解析答题卡"]').trigger('click');await wrong.get('[aria-label^="原卷第 4 题"]').trigger('click');expect(wrong.get('.fb-ar-context').text()).toContain('原卷第 4 题 / 5');expect(wrong.get('[aria-label="下一题"]').attributes('disabled')).toBeDefined();expect(wrong.find('[data-original-position="3"]').exists()).toBe(false);wrong.unmount()
 })
 it('split keeps material instance and group cards, divider keyboard resize, single switching and note/favorite remain read-only answers',async()=>{
  const w=mount(AndroidReviewWorkflow,{props:{screen:screen('Android-15-15')}});expect(w.find('.fb-ar-split').exists()).toBe(true);const material=w.get('[data-review-material]').element;expect(positions(w)).toHaveLength(5)
  await w.get('[role=separator]').trigger('keydown',{key:'ArrowRight'});expect(w.get('[role=separator]').attributes('aria-valuenow')).toBe('47');await w.get('[aria-label="下一题"]').trigger('click');expect(w.get('[data-review-material]').element).toBe(material)
  await click(w,'单题');expect(positions(w)).toEqual(['2']);await w.get('[aria-label="笔记第 2 题"]').trigger('click');await w.get('[aria-label="合成解析笔记"]').setValue('只读答案旁的合成笔记');await click(w,'保存笔记');expect(w.text()).toContain('只读答案旁的合成笔记');await w.get('[aria-label="取消收藏第 2 题"]').trigger('click');expect(w.find('[aria-label="收藏第 2 题"]').exists()).toBe(true)
  await click(w,'材料左右分屏');expect(positions(w)).toHaveLength(5);expect(w.find('button.fb-option').exists()).toBe(false);w.unmount()
 })
 it('actual gallery maps all three review catalog entries to distinct states',async()=>{
  const w=mount(Fenbi);for(const [name,scope,mode] of [['解析首页','all','multi'],['解析左右分屏','all','split'],['错题解析','wrong','multi']]){await w.findAll('.fb-index .fb-navitem').find(b=>b.text()===name)!.trigger('click');expect(w.get('[data-review-scope="'+scope+'"]').attributes('data-android-review-mode')).toBe(mode)}w.unmount()
 })
})
