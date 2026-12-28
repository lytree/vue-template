# Android 原生 HIG 接入

本目录补齐 Android 原生设计交接，不是 iOS 模仿器。Web 模板预览由 AndroidShell 提供。原生设计遵循 Android 返回手势、TalkBack、48dp 触控、系统字号 sp、窗口 inset；不嵌入 SF Pro 或 SF Symbols、不模拟系统状态栏。Apple HIG 提供视觉语言，颜色可替换。

- 运行 `pnpm run build:ui`，取 `packages/tokens/dist/android/res` 合并到 Android 项目 `app/src/main/res`。values/values-night 自动响应系统主题；色板和 Web 的 theme-apple 来自同一 Sass 角色。
- XML：`mist_apple_settings.xml` 示例，使用 Android framework View 与颜色、字号、按钮状态资源。需由项目 Activity 绑定事件、Insets（edge-to-edge）和数据；资源名以 mist_apple_ 开头。
- Compose：同目录 compose/MistAppleTokens.kt 与 MistAppleSettings.kt 是 Jetpack Compose Material3 接入示例，按需复制到工程并调整包名。依赖由宿主提供；保持系统字号与明暗，状态持久化由宿主负责。
- 移动端 48dp 命中、52dp 主导航、60dp 底部 Tab + 系统 inset；17sp 正文、34sp 大标题、22sp 标题、13sp 说明。平板按可用空间使用双栏而非固定设备像素。
- 必须实际验收 TalkBack、字号 200%、RTL、返回手势、旋转/折叠和真实设备暗色。此 Web 模板不提供 Android APK；资源可通过 AAPT2 验证，Compose 由宿主的实际依赖矩阵编译。
