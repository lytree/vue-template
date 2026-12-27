import { defineComponent, ref } from 'vue'
import { Button } from '@mist/ui'
import '../shared.css'

export default defineComponent({
  setup() {
    const create = ref(false),
      success = ref(false)
    return () => (
      <main class="mt">
        <div class="mt-narrow">
          <div class="mt-art mt-cover" />
          <form
            class="mt-card"
            onSubmit={(e) => {
              e.preventDefault()
              success.value = true
              ;(e.target as HTMLFormElement).reset()
            }}
          >
            <h1>{create.value ? '注册漫游' : '欢迎回来'}</h1>
            <p>本地演示，请使用虚构信息。</p>
            {create.value && (
              <label>
                昵称
                <input required maxlength={24} />
              </label>
            )}
            <label>
              邮箱
              <input type="email" placeholder="reader@example.com" required />
            </label>
            <label>
              密码
              <input
                type="password"
                autocomplete="new-password"
                placeholder="至少 8 位"
                minlength={8}
                required
              />
            </label>
            <Button type="submit" tone="primary" variant="solid" block>
              {create.value ? '注册' : '登录'}
            </Button>
            <Button
              variant="link"
              onClick={() => {
                create.value = !create.value
                success.value = false
              }}
            >
              {create.value ? '已有账号，去登录' : '注册新账号'}
            </Button>
            {success.value && <p role="status">格式校验成功，未提交或保存个人信息。</p>}
          </form>
        </div>
      </main>
    )
  },
})
