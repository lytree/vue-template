import { defineComponent, ref } from 'vue'
import { Button } from '@mist/ui'
import '../shared.css'

export default defineComponent({
  setup() {
    const name = ref('林夏'),
      draft = ref(name.value),
      editing = ref(false)
    return () => (
      <main class="mt">
        <section class="mt-narrow">
          <h1>个人中心</h1>
          <div class="mt-feature">
            <span class="mt-value">{name.value}</span>
            <p>独立设计师 · 上海</p>
            {editing.value ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  name.value = draft.value.trim()
                  editing.value = false
                }}
              >
                <label>
                  昵称
                  <input
                    maxlength={20}
                    value={draft.value}
                    onInput={(e) => (draft.value = (e.target as HTMLInputElement).value)}
                  />
                </label>
                <Button type="submit" disabled={!draft.value.trim()}>
                  确认修改
                </Button>
                <Button variant="text" onClick={() => (editing.value = false)}>
                  取消
                </Button>
              </form>
            ) : (
              <Button
                onClick={() => {
                  draft.value = name.value
                  editing.value = true
                }}
              >
                编辑资料
              </Button>
            )}
          </div>
          <div class="mt-card">
            <h2>创作足迹</h2>
            <p>本周完成 8 项任务，积累了 12 条灵感。</p>
            <progress aria-label="本周完成任务" max="10" value="8" />
          </div>
        <a class="mt-item" href="#preview/android/login">账号登录 / 切换账户</a></section>
      </main>
    )
  },
})
