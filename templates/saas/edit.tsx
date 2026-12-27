import { defineComponent, ref } from 'vue'
import { Button } from '@mist/ui'
import '../shared.css'

export default defineComponent({
  setup() {
    const saved = ref('')
    return () => (
      <main class="mt">
        <form
          class="mt-card mt-narrow"
          onInput={() => (saved.value = '')}
          onReset={() => (saved.value = '')}
          onSubmit={(e) => {
            e.preventDefault()
            const fields = new FormData(e.target as HTMLFormElement)
            saved.value = fields.get('name') + ' · ' + fields.get('owner') + ' · ' + fields.get('date')
          }}
        >
          <h1>编辑项目</h1>
          <label>
            项目名称
            <input required name="name" maxlength={40} pattern={'.*\\S.*'} placeholder="例如 春季企划" />
          </label>
          <label>
            负责人
            <select name="owner">
              {['林夏', '陈海', '方舟'].map((x) => (
                <option>{x}</option>
              ))}
            </select>
          </label>
          <label>
            交付日期
            <input required name="date" type="date" />
          </label>
          <label>
            说明
            <textarea maxlength={200} rows={4} />
          </label>
          <div class="mt-line">
            <Button tone="primary" variant="solid" type="submit">
              确认修改
            </Button>
            <Button type="reset">重置</Button>
          </div>
          {saved.value && <p role="status">本次预览已确认 {saved.value}</p>}
        </form>
      </main>
    )
  },
})
