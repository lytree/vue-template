import { defineComponent, ref } from 'vue'
import { Button } from '@mist/ui'
import '../shared.css'

export default defineComponent({
  setup() {
    const flags = ref([true, true, false])
    return () => (
      <main class="mt">
        <div class="mt-narrow">
          <h1>偏好设置</h1>
          <p>设置仅在本次预览期间有效。</p>
          <div class="mt-card">
            {['每日提醒', '每周小结', '专注期间静音'].map((text, i) => (
              <label class="mt-item">
                <input
                  type="checkbox"
                  role="switch"
                  checked={flags.value[i]}
                  onChange={() => (flags.value[i] = !flags.value[i])}
                />
                {text}
              </label>
            ))}
          </div>
          <Button onClick={() => (flags.value = [true, true, false])}>恢复默认值</Button>
        </div>
      </main>
    )
  },
})
