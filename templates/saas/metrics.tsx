import { defineComponent, ref } from 'vue'
import { Button } from '@mist/ui'
import '../shared.css'

export const Metrics = defineComponent({
  setup() {
    const week = ref(true)
    return () => {
      const data = week.value ? [32, 47, 36, 59, 42, 65, 53] : [156, 194, 138, 203, 218, 190]
      const total = data.reduce((a, n) => a + n, 0)
      return (
        <section>
          <div class="mt-row">
            <h2>交付趋势</h2>
            <Button onClick={() => (week.value = !week.value)}>
              {week.value ? '近 7 天 · 切换月度' : '近 6 个月 · 切换日度'}
            </Button>
          </div>
          <div class="mt-grid">
            {['累计交付', '最高交付', '平均交付'].map((name, i) => (
              <div class="mt-card">
                {name}
                <div class="mt-value">
                  {[total, Math.max(...data), Math.round(total / data.length)][i]} 件
                </div>
              </div>
            ))}
          </div>
          <div class="mt-card">
            <div class="mt-bars">
              {data.map((n, i) => (
                <div
                  aria-label={'第' + (i + 1) + (week.value ? '天' : '月') + n + '件'}
                  style={{ height: (n / Math.max(...data)) * 100 + '%' }}
                >
                  <span>{n}</span>
                </div>
              ))}
            </div>
            <div class="mt-row">
              <small>{week.value ? '7 天前' : '6 个月前'}</small>
              <small>上一完整{week.value ? '日' : '月'}</small>
            </div>
          </div>
        </section>
      )
    }
  },
})
