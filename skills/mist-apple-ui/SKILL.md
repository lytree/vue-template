---
name: mist-apple-ui
description: Android、C 端、官网、SaaS 与桌面全平台的 Apple HIG 设计系统，语义令牌、原生 Android 接入与组件交互验收。
---

# MIST Apple HIG 跨端设计技能

适用于 Android、移动 Web、产品官网和 macOS 风格后台。**四端均采用 Apple HIG**，颜色由产品定义；默认 Apple 示例，MIST 雾白紫可选。Apple HIG 官方设计指南是依据，跨平台需用真实系统控制、字体和可访问性 API，不模拟 Apple 系统 UI 或嵌入 SF 字体。

- 新项目选 `apple-android / apple-c / apple-web / apple-saas`，对应 `.platform-*` 新预设。
- Android：48dp 命中、17sp 正文、分组列表、顶部返回、底部导航、系统 inset 和 TalkBack；宽屏自适应。
- SaaS：macOS 紧凑 28/32/40px 控件、48px 工具栏、36px 标准列表、分段选项、单主按钮、图标为主且有可访问名字。
- iOS/H5 44pt，官网大标题与胶囊 CTA；所有内容区不透明，玻璃仅用于导航/工具栏，明暗与减少动态效果/透明度可切换。
- 从 `assets/mist-apple-tokens.css` 加载主题、再加载项目组件 CSS（不要另装重复组件库）；根节点 `theme-apple platform-apple-saas` 或其他预设，`theme-mist` 可选。宿主配色自定义保持语义变量不变。
- Legacy `antd-saas` 和 `assets/antd-apple-theme.ts` 仅供迁移兼容，不再是推荐设计。
- 参考：`references/platform-specs.md`、`references/design-tokens.md`、`references/component-usage.md`、`references/android-native.md`；使用组件先检查真实接口，做实际明暗、触屏、键盘、焦点和边界验收。

## 跨端原生与第三方组件

- Android [原生交接](references/android-native.md)：原生 XML + Compose，48dp。
- iOS [SwiftUI 交接](references/ios-native.md)：44pt、Dynamic Type、VoiceOver；由宿主 Mac/Xcode 验收。
- Web 已有 VXE PC UI / VxeGrid 使用实际版本适配，共享 --mist 与 --ui 色板；不要以模拟控件冒充实际第三方组件。
- 统一动效资源 assets/hig-motion.scss（120/200/260ms），支持系统减少动画和根 .hig-motion-off。
