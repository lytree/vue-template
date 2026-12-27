import { defineComponent, ref } from 'vue'
import { Mast } from '../shared'

export default defineComponent({
  setup() {
    const os = ref('Windows')
    return () => (
      <main class="mt">
        <Mast />
        <section class="mt-center">
          <h1>随处记录，随时继续。</h1>
          <p>选择平台，下载对应的示例安装指南。</p>
          <div class="mt-narrow" style="margin:auto">
            <label>
              设备系统
              <select
                value={os.value}
                onChange={(e) => (os.value = (e.target as HTMLSelectElement).value)}
              >
                {['Windows', 'macOS', 'Android'].map((x) => (
                  <option>{x}</option>
                ))}
              </select>
            </label>
            <a
              class="mt-action"
              download={'MIST-' + os.value + '.txt'}
              href={
                'data:text/plain;charset=utf-8,' +
                encodeURIComponent(
                  'MIST · ' + os.value + ' 示例指南\n在' + os.value + '上打开浏览器，访问你的工作区。',
                )
              }
            >
              下载 {os.value} 指南
            </a>
          </div>
        </section>
        <div class="mt-art" />
      </main>
    )
  },
})
