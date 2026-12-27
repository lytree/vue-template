import { Mast, Action } from '../shared'

export default () => (
  <main class="mt">
    <Mast />
    <section class="mt-center">
      <div class="mt-kicker">MIST STUDIO　/　01</div>
      <h1 class="mt-big">让灵感有处落脚。</h1>
      <p>一处轻盈的创意空间，收集片段，整理思路，与伙伴一起写下新想法。</p>
      <Action label="开始体验" title="创建你的灵感库">
        在工作区添加第一条笔记，再用标签把相关内容放在一起。此页面为产品演示。
      </Action>
    </section>
    <div class="mt-art" role="img" aria-label="晴空下的紫色山谷" />
  </main>
)
