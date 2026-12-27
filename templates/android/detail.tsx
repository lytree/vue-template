import { defineComponent, ref } from 'vue'
import { Button } from '@mist/ui'
import '../shared.css'

export default defineComponent({
  setup() {
    const done = ref(false)
    return () => (
      <main class="mt">
        <article class="mt-narrow">
          <div class="mt-art" />
          <h1>收集山间的颜色</h1>
          <p>周末创作计划 · 30 分钟</p>
          <section class="mt-card">
            <strong>任务说明</strong>
            <p>找一张山谷照片，挑选天空、山脊和阴影中的三种颜色，做成新的色卡。</p>
            <Button tone="primary" variant="solid" block onClick={() => (done.value = !done.value)}>
              {done.value ? '已完成 · 撤销' : '标记为完成'}
            </Button>
          </section>
        </article>
      </main>
    )
  },
})
