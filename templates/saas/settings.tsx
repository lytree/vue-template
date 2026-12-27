import { defineComponent, ref } from 'vue'
import { Button } from '@mist/ui'
import '../shared.css'

export default defineComponent({
  setup() {
    const summary = ref('')
    return () => (
      <main class="mt">
        <form
          class="mt-card mt-narrow"
          onChange={() => (summary.value = '')}
          onSubmit={(e) => {
            e.preventDefault()
            const fields = new FormData(e.target as HTMLFormElement)
            summary.value =
              fields.get('role') + '，' + (fields.has('notice') ? '接收变更通知' : '关闭变更通知')
          }}
        >
          <h1>系统设置</h1>
          <h2>新成员默认权限</h2>
          {['仅查看', '可编辑', '可管理'].map((x, i) => (
            <label class="mt-item">
              <input type="radio" name="role" value={x} checked={i === 0} />
              {x}
            </label>
          ))}
          <label>
            <input type="checkbox" name="notice" /> 接收权限变更通知
          </label>
          <Button type="submit" tone="primary" variant="solid">
            应用设置
          </Button>
          {summary.value && <p role="status">预览已更新 · {summary.value}</p>}
        </form>
      </main>
    )
  },
})
