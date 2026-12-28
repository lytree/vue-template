# Apple HIG 多端设计系统

四端采用同一人机交互语言与语义令牌：Android / C 端 / 官网采用移动或营销体验，SaaS 后台采用 macOS 紧凑工作台。保留 Vue TSX、Base UI 契约与 vxe-table，不新增前端框架。参考仓库已收录的 [Apple 设计 Skill](.agents/skills/apple-design/SKILL.md) 与 [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)；跨平台用真实系统字体、真实系统控制与可访问性 API，不复制苹果系统素材。

## 平台与配色是独立的

| 平台 | 当前 class | 布局和交互 | 标准控件与字体 |
|---|---|---|---|
| Android | platform-apple-android | 顶部导航、底部 Tab、分组列表、详情返回、安全区、尺寸自适应 | 最小 48dp，主体 17sp，大标题 34sp |
| C 端 Web/H5 | platform-apple-c | 内容优先，卡片与分组，清晰的状态与点击目标 | 44px，17px/rem，阅读宽度 980px |
| 官网 | platform-apple-web | 44px 导航，落地页留白，大标题和胶囊 CTA、交替实色内容区 | 常规 40px/触屏 44px，正文 17px |
| SaaS / 桌面 | platform-apple-saas | macOS 风格工具栏、侧边栏、分段选择与紧凑列表，表格使用原有业务控件 | 28/32/40px，48px 工具栏，36px 标准行、32/44px 紧凑/舒适 |

`theme-apple` 是项目默认双主题示例（浅色中性分组画布、深色分层表面、可读的系统蓝）。色值是从 HIG 角色与对比度推导的本项目适配，并非声明 Apple 私有系统 RGB。原 `theme-mist` 雾白紫保持可选，外部宿主不挂 palette 时沿用自有语义色；平台选择不重置 darkMode。SaaS 旧 `antd-saas` 预设、data-antd-size 与 AntD adapter 保留仅作迁移兼容，不再是新设计规范。

## 令牌与可访问性

- 权威 Apple 色板：`src/styles/apple-hig.scss`。生成 HSL 兼容角色、`--ui-*` 语义、`--apple-*` 造型和 `--mist-*` 历史模板别名；不要在业务组件重复写色值。默认浅：画布 #F2F2F7、卡片 #FFFFFF、文字 #1C1C1E、主按钮 #0062CE/白字。深：画布 #1C1C1E、卡片 #2C2C2E、文字 #F2F2F7、按钮 #8FC4FF/深字。
- 可读语义文本在 canvas/card/well/tint 上达 4.5:1，非文字符号、焦点和描边至少 3:1；状态保留文字和明确形状，不只依赖颜色。
- 统一字号用 rem，Android 用 sp；不嵌入 SF 字体或使用受限的 SF Symbols，Web 走系统字体栈＋Lucide，Android 走系统字体＋项目自己的图标。小字号保持正常或中等字重。
- 4/8/12/16/20/24/32/48 尺度、连续圆角、克制阴影；玻璃只服务导航和工具层，内容用不透明表面；reduce transparency、reduce motion、高对比度以及 keyboard focus 优先。
- 控件交互、表格、表单、弹层与菜单使用现有 @mist/ui，不改变事件与业务数据契约。Android 使用真实 Back、TalkBack、insets，不模拟 iOS 系统状态栏。

## 接入

```tsx
import '@mist/tokens/theme.css'
import '@mist/ui/style.css'
import { setPlatform,setThemeSync } from '@/styles/useTheme'
setThemeSync('apple')
setPlatform('apple-saas') // 或 apple-c / apple-web / apple-android
```

安装包消费者直接给 html 添加 `theme-apple platform-apple-saas`，主题通过 dark class 切换。Portal 放在根 html 的统一主题下。自定义卡片用 `.apple-panel`，功能性玻璃导航 `.apple-material-nav`，胶囊 `.apple-pill`。桌面密度 `data-apple-density="compact|comfortable"`；Table 保留自己的 size 与虚拟滚动契约，不创建第二套表格引擎。

## Android 原生设计交接

`pnpm run build:ui` 从同一 Apple 色板生成 `packages/tokens/dist/android.json`（保留 legacy MIST light/dark，新增 apple.light / apple.dark）、`dist/android/res` 日夜颜色、尺寸、文字样式、按钮及开关状态、分组背景与 XML 设置示例。Compose 对应 `dist/android/compose/MistAppleTokens.kt` / `MistAppleSettings.kt`，见 [Android 原生接入](templates/android-native/README.md)。原生交接示例不是 Android 应用 APK；宿主负责导航、状态持久化、系统权限和真实设备验收。

## 模板与项目案例

`pnpm run docs` 打开模板中心；现有 19 个通用页面继续保留，Android 和 SaaS 可独立导航的壳在 `templates/platform-shells.tsx`。OpenList.Net、Fenbi 真实源码映射的 Apple HIG 案例见项目案例入口，案例使用合成数据，并非生产业务或数据库。详细组件 API 见 [组件接入指南](COMPONENT-GUIDE.md)，本地/浏览器验收见 [VALIDATION.md](VALIDATION.md)。

兼容层说明：`src/styles/antdAppleTheme.ts` 与 `platform-antd-saas` 只供已有宿主明确使用；不将 Ant Design 的视觉、默认密度、组件文案继续传播到新页面。
