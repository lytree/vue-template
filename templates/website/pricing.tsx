import { defineComponent, ref } from 'vue'
import { Mast, Action } from '../shared'
import { Button } from '@mist/ui'

export default defineComponent({
  setup() {
    const annual = ref(true)
    return () => (
      <main class="mt">
        <Mast />
        <section class="mt-center">
          <h1>适合每个创作阶段</h1>
          <p>示例价格 · 按每人计算</p>
          <Button onClick={() => (annual.value = !annual.value)}>
            {annual.value ? '按年计费 · 切换月付' : '按月计费 · 切换年付'}
          </Button>
        </section>
        <div class="mt-grid">
          {['个人版', '专业版', '团队版'].map((name, i) => {
            const price = annual.value ? [0, 180, 480][i] : [0, 18, 48][i]
            return (
              <article class={i === 1 ? 'mt-feature' : 'mt-card'}>
                <b>{name}</b>
                <div class="mt-value">
                  ¥{price} / {annual.value ? '年' : '月'}
                </div>
                <p>{['基础笔记与搜索', '跨设备同步与历史版本', '共享空间与成员管理'][i]}</p>
                <Action label={'选择' + name} title="方案确认">
                  {name}，每人每{annual.value ? '年' : '月'} ¥{price}。本次试算不会扣款。
                </Action>
              </article>
            )
          })}
        </div>
      </main>
    )
  },
})
