import { defineComponent, ref } from 'vue'
import { Tasks } from '../shared'
import { SquareCheck, BookOpen, Timer } from '@lucide/vue'

export default defineComponent({
  setup() {
    const active = ref(0)
    const minutes = ref(25)
    const note = ref('')
    return () => (
      <main class="mt">
        <div class="mt-narrow mt-tools">
          <h1>工具箱</h1>

          <div hidden={active.value !== 0}>
            <Tasks />
          </div>
          {active.value === 1 && (
            <label>
              临时便签 · {note.value.length} 字
              <textarea
                rows={6}
                value={note.value}
                onInput={(e) => (note.value = (e.target as HTMLTextAreaElement).value)}
              />
            </label>
          )}
          {active.value === 2 && (
            <label>
              每次专注 {minutes.value} 分钟
              <input
                type="range"
                min="5"
                max="60"
                step="5"
                value={minutes.value}
                onInput={(e) => (minutes.value = Number((e.target as HTMLInputElement).value))}
              />
            </label>
          )}
          <nav class="mt-tabs" aria-label="工具切换">
            {[SquareCheck, BookOpen, Timer].map((Icon, i) => (
              <button
                class="mt-item"
                aria-pressed={active.value === i}
                onClick={() => (active.value = i)}
              >
                <Icon color={['var(--mist-link)', 'var(--mist-info)', 'var(--mist-warning)'][i]} />
                {['任务清单', '灵感便签', '专注时长'][i]}
              </button>
            ))}
          </nav>
        </div>
      </main>
    )
  },
})
