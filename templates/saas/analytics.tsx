import { Metrics } from './metrics'
import '../shared.css'

export default () => (
  <main class="mt">
    <h1>数据分析</h1>
    <p>按完成时间统计，单位为已验收的设计稿件。</p>
    <Metrics />
  </main>
)
