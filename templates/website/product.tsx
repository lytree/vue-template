import { defineComponent, ref } from 'vue'
import { Mast, Action } from '../shared'

export default defineComponent({
  setup() {
    const items = [
      ['随手记录', '用一行文字留下突然出现的念头。'],
      ['分组整理', '把同类灵感收进一个主题，保留各自的来源。'],
      ['一起打磨', '邀请伙伴在具体段落旁写下建议。'],
    ]
    const active = ref(0)
    return () => (
      <main class="mt">
        <Mast />
        <section class="mt-split">
          <div>
            <h1>从片段到作品</h1>
            {items.map(([label, desc], i) => (
              <button
                class="mt-item"
                aria-pressed={active.value === i}
                onClick={() => (active.value = i)}
              >
                <b>0{i + 1}</b>
                <span>
                  {label}
                  {i === active.value && <small style="display:block">{desc}</small>}
                </span>
              </button>
            ))}
          </div>
          <article class="mt-card">
            <div
              class="mt-art"
              style={{ backgroundPosition: ['left', 'center', 'right'][active.value] }}
            />
            <h2>{['八月的山谷', '旅行笔记 · 12 个片段', '小夏的批注'][active.value]}</h2>
            <p>
              {
                [
                  '等雾气散去，山脊从淡紫变成蓝。',
                  '山谷、松林和海边的手记，已经整理在一起。',
                  '「保留开头的光线描写，后面可以再短一点。」',
                ][active.value]
              }
            </p>
            <Action label="查看使用说明">{items[active.value][1]}</Action>
          </article>
        </section>
      </main>
    )
  },
})
