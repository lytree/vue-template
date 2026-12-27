import { Tasks, Action } from '../shared'

export default () => (
  <main class="mt">
    <div class="mt-narrow">
      <div class="mt-row">
        <b>拾光</b>
        <Action label="今日提醒">下午三点，和伙伴一起回顾本周的项目进展。</Action>
      </div>
      <h1>今天，慢慢来。</h1>
      <div class="mt-art mt-cover" />
      <Tasks />
    </div>
  </main>
)
